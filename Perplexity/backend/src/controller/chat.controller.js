import { generateResponse, generateChatTitle, streamResponse } from "../services/ai.services.js";
import chatModel from "../model/chat.model.js";
import messageModel from "../model/message.model.js";

const FALLBACK_REPLY = "I could not generate a response right now.";

function writeSseEvent(res, event, data) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  if (typeof res.flush === "function") res.flush();
}

function fallbackTitle(message) {
  const words = String(message).trim().split(/\s+/).slice(0, 6).join(" ");
  const title = words.length > 60 ? `${words.slice(0, 57)}...` : words;
  return title.charAt(0).toUpperCase() + title.slice(1) || "New Chat";
}

/**
 * Generates an AI title in the background and stores it on the chat.
 * Resolves with the final title (or the fallback) and never rejects, so it
 * never blocks or breaks the reply itself.
 */
async function refineChatTitle(chat, message) {
  try {
    const aiTitle = (await generateChatTitle(message))?.trim().replace(/^["'*#\s]+|["'*.\s]+$/g, "");
    // Keep only short, title-like answers (models sometimes reply with a sentence)
    const looksLikeTitle = aiTitle && aiTitle.split(/\s+/).length <= 7 && !/\b(I|I'm|I’m|cannot|can't|sorry)\b/i.test(aiTitle);
    if (looksLikeTitle) {
      const title = aiTitle.slice(0, 80);
      await chatModel.updateOne({ _id: chat._id }, { title });
      return title;
    }
  } catch (err) {
    console.warn("generateChatTitle failed (keeping fallback):", err?.message || err);
  }
  return chat.title;
}

// Finds the user's chat, or creates a new one titled from the message.
async function resolveChat(chatId, userId, message) {
  if (chatId) {
    const chat = await chatModel.findOne({ _id: chatId, user: userId });
    return { chat, isNew: false };
  }

  const chat = await chatModel.create({ user: userId, title: fallbackTitle(message) });
  return { chat, isNew: true };
}

function getHistory(chatId) {
  return messageModel.find({ chat: chatId }).sort({ createdAt: 1 });
}

// Bumps updatedAt so the chat moves to the top of the sidebar.
function touchChat(chatId) {
  return chatModel.updateOne({ _id: chatId }, { $currentDate: { updatedAt: true } });
}

export async function HandleChat(req, res) {
  try {
    const { message, chat: chatId } = req.body;

    const { chat, isNew } = await resolveChat(chatId, req.user.id, message);
    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }

    const titlePromise = isNew ? refineChatTitle(chat, message) : Promise.resolve(chat.title);

    const userMessage = await messageModel.create({ chat: chat._id, content: message, role: "user" });

    let reply;
    try {
      reply = await generateResponse(await getHistory(chat._id));
    } catch (error) {
      await rollbackTurn(userMessage, chat, isNew);
      throw error;
    }
    const { text, sources } = reply;

    const aiMessage = await messageModel.create({
      chat: chat._id,
      content: text || FALLBACK_REPLY,
      role: "ai",
      sources: sources.length ? sources : undefined,
    });
    await touchChat(chat._id);

    const title = await titlePromise;
    res.status(201).json({ title, chat: { ...chat.toObject(), title }, aiMessage });
  } catch (error) {
    console.error("HandleChat error:", error?.message || error);
    return res.status(error?.status || 500).json({
      success: false,
      message: error?.kind ? error.message : "Failed to process chat request",
      kind: error?.kind,
    });
  }
}

// Undo a failed turn so the thread doesn't keep a question without an answer.
async function rollbackTurn(userMessage, chat, isNew) {
  try {
    if (userMessage) await messageModel.deleteOne({ _id: userMessage._id });
    if (isNew && chat) {
      const remaining = await messageModel.countDocuments({ chat: chat._id });
      if (remaining === 0) await chatModel.deleteOne({ _id: chat._id });
    }
  } catch (err) {
    console.error("Rollback failed:", err?.message || err);
  }
}

export async function HandleChatStream(req, res) {
  // Abort generation when the client disconnects (e.g. presses "Stop").
  const abortController = new AbortController();
  res.on("close", () => {
    if (!res.writableFinished) abortController.abort();
  });

  let chat = null;
  let isNew = false;
  let userMessage = null;
  let heartbeat = null;

  try {
    const { message, chat: chatId } = req.body;

    ({ chat, isNew } = await resolveChat(chatId, req.user.id, message));
    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
    res.socket?.setNoDelay?.(true);

    // Comment lines keep proxies (Render, Nginx) from closing a quiet stream
    // while the AI is retrying or searching.
    heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(": ping\n\n");
    }, 15000);

    const activeChatId = chat._id;
    const titlePromise = isNew ? refineChatTitle(chat, message) : Promise.resolve(chat.title);

    userMessage = await messageModel.create({ chat: activeChatId, content: message, role: "user" });

    writeSseEvent(res, "start", {
      chat: { _id: String(activeChatId), title: chat.title },
      isNew,
    });

    const history = await getHistory(activeChatId);

    const { text, sources, aborted } = await streamResponse(history, {
      signal: abortController.signal,
      async onToken(token) {
        if (res.writableEnded) return;
        res.write(`data: ${JSON.stringify({ text: token })}\n\n`);
        if (typeof res.flush === "function") res.flush();
      },
      onThinking() {
        writeSseEvent(res, "thinking", { status: "thinking" });
      },
      onSearch(queries) {
        writeSseEvent(res, "searching", { queries });
      },
      onSources(found) {
        writeSseEvent(res, "sources", { sources: found });
      },
      onRetry(info) {
        writeSseEvent(res, "retrying", info);
      },
    });

    // Keep partial answers when the user stopped generation mid-way.
    const content = text || (aborted ? "" : FALLBACK_REPLY);
    const aiMessage = content
      ? await messageModel.create({
          chat: activeChatId,
          content,
          role: "ai",
          sources: sources.length ? sources : undefined,
        })
      : null;
    await touchChat(activeChatId);

    if (aborted) return res.end();

    const title = await titlePromise;
    writeSseEvent(res, "done", {
      chat: { _id: String(activeChatId), title },
      aiMessage,
    });

    res.write("data: [DONE]\n\n");
    return res.end();
  } catch (error) {
    console.error("HandleChatStream error:", error?.message || error);
    await rollbackTurn(userMessage, chat, isNew);

    if (!res.headersSent) {
      return res.status(error?.status || 500).json({
        success: false,
        message: "Failed to process chat request",
      });
    }

    if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          error: error?.kind ? error.message : "Something went wrong while generating the answer. Please try again.",
          kind: error?.kind || "unknown",
        })}\n\n`
      );
      res.end();
    }
  } finally {
    clearInterval(heartbeat);
  }
}

export async function getChats(req, res) {
  const chats = await chatModel
    .find({ user: req.user.id })
    .select("title createdAt updatedAt")
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    message: "Chats retrieved successfully",
    chats,
  });
}

export async function getChatMessages(req, res) {
  const { Id } = req.params;

  // Verify ownership before returning messages
  const chat = await chatModel.findOne({ _id: Id, user: req.user.id }).lean();
  if (!chat) {
    return res.status(404).json({ success: false, message: "Chat not found" });
  }

  const messages = await getHistory(Id).lean();

  res.status(200).json({
    success: true,
    message: "Messages retrieved successfully",
    chat: { _id: chat._id, title: chat.title },
    messages,
  });
}

export async function deleteChat(req, res) {
  const { Id } = req.params;

  const chat = await chatModel.findOneAndDelete({ _id: Id, user: req.user.id });
  if (!chat) {
    return res.status(404).json({ success: false, message: "Chat not found" });
  }

  await messageModel.deleteMany({ chat: Id });

  res.status(200).json({
    success: true,
    message: "Chat and its messages deleted successfully",
  });
}

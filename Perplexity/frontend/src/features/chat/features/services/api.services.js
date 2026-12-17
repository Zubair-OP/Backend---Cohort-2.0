import axios from "axios";
import { API_PREFIX } from "../../../../config/api";

const API = axios.create({
  baseURL: API_PREFIX,
  withCredentials: true,
});

/**
 * Sends a message and reads the Server-Sent Events reply.
 *
 * Events from the server:
 *   start     { chat, isNew }      chat id + title
 *   searching { queries }          the model is searching the web
 *   sources   { sources }          results it will cite
 *   thinking  {}                   reasoning phase
 *   retrying  { attempt, reason, switching, resetTo }  AI retry / backup model
 *   (data)    { text }             a chunk of the answer
 *   (data)    { error }            generation failed
 *   done      { chat, aiMessage }  saved message
 */
export const streamMessage = async (message, chatId, handlers = {}, signal = null) => {
  const response = await fetch(`${API_PREFIX}/chats/message/stream`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, chat: chatId }),
    signal,
  });

  // Errors raised before the stream starts (401, 404, 429, validation)
  if (!response.ok || !response.body) {
    let errorMessage =
      response.status === 401
        ? "Your session expired. Please sign in again."
        : response.status === 429
          ? "You're sending messages too fast. Please wait a moment."
          : "Couldn't start the answer. Please try again.";
    try {
      const errorData = await response.json();
      if (response.status !== 401) {
        errorMessage = errorData.errors?.[0]?.message || errorData.message || errorMessage;
      }
    } catch {
      // Body was not JSON
    }
    const error = new Error(errorMessage);
    error.status = response.status;
    if (response.status === 429) error.kind = "rate";
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processBlock = (block) => {
    let eventName = null;
    const dataLines = [];

    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) eventName = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
    }

    if (!dataLines.length) return;
    const rawData = dataLines.join("\n");
    if (rawData === "[DONE]") return;

    let payload;
    try {
      payload = JSON.parse(rawData);
    } catch {
      return;
    }

    switch (eventName) {
      case "start":
        return handlers.onStart?.(payload);
      case "searching":
        return handlers.onSearching?.(payload);
      case "sources":
        return handlers.onSources?.(payload);
      case "thinking":
        return handlers.onThinking?.(payload);
      case "retrying":
        return handlers.onRetrying?.(payload);
      case "done":
        return handlers.onDone?.(payload);
      default:
        if (payload.error) throw Object.assign(new Error(payload.error), { kind: payload.kind || "unknown" });
        if (payload.text !== undefined) handlers.onChunk?.(payload.text);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });

    let separatorIndex = buffer.indexOf("\n\n");
    while (separatorIndex !== -1) {
      const block = buffer.slice(0, separatorIndex).trim();
      buffer = buffer.slice(separatorIndex + 2);
      if (block) processBlock(block);
      separatorIndex = buffer.indexOf("\n\n");
    }

    if (done) {
      const trailing = buffer.trim();
      if (trailing) processBlock(trailing);
      break;
    }
  }
};

export const getChats = async () => {
  const response = await API.get("/chats");
  return response.data;
};

export const getChatMessages = async (chatId) => {
  const response = await API.get(`/chats/messages/${chatId}`);
  return response.data;
};

export const deleteChat = async (chatId) => {
  const response = await API.delete(`/chats/delete/${chatId}`);
  return response.data;
};

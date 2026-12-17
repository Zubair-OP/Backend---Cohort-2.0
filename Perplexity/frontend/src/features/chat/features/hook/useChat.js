import { useCallback, useRef } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useNavigate } from "react-router";
import { streamMessage, getChats, getChatMessages, deleteChat } from "../services/api.services";
import {
  normalizeMessage,
  setSidebarCollapsed,
  setMobileSidebarOpen,
  setChats,
  upsertChat,
  removeChat,
  setCurrentChatId,
  setThreadLoading,
  setMessages,
  addMessage,
  updateMessage,
  appendToMessage,
  removeMessages,
  setStreaming,
} from "../../chat.slice";
import { setUser } from "../../../Auth/auth.slice";
import { toast } from "../../../../lib/toast";

// One in-flight answer at a time across the app.
let activeController = null;
let threadRequestId = 0;

export function abortActiveStream() {
  activeController?.abort();
  activeController = null;
}

export function useChat() {
  const dispatch = useDispatch();
  const store = useStore();
  const navigate = useNavigate();
  const chatState = useSelector((state) => state.chat);

  // Smooth typing: chunks are buffered and revealed a few characters per
  // frame, faster when the backlog grows, so big chunks never "jump".
  const typerRef = useRef({ id: null, pending: "", frame: null, waiters: [] });

  const tick = useCallback(() => {
    const typer = typerRef.current;
    typer.frame = null;
    if (typer.pending && typer.id) {
      const count = Math.max(3, Math.ceil(typer.pending.length / 10));
      dispatch(appendToMessage({ id: typer.id, text: typer.pending.slice(0, count) }));
      typer.pending = typer.pending.slice(count);
    }
    if (typer.pending) {
      typer.frame = requestAnimationFrame(tick);
    } else {
      typer.waiters.splice(0).forEach((resolve) => resolve());
    }
  }, [dispatch]);

  const typeText = (id, text) => {
    const typer = typerRef.current;
    typer.id = id;
    typer.pending += text;
    typer.frame ??= requestAnimationFrame(tick);
  };

  // Resolves once everything buffered has been shown.
  const drainTyper = () =>
    new Promise((resolve) => {
      const typer = typerRef.current;
      if (!typer.pending && !typer.frame) resolve();
      else typer.waiters.push(resolve);
    });

  // Shows any buffered text at once (on Stop).
  const flushTyper = () => {
    const typer = typerRef.current;
    if (typer.frame) cancelAnimationFrame(typer.frame);
    if (typer.pending && typer.id) dispatch(appendToMessage({ id: typer.id, text: typer.pending }));
    typer.pending = "";
    typer.frame = null;
    typer.waiters.splice(0).forEach((resolve) => resolve());
  };

  // Drops buffered text (on errors or when leaving the thread).
  const clearTyper = () => {
    const typer = typerRef.current;
    if (typer.frame) cancelAnimationFrame(typer.frame);
    typer.pending = "";
    typer.frame = null;
    typer.waiters.splice(0).forEach((resolve) => resolve());
  };

  const closeMobileSidebar = () => {
    if (store.getState().chat.mobileSidebarOpen) dispatch(setMobileSidebarOpen(false));
  };

  // ── Sidebar list ──────────────────────────────────────────────────────────
  const loadChats = useCallback(async () => {
    try {
      const res = await getChats();
      dispatch(setChats(res.chats ?? []));
    } catch (err) {
      dispatch(setChats([]));
      if (err.response?.status === 401) dispatch(setUser(null));
      else toast.error("Couldn't load your threads.");
    }
  }, [dispatch]);

  // ── Load a thread (driven by the /c/:chatId route) ────────────────────────
  const loadThread = useCallback(
    async (chatId) => {
      abortActiveStream();
      const requestId = ++threadRequestId;

      dispatch(setCurrentChatId(chatId));
      dispatch(setMessages([]));
      dispatch(setThreadLoading(true));

      try {
        const res = await getChatMessages(chatId);
        if (requestId !== threadRequestId) return; // a newer thread was opened
        dispatch(setMessages((res.messages ?? []).map(normalizeMessage)));
      } catch (err) {
        if (requestId !== threadRequestId) return;
        if (err.response?.status === 401) {
          dispatch(setUser(null));
          return;
        }
        toast.error(err.response?.status === 404 ? "That thread no longer exists." : "Couldn't open that thread.");
        dispatch(setCurrentChatId(null));
        navigate("/", { replace: true });
      } finally {
        if (requestId === threadRequestId) dispatch(setThreadLoading(false));
      }
    },
    [dispatch, navigate]
  );

  // Clears the screen for a fresh question (route "/").
  const resetThread = useCallback(() => {
    abortActiveStream();
    threadRequestId++;
    dispatch(setCurrentChatId(null));
    dispatch(setMessages([]));
    dispatch(setThreadLoading(false));
  }, [dispatch]);

  const openChat = (chatId) => {
    closeMobileSidebar();
    if (chatId !== store.getState().chat.currentChatId) navigate(`/c/${chatId}`);
  };

  const newThread = () => {
    closeMobileSidebar();
    if (store.getState().chat.currentChatId || store.getState().chat.messages.length) {
      resetThread();
    }
    navigate("/");
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDeleteChat = async (chatId) => {
    try {
      await deleteChat(chatId);
      dispatch(removeChat(chatId));
      if (store.getState().chat.currentChatId === chatId) {
        resetThread();
        navigate("/", { replace: true });
      }
      toast("Thread deleted");
    } catch {
      toast.error("Couldn't delete that thread. Please try again.");
    }
  };

  // ── Stop ──────────────────────────────────────────────────────────────────
  const handleStop = () => {
    const { streamingMessageId } = store.getState().chat;
    abortActiveStream();
    if (streamingMessageId) {
      flushTyper();
      dispatch(updateMessage({ id: streamingMessageId, changes: { status: "stopped" } }));
    }
  };

  // ── Ask ───────────────────────────────────────────────────────────────────
  const handleSend = async (rawText) => {
    const text = rawText.trim();
    const state = store.getState().chat;
    if (!text || state.isStreaming) return;

    const controller = new AbortController();
    activeController = controller;

    const chatIdAtSend = state.currentChatId;
    const stamp = Date.now();
    const userMessageId = `user-${stamp}`;
    const assistantId = `assistant-${stamp}`;

    dispatch(addMessage({ id: userMessageId, role: "user", content: text, status: "done" }));
    dispatch(
      addMessage({ id: assistantId, role: "assistant", content: "", sources: [], status: "pending", queries: [] })
    );
    dispatch(setStreaming(assistantId));

    const isCurrent = () => activeController === controller;
    let finishing = null; // work queued by the "done" event

    clearTyper();
    typerRef.current.id = assistantId;

    try {
      await streamMessage(
        text,
        chatIdAtSend,
        {
          onStart: ({ chat, isNew }) => {
            if (!chat?._id || !isCurrent()) return;
            dispatch(upsertChat({ _id: chat._id, title: chat.title }));
            if (isNew) {
              // Set the id first so the route change doesn't reload the thread.
              dispatch(setCurrentChatId(chat._id));
              navigate(`/c/${chat._id}`, { replace: true });
            }
          },
          onSearching: ({ queries }) => {
            if (!isCurrent()) return;
            dispatch(updateMessage({ id: assistantId, changes: { status: "searching", queries: queries ?? [] } }));
          },
          onSources: ({ sources }) => {
            if (!isCurrent()) return;
            dispatch(updateMessage({ id: assistantId, changes: { sources: sources ?? [], status: "reading" } }));
          },
          onThinking: () => {
            if (!isCurrent()) return;
            dispatch(updateMessage({ id: assistantId, changes: { status: "thinking" } }));
          },
          onChunk: (token) => {
            if (!isCurrent()) return;
            typeText(assistantId, token);
          },
          onDone: ({ chat, aiMessage }) => {
            finishing = (async () => {
            await drainTyper();
            if (!isCurrent()) return;
            if (chat?._id) dispatch(upsertChat({ _id: chat._id, title: chat.title }));
            dispatch(
              updateMessage({
                id: assistantId,
                changes: {
                  status: "done",
                  ...(aiMessage && {
                    content: aiMessage.content,
                    sources: aiMessage.sources || [],
                    serverId: aiMessage._id,
                  }),
                },
              })
            );
            })();
          },
        },
        controller.signal
      );

      await (finishing ?? drainTyper());

      // Stream ended without a "done" event (e.g. connection dropped)
      if (isCurrent()) {
        const message = store.getState().chat.messages.find((m) => m.id === assistantId);
        if (message && message.status !== "done") {
          dispatch(
            updateMessage({
              id: assistantId,
              changes: message.content
                ? { status: "done" }
                : { status: "error", error: "The connection closed before an answer arrived." },
            })
          );
        }
      }
    } catch (error) {
      if (error.name === "AbortError") {
        // user pressed Stop or switched thread
        if (typerRef.current.id === assistantId) clearTyper();
        return;
      }
      if (isCurrent()) clearTyper();

      if (error.status === 401) {
        dispatch(setUser(null));
        return;
      }
      if (isCurrent()) {
        dispatch(
          updateMessage({
            id: assistantId,
            changes: { status: "error", error: error.message || "Something went wrong. Please try again." },
          })
        );
      }
    } finally {
      if (activeController === controller) activeController = null;
      if (store.getState().chat.streamingMessageId === assistantId) dispatch(setStreaming(null));
    }
  };

  // Re-ask a question whose answer failed.
  const handleRetry = (assistantId) => {
    const { messages } = store.getState().chat;
    const index = messages.findIndex((m) => m.id === assistantId);
    const question = messages[index - 1];
    if (!question || question.role !== "user") return;
    dispatch(removeMessages([question.id, assistantId]));
    handleSend(question.content);
  };

  return {
    ...chatState,
    loadChats,
    loadThread,
    resetThread,
    openChat,
    newThread,
    handleDeleteChat,
    handleSend,
    handleStop,
    handleRetry,
    setSidebarCollapsed: (value) => dispatch(setSidebarCollapsed(value)),
    setMobileSidebarOpen: (value) => dispatch(setMobileSidebarOpen(value)),
  };
}

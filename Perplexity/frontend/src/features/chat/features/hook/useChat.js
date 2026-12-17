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

// Client-side reconnects when the request can't reach the server at all.
const MAX_CONNECT_TRIES = 5;
const CONNECT_DELAYS_MS = [1000, 2000, 4000, 6000];
const OFFLINE_WAIT_MS = 60000;

function abortableDelay(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

// Resolves when the browser is back online (true) or after `ms` (false).
function waitForOnline(ms, signal) {
  if (navigator.onLine) return Promise.resolve(true);
  return new Promise((resolve, reject) => {
    const done = (value) => {
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
      resolve(value);
    };
    const onOnline = () => done(true);
    const timer = setTimeout(() => done(false), ms);
    window.addEventListener("online", onOnline);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        window.removeEventListener("online", onOnline);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

// The request never reached the app (offline, DNS, server waking up / restarting).
function isConnectionFailure(error) {
  return error instanceof TypeError || [502, 503, 504].includes(error?.status);
}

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

    let started = false; // the server accepted the question
    const setAnswer = (changes) => dispatch(updateMessage({ id: assistantId, changes }));

    const handlers = {
      onStart: ({ chat, isNew }) => {
        started = true;
        if (!chat?._id || !isCurrent()) return;
        setAnswer({ status: "pending", retry: null });
        dispatch(upsertChat({ _id: chat._id, title: chat.title }));
        if (isNew) {
          // Set the id first so the route change doesn't reload the thread.
          dispatch(setCurrentChatId(chat._id));
          navigate(`/c/${chat._id}`, { replace: true });
        }
      },
      onSearching: ({ queries }) => {
        if (!isCurrent()) return;
        setAnswer({ status: "searching", queries: queries ?? [], retry: null });
      },
      onSources: ({ sources }) => {
        if (!isCurrent()) return;
        setAnswer({ sources: sources ?? [], status: "reading" });
      },
      onThinking: () => {
        if (!isCurrent()) return;
        setAnswer({ status: "thinking" });
      },
      // The server is retrying or switching model: show it, and rewind any
      // text from the failed try.
      onRetrying: ({ attempt, reason, switching, resetTo = 0 }) => {
        if (!isCurrent()) return;
        const typer = typerRef.current;
        const message = store.getState().chat.messages.find((m) => m.id === assistantId);
        const shown = (message?.content ?? "") + typer.pending;
        clearTyper();
        typer.id = assistantId;
        setAnswer({
          content: shown.slice(0, resetTo),
          status: "retrying",
          retry: { attempt, reason, switching },
        });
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
          setAnswer({
            status: "done",
            retry: null,
            ...(aiMessage && {
              content: aiMessage.content,
              sources: aiMessage.sources || [],
              serverId: aiMessage._id,
            }),
          });
        })();
      },
    };

    try {
      // Retry quietly while the server can't be reached; once it has the
      // question, never resend it (that would duplicate the turn).
      for (let tryNumber = 1; ; tryNumber++) {
        try {
          await streamMessage(text, chatIdAtSend, handlers, controller.signal);
          break;
        } catch (error) {
          if (error.name === "AbortError" || started || !isConnectionFailure(error)) throw error;
          if (tryNumber >= MAX_CONNECT_TRIES) {
            throw Object.assign(new Error("Couldn't reach the server. Check your connection and try again."), {
              kind: navigator.onLine ? "network" : "offline",
            });
          }

          if (!navigator.onLine) {
            setAnswer({ status: "offline", retry: null });
            const back = await waitForOnline(OFFLINE_WAIT_MS, controller.signal);
            if (!back) {
              throw Object.assign(new Error("You're offline. Reconnect to the internet and try again."), {
                kind: "offline",
              });
            }
          } else {
            setAnswer({ status: "reconnecting", retry: { attempt: tryNumber + 1, max: MAX_CONNECT_TRIES } });
            await abortableDelay(CONNECT_DELAYS_MS[tryNumber - 1] ?? 6000, controller.signal);
          }
        }
      }

      await (finishing ?? drainTyper());

      // Stream ended without a "done" event (e.g. connection dropped)
      if (isCurrent()) {
        const message = store.getState().chat.messages.find((m) => m.id === assistantId);
        if (message && message.status !== "done") {
          setAnswer(
            message.content
              ? { status: "done", retry: null }
              : {
                  status: "error",
                  kind: "network",
                  error: "The connection closed before an answer arrived. Please try again.",
                }
          );
        }
      }
    } catch (error) {
      if (error.name === "AbortError") {
        // user pressed Stop or switched thread
        if (typerRef.current.id === assistantId) clearTyper();
        return;
      }

      if (error.status === 401) {
        dispatch(setUser(null));
        return;
      }
      if (isCurrent()) {
        // Keep whatever was already shown; explain what went wrong below it.
        flushTyper();
        const lostMidAnswer = started && isConnectionFailure(error);
        setAnswer({
          status: "error",
          retry: null,
          kind: error.kind || (lostMidAnswer ? "network" : "unknown"),
          error: lostMidAnswer
            ? "The connection dropped before the answer finished. Please try again."
            : error.message || "Something went wrong. Please try again.",
        });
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

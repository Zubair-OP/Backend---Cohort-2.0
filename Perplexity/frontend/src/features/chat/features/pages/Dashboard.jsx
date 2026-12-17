import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSelector, useStore } from "react-redux";
import { useParams } from "react-router";
import { ArrowDownIcon, Bars3Icon, PlusIcon } from "@heroicons/react/24/outline";
import { useChat } from "../hook/useChat";
import { useAuth } from "../../../Auth/hooks/useAuth";
import { InitializeSocket } from "../services/chat.socket";
import Sidebar from "../components/Sidebar";
import Composer from "../components/Composer";
import Home from "../components/Home";
import Turn from "../components/Turn";
import { LogoMark } from "../../../../components/Logo";

// Pairs each question with the answer that follows it.
function toTurns(messages) {
  const turns = [];
  for (const message of messages) {
    if (message.role === "user") turns.push({ question: message, answer: null });
    else if (turns.length && !turns[turns.length - 1].answer) turns[turns.length - 1].answer = message;
  }
  // Hide older questions that never got an answer (failed before saving one)
  return turns.filter((turn, i) => turn.answer || i === turns.length - 1);
}

const ThreadSkeleton = () => (
  <div className="mx-auto w-full max-w-thread px-4 pt-12 sm:px-6" aria-label="Loading thread">
    <div className="h-9 w-3/4 rounded-lg bg-raised animate-pulse" />
    <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[74px] rounded-xl bg-panel animate-pulse" />
      ))}
    </div>
    <div className="mt-8 space-y-3">
      {[100, 94, 97, 60].map((w, i) => (
        <div key={i} className="h-4 rounded bg-raised animate-pulse" style={{ width: `${w}%` }} />
      ))}
    </div>
  </div>
);

const Dashboard = () => {
  const { chatId: routeChatId } = useParams();
  const store = useStore();
  const user = useSelector((state) => state.auth.user);
  const chat = useChat();
  const { handleLogout } = useAuth();
  const {
    chats,
    chatsLoaded,
    currentChatId,
    messages,
    threadLoading,
    isStreaming,
    streamingMessageId,
    sidebarCollapsed,
    mobileSidebarOpen,
  } = chat;

  const scrollRef = useRef(null);
  const composerRef = useRef(null);
  const stickToBottomRef = useRef(true);
  const [showJump, setShowJump] = useState(false);

  // Keep callbacks stable so memoized turns don't re-render on every token.
  const chatRef = useRef(chat);
  chatRef.current = chat;
  const onRetry = useCallback((id) => chatRef.current.handleRetry(id), []);

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    InitializeSocket();
    chatRef.current.loadChats();
  }, []);

  // ── Route → thread ────────────────────────────────────────────────────────
  useEffect(() => {
    const { currentChatId: activeId, messages: current } = store.getState().chat;
    if (routeChatId) {
      if (routeChatId !== activeId) chatRef.current.loadThread(routeChatId);
    } else if (activeId || current.length) {
      chatRef.current.resetThread();
    }
  }, [routeChatId, store]);

  // ── Keyboard: Ctrl/⌘+K new thread, "/" focus input ──────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        chatRef.current.newThread();
        requestAnimationFrame(() => composerRef.current?.focus());
      } else if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) {
        e.preventDefault();
        composerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── Title ─────────────────────────────────────────────────────────────────
  const activeTitle = chats.find((c) => c._id === currentChatId)?.title;
  useEffect(() => {
    document.title = activeTitle ? `${activeTitle} · Perplexity` : "Perplexity — AI answer engine with sources";
  }, [activeTitle]);

  // ── Scrolling: follow the answer unless the reader scrolled up ───────────
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distance < 120;
    setShowJump(distance > 400);
  };

  const scrollToBottom = (behavior = "smooth") => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  };

  useLayoutEffect(() => {
    if (stickToBottomRef.current) scrollToBottom("auto");
  }, [messages]);

  const turns = useMemo(() => toTurns(messages), [messages]);
  const showHome = !routeChatId && messages.length === 0;

  const send = (text) => {
    stickToBottomRef.current = true;
    chat.handleSend(text);
    requestAnimationFrame(() => scrollToBottom("smooth"));
  };

  const startNewThread = () => {
    chat.newThread();
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas text-ink">
      <Sidebar
        user={user}
        chats={chats}
        chatsLoaded={chatsLoaded}
        currentChatId={currentChatId}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCollapse={chat.setSidebarCollapsed}
        onCloseMobile={() => chat.setMobileSidebarOpen(false)}
        onOpenChat={chat.openChat}
        onNewThread={startNewThread}
        onDeleteChat={chat.handleDeleteChat}
        onLogout={handleLogout}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 md:hidden">
          <button
            onClick={() => chat.setMobileSidebarOpen(true)}
            className="press grid place-items-center w-9 h-9 rounded-lg text-ink-soft hover:bg-raised"
            aria-label="Open threads"
          >
            <Bars3Icon className="w-5 h-5" />
          </button>
          <p className="min-w-0 flex-1 truncate text-center text-sm text-ink-soft">
            {activeTitle || (
              <span className="inline-flex items-center gap-1.5 text-amber">
                <LogoMark className="w-4 h-4" />
                <span className="font-serif text-lg text-ink">perplexity</span>
              </span>
            )}
          </p>
          <button
            onClick={startNewThread}
            className="press grid place-items-center w-9 h-9 rounded-lg text-ink-soft hover:bg-raised"
            aria-label="New thread"
          >
            <PlusIcon className="w-5 h-5" />
          </button>
        </header>

        {/* Desktop thread title */}
        {!showHome && (
          <header className="hidden h-14 shrink-0 items-center border-b border-line px-6 md:flex">
            <p className="mx-auto w-full max-w-thread truncate text-sm text-ink-muted">
              {activeTitle || (threadLoading ? "" : "New thread")}
            </p>
          </header>
        )}

        <main
          id="main-content"
          ref={scrollRef}
          onScroll={handleScroll}
          className="scroll-area relative flex-1 min-h-0 overflow-y-auto"
        >
          {showHome ? (
            <Home ref={composerRef} user={user} onSend={send} onStop={chat.handleStop} isStreaming={isStreaming} />
          ) : threadLoading ? (
            <ThreadSkeleton />
          ) : (
            <div className="mx-auto w-full max-w-thread space-y-10 px-4 pb-10 pt-10 sm:px-6">
              {turns.map((turn, i) => (
                <Turn
                  key={turn.question.id}
                  question={turn.question}
                  answer={turn.answer}
                  isLast={i === turns.length - 1}
                  isStreaming={turn.answer?.id === streamingMessageId}
                  onRetry={onRetry}
                />
              ))}
            </div>
          )}
        </main>

        {!showHome && (
          <div className="relative shrink-0 px-4 pb-4 pt-2 sm:px-6">
            <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-canvas to-transparent" />
            {showJump && (
              <button
                onClick={() => scrollToBottom()}
                className="press absolute -top-12 left-1/2 -translate-x-1/2 grid place-items-center w-9 h-9 rounded-full border border-line-strong bg-raised text-ink-soft shadow-lg hover:text-ink animate-pop"
                aria-label="Scroll to latest"
              >
                <ArrowDownIcon className="w-4 h-4" />
              </button>
            )}
            <div className="mx-auto max-w-thread">
              <Composer
                ref={composerRef}
                onSend={send}
                onStop={chat.handleStop}
                isStreaming={isStreaming}
                placeholder={isStreaming ? "Answering…" : "Ask a follow-up"}
              />
              <p className="mt-2 text-center text-[11px] text-ink-faint">
                AI answers can be wrong. Check the sources for anything important.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

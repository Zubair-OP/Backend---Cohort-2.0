import { useEffect, useMemo, useRef, useState } from "react";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  ArrowRightStartOnRectangleIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  XMarkIcon,
  CheckIcon,
  ChevronUpDownIcon,
} from "@heroicons/react/24/outline";
import Logo, { LogoMark } from "../../../../components/Logo";
import { NEW_THREAD_SHORTCUT } from "../../../../lib/format";

function groupChats(chats) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const day = 86400000;
  const buckets = [
    ["Today", startOfToday.getTime()],
    ["Yesterday", startOfToday.getTime() - day],
    ["Previous 7 days", startOfToday.getTime() - 7 * day],
    ["Previous 30 days", startOfToday.getTime() - 30 * day],
    ["Older", -Infinity],
  ];

  const groups = new Map();
  for (const chat of chats) {
    const time = new Date(chat.updatedAt || chat.createdAt || Date.now()).getTime();
    const [label] = buckets.find(([, from]) => time >= from);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(chat);
  }
  return [...groups.entries()];
}

const ChatRow = ({ chat, active, onOpen, onDelete }) => {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 6000);
    return () => clearTimeout(timer);
  }, [confirming]);

  const confirmDelete = async () => {
    setDeleting(true);
    await onDelete(chat._id);
    setDeleting(false);
    setConfirming(false);
  };

  return (
    <li className="group relative">
      <button
        onClick={() => onOpen(chat._id)}
        className={`press flex w-full items-center rounded-lg py-2 pl-3 pr-9 text-left text-[13.5px] leading-5 ${
          active ? "bg-hover text-ink" : "text-ink-soft hover:bg-raised hover:text-ink"
        }`}
        aria-current={active ? "page" : undefined}
        title={chat.title}
      >
        {active && <span className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-amber" aria-hidden="true" />}
        <span className="truncate">{chat.title || "New thread"}</span>
      </button>

      {confirming ? (
        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded-md bg-hover pl-2 animate-pop">
          <span className="text-[11.5px] text-ink-muted mr-0.5">Delete?</span>
          <button
            onClick={confirmDelete}
            disabled={deleting}
            className="press grid place-items-center w-6 h-6 rounded-md text-danger hover:bg-danger-wash"
            aria-label={`Confirm delete ${chat.title}`}
          >
            {deleting ? (
              <span className="w-3 h-3 rounded-full border-2 border-danger/30 border-t-danger animate-spin" />
            ) : (
              <CheckIcon className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            onClick={() => setConfirming(false)}
            className="press grid place-items-center w-6 h-6 rounded-md text-ink-muted hover:text-ink hover:bg-line"
            aria-label="Cancel delete"
          >
            <XMarkIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          className="press absolute right-1.5 top-1/2 -translate-y-1/2 grid place-items-center w-6 h-6 rounded-md text-ink-muted opacity-0 hover:text-danger hover:bg-danger-wash focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-60"
          aria-label={`Delete ${chat.title}`}
        >
          <TrashIcon className="w-3.5 h-3.5" />
        </button>
      )}
    </li>
  );
};

const UserMenu = ({ user, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-line-strong bg-raised p-1 shadow-[0_16px_48px_rgba(0,0,0,0.5)] animate-pop">
          <div className="px-3 py-2.5">
            <p className="truncate text-[13px] text-ink">{user?.username}</p>
            <p className="truncate text-xs text-ink-muted">{user?.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <button
            onClick={onLogout}
            className="press flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-ink-soft hover:bg-hover hover:text-ink"
          >
            <ArrowRightStartOnRectangleIcon className="w-4 h-4" />
            Sign out
          </button>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="press flex w-full items-center gap-3 rounded-xl px-2 py-2 hover:bg-raised"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="grid place-items-center w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-amber/30 to-amber/5 border border-amber-line text-[13px] font-medium text-amber">
          {user?.username?.[0]?.toUpperCase() ?? "U"}
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[13px] text-ink">{user?.username}</span>
          <span className="block truncate text-[11.5px] text-ink-muted">{user?.email}</span>
        </span>
        <ChevronUpDownIcon className="w-4 h-4 text-ink-muted" />
      </button>
    </div>
  );
};

const RailButton = ({ label, onClick, children }) => (
  <button
    onClick={onClick}
    className="press grid place-items-center w-10 h-10 rounded-xl text-ink-soft hover:bg-raised hover:text-ink"
    aria-label={label}
    title={label}
  >
    {children}
  </button>
);

const Sidebar = ({
  user,
  chats,
  chatsLoaded,
  currentChatId,
  collapsed,
  mobileOpen,
  onCollapse,
  onCloseMobile,
  onOpenChat,
  onNewThread,
  onDeleteChat,
  onLogout,
}) => {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? chats.filter((c) => (c.title || "").toLowerCase().includes(q)) : chats;
    return groupChats(filtered);
  }, [chats, query]);

  // Collapsed desktop rail
  if (collapsed) {
    return (
      <aside className="hidden md:flex w-[64px] shrink-0 flex-col items-center gap-2 border-r border-line bg-panel py-3">
        <span className="grid place-items-center w-10 h-10 text-amber mb-2">
          <LogoMark className="w-5 h-5" />
        </span>
        <RailButton label={`New thread (${NEW_THREAD_SHORTCUT})`} onClick={onNewThread}>
          <PlusIcon className="w-5 h-5" />
        </RailButton>
        <RailButton label="Expand sidebar" onClick={() => onCollapse(false)}>
          <ChevronDoubleRightIcon className="w-[18px] h-[18px]" />
        </RailButton>
        <div className="mt-auto">
          <span className="grid place-items-center w-8 h-8 rounded-full bg-gradient-to-br from-amber/30 to-amber/5 border border-amber-line text-[13px] font-medium text-amber">
            {user?.username?.[0]?.toUpperCase() ?? "U"}
          </span>
        </div>
      </aside>
    );
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px] md:hidden transition-opacity duration-300 ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[284px] max-w-[85vw] flex-col border-r border-line bg-panel transition-transform duration-300 ease-out-expo md:static md:z-auto md:w-[272px] md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Threads"
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <Logo />
          <button
            onClick={() => onCollapse(true)}
            className="press hidden md:grid place-items-center w-8 h-8 rounded-lg text-ink-muted hover:bg-raised hover:text-ink"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <ChevronDoubleLeftIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onCloseMobile}
            className="press grid md:hidden place-items-center w-8 h-8 rounded-lg text-ink-muted hover:bg-raised hover:text-ink"
            aria-label="Close sidebar"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 space-y-2">
          <button
            onClick={onNewThread}
            className="press group flex w-full h-10 items-center gap-2.5 rounded-xl border border-line-strong bg-raised px-3 text-[13.5px] text-ink hover:border-amber-line hover:bg-hover"
          >
            <PlusIcon className="w-4 h-4 text-amber" />
            New thread
            <kbd className="ml-auto hidden md:inline rounded-md border border-line px-1.5 py-0.5 font-sans text-[10.5px] text-ink-muted">
              {NEW_THREAD_SHORTCUT}
            </kbd>
          </button>

          <label className="flex h-9 items-center gap-2 rounded-xl px-3 text-ink-muted focus-within:bg-raised focus-within:text-ink-soft transition-colors">
            <MagnifyingGlassIcon className="w-4 h-4 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search threads"
              className="w-full bg-transparent text-[13px] text-ink placeholder:text-ink-muted outline-none"
              aria-label="Search threads"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search" className="text-ink-muted hover:text-ink">
                <XMarkIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </label>
        </div>

        <nav className="scroll-area mt-3 flex-1 min-h-0 overflow-y-auto px-3 pb-4">
          {!chatsLoaded ? (
            <div className="space-y-2 px-1 pt-2" aria-label="Loading threads">
              {[70, 55, 80, 45, 62].map((w, i) => (
                <div key={i} className="h-4 rounded-md bg-raised animate-pulse" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <p className="px-3 pt-6 text-center text-[13px] leading-relaxed text-ink-muted">
              {query ? "No threads match that search." : "Your threads will show up here after your first question."}
            </p>
          ) : (
            groups.map(([label, items]) => (
              <section key={label} className="mb-4">
                <h3 className="px-3 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">
                  {label}
                </h3>
                <ul className="space-y-0.5">
                  {items.map((chat) => (
                    <ChatRow
                      key={chat._id}
                      chat={chat}
                      active={chat._id === currentChatId}
                      onOpen={onOpenChat}
                      onDelete={onDeleteChat}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </nav>

        <div className="border-t border-line p-2">
          <UserMenu user={user} onLogout={onLogout} />
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

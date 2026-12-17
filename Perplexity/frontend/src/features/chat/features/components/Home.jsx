import { forwardRef } from "react";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import Composer from "./Composer";

const SUGGESTIONS = [
  { tag: "Science", text: "Why is the sky blue, explained simply?" },
  { tag: "Compare", text: "Express vs NestJS for a new backend in 2026" },
  { tag: "Today", text: "What are the biggest tech news stories this week?" },
  { tag: "Learn", text: "Make me a 2-week plan to learn SQL basics" },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const Home = forwardRef(function Home({ user, onSend, onStop, isStreaming }, composerRef) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 pb-16 pt-10 sm:px-6">
      <div className="w-full max-w-thread">
        <p className="mb-3 text-center text-sm text-ink-muted animate-rise">
          {greeting()}, <span className="text-ink-soft">{user?.username}</span>
        </p>
        <h1
          className="text-center font-serif text-[2.6rem] leading-[1.05] tracking-[-0.01em] text-ink sm:text-[3.4rem] animate-rise text-balance"
          style={{ animationDelay: "60ms" }}
        >
          Ask anything. <em className="text-amber">Check everything.</em>
        </h1>

        <div className="mt-9 animate-rise" style={{ animationDelay: "140ms" }}>
          <Composer
            ref={composerRef}
            variant="hero"
            placeholder="What do you want to know?"
            onSend={onSend}
            onStop={onStop}
            isStreaming={isStreaming}
            autoFocus
          />
        </div>

        <ul className="mt-6 grid gap-2 sm:grid-cols-2 animate-rise" style={{ animationDelay: "220ms" }}>
          {SUGGESTIONS.map((s) => (
            <li key={s.text}>
              <button
                onClick={() => onSend(s.text)}
                disabled={isStreaming}
                className="press group flex w-full items-center gap-3 rounded-xl border border-line px-3.5 py-3 text-left hover:border-line-strong hover:bg-panel disabled:opacity-50"
              >
                <span className="w-[62px] shrink-0 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-faint group-hover:text-amber transition-colors">
                  {s.tag}
                </span>
                <span className="flex-1 text-[13.5px] leading-snug text-ink-soft group-hover:text-ink">{s.text}</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0 text-ink-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink-soft" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});

export default Home;

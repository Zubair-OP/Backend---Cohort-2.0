import { memo } from "react";
import {
  ArrowPathIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  SignalSlashIcon,
  BoltSlashIcon,
} from "@heroicons/react/24/outline";
import { LogoMark } from "../../../../components/Logo";
import Markdown, { CopyButton } from "./Markdown";
import Sources from "./Sources";

const SectionLabel = ({ icon, children, live = false }) => (
  <h3 className="mb-3 flex items-center gap-2 text-[13px] font-medium text-ink-soft">
    <span className={`grid place-items-center w-5 h-5 ${live ? "text-amber" : "text-ink-muted"}`}>{icon}</span>
    {children}
  </h3>
);

function progressText({ status, queries, retry }) {
  switch (status) {
    case "searching":
      return queries?.length ? `Searching the web for “${queries[0]}”` : "Searching the web";
    case "reading":
      return "Reading sources";
    case "thinking":
      return "Thinking it through";
    case "retrying":
      if (retry?.switching) return "Switching to a backup AI model";
      if (retry?.reason === "network") return "Connection to the AI hiccuped, retrying";
      return "The AI is busy right now, retrying";
    case "reconnecting":
      return `Can't reach the server, reconnecting (${retry?.attempt ?? 2} of ${retry?.max ?? 5})`;
    case "offline":
      return "You're offline. Waiting for your connection to come back";
    default:
      return "Working on it";
  }
}

const ProgressLine = ({ answer }) => {
  const warning = ["retrying", "reconnecting", "offline"].includes(answer.status);
  const color = warning ? "bg-[#e3a857]" : "bg-amber";

  return (
    <div className="flex items-center gap-2.5 py-1 text-[14px]" role="status" aria-live="polite">
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full rounded-full ${color} opacity-60 animate-ping`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
      </span>
      <span className="shimmer-text">{progressText(answer)}</span>
      {answer.status === "offline" && <SignalSlashIcon className="w-4 h-4 text-ink-muted" />}
    </div>
  );
};

const ERROR_LOOK = {
  quota: { icon: ClockIcon, title: "AI limit reached for now" },
  rate: { icon: ClockIcon, title: "Slow down a little" },
  overloaded: { icon: BoltSlashIcon, title: "The AI is overloaded" },
  network: { icon: SignalSlashIcon, title: "Connection problem" },
  offline: { icon: SignalSlashIcon, title: "You're offline" },
  config: { icon: ExclamationTriangleIcon, title: "The AI service isn't available" },
  unknown: { icon: ExclamationTriangleIcon, title: "Something went wrong" },
};

const ErrorCard = ({ answer, onRetry }) => {
  const look = ERROR_LOOK[answer.kind] ?? ERROR_LOOK.unknown;
  const Icon = look.icon;

  return (
    <div className="mt-4 flex flex-col gap-3 rounded-xl border border-line-strong bg-panel p-4 sm:flex-row sm:items-center animate-pop">
      <span className="grid place-items-center w-9 h-9 shrink-0 rounded-lg bg-danger-wash text-danger">
        <Icon className="w-[18px] h-[18px]" />
      </span>
      <div className="flex-1">
        <p className="text-sm font-medium text-ink">{look.title}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{answer.error}</p>
      </div>
      <button
        onClick={() => onRetry(answer.id)}
        className="press inline-flex items-center gap-1.5 self-start rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-[13px] text-ink hover:bg-hover sm:self-center"
      >
        <ArrowPathIcon className="w-3.5 h-3.5" />
        Try again
      </button>
    </div>
  );
};

const Turn = memo(function Turn({ question, answer, isLast, isStreaming, onRetry }) {
  const status = answer?.status ?? "pending";
  const waiting = ["retrying", "reconnecting", "offline"].includes(status);
  const working = waiting || (["pending", "searching", "reading", "thinking"].includes(status) && !answer?.content);
  const sources = answer?.sources ?? [];

  return (
    <article className={`animate-rise ${isLast ? "" : "border-b border-line pb-10"}`}>
      <h2 className="font-serif text-[1.9rem] leading-[1.15] tracking-[-0.005em] text-ink sm:text-[2.15rem] break-words">
        {question.content}
      </h2>

      {answer && (
        <div className="mt-7 space-y-7">
          {(sources.length > 0 || status === "searching") && (
            <section>
              <SectionLabel icon={<GlobeAltIcon className="w-[18px] h-[18px]" />} live={status === "searching"}>
                Sources
                {sources.length > 0 && <span className="text-ink-faint">· {sources.length}</span>}
              </SectionLabel>
              {sources.length > 0 ? (
                <Sources sources={sources} />
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-[74px] rounded-xl border border-line bg-panel animate-pulse" style={{ animationDelay: `${i * 120}ms` }} />
                  ))}
                </div>
              )}
            </section>
          )}

          <section>
            <SectionLabel icon={<LogoMark className={`w-4 h-4 ${isStreaming ? "animate-[spin_2.4s_linear_infinite]" : ""}`} />} live={isStreaming}>
              Answer
            </SectionLabel>

            {working ? (
              <ProgressLine answer={answer} />
            ) : (
              answer.content && <Markdown content={answer.content} sources={sources} streaming={isStreaming} />
            )}

            {status === "error" && <ErrorCard answer={answer} onRetry={onRetry} />}

            {status === "stopped" && (
              <p className="mt-3 text-xs text-ink-muted">{answer.content ? "Stopped early." : "Stopped before an answer was written."}</p>
            )}

            {!isStreaming && answer.content && status !== "error" && (
              <div className="mt-5 flex items-center gap-1 -ml-2">
                <CopyButton text={answer.content} label="Copy answer" />
              </div>
            )}
          </section>
        </div>
      )}
    </article>
  );
});

export default Turn;

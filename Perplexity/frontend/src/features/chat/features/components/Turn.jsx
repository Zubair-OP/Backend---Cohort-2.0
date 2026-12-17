import { memo } from "react";
import { ArrowPathIcon, ExclamationTriangleIcon, GlobeAltIcon } from "@heroicons/react/24/outline";
import { LogoMark } from "../../../../components/Logo";
import Markdown, { CopyButton } from "./Markdown";
import Sources from "./Sources";

const SectionLabel = ({ icon, children, live = false }) => (
  <h3 className="mb-3 flex items-center gap-2 text-[13px] font-medium text-ink-soft">
    <span className={`grid place-items-center w-5 h-5 ${live ? "text-amber" : "text-ink-muted"}`}>{icon}</span>
    {children}
  </h3>
);

const ProgressLine = ({ status, queries }) => {
  const text =
    status === "searching"
      ? queries?.length
        ? `Searching the web for “${queries[0]}”`
        : "Searching the web"
      : status === "reading"
        ? "Reading sources"
        : status === "thinking"
          ? "Thinking it through"
          : "Working on it";

  return (
    <div className="flex items-center gap-2.5 py-1 text-[14px]" role="status">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-amber opacity-60 animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber" />
      </span>
      <span className="shimmer-text">{text}</span>
    </div>
  );
};

const Turn = memo(function Turn({ question, answer, isLast, isStreaming, onRetry }) {
  const status = answer?.status ?? "pending";
  const working = ["pending", "searching", "reading", "thinking"].includes(status) && !answer?.content;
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

            {status === "error" ? (
              <div className="flex flex-col gap-3 rounded-xl border border-danger/20 bg-danger-wash p-4 sm:flex-row sm:items-center">
                <ExclamationTriangleIcon className="w-5 h-5 shrink-0 text-danger" />
                <p className="flex-1 text-sm text-ink-soft">{answer.error}</p>
                <button
                  onClick={() => onRetry(answer.id)}
                  className="press inline-flex items-center gap-1.5 self-start rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-[13px] text-ink hover:bg-hover"
                >
                  <ArrowPathIcon className="w-3.5 h-3.5" />
                  Try again
                </button>
              </div>
            ) : working ? (
              <ProgressLine status={status} queries={answer.queries} />
            ) : (
              <Markdown content={answer.content} sources={sources} streaming={isStreaming} />
            )}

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

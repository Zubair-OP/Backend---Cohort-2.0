import { useState } from "react";
import { getDomain } from "../../../../lib/format";

const Favicon = ({ domain }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="grid place-items-center w-4 h-4 rounded-[4px] bg-hover text-[9px] font-medium uppercase text-ink-soft">
        {domain[0]}
      </span>
    );
  }

  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`}
      alt=""
      width={16}
      height={16}
      loading="lazy"
      className="w-4 h-4 rounded-[4px] bg-hover"
      onError={() => setFailed(true)}
    />
  );
};

const SourceCard = ({ source, index }) => {
  const domain = getDomain(source.url);
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="press group flex w-[200px] shrink-0 flex-col justify-between gap-3 rounded-xl border border-line bg-panel p-3 hover:border-line-strong hover:bg-raised sm:w-auto animate-rise"
      style={{ animationDelay: `${index * 50}ms` }}
      title={source.title}
    >
      <p className="line-clamp-2 text-[12.5px] leading-[1.45] text-ink-soft group-hover:text-ink">{source.title || domain}</p>
      <div className="flex items-center gap-2 text-[11.5px] text-ink-muted">
        <Favicon domain={domain} />
        <span className="truncate">{domain}</span>
        <span className="ml-auto font-mono text-[10.5px] text-ink-faint">{index + 1}</span>
      </div>
    </a>
  );
};

const Sources = ({ sources }) => {
  const [expanded, setExpanded] = useState(false);
  if (!sources?.length) return null;

  const visible = expanded ? sources : sources.slice(0, 3);
  const hidden = sources.length - visible.length;

  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
      {visible.map((source, i) => (
        <SourceCard key={source.url} source={source} index={i} />
      ))}
      {hidden > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="press flex w-[120px] shrink-0 flex-col justify-between gap-3 rounded-xl border border-line bg-panel p-3 text-left hover:border-line-strong hover:bg-raised sm:w-auto"
        >
          <div className="flex -space-x-1">
            {sources.slice(3, 6).map((s) => (
              <span key={s.url} className="rounded-[5px] ring-2 ring-panel">
                <Favicon domain={getDomain(s.url)} />
              </span>
            ))}
          </div>
          <span className="text-[12px] text-ink-muted">View {hidden} more</span>
        </button>
      )}
    </div>
  );
};

export default Sources;

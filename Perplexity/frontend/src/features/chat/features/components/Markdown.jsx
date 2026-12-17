import { memo, useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import hljs from "highlight.js/lib/common";
import { CheckIcon, Square2StackIcon } from "@heroicons/react/24/outline";
import { getDomain } from "../../../../lib/format";

export const CopyButton = ({ text, label = "Copy", className = "" }) => {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked (insecure context); ignore silently
    }
  }, [text]);

  return (
    <button
      onClick={copy}
      className={`press inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-ink-muted hover:bg-hover hover:text-ink ${className}`}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <CheckIcon className="w-3.5 h-3.5 text-amber" /> : <Square2StackIcon className="w-3.5 h-3.5" />}
      <span className={copied ? "text-amber" : ""}>{copied ? "Copied" : label}</span>
    </button>
  );
};

const CodeBlock = ({ language, code }) => {
  let html = null;
  try {
    html =
      language && hljs.getLanguage(language)
        ? hljs.highlight(code, { language, ignoreIllegals: true }).value
        : null;
  } catch {
    html = null;
  }

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-line bg-[#0f0f0e]">
      <div className="flex items-center justify-between border-b border-line bg-panel px-3 py-1.5">
        <span className="font-mono text-[11.5px] text-ink-muted">{language || "text"}</span>
        <CopyButton text={code} />
      </div>
      <pre className="scroll-area overflow-x-auto p-4 font-mono text-[13px] leading-[1.65]">
        {html ? <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
      </pre>
    </div>
  );
};

// Turns [1] / [1, 2] markers into links to the matching source, outside code.
function linkCitations(content, sources) {
  if (!sources?.length) return content;

  return content
    .split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part.replace(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\](?!\()/g, (match, list) => {
            const links = list
              .split(",")
              .map((n) => Number(n.trim()))
              .filter((n) => n >= 1 && n <= sources.length)
              .map((n) => `[${n}](#cite-${n})`);
            return links.length ? links.join("") : match;
          })
    )
    .join("");
}

const Markdown = memo(function Markdown({ content, sources, streaming }) {
  const components = {
    pre({ children }) {
      const child = Array.isArray(children) ? children[0] : children;
      const className = child?.props?.className || "";
      const language = /language-([\w+#-]+)/.exec(className)?.[1];
      const code = String(child?.props?.children ?? "").replace(/\n$/, "");
      return <CodeBlock language={language} code={code} />;
    },
    // eslint-disable-next-line no-unused-vars
    a({ href = "", children, node, ...rest }) {
      if (href.startsWith("#cite-")) {
        const index = Number(href.slice(6));
        const source = sources?.[index - 1];
        if (!source) return null;
        return (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="cite mx-[2px] inline-grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-amber-wash px-1 align-[2px] font-sans text-[10.5px] font-medium leading-none text-amber no-underline transition-colors hover:bg-amber hover:text-[#1a1206]"
            title={`${source.title} · ${getDomain(source.url)}`}
          >
            {index}
          </a>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
          {children}
        </a>
      );
    },
    table({ children }) {
      return (
        <div className="table-wrap scroll-area">
          <table>{children}</table>
        </div>
      );
    },
  };

  return (
    <div className={`answer ${streaming ? "is-streaming" : ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {linkCitations(content, sources)}
      </ReactMarkdown>
    </div>
  );
});

export default Markdown;

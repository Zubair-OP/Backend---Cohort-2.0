/* Small pieces of the real product UI, drawn as live HTML for the marketing pages. */

import { Check, Sparkle } from "@/components/site/icons";

export function AtsScoreCard({ score = 92, className = "" }: { score?: number; className?: string }) {
  const r = 34;
  const len = 2 * Math.PI * r;
  const rows = [
    { label: "Standard section names", ok: true },
    { label: "Text-based PDF", ok: true },
    { label: "Keywords from the job post", ok: score > 80 },
  ];
  return (
    <div className={`rounded-2xl border border-line bg-surface p-5 shadow-2xl shadow-black/30 ${className}`}>
      <div className="flex items-center gap-4">
        <svg className="h-20 w-20 shrink-0 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="8" fill="none" />
          <circle
            className="ring-fill"
            cx="40"
            cy="40"
            r={r}
            stroke="var(--p-accent)"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={len}
            strokeDashoffset={len * (1 - score / 100)}
            style={{ ["--ring-len" as string]: `${len}` }}
          />
        </svg>
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">ATS check</p>
          <p className="text-3xl font-medium tracking-tight">
            {score}
            <span className="text-base text-muted">/100</span>
          </p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2 text-sm">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-2">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full ${
                row.ok ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"
              }`}
            >
              <Check className="h-3 w-3" />
            </span>
            <span className={row.ok ? "text-ink" : "text-muted"}>{row.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RewriteCard({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface p-5 shadow-2xl shadow-black/30 ${className}`}>
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">You wrote</p>
      <p className="mt-2 text-sm text-muted line-through decoration-white/30">I answered about 40 support tickets a day and got our reply time down from 9 hours to 3.</p>
      <p className="mt-4 flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.08em] text-accent">
        <Sparkle className="h-3 w-3" /> Gemini rewrite
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink">
        • Resolved 40 customer tickets daily and cut first-reply time from 9 to 3 hours.
      </p>
      <div className="mt-4 flex gap-2">
        <span className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-ink">Keep</span>
        <span className="rounded-lg border border-line-strong px-3 py-1.5 text-xs">Try again</span>
      </div>
    </div>
  );
}

export function SkillsCard({ className = "" }: { className?: string }) {
  const skills = ["React", "TypeScript", "Node.js", "REST APIs"];
  const added = ["CI/CD", "Unit testing"];
  return (
    <div className={`rounded-2xl border border-line bg-surface p-5 shadow-2xl shadow-black/30 ${className}`}>
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">Skills</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {skills.map((s) => (
          <span key={s} className="rounded-full border border-line-strong px-3 py-1 text-xs">
            {s}
          </span>
        ))}
        {added.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-3 py-1 text-xs text-accent">
            <Sparkle className="h-2.5 w-2.5" /> {s}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">2 keywords added for “Frontend Engineer”</p>
    </div>
  );
}

export function StepFormCard({ className = "" }: { className?: string }) {
  const steps = ["Personal", "Education", "Experience", "Projects", "Skills", "Review"];
  return (
    <div className={`rounded-2xl border border-line bg-surface p-6 ${className}`}>
      <div className="flex items-center gap-1.5">
        {steps.map((s, i) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${i < 3 ? "bg-accent" : "bg-surface-2"}`} />
        ))}
      </div>
      <p className="mt-5 font-mono text-xs uppercase tracking-[0.08em] text-muted">Step 3 of 6 · Experience</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1 text-xs text-muted">Position</p>
          <p className="rounded-lg border border-line-strong bg-bg px-3 py-2 text-sm">Support Lead</p>
        </div>
        <div>
          <p className="mb-1 text-xs text-muted">Company</p>
          <p className="rounded-lg border border-line-strong bg-bg px-3 py-2 text-sm">Halden Freight</p>
        </div>
      </div>
      <p className="mb-1 mt-3 text-xs text-muted">What did you do?</p>
      <p className="rounded-lg border border-accent bg-bg px-3 py-2 text-sm leading-relaxed shadow-[0_0_0_3px_rgba(198,241,157,0.15)]">
        I answered about 40 support tickets a day and got our reply time down from 9 hours to 3.
        <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-accent" />
      </p>
      <div className="mt-5 flex justify-end">
        <span className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink">Continue</span>
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { getATSScoreApi, optimizeResumeApi } from "@/apis/ai.api";
import { ArrowRight, Check, Sparkle } from "@/components/site/icons";
import { TEMPLATES } from "@/lib/site";

/** Why an AI request was refused: no account, or the month's credits are used up. */
type AiBlock = { kind: "login" } | { kind: "limit"; message: string } | null;
type AiUsage = { plan: string; used: number; limit: number | null };

const aiBlockFrom = (err: unknown): AiBlock => {
  const res = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
  if (res?.status === 401) return { kind: "login" };
  if (res?.status === 402) return { kind: "limit", message: res.data?.message || "You've used this month's AI requests." };
  return null;
};

/* ── Types (inline, no mongoose dependency) ── */
interface IPersonalInfo {
  fullname: string;
  email: string;
  mobile: string;
  location: string;
  github: string;
  linkedIn: string;
  portfolio: string;
}
interface IWorkExperience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
}
interface IProject {
  title: string;
  description: string;
  githubUrl: string;
  liveUrl: string;
  techStack: string[];
}
interface IEducation {
  institute: string;
  degree: string;
  startDate: string;
  endDate: string;
}
export interface IResumeData {
  title: string;
  summary: string;
  personalInfo: IPersonalInfo;
  workExperience: IWorkExperience[];
  projects: IProject[];
  skills: string[];
  education: IEducation[];
  certifications: string[];
}

type AtsResult = {
  atsScore?: number;
  summary?: string;
  strengths?: string[];
  improvements?: string[];
  recommendations?: string[];
};

const STEPS = [
  { id: 1, label: "Personal info", icon: "person" },
  { id: 2, label: "Education", icon: "school" },
  { id: 3, label: "Experience", icon: "work" },
  { id: 4, label: "Projects", icon: "code" },
  { id: 5, label: "Skills", icon: "psychology" },
  { id: 6, label: "Review and download", icon: "download" },
];

const EMPTY_RESUME: IResumeData = {
  title: "My Resume",
  summary: "",
  personalInfo: { fullname: "", email: "", mobile: "", location: "", github: "", linkedIn: "", portfolio: "" },
  workExperience: [],
  projects: [],
  skills: [],
  education: [],
  certifications: [],
};

const STORAGE_KEY = "scriber:builder:v1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ── Small form pieces ── */
function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  error,
  autoComplete,
  textarea,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  error?: string;
  autoComplete?: string;
  textarea?: boolean;
  rows?: number;
  hint?: string;
}) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="text-accent"> *</span>}
      </label>
      {textarea ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className="field resize-y leading-relaxed"
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className="field"
        />
      )}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function TagInput({
  label,
  tags,
  onAdd,
  onRemove,
  placeholder,
  accent,
}: {
  label: string;
  tags: string[];
  onAdd: (v: string) => void;
  onRemove: (i: number) => void;
  placeholder: string;
  accent?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()));
    parts.forEach(onAdd);
    setDraft("");
  };
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {tags.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {tags.map((t, i) => (
            <li
              key={`${t}-${i}`}
              className={`inline-flex items-center gap-1 rounded-full py-1 pl-3 pr-1 text-sm ${
                accent ? "bg-accent/15 text-accent" : "border border-line-strong"
              }`}
            >
              {t}
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10"
                aria-label={`Remove ${t}`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          className="field"
          placeholder={placeholder}
        />
        <button type="button" onClick={add} disabled={!draft.trim()} className="btn btn--ghost shrink-0">
          Add
        </button>
      </div>
      <p className="mt-1.5 text-xs text-muted">Press Enter or separate several with commas.</p>
    </div>
  );
}

function EntryCard({ title, onRemove, children }: { title: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="enter rounded-2xl border border-line bg-bg/60 p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">{title}</p>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-sm text-muted hover:text-danger"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            delete
          </span>
          Remove
        </button>
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

function EmptyState({ icon, text, action, onAction }: { icon: string; text: string; action: string; onAction: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      <span className="material-symbols-outlined text-[40px] text-muted" aria-hidden="true">
        {icon}
      </span>
      <p className="mt-3 text-muted">{text}</p>
      <button type="button" onClick={onAction} className="btn btn--ghost mt-5">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          add
        </span>
        {action}
      </button>
    </div>
  );
}

function StepHeading({ title, lead, action, onAction }: { title: string; lead: string; action?: string; onAction?: () => void }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
        <p className="mt-1.5 text-[0.9375rem] text-muted">{lead}</p>
      </div>
      {action && onAction && (
        <button type="button" onClick={onAction} className="btn btn--ghost shrink-0">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          {action}
        </button>
      )}
    </div>
  );
}

/* resume → plain text, for the ATS check */
function resumeToText(r: IResumeData) {
  const p = r.personalInfo;
  return [
    p.fullname,
    [p.email, p.mobile, p.location, p.linkedIn, p.github, p.portfolio].filter(Boolean).join(" | "),
    r.summary && `SUMMARY\n${r.summary}`,
    r.workExperience.length &&
      `EXPERIENCE\n${r.workExperience.map((w) => `${w.position} at ${w.company} (${w.startDate} - ${w.endDate})\n${w.description}`).join("\n\n")}`,
    r.projects.length &&
      `PROJECTS\n${r.projects.map((pr) => `${pr.title} [${pr.techStack.join(", ")}]\n${pr.description}`).join("\n\n")}`,
    r.education.length && `EDUCATION\n${r.education.map((e) => `${e.degree}, ${e.institute} (${e.startDate} - ${e.endDate})`).join("\n")}`,
    r.skills.length && `SKILLS\n${r.skills.join(", ")}`,
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 15000);
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Builder
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export function Builder() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromUrl = searchParams.get("template");
  const templateId = TEMPLATES.some((t) => t.id === fromUrl) ? (fromUrl as string) : "formal";
  const tmpl = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];

  const [step, setStep] = useState(1);
  const [resume, setResume] = useState<IResumeData>(EMPTY_RESUME);
  const [restored, setRestored] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const formTop = useRef<HTMLDivElement | null>(null);

  // generation
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationPhase, setGenerationPhase] = useState<"idle" | "optimizing" | "rendering" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [aiFellBack, setAiFellBack] = useState(false);
  const [aiBlock, setAiBlock] = useState<AiBlock>(null);
  const [usage, setUsage] = useState<AiUsage | null>(null);

  // ATS check
  const [ats, setAts] = useState<AtsResult | null>(null);
  const [atsState, setAtsState] = useState<"idle" | "loading" | "login" | "limit" | "error">("idle");
  const [atsLimitMsg, setAtsLimitMsg] = useState("");

  /* this month's AI credits, for a signed-in user */
  const refreshUsage = useCallback(async () => {
    try {
      const res = await fetch("/api/billing/me");
      if (!res.ok) return setUsage(null);
      const json = await res.json();
      setUsage(json?.data?.ai ?? null);
    } catch {
      setUsage(null);
    }
  }, []);

  /* ── restore and autosave in this browser (localStorage is an external system) ── */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { resume?: IResumeData; step?: number };
        if (saved.resume) setResume({ ...EMPTY_RESUME, ...saved.resume, personalInfo: { ...EMPTY_RESUME.personalInfo, ...saved.resume.personalInfo } });
        if (saved.step && saved.step >= 1 && saved.step <= 6) setStep(saved.step);
      }
    } catch {
      /* ignore a broken draft */
    }
    setRestored(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ resume, step }));
        setSavedAt(Date.now());
      } catch {
        /* storage full or blocked */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [resume, step, restored]);

  /* ── helpers ── */
  const updatePersonal = (key: keyof IPersonalInfo, value: string) =>
    setResume((prev) => ({ ...prev, personalInfo: { ...prev.personalInfo, [key]: value } }));

  function updateItem<K extends "education" | "workExperience" | "projects">(list: K, i: number, patch: Partial<IResumeData[K][number]>) {
    setResume((prev) => {
      const next = [...prev[list]] as IResumeData[K];
      next[i] = { ...next[i], ...patch } as IResumeData[K][number];
      return { ...prev, [list]: next };
    });
  }
  function removeItem(list: "education" | "workExperience" | "projects", i: number) {
    setResume((prev) => ({ ...prev, [list]: (prev[list] as unknown[]).filter((_, idx) => idx !== i) }));
  }
  const addEducation = () =>
    setResume((p) => ({ ...p, education: [...p.education, { institute: "", degree: "", startDate: "", endDate: "" }] }));
  const addExperience = () =>
    setResume((p) => ({ ...p, workExperience: [...p.workExperience, { company: "", position: "", startDate: "", endDate: "", description: "" }] }));
  const addProject = () =>
    setResume((p) => ({ ...p, projects: [...p.projects, { title: "", description: "", githubUrl: "", liveUrl: "", techStack: [] }] }));

  const nameError = touched && !resume.personalInfo.fullname.trim() ? "Write your full name as it should appear on the resume." : "";
  const emailError =
    touched && resume.personalInfo.email && !EMAIL_RE.test(resume.personalInfo.email)
      ? "Write an email address like name@example.com."
      : touched && !resume.personalInfo.email.trim()
        ? "Add the email recruiters should use."
        : "";
  const step1Valid = !!resume.personalInfo.fullname.trim() && EMAIL_RE.test(resume.personalInfo.email);

  const goTo = useCallback(
    (n: number) => {
      if (n > 1 && !step1Valid) {
        setTouched(true);
        setStep(1);
        return;
      }
      setStep(n);
      requestAnimationFrame(() => formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    },
    [step1Valid]
  );

  const pickTemplate = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("template", id);
    router.replace(`/builder?${params.toString()}`, { scroll: false });
  };

  const resetDraft = () => {
    if (!window.confirm("Clear every field and start again? This cannot be undone.")) return;
    setResume(EMPTY_RESUME);
    setStep(1);
    setTouched(false);
    setGenerationPhase("idle");
    setAts(null);
    setAtsState("idle");
  };

  /* ── generate and download ── */
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setGenerationPhase("optimizing");
    setErrorMsg("");
    setAiFellBack(false);
    setAiBlock(null);

    try {
      let optimized: IResumeData = resume;
      try {
        const response = await optimizeResumeApi({
          userData: resume as unknown as Record<string, unknown>,
          templateId,
        });
        if (response.success && response.data) {
          optimized = { ...resume, ...(response.data as IResumeData) };
        } else {
          setAiFellBack(true);
        }
      } catch (err) {
        // no account, no credits left or the AI is down: still build the PDF from what the user typed
        setAiFellBack(true);
        setAiBlock(aiBlockFrom(err));
      }
      void refreshUsage();

      setGenerationPhase("rendering");
      const [{ pdf }, { ResumePDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/builder/pdf/ResumePDF"),
      ]);
      const blob = await pdf(<ResumePDF resume={optimized as never} templateId={templateId} />).toBlob();

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const base = (optimized.personalInfo.fullname || optimized.title || "resume").trim().replace(/\s+/g, "_");
      link.download = `${base}_${tmpl.name}_Resume.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setGenerationPhase("done");
    } catch (err) {
      console.error("Generation failed:", err);
      setGenerationPhase("error");
      setErrorMsg("The PDF could not be built. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }, [resume, templateId, tmpl.name, refreshUsage]);

  /* ── ATS check (needs an account) ── */
  const handleAts = async () => {
    setAtsState("loading");
    try {
      const me = await fetch("/api/auth/me");
      if (!me.ok) {
        setAtsState("login");
        return;
      }
      const res = await getATSScoreApi({ resumeText: resumeToText(resume) });
      const data = res?.data?.AtsScore;
      if (data && typeof data === "object") {
        setAts(data as AtsResult);
        setAtsState("idle");
      } else {
        setAtsState("error");
      }
    } catch (err) {
      const block = aiBlockFrom(err);
      if (block?.kind === "limit") {
        setAtsLimitMsg(block.message);
        setAtsState("limit");
      } else {
        setAtsState(block?.kind === "login" ? "login" : "error");
      }
    }
    void refreshUsage();
  };

  /* the credit count shows on the last step */
  useEffect(() => {
    if (step !== 6) return;
    fetch("/api/billing/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setUsage(j?.data?.ai ?? null))
      .catch(() => setUsage(null));
  }, [step]);

  const progress = ((step - 1) / (STEPS.length - 1)) * 100;
  const counts: Record<number, number> = {
    2: resume.education.length,
    3: resume.workExperience.length,
    4: resume.projects.length,
    5: resume.skills.length,
  };

  return (
    <div className="wrap grid gap-8 py-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12 lg:py-12">
      {/* ── Sidebar: template and steps ── */}
      <aside className="lg:sticky lg:top-[96px] lg:self-start">
        <div className="card m-nolift flex items-center gap-4 p-3">
          <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-paper">
            <Image src={tmpl.image} alt="" fill className="object-cover object-top" sizes="48px" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-muted">Template</p>
            <label htmlFor="template-select" className="sr-only">
              Choose a template
            </label>
            <select
              id="template-select"
              value={templateId}
              onChange={(e) => pickTemplate(e.target.value)}
              className="mt-0.5 w-full cursor-pointer rounded-md bg-transparent py-1 font-medium text-ink focus:outline-none [&>option]:bg-surface"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.category}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* phone: a compact progress bar; desktop: the step list */}
        <div className="mt-6 lg:hidden">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{STEPS[step - 1].label}</span>
            <span className="text-muted">
              Step {step} of {STEPS.length}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={1} aria-valuemax={6} aria-valuenow={step} aria-label="Builder progress">
            <div className="h-full origin-left rounded-full bg-accent transition-transform duration-500" style={{ transform: `scaleX(${Math.max(0.06, progress / 100)})` }} />
          </div>
        </div>

        <nav aria-label="Builder steps" className="mt-6 hidden lg:block">
          <ol className="grid gap-1">
            {STEPS.map((s) => {
              const state = s.id < step ? "done" : s.id === step ? "current" : "todo";
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => goTo(s.id)}
                    aria-current={state === "current" ? "step" : undefined}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-[0.9375rem] transition-colors ${
                      state === "current" ? "bg-surface text-ink" : "text-muted hover:bg-surface/60 hover:text-ink"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                        state === "done"
                          ? "bg-accent text-accent-ink"
                          : state === "current"
                            ? "border-2 border-accent text-accent"
                            : "border border-line-strong"
                      }`}
                    >
                      {state === "done" ? <Check className="h-3.5 w-3.5" /> : s.id}
                    </span>
                    <span className="flex-1">{s.label}</span>
                    {counts[s.id] ? <span className="text-xs text-muted">{counts[s.id]}</span> : null}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
            <span aria-live="polite">{savedAt ? "Draft saved in this browser" : "Drafts save automatically"}</span>
            <button type="button" onClick={resetDraft} className="link">
              Clear
            </button>
          </div>
        </nav>
      </aside>

      {/* ── Step content ── */}
      <div ref={formTop} className="scroll-mt-[96px]">
        <div key={step} className="card m-nolift enter p-5 sm:p-8">
          {step === 1 && (
            <div>
              <StepHeading title="Personal information" lead="The details at the top of your resume. Name and email are required." />
              <div className="grid gap-4">
                <Field label="Full name" required value={resume.personalInfo.fullname} onChange={(v) => updatePersonal("fullname", v)} placeholder="Ayesha Khan" autoComplete="name" error={nameError} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Email" required type="email" value={resume.personalInfo.email} onChange={(v) => updatePersonal("email", v)} placeholder="ayesha@example.com" autoComplete="email" error={emailError} />
                  <Field label="Phone" type="tel" value={resume.personalInfo.mobile} onChange={(v) => updatePersonal("mobile", v)} autoComplete="tel" />
                </div>
                <Field label="Location" value={resume.personalInfo.location} onChange={(v) => updatePersonal("location", v)} placeholder="Karachi, Pakistan" autoComplete="address-level2" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="LinkedIn" type="url" value={resume.personalInfo.linkedIn} onChange={(v) => updatePersonal("linkedIn", v)} placeholder="linkedin.com/in/ayeshakhan" />
                  <Field label="GitHub" type="url" value={resume.personalInfo.github} onChange={(v) => updatePersonal("github", v)} placeholder="github.com/ayeshakhan" />
                </div>
                <Field label="Portfolio website" type="url" value={resume.personalInfo.portfolio} onChange={(v) => updatePersonal("portfolio", v)} placeholder="ayeshakhan.dev" />
                <Field
                  label="Summary"
                  textarea
                  rows={3}
                  value={resume.summary}
                  onChange={(v) => setResume((p) => ({ ...p, summary: v }))}
                  placeholder="Frontend developer with three years of React work…"
                  hint="Optional. Leave it empty and Gemini writes one from the rest of your resume."
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <StepHeading title="Education" lead="Degrees, diplomas and courses, newest first." action={resume.education.length ? "Add education" : undefined} onAction={addEducation} />
              {resume.education.length === 0 ? (
                <EmptyState icon="school" text="No education added yet." action="Add education" onAction={addEducation} />
              ) : (
                <div className="grid gap-4">
                  {resume.education.map((edu, i) => (
                    <EntryCard key={i} title={`Education ${i + 1}`} onRemove={() => removeItem("education", i)}>
                      <Field label="School or university" value={edu.institute} onChange={(v) => updateItem("education", i, { institute: v })} placeholder="University of Karachi" />
                      <Field label="Degree" value={edu.degree} onChange={(v) => updateItem("education", i, { degree: v })} placeholder="BS Computer Science" />
                      <div className="grid grid-cols-2 gap-4">
                        <Field label="Start" value={edu.startDate} onChange={(v) => updateItem("education", i, { startDate: v })} placeholder="Sep 2020" />
                        <Field label="End" value={edu.endDate} onChange={(v) => updateItem("education", i, { endDate: v })} placeholder="Jun 2024" />
                      </div>
                    </EntryCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div>
              <StepHeading title="Work experience" lead="Describe each job in plain words; Gemini turns it into bullet points." action={resume.workExperience.length ? "Add a job" : undefined} onAction={addExperience} />
              {resume.workExperience.length === 0 ? (
                <EmptyState icon="work" text="No jobs added yet. Internships and part-time work count too." action="Add a job" onAction={addExperience} />
              ) : (
                <div className="grid gap-4">
                  {resume.workExperience.map((exp, i) => (
                    <EntryCard key={i} title={`Job ${i + 1}`} onRemove={() => removeItem("workExperience", i)}>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Position" value={exp.position} onChange={(v) => updateItem("workExperience", i, { position: v })} placeholder="Software Engineer" />
                        <Field label="Company" value={exp.company} onChange={(v) => updateItem("workExperience", i, { company: v })} placeholder="Halden Freight" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <Field label="Start" value={exp.startDate} onChange={(v) => updateItem("workExperience", i, { startDate: v })} placeholder="Jan 2023" />
                        <Field label="End" value={exp.endDate} onChange={(v) => updateItem("workExperience", i, { endDate: v })} placeholder="Present" />
                      </div>
                      <Field
                        label="What did you do?"
                        textarea
                        rows={4}
                        value={exp.description}
                        onChange={(v) => updateItem("workExperience", i, { description: v })}
                        placeholder="Built the checkout page in React, cut load time by half, mentored two interns…"
                        hint="Include numbers where you have them: they make the strongest bullet points."
                      />
                    </EntryCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div>
              <StepHeading title="Projects" lead="Side projects, university work or open source." action={resume.projects.length ? "Add a project" : undefined} onAction={addProject} />
              {resume.projects.length === 0 ? (
                <EmptyState icon="code" text="No projects added yet." action="Add a project" onAction={addProject} />
              ) : (
                <div className="grid gap-4">
                  {resume.projects.map((proj, i) => (
                    <EntryCard key={i} title={`Project ${i + 1}`} onRemove={() => removeItem("projects", i)}>
                      <Field label="Project name" value={proj.title} onChange={(v) => updateItem("projects", i, { title: v })} placeholder="E-commerce platform" />
                      <Field label="What it does" textarea rows={3} value={proj.description} onChange={(v) => updateItem("projects", i, { description: v })} placeholder="A shop for handmade goods with Stripe payments…" />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="GitHub link" type="url" value={proj.githubUrl} onChange={(v) => updateItem("projects", i, { githubUrl: v })} placeholder="github.com/…" />
                        <Field label="Live link" type="url" value={proj.liveUrl} onChange={(v) => updateItem("projects", i, { liveUrl: v })} placeholder="myproject.com" />
                      </div>
                      <TagInput
                        label="Tech stack"
                        tags={proj.techStack}
                        placeholder="React, Node.js"
                        onAdd={(v) => setResume((p) => {
                          const next = [...p.projects];
                          next[i] = { ...next[i], techStack: [...next[i].techStack, v] };
                          return { ...p, projects: next };
                        })}
                        onRemove={(ti) => updateItem("projects", i, { techStack: proj.techStack.filter((_, idx) => idx !== ti) })}
                      />
                    </EntryCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div>
              <StepHeading title="Skills" lead="Tools, languages and strengths. Gemini removes duplicates and adds missing keywords." />
              <TagInput
                label="Your skills"
                tags={resume.skills}
                accent
                placeholder="TypeScript, Figma, public speaking"
                onAdd={(v) => setResume((p) => ({ ...p, skills: [...p.skills, v] }))}
                onRemove={(i) => setResume((p) => ({ ...p, skills: p.skills.filter((_, idx) => idx !== i) }))}
              />
            </div>
          )}

          {step === 6 && (
            <div>
              <StepHeading title="Review and download" lead={`Check your details. Gemini then rewrites the wording and builds the PDF in ${tmpl.name}.`} />

              <dl className="grid gap-3">
                {[
                  { id: 1, label: "Personal info", body: [resume.personalInfo.fullname, [resume.personalInfo.email, resume.personalInfo.mobile, resume.personalInfo.location].filter(Boolean).join(" · ")].filter(Boolean) },
                  { id: 2, label: `Education (${resume.education.length})`, body: resume.education.map((e) => [e.degree, e.institute].filter(Boolean).join(", ")) },
                  { id: 3, label: `Experience (${resume.workExperience.length})`, body: resume.workExperience.map((e) => [e.position, e.company].filter(Boolean).join(" at ")) },
                  { id: 4, label: `Projects (${resume.projects.length})`, body: resume.projects.map((p) => p.title) },
                  { id: 5, label: `Skills (${resume.skills.length})`, body: resume.skills.length ? [resume.skills.join(", ")] : [] },
                ].map((row) => (
                  <div key={row.id} className="flex items-start justify-between gap-4 rounded-xl border border-line bg-bg/60 p-4">
                    <div className="min-w-0">
                      <dt className="text-sm font-medium">{row.label}</dt>
                      <dd className="mt-1 text-sm text-muted">
                        {row.body.filter(Boolean).length ? row.body.filter(Boolean).map((b, i) => <span key={i} className="block truncate">{b}</span>) : "Nothing added"}
                      </dd>
                    </div>
                    <button type="button" onClick={() => goTo(row.id)} className="link shrink-0 text-sm text-accent">
                      Edit
                    </button>
                  </div>
                ))}
              </dl>

              {/* ATS check */}
              <div className="mt-6 rounded-2xl border border-line bg-bg/60 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">ATS score</p>
                    <p className="mt-1 text-sm text-muted">A 0 to 100 score with what to fix, before you send it.</p>
                  </div>
                  <button type="button" onClick={handleAts} disabled={atsState === "loading"} className="btn btn--ghost shrink-0">
                    {atsState === "loading" ? "Checking…" : ats ? "Check again" : "Check my ATS score"}
                  </button>
                </div>
                {atsState === "login" && (
                  <p className="mt-4 text-sm text-muted">
                    The ATS check needs a free account. Your draft stays saved in this browser.{" "}
                    <Link href="/login?next=/builder" className="link text-accent">
                      Log in
                    </Link>{" "}
                    or{" "}
                    <Link href="/signup?next=/builder" className="link text-accent">
                      create an account
                    </Link>
                    .
                  </p>
                )}
                {atsState === "limit" && (
                  <p role="alert" className="mt-4 text-sm text-muted">
                    {atsLimitMsg}{" "}
                    <Link href="/pricing" className="link text-accent">
                      See the plans
                    </Link>
                  </p>
                )}
                {atsState === "error" && <p role="alert" className="mt-4 text-sm text-danger">The ATS check is not available right now. Please try again.</p>}
                {ats && typeof ats.atsScore === "number" && (
                  <div className="enter mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-[auto_1fr]">
                    <p className="text-5xl font-medium tracking-tight">
                      {ats.atsScore}
                      <span className="text-lg text-muted">/100</span>
                    </p>
                    <div className="grid gap-3 text-sm">
                      {ats.summary && <p className="text-muted">{ats.summary}</p>}
                      {!!ats.improvements?.length && (
                        <ul className="grid gap-1.5">
                          {ats.improvements.slice(0, 4).map((t) => (
                            <li key={t} className="flex gap-2">
                              <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">arrow_right</span>
                              {t}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {usage && (
                <p className="mt-4 font-mono text-[0.75rem] uppercase tracking-[0.08em] text-muted">
                  {usage.limit === null
                    ? `AI requests this month: ${usage.used} · unlimited on ${usage.plan}`
                    : `AI requests this month: ${usage.used} of ${usage.limit}`}
                </p>
              )}

              {/* generate */}
              <div className="mt-6 border-t border-line pt-6">
                {generationPhase === "done" ? (
                  <div role="status" className="enter text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-ink">
                      <Check className="h-8 w-8" />
                    </div>
                    <p className="mt-4 text-xl font-medium">Your resume is downloaded</p>
                    <p className="mt-1 text-sm text-muted">
                      {!aiFellBack
                        ? `Rewritten by the AI and saved as a PDF in the ${tmpl.name} template.`
                        : aiBlock?.kind === "limit"
                          ? <>{aiBlock.message} The PDF uses your own wording. <Link href="/pricing" className="link text-accent">See the plans</Link></>
                          : aiBlock?.kind === "login"
                            ? <>The PDF uses your own wording. <Link href="/signup?next=/builder" className="link text-accent">Create a free account</Link> to let the AI rewrite it.</>
                            : "The AI was unavailable, so the PDF uses your own wording."}
                    </p>
                    <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                      <button type="button" onClick={handleGenerate} className="btn btn--primary">
                        Download it again
                      </button>
                      <Link href="/templates" className="btn btn--ghost">
                        Try another template
                      </Link>
                    </div>
                  </div>
                ) : (
                  <>
                    {generationPhase === "error" && (
                      <p role="alert" className="mb-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
                        {errorMsg}
                      </p>
                    )}
                    <button type="button" onClick={handleGenerate} disabled={isGenerating || !step1Valid} className="btn btn--primary btn--lg w-full">
                      {isGenerating ? (
                        <>
                          <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          {generationPhase === "optimizing" ? "Gemini is rewriting your resume…" : "Building the PDF…"}
                        </>
                      ) : (
                        <>
                          <Sparkle className="h-4 w-4" /> Download my resume as PDF
                        </>
                      )}
                    </button>
                    {!step1Valid && <p className="mt-3 text-center text-sm text-muted">Add your name and email in step 1 first.</p>}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Step navigation ── */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <button type="button" onClick={() => goTo(Math.max(1, step - 1))} disabled={step === 1} className="btn btn--ghost">
            <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>
          {step < 6 && (
            <button type="button" onClick={() => goTo(step + 1)} className="btn btn--primary">
              {step === 5 ? "Review my resume" : `Continue to ${STEPS[step].label.toLowerCase()}`} <ArrowRight />
            </button>
          )}
        </div>
        <div className="mt-6 flex items-center justify-between text-xs text-muted lg:hidden">
          <span>{savedAt ? "Draft saved in this browser" : "Drafts save automatically"}</span>
          <button type="button" onClick={resetDraft} className="link min-h-[44px]">
            Clear the draft
          </button>
        </div>
      </div>
    </div>
  );
}

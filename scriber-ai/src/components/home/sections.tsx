import Image from "next/image";
import Link from "next/link";

import { AtsScoreCard, RewriteCard, SkillsCard } from "@/components/home/fragments";
import { ArrowRight, Check } from "@/components/site/icons";
import { FAQS, TEMPLATES } from "@/lib/site";

/* ── Features ─────────────────────────────────────────── */
export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="section">
      <div className="wrap">
        <p className="t-eyebrow">What the builder does</p>
        <h2 id="features-title" className="t-h2 mt-4 max-w-2xl">
          The writing, the keywords and the format, handled
        </h2>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <article className="card m-nolift flex flex-col overflow-hidden">
            <div className="glow flex aspect-[4/3] items-center justify-center p-6">
              <RewriteCard className="w-full max-w-sm" />
            </div>
            <div className="border-t border-line p-6">
              <h3 className="t-h3">Rewrites your bullet points</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                Gemini turns plain notes into action-verb bullets and keeps your numbers, names and dates.
              </p>
            </div>
          </article>

          <article className="card m-nolift flex flex-col overflow-hidden">
            <div className="glow flex aspect-[4/3] items-center justify-center p-6">
              <AtsScoreCard score={88} className="w-full max-w-xs" />
            </div>
            <div className="border-t border-line p-6">
              <h3 className="t-h3">Scores the resume for ATS</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                Signed-in users get a 0 to 100 score with the strengths and fixes an ATS reviewer would flag.
              </p>
            </div>
          </article>

          <article className="card m-nolift flex flex-col overflow-hidden md:col-span-2 lg:col-span-1">
            <div className="glow flex aspect-[4/3] items-center justify-center p-6 md:aspect-[8/3] lg:aspect-[4/3]">
              <SkillsCard className="w-full max-w-sm" />
            </div>
            <div className="border-t border-line p-6">
              <h3 className="t-h3">Adds the missing keywords</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                It removes duplicate skills and adds two or three that match the job title you entered.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ── Templates ────────────────────────────────────────── */
export function TemplatesShowcase() {
  return (
    <section id="templates" aria-labelledby="templates-title" className="section">
      <div className="wrap">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="t-eyebrow">Templates</p>
            <h2 id="templates-title" className="t-h2 mt-4 max-w-2xl">
              Five resume templates, every one ATS-readable
            </h2>
          </div>
          <Link href="/templates" className="m-link inline-flex min-h-[44px] items-center gap-2 text-accent">
            Compare the templates <ArrowRight />
          </Link>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
          {TEMPLATES.map((t) => (
            <li key={t.id}>
              <Link href={`/builder?template=${t.id}`} className="card group block p-3">
                <span className="m-zoom block aspect-[1/1.4] overflow-hidden rounded-xl bg-paper">
                  <Image
                    src={t.image}
                    alt={`${t.name} resume template`}
                    width={360}
                    height={504}
                    sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw"
                    className="h-full w-full object-cover object-top"
                  />
                </span>
                <span className="mt-3 flex items-center justify-between px-1">
                  <span>
                    <span className="block font-medium">{t.name}</span>
                    <span className="block text-sm text-muted">{t.category}</span>
                  </span>
                  <ArrowRight className="m-arrow h-4 w-4 text-muted" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── Pricing preview ─────────────────────────────────── */
export const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    blurb: "Build and download a resume. The AI needs a free account.",
    features: ["All five templates", "PDF download", "5 AI requests a month"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$12",
    period: "a month",
    blurb: "For an active job search with many applications.",
    features: ["Everything in Free", "100 AI requests a month", "AI rewrite and ATS score checks", "Email support"],
  },
] as const;

export function PricingPreview() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="section">
      <div className="wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="t-eyebrow">Prices</p>
          <h2 id="pricing-title" className="t-h2 mt-4">
            Free to start, Pro at $12 a month
          </h2>
          <p className="t-lead mt-5">Free includes 5 AI requests a month, Pro 100, Premium unlimited. Payments run through Stripe.</p>
          <Link href="/pricing" className="m-link mt-8 inline-flex min-h-[44px] items-center gap-2 text-accent">
            Compare the plans <ArrowRight />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
          {PLANS.map((p) => (
            <div
              key={p.id}
              className={`card m-nolift flex flex-col p-8 ${p.id === "pro" ? "border-accent/50 bg-surface-2" : ""}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="t-h3">{p.name}</h3>
                {p.id === "pro" && (
                  <span className="rounded-full bg-accent px-3 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-accent-ink">
                    Most chosen
                  </span>
                )}
              </div>
              <p className="mt-6 flex items-baseline gap-2">
                <span className="text-4xl font-medium tracking-tight sm:text-5xl">{p.price}</span>
                <span className="text-muted">{p.period}</span>
              </p>
              <p className="mt-3 text-[0.9375rem] text-muted">{p.blurb}</p>
              <ul className="mt-6 grid gap-3 border-t border-line pt-6 text-[0.9375rem]">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── FAQ (all answers open) ──────────────────────────── */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="section">
      <div className="wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="t-eyebrow">Questions</p>
          <h2 id="faq-title" className="t-h2 mt-4">
            Questions about Scriber
          </h2>
        </div>
        <dl className="grid gap-0 lg:col-span-8">
          {FAQS.map((f) => (
            <div key={f.q} className="grid gap-2 border-t border-line py-7 md:grid-cols-2 md:gap-10">
              <dt className="text-lg font-medium leading-snug">{f.q}</dt>
              <dd className="leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

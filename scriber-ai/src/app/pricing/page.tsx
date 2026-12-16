import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PLANS } from "@/components/home/sections";
import { CheckoutNotice, UpgradeButton } from "@/components/pricing/upgrade-button";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Check } from "@/components/site/icons";

export const metadata: Metadata = {
  title: "Pricing: Free AI Resume Builder, Pro at $12 a Month",
  description:
    "Scriber is free to start: five ATS-ready templates, Gemini rewriting and PDF download. Pro is $12 a month with 100 AI requests, and Premium $49 a month with unlimited AI.",
  alternates: { canonical: "/pricing" },
  openGraph: { url: "/pricing" },
};

const PREMIUM = {
  name: "Premium",
  price: "$49",
  period: "a month",
  blurb: "For career coaches and agencies building resumes for many clients.",
  features: ["Everything in Pro", "Unlimited AI requests", "Priority email support"],
};

const QUESTIONS = [
  { q: "Can I cancel a paid plan?", a: "Yes. Pro and Premium are billed monthly through Stripe and you can cancel at any time; it runs to the end of the paid month." },
  { q: "What counts as an AI request?", a: "Each AI action uses one: an AI rewrite when you download, an ATS score check, or a generated summary or skills list. A request that fails costs nothing. The count starts again on the first of every month." },
  { q: "Do I need Pro to download a PDF?", a: "No. The free plan builds and downloads your resume as a PDF in any of the five templates." },
  { q: "Which payment methods work?", a: "Stripe Checkout takes the major credit and debit cards. Scriber never sees or stores your card number." },
];

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-grow pt-[72px]">
        <section className="section">
          <div className="wrap">
            <p className="t-eyebrow enter">Pricing</p>
            <h1 className="t-hero mt-4 max-w-3xl enter" style={{ ["--d" as string]: "80ms" }}>
              Resume builder prices: free, Pro $12, Premium $49
            </h1>
            <p className="t-lead mt-5 max-w-2xl enter" style={{ ["--d" as string]: "200ms" }}>
              Every plan has all five templates and PDF download. The plans differ in AI requests: 5 a month free, 100 on Pro, unlimited on Premium.
            </p>
            <Suspense fallback={null}>
              <CheckoutNotice />
            </Suspense>

            <div className="mt-14 grid gap-5 lg:grid-cols-3">
              {PLANS.map((p) => (
                <div key={p.id} className={`card m-nolift flex flex-col p-8 ${p.id === "pro" ? "border-accent/50 bg-surface-2" : ""}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="t-h3">{p.name}</h2>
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
                  <div className="mt-8">
                    {p.id === "pro" ? (
                      <UpgradeButton />
                    ) : (
                      <Link href="/builder" className="btn btn--ghost btn--lg w-full">
                        Start your resume
                      </Link>
                    )}
                  </div>
                  <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-[0.9375rem]">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="card m-nolift flex flex-col p-8">
                <h2 className="t-h3">{PREMIUM.name}</h2>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="text-4xl font-medium tracking-tight sm:text-5xl">{PREMIUM.price}</span>
                  <span className="text-muted">{PREMIUM.period}</span>
                </p>
                <p className="mt-3 text-[0.9375rem] text-muted">{PREMIUM.blurb}</p>
                <div className="mt-8">
                  <UpgradeButton plan="premium" label="Upgrade to Premium" primary={false} />
                </div>
                <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-[0.9375rem]">
                  {PREMIUM.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="billing-q" className="section pt-0">
          <div className="wrap grid gap-12 lg:grid-cols-12">
            <h2 id="billing-q" className="t-h2 lg:col-span-4">Billing questions</h2>
            <dl className="lg:col-span-8">
              {QUESTIONS.map((f) => (
                <div key={f.q} className="grid gap-2 border-t border-line py-7 md:grid-cols-2 md:gap-10">
                  <dt className="text-lg font-medium">{f.q}</dt>
                  <dd className="leading-relaxed text-muted">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

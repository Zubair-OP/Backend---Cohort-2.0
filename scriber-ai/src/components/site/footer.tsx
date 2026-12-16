import Link from "next/link";

import { ArrowRight } from "@/components/site/icons";
import { LogoMark } from "@/components/site/logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/builder", label: "Resume builder" },
      { href: "/templates", label: "Templates" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/#how", label: "How it works" },
      { href: "/#faq", label: "Questions" },
      { href: "/forgot-password", label: "Reset your password" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Create an account" },
    ],
  },
];

export function SiteFooter({ showClose = true }: { showClose?: boolean }) {
  return (
    <footer className="mt-auto border-t border-line">
      {showClose && (
        <div className="wrap pt-24 pb-16 md:pt-32">
          <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <h2 className="t-h2">Your next resume, ready in 15 minutes.</h2>
              <p className="t-lead mt-4">Free to start, no card needed. Pick a template and the builder walks you through six steps.</p>
            </div>
            <Link href="/builder" className="btn btn--primary btn--xl shrink-0">
              Start your resume <ArrowRight className="m-arrow h-5 w-5" />
            </Link>
          </div>
          <p
            aria-hidden="true"
            className="mt-20 select-none font-medium leading-[0.8] tracking-[-0.06em] text-surface-2 text-[clamp(5rem,22vw,20rem)]"
          >
            Scriber
          </p>
        </div>
      )}

      <div className="wrap grid gap-12 border-t border-line py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Link href="/" className="inline-flex min-h-[44px] items-center gap-2.5 text-lg font-medium">
            <LogoMark className="h-6 w-6 text-accent" />
            Scriber
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            An AI resume builder with five ATS-ready templates and one-click PDF export.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="font-mono text-xs uppercase tracking-[0.08em] text-muted">{col.title}</h3>
            <ul className="mt-3 grid gap-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="nav-link inline-flex min-h-[44px] items-center text-[0.9375rem]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="wrap flex flex-col gap-2 border-t border-line py-6 text-sm text-muted sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} Scriber. All rights reserved.</p>
        <p>Resume content is written with Google Gemini. Product names are trademarks of their owners.</p>
      </div>
    </footer>
  );
}

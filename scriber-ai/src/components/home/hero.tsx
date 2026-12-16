"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AtsScoreCard, RewriteCard, SkillsCard } from "@/components/home/fragments";
import { ArrowRight, Check } from "@/components/site/icons";
import { TEMPLATES } from "@/lib/site";

const byId = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

type Piece =
  | { kind: "paper"; id: string; style: React.CSSProperties }
  | { kind: "ui"; ui: "ats" | "rewrite" | "skills"; style: React.CSSProperties };

/* each set: 3 or 4 pieces placed in % of the collage; the last piece ends at 96% x 96% */
const SETS: Piece[][] = [
  [
    { kind: "paper", id: "formal", style: { left: "4%", top: "4%", width: "52%" } },
    { kind: "paper", id: "creative", style: { left: "44%", top: "14%", width: "46%" } },
    { kind: "ui", ui: "ats", style: { right: "4%", bottom: "4%", width: "56%" } },
  ],
  [
    { kind: "paper", id: "precision", style: { left: "6%", top: "6%", width: "48%" } },
    { kind: "paper", id: "capability", style: { left: "46%", top: "4%", width: "48%" } },
    { kind: "ui", ui: "rewrite", style: { right: "4%", bottom: "4%", width: "70%" } },
  ],
  [
    { kind: "paper", id: "purity", style: { left: "4%", top: "8%", width: "50%" } },
    { kind: "paper", id: "formal", style: { left: "48%", top: "4%", width: "44%" } },
    { kind: "ui", ui: "skills", style: { right: "4%", bottom: "4%", width: "64%" } },
  ],
];

function PieceView({ piece, first }: { piece: Piece; first: boolean }) {
  if (piece.kind === "paper") {
    const t = byId[piece.id];
    return (
      <div className="absolute overflow-hidden rounded-lg bg-paper shadow-2xl shadow-black/40" style={piece.style}>
        <Image
          src={t.image}
          alt={`${t.name} resume template page`}
          width={480}
          height={672}
          priority={first}
          sizes="(min-width: 1024px) 320px, 45vw"
          className="aspect-[1/1.4] h-auto w-full object-cover object-top"
        />
      </div>
    );
  }
  const Ui = piece.ui === "ats" ? AtsScoreCard : piece.ui === "rewrite" ? RewriteCard : SkillsCard;
  return (
    <div className="absolute hidden sm:block" style={piece.style}>
      <Ui />
    </div>
  );
}

export function Hero() {
  const [set, setSet] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia("(max-width: 639px)").matches;
    if (paused || reduce || phone) return;
    const id = setInterval(() => setSet((s) => (s + 1) % SETS.length), 2800);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-[72px] lg:h-[100svh] lg:min-h-[720px]">
      <div className="glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="wrap relative grid h-full gap-6 py-8 sm:gap-8 sm:py-10 lg:grid-cols-12 lg:gap-6 lg:py-12">
        {/* headline */}
        <div className="flex flex-col justify-center lg:col-span-3">
          <p className="t-eyebrow enter" style={{ ["--d" as string]: "0ms" }}>
            Free AI resume builder
          </p>
          <h1 id="hero-title" className="t-hero mt-4 enter" style={{ ["--d" as string]: "80ms" }}>
            AI resume builder for job seekers
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted enter" style={{ ["--d" as string]: "220ms" }}>
            Five ATS-ready templates. Gemini rewrites your bullet points, then you download the PDF.
          </p>
        </div>

        {/* collage */}
        <div
          className="relative order-3 h-[300px] sm:h-[min(520px,62vh)] sm:min-h-[320px] lg:order-none lg:col-span-6 lg:h-full enter-settle"
          style={{ ["--d" as string]: "200ms" }}
        >
          {SETS.map((pieces, i) => (
            <div
              key={i}
              className="collage-set absolute inset-0"
              style={{ opacity: i === set ? 1 : 0 }}
              aria-hidden={i !== set}
            >
              {pieces.map((p, j) => (
                <PieceView key={j} piece={p} first={i === 0} />
              ))}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="absolute bottom-[4%] right-[4%] z-10 hidden h-11 w-11 translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-bg text-ink sm:flex"
            aria-label={paused ? "Play template slideshow" : "Pause template slideshow"}
            aria-pressed={paused}
          >
            <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {paused ? <path d="M5 3l8 5-8 5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
            </svg>
          </button>
        </div>

        {/* action */}
        <div className="order-2 flex flex-col justify-center gap-5 lg:order-none lg:col-span-3 lg:items-end lg:text-right">
          <Link href="/builder" className="btn btn--primary btn--xl w-full lg:w-auto enter" style={{ ["--d" as string]: "380ms" }}>
            Start your resume <ArrowRight className="m-arrow h-5 w-5" />
          </Link>
          <Link href="/templates" className="link self-center text-[0.9375rem] lg:self-end enter" style={{ ["--d" as string]: "460ms" }}>
            See the five templates
          </Link>
          <ul className="hidden gap-2 text-sm text-muted enter sm:grid" style={{ ["--d" as string]: "540ms" }}>
            {["Free plan, no card", "PDF download in one click", "No account needed to try"].map((f) => (
              <li key={f} className="flex items-center gap-2 lg:justify-end">
                <Check className="h-4 w-4 text-accent" /> {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

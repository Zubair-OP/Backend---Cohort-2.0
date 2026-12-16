"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { AtsScoreCard, RewriteCard, StepFormCard } from "@/components/home/fragments";
import { TEMPLATES } from "@/lib/site";

const STEPS = [
  {
    title: "Fill in six short steps",
    body: "Personal details, education, experience, projects and skills. Write the way you talk; nothing has to sound polished yet.",
  },
  {
    title: "Gemini rewrites the wording",
    body: "Your notes become action-verb bullet points with the keywords recruiters search for. Names, dates and links stay exactly as you typed them.",
  },
  {
    title: "Download an ATS-ready PDF",
    body: "The PDF is built in your template with real, selectable text, so applicant tracking systems read every line.",
  },
];

function Visual({ i }: { i: number }) {
  if (i === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 sm:p-10">
        <StepFormCard className="w-full max-w-md shadow-2xl shadow-black/30" />
      </div>
    );
  }
  if (i === 1) {
    return (
      <div className="flex h-full items-center justify-center p-6 sm:p-10">
        <RewriteCard className="w-full max-w-md" />
      </div>
    );
  }
  return (
    <div className="relative flex h-full items-center justify-center p-6 sm:p-10">
      <div className="relative w-[70%] max-w-[300px] overflow-hidden sm:w-[58%] rounded-lg bg-paper shadow-2xl shadow-black/40">
        <Image
          src={TEMPLATES[2].image}
          alt="Precision template exported as a PDF"
          width={480}
          height={672}
          sizes="300px"
          className="aspect-[1/1.4] h-auto w-full object-cover object-top"
        />
      </div>
      <AtsScoreCard className="absolute bottom-[8%] right-[6%] hidden w-[52%] max-w-[280px] sm:block" />
    </div>
  );
}

export function HowItWorks() {
  const root = useRef<HTMLElement | null>(null);
  const [live, setLive] = useState(false);
  const [active, setActive] = useState(0);

  // live only on a wide, tall screen without reduced motion; otherwise every step stands as a row
  useEffect(() => {
    const check = () =>
      setLive(
        window.matchMedia("(min-width: 1024px)").matches &&
          window.innerHeight >= 640 &&
          !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (!live) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = root.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const travel = el.offsetHeight - window.innerHeight;
        const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, travel)));
        setActive(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [live]);

  return (
    <section
      id="how"
      ref={root}
      aria-labelledby="how-title"
      className={live ? "pc-live relative h-[200svh]" : "section"}
    >
      <div
        className={
          live
            ? "wrap sticky top-0 grid h-[100svh] grid-cols-2 items-center gap-12 pt-[72px]"
            : "wrap"
        }
      >
        <div>
          <p className="t-eyebrow">How it works</p>
          <h2 id="how-title" className="t-h2 mt-4 max-w-lg">
            Three steps from blank page to PDF
          </h2>
          <ol className={`mt-10 grid ${live ? "gap-6" : "gap-10 md:gap-12"}`}>
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className={`pc-step ${live ? "pl-6" : "grid gap-6 border-t border-line pt-8 md:grid-cols-2 md:items-center"} ${
                  live && i === active ? "is-on" : ""
                }`}
              >
                <div>
                  <h3 className="t-h3 flex items-baseline gap-3">
                    <span className="font-mono text-sm text-accent">0{i + 1}</span>
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-[46ch] leading-relaxed text-muted">
                    <span>{s.body}</span>
                  </p>
                </div>
                {!live && (
                  <div className="card m-nolift overflow-hidden sm:aspect-[4/3]">
                    <Visual i={i} />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>

        {live && (
          <div className="card glow relative aspect-[4/3] max-h-[calc(100svh-160px)] w-full overflow-hidden">
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                className="pc-visual absolute inset-0"
                style={{
                  opacity: i === active ? 1 : 0,
                  transform: i === active ? "none" : i < active ? "scale(1)" : "scale(1.03)",
                  zIndex: i === active ? 1 : 0,
                }}
                aria-hidden={i !== active}
              >
                <Visual i={i} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

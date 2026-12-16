"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ArrowRight } from "@/components/site/icons";
import { TEMPLATES } from "@/lib/site";

const CATEGORIES = ["All", "Professional", "Creative", "Modern", "Minimalist"] as const;

export function TemplatesBrowser() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEMPLATES.filter(
      (t) =>
        (category === "All" || t.category === category) &&
        (!q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.blurb.toLowerCase().includes(q))
    );
  }, [category, query]);

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filter by style" className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`btn min-h-[40px] px-4 text-sm ${
                category === c ? "btn--primary" : "btn--ghost"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative md:w-72">
          <label htmlFor="template-search" className="sr-only">
            Search templates
          </label>
          <span className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-muted" aria-hidden="true">
            search
          </span>
          <input
            id="template-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or style"
            className="field pl-11"
          />
        </div>
      </div>

      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {list.length} {list.length === 1 ? "template" : "templates"}
      </p>

      {list.length === 0 ? (
        <div className="card m-nolift mt-6 p-10 text-center">
          <p className="text-lg">No template matches “{query}”.</p>
          <button type="button" onClick={() => { setQuery(""); setCategory("All"); }} className="btn btn--ghost mt-5">
            Show all templates
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t, i) => (
            <li key={t.id}>
              <Link href={`/builder?template=${t.id}`} className="card group block p-4">
                <span className="m-zoom block aspect-[1/1.3] overflow-hidden rounded-xl bg-paper">
                  <Image
                    src={t.image}
                    alt={`${t.name} resume template, ${t.category.toLowerCase()} style`}
                    width={520}
                    height={676}
                    priority={i < 3}
                    sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 90vw"
                    className="h-full w-full object-cover object-top"
                  />
                </span>
                <span className="mt-4 flex items-start justify-between gap-4 px-1">
                  <span>
                    <span className="flex items-center gap-2">
                      <span className="text-lg font-medium">{t.name}</span>
                      <span className="rounded-full border border-line-strong px-2 py-0.5 text-xs text-muted">{t.category}</span>
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{t.blurb}</span>
                  </span>
                  <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-sm text-accent">
                    Use <ArrowRight />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

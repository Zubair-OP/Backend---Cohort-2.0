"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { getCurrentSessionApi, logoutApi } from "@/apis/auth.api";
import { Logo } from "@/components/site/logo";
import { ArrowRight } from "@/components/site/icons";
import { TEMPLATES } from "@/lib/site";

type SessionUser = { name?: string; email?: string; plan?: string };

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "Questions" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const intent = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    getCurrentSessionApi()
      .then((res) => {
        if (active && res?.success) setUser(res.data?.user ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  // close menus on navigation (state derived during render, as React recommends)
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setPanelOpen(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanelOpen(false);
        setMenuOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setPanelOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const hoverOpen = useCallback(() => {
    if (intent.current) clearTimeout(intent.current);
    intent.current = setTimeout(() => setPanelOpen(true), 150);
  }, []);
  const hoverClose = useCallback(() => {
    if (intent.current) clearTimeout(intent.current);
    intent.current = setTimeout(() => setPanelOpen(false), 120);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutApi();
    } finally {
      setUser(null);
      router.push("/");
      router.refresh();
    }
  };

  const isCurrent = (href: string) => (href === pathname ? "page" : undefined);

  return (
    <>
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="wrap flex h-[72px] items-center gap-8">
        <Logo />

        <nav aria-label="Main" className="hidden lg:flex items-center gap-7 text-[0.9375rem]">
          <div ref={panelRef} className="relative" onMouseEnter={hoverOpen} onMouseLeave={hoverClose}>
            <button
              type="button"
              className="nav-link inline-flex items-center gap-1 min-h-[44px]"
              aria-expanded={panelOpen}
              aria-controls="templates-panel"
              onClick={() => setPanelOpen((v) => !v)}
            >
              Templates
              <svg
                className={`h-3.5 w-3.5 transition-transform duration-200 ${panelOpen ? "rotate-180" : ""}`}
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>

            <div
              id="templates-panel"
              className={`absolute left-[-24px] top-full pt-3 transition-[opacity,transform] duration-200 ${
                panelOpen ? "opacity-100 translate-y-0 visible" : "opacity-0 -translate-y-1.5 invisible pointer-events-none"
              }`}
            >
              <div className="w-[720px] rounded-2xl border border-line bg-surface p-5 shadow-2xl shadow-black/30">
                <div className="grid grid-cols-5 gap-3">
                  {TEMPLATES.map((t) => (
                    <Link
                      key={t.id}
                      href={`/builder?template=${t.id}`}
                      className="group block rounded-xl p-2 transition-colors hover:bg-surface-2"
                    >
                      <span className="m-zoom block aspect-[1/1.4] overflow-hidden rounded-lg bg-paper">
                        <Image
                          src={t.image}
                          alt={`${t.name} resume template`}
                          width={160}
                          height={224}
                          className="h-full w-full object-cover object-top"
                        />
                      </span>
                      <span className="mt-2 block text-sm text-ink">{t.name}</span>
                      <span className="block text-xs text-muted">{t.category}</span>
                    </Link>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
                  <span className="text-muted">Every template exports a text-based PDF that ATS software can read.</span>
                  <Link href="/templates" className="m-link inline-flex items-center gap-1.5 text-accent min-h-[44px]">
                    Compare all templates <ArrowRight />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="nav-link inline-flex items-center min-h-[44px]" aria-current={isCurrent(l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <div className="hidden sm:flex items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-sm font-medium text-accent"
                title={user.email}
                aria-label={`Signed in as ${user.name || user.email}`}
              >
                {(user.name || user.email || "?").charAt(0).toUpperCase()}
              </span>
              <button type="button" onClick={handleLogout} className="nav-link min-h-[44px] text-[0.9375rem]">
                Log out
              </button>
            </div>
          ) : (
            <Link href="/login" className="nav-link hidden sm:inline-flex items-center min-h-[44px] text-[0.9375rem]" aria-current={isCurrent("/login")}>
              Log in
            </Link>
          )}
          <Link href="/builder" className="btn btn--primary hidden sm:inline-flex">
            Start your resume
          </Link>
          <button
            type="button"
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {menuOpen ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

    </header>

      {/* phone and tablet: a full-screen menu (outside the header: its backdrop-filter would trap a fixed child) */}
      <div
        id="mobile-menu"
        className={`lg:hidden fixed inset-x-0 top-[72px] bottom-0 z-40 bg-bg transition-opacity duration-200 ${
          menuOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
        }`}
      >
        <nav aria-label="Mobile" className="wrap flex h-full flex-col gap-1 overflow-y-auto py-6">
          {[{ href: "/templates", label: "Templates" }, ...LINKS].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[56px] items-center justify-between border-b border-line text-2xl"
            >
              {l.label}
              <ArrowRight className="h-5 w-5 text-muted" />
            </Link>
          ))}
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[56px] items-center border-b border-line text-left text-2xl"
            >
              Log out
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[56px] items-center justify-between border-b border-line text-2xl"
            >
              Log in
              <ArrowRight className="h-5 w-5 text-muted" />
            </Link>
          )}
          <Link href="/builder" onClick={() => setMenuOpen(false)} className="btn btn--primary btn--lg mt-8 w-full">
            Start your resume
          </Link>
        </nav>
      </div>
    </>
  );
}

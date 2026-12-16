import Link from "next/link";

export function LogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="5" />
      <circle cx="16" cy="16" r="3" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 min-h-[44px] text-ink font-medium text-lg tracking-tight ${className}`}
      aria-label="Scriber home"
    >
      <LogoMark className="h-6 w-6 text-accent" />
      <span>Scriber</span>
    </Link>
  );
}

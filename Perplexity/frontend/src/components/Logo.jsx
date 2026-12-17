// Brand mark: an eight-point "spark" drawn in strokes.
export const LogoMark = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="2.4" fill="currentColor" />
  </svg>
);

const Logo = ({ showWord = true, className = "" }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <span className="grid place-items-center w-8 h-8 rounded-[10px] bg-amber-wash border border-amber-line text-amber">
      <LogoMark className="w-[18px] h-[18px]" />
    </span>
    {showWord && (
      <span className="font-serif text-[1.45rem] leading-none tracking-[-0.01em] text-ink">
        perplexity
      </span>
    )}
  </span>
);

export default Logo;

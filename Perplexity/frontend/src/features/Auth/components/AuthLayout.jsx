import { useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import Logo from "../../../components/Logo";

// A static preview of an answer, so visitors see what the product does.
const PreviewCard = () => (
  <div className="relative w-full max-w-md animate-rise" style={{ animationDelay: "120ms" }}>
    <div className="absolute -inset-8 rounded-[2rem] bg-amber/[0.06] blur-3xl" aria-hidden="true" />
    <div className="relative rounded-2xl border border-line-strong bg-panel/90 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
      <p className="font-serif text-[1.65rem] leading-tight text-ink">
        How do vaccines train the immune system?
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          ["who.int", "Vaccines and immunization"],
          ["nih.gov", "How vaccines work"],
          ["nature.com", "Immune memory explained"],
        ].map(([domain, title], i) => (
          <div key={domain} className="rounded-lg border border-line bg-raised px-2.5 py-2">
            <p className="text-[10.5px] leading-snug text-ink-soft line-clamp-2">{title}</p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-ink-muted">
              <span className="grid place-items-center w-3.5 h-3.5 rounded-[4px] bg-hover text-[8px] text-amber">
                {i + 1}
              </span>
              {domain}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 space-y-2 text-[13px] leading-relaxed text-ink-soft">
        <p>
          A vaccine shows your immune system a harmless piece or copy of a germ, so it can
          build antibodies and memory cells without you getting sick
          <span className="ml-1 inline-grid place-items-center w-4 h-4 rounded bg-amber-wash text-[9px] text-amber align-[1px]">1</span>
        </p>
        <p className="text-ink-muted">
          If the real germ shows up later, those memory cells respond within days
          <span className="ml-1 inline-grid place-items-center w-4 h-4 rounded bg-amber-wash text-[9px] text-amber align-[1px]">2</span>
        </p>
      </div>
    </div>
  </div>
);

const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] bg-canvas">
    <main className="flex flex-col px-6 py-8 sm:px-10">
      <Logo />
      <div className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-[380px] animate-rise">
          <h1 className="font-serif text-[2.6rem] leading-[1.05] tracking-[-0.01em] text-ink">{title}</h1>
          <p className="mt-3 text-[15px] text-ink-muted">{subtitle}</p>
          <div className="mt-9">{children}</div>
          <p className="mt-8 text-sm text-ink-muted">{footer}</p>
        </div>
      </div>
      <p className="text-xs text-ink-faint">Answers grounded in live web sources.</p>
    </main>

    <aside className="relative hidden lg:flex items-center justify-center overflow-hidden border-l border-line bg-panel grain p-12">
      <div
        className="absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(236,233,220,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(236,233,220,0.035) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
        aria-hidden="true"
      />
      <div className="relative flex w-full flex-col items-center gap-10">
        <PreviewCard />
        <p className="max-w-sm text-center text-sm leading-relaxed text-ink-muted">
          Ask in plain words. Get a clear answer with the sources it came from, so you can
          check every claim.
        </p>
      </div>
    </aside>
  </div>
);

export const Field = ({ label, id, hint, type = "text", ...props }) => {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[13px] font-medium text-ink-soft">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? "text" : type}
          className="w-full h-11 rounded-xl border border-line-strong bg-raised px-3.5 text-[15px] text-ink placeholder:text-ink-faint outline-none transition-[border-color,box-shadow,background-color] duration-200 hover:border-[rgba(236,233,220,0.2)] focus:border-amber/60 focus:bg-hover focus:shadow-[0_0_0_4px_rgba(233,173,91,0.12)] focus-visible:outline-none"
          style={isPassword ? { paddingRight: "2.75rem" } : undefined}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 grid place-items-center w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-line press"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeSlashIcon className="w-[18px] h-[18px]" /> : <EyeIcon className="w-[18px] h-[18px]" />}
          </button>
        )}
      </div>
      {hint}
    </div>
  );
};

export const SubmitButton = ({ loading, children, loadingText }) => (
  <button
    type="submit"
    disabled={loading}
    className="press relative flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-amber text-[15px] font-medium text-[#1a1206] hover:bg-amber-bright disabled:opacity-70 disabled:cursor-wait"
  >
    {loading && (
      <span className="w-4 h-4 rounded-full border-2 border-[#1a1206]/25 border-t-[#1a1206] animate-spin" />
    )}
    {loading ? loadingText : children}
  </button>
);

export const FormError = ({ message }) =>
  message ? (
    <p
      role="alert"
      className="animate-pop rounded-xl border border-danger/25 bg-danger-wash px-3.5 py-2.5 text-sm text-danger"
    >
      {message}
    </p>
  ) : null;

export default AuthLayout;

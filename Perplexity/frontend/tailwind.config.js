/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm near-black canvas with layered surfaces
        canvas: "#0c0c0b",
        panel: "#121211",
        raised: "#191917",
        hover: "#21211e",
        line: {
          DEFAULT: "rgba(236, 233, 220, 0.08)",
          strong: "rgba(236, 233, 220, 0.14)",
        },
        ink: {
          DEFAULT: "#ecebe4",
          soft: "#b4b2a8",
          muted: "#7a7870",
          faint: "#55534d",
        },
        amber: {
          DEFAULT: "#e9ad5b",
          bright: "#f3c27f",
          deep: "#c78a3a",
          wash: "rgba(233, 173, 91, 0.10)",
          line: "rgba(233, 173, 91, 0.28)",
        },
        danger: {
          DEFAULT: "#f08a7e",
          wash: "rgba(240, 138, 126, 0.10)",
        },
      },
      fontFamily: {
        sans: ["Geist", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        serif: ["Instrument Serif", "ui-serif", "Georgia", "serif"],
        mono: ["Geist Mono", "ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      maxWidth: {
        thread: "46rem",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fade: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pop: {
          "0%": { opacity: "0", transform: "scale(0.96) translateY(-4px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
        wave: {
          "0%, 100%": { transform: "scaleY(0.35)" },
          "50%": { transform: "scaleY(1)" },
        },
      },
      animation: {
        rise: "rise 0.55s cubic-bezier(0.16, 1, 0.3, 1) both",
        fade: "fade 0.4s ease-out both",
        pop: "pop 0.18s cubic-bezier(0.16, 1, 0.3, 1) both",
        shimmer: "shimmer 2.2s linear infinite",
        blink: "blink 1s step-end infinite",
        wave: "wave 0.9s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

import { useEffect, useState } from "react";
import { subscribeToasts } from "../lib/toast";

const Toaster = () => {
  const [items, setItems] = useState([]);

  useEffect(
    () =>
      subscribeToasts((item) => {
        setItems((prev) => [...prev.slice(-2), item]);
        setTimeout(() => {
          setItems((prev) => prev.filter((t) => t.id !== item.id));
        }, item.duration);
      }),
    []
  );

  return (
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none"
      aria-live="polite"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={`animate-pop rounded-xl border px-4 py-2.5 text-sm shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur-md ${
            t.tone === "error"
              ? "bg-[#2a1715]/95 border-danger/30 text-danger"
              : "bg-raised/95 border-line-strong text-ink"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
};

export default Toaster;

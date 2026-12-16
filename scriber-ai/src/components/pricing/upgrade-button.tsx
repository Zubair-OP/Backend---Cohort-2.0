"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { createStripeCheckoutSessionApi } from "@/apis/billing.api";
import { ArrowRight } from "@/components/site/icons";

export function UpgradeButton({ plan = "pro", label = "Upgrade to Pro", primary = true }: { plan?: "pro" | "premium"; label?: string; primary?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClick = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await createStripeCheckoutSessionApi({ plan });
      const url = res?.data?.url;
      if (url) {
        window.location.assign(url);
        return;
      }
      setError("Checkout could not start. Please try again.");
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 500) {
        // not signed in (the API answers 401/500 without a session): sign in first, then come back
        const session = await fetch("/api/auth/me").then((r) => r.ok).catch(() => false);
        if (!session) {
          router.push("/signup?next=/pricing");
          return;
        }
      }
      setError("Checkout is not available right now. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button type="button" onClick={handleClick} disabled={loading} className={`btn btn--lg w-full ${primary ? "btn--primary" : "btn--ghost"}`}>
        {loading ? "Opening checkout…" : label} {!loading && <ArrowRight />}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutNotice() {
  const state = useSearchParams().get("checkout");
  if (state === "success") {
    return (
      <p role="status" className="mt-8 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-accent">
        Payment received. Your new plan is active; it can take a minute to show.
      </p>
    );
  }
  if (state === "cancelled") {
    return (
      <p role="status" className="mt-8 rounded-xl border border-line-strong bg-surface px-4 py-3 text-muted">
        Checkout cancelled. Nothing was charged.
      </p>
    );
  }
  return null;
}

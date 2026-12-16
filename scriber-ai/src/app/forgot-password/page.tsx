"use client";

import Link from "next/link";
import { useState } from "react";

import { forgotPasswordApi } from "@/apis/auth.api";
import { AuthShell, FormError, apiMessage } from "@/components/auth/shell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await forgotPasswordApi({ email });
      // outside production the API returns the token so the flow can be tested without email
      setDevToken(res?.data?.resetToken ?? "");
      setSent(true);
    } catch (err) {
      setError(apiMessage(err, "We could not start the reset. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset your password" lead="Enter the email you signed up with to get a reset link.">
      {sent ? (
        <div role="status" className="card m-nolift p-6">
          <p className="font-medium">Reset link created.</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            If an account exists for {email}, its reset link is ready and works for 15 minutes.
          </p>
          {devToken && (
            <Link href={`/reset-password?token=${devToken}`} className="btn btn--primary mt-5 w-full">
              Open the reset link (development only)
            </Link>
          )}
        </div>
      ) : (
        <>
          <FormError message={error} />
          <form onSubmit={handleSubmit} className="grid gap-5">
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
            </div>
            <button type="submit" disabled={loading} className="btn btn--primary btn--lg w-full">
              {loading ? "Sending…" : "Send the reset link"}
            </button>
          </form>
        </>
      )}
      <p className="mt-8 text-sm text-muted">
        Remembered it?{" "}
        <Link href="/login" className="link text-ink">
          Back to log in
        </Link>
      </p>
    </AuthShell>
  );
}

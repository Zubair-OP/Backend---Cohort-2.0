"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { resetPasswordApi } from "@/apis/auth.api";
import { AuthShell, FormError, apiMessage } from "@/components/auth/shell";
import { PasswordField } from "@/components/auth/password-field";

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setError("Password: use at least 6 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    setLoading(true);
    setError("");
    try {
      await resetPasswordApi({ token, password });
      setDone(true);
    } catch (err) {
      setError(apiMessage(err, "The reset link is invalid or has expired."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" lead="Use at least 6 characters. You will log in with it next time.">
      {done ? (
        <div role="status" className="card m-nolift p-6">
          <p className="font-medium">Your password is changed.</p>
          <Link href="/login" className="btn btn--primary mt-5 w-full">
            Log in with the new password
          </Link>
        </div>
      ) : !token ? (
        <div className="card m-nolift p-6">
          <p className="text-sm leading-relaxed text-muted">This page needs the link from your reset email.</p>
          <Link href="/forgot-password" className="btn btn--primary mt-5 w-full">
            Request a new link
          </Link>
        </div>
      ) : (
        <>
          <FormError message={error} />
          <form onSubmit={handleSubmit} className="grid gap-5">
            <PasswordField id="password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" minLength={6} />
            <PasswordField id="confirm" label="Repeat the new password" value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={6} />
            <button type="submit" disabled={loading} className="btn btn--primary btn--lg w-full">
              {loading ? "Saving…" : "Save the new password"}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}

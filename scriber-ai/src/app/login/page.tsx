"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { loginApi } from "@/apis/auth.api";
import { AuthShell, FormError, apiMessage, safeNext } from "@/components/auth/shell";
import { PasswordField } from "@/components/auth/password-field";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await loginApi({ email, password, rememberMe });
      const next = safeNext(new URLSearchParams(window.location.search).get("next"));
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(apiMessage(err, "Login failed. Check your email and password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Log in to Scriber" lead="Pick up your resume and check its ATS score.">
      <FormError message={error} />
      <form onSubmit={handleSubmit} className="grid gap-5" noValidate={false}>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>
        <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />

        <div className="flex items-center justify-between">
          <label htmlFor="remember-me" className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-muted">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 accent-[var(--p-accent)]"
            />
            Keep me logged in for 30 days
          </label>
          <Link href="/forgot-password" className="link text-sm">
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={loading} className="btn btn--primary btn--lg w-full">
          {loading ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="mt-8 text-sm text-muted">
        New to Scriber?{" "}
        <Link href="/signup" className="link text-ink">
          Create a free account
        </Link>
      </p>
    </AuthShell>
  );
}

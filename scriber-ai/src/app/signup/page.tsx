"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { registerApi } from "@/apis/auth.api";
import { AuthShell, FormError, apiMessage, safeNext } from "@/components/auth/shell";
import { PasswordField } from "@/components/auth/password-field";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password: use at least 6 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      // the register API signs the new user in, so go straight on
      await registerApi({ name, email, password });
      router.push(safeNext(new URLSearchParams(window.location.search).get("next")));
      router.refresh();
    } catch (err) {
      setError(apiMessage(err, "Sign-up failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create a free account" lead="Free forever for building and downloading resumes. No card needed.">
      <FormError message={error} />
      <form onSubmit={handleSubmit} className="grid gap-5">
        <div>
          <label className="label" htmlFor="fullname">
            Full name
          </label>
          <input id="fullname" type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        </div>
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          minLength={6}
          hint="At least 6 characters."
        />
        <button type="submit" disabled={loading} className="btn btn--primary btn--lg w-full">
          {loading ? "Creating your account…" : "Create my account"}
        </button>
      </form>
      <p className="mt-8 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="link text-ink">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { CheckIcon } from "@heroicons/react/20/solid";
import { useAuth } from "../hooks/useAuth";
import AuthLayout, { Field, FormError, SubmitButton } from "../components/AuthLayout";

// Mirrors the backend validator so users see the rules before submitting.
const PASSWORD_RULES = [
  { label: "8+ characters", test: (p) => p.length >= 8 },
  { label: "Uppercase", test: (p) => /[A-Z]/.test(p) },
  { label: "Lowercase", test: (p) => /[a-z]/.test(p) },
  { label: "Number", test: (p) => /\d/.test(p) },
];

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

const Register = () => {
  const [formData, setFormData] = useState({ username: "", email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { handleRegister } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!USERNAME_PATTERN.test(formData.username)) {
      setError("Username must be 3 to 30 characters: letters, numbers or underscore.");
      return;
    }
    if (!PASSWORD_RULES.every((rule) => rule.test(formData.password))) {
      setError("Password needs 8+ characters with an uppercase letter, a lowercase letter and a number.");
      return;
    }

    setSubmitting(true);
    const result = await handleRegister(formData.username, formData.email, formData.password);
    setSubmitting(false);

    if (result.success) {
      navigate("/", { replace: true });
    } else {
      setError(result.error);
    }
  };

  const passwordHint = (
    <ul className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(formData.password);
        return (
          <li
            key={rule.label}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] transition-colors duration-200 ${
              ok ? "border-amber-line bg-amber-wash text-amber" : "border-line text-ink-muted"
            }`}
          >
            <CheckIcon className={`w-3 h-3 transition-opacity ${ok ? "opacity-100" : "opacity-30"}`} />
            {rule.label}
          </li>
        );
      })}
    </ul>
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free to use. Your threads are saved to your account."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-amber">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <Field
          id="register-username"
          label="Username"
          name="username"
          value={formData.username}
          onChange={handleChange}
          placeholder="e.g. ada_lovelace"
          autoComplete="username"
          maxLength={30}
          required
          autoFocus
        />
        <Field
          id="register-email"
          label="Email"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <Field
          id="register-password"
          label="Password"
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Create a password"
          autoComplete="new-password"
          maxLength={128}
          required
          hint={passwordHint}
        />
        <FormError message={error} />
        <SubmitButton loading={submitting} loadingText="Creating account">
          Create account
        </SubmitButton>
      </form>
    </AuthLayout>
  );
};

export default Register;

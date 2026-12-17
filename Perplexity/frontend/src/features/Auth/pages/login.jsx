import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import AuthLayout, { Field, FormError, SubmitButton } from "../components/AuthLayout";

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { handleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    const result = await handleLogin(formData.email, formData.password);
    setSubmitting(false);

    if (result.success) {
      navigate(location.state?.from || "/", { replace: true });
    } else {
      setError(result.error);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up your threads where you left off."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-amber">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate={false}>
        <Field
          id="login-email"
          label="Email"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="you@example.com"
          autoComplete="email"
          required
          autoFocus
        />
        <Field
          id="login-password"
          label="Password"
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Your password"
          autoComplete="current-password"
          required
        />
        <FormError message={error} />
        <SubmitButton loading={submitting} loadingText="Signing in">
          Sign in
        </SubmitButton>
      </form>
    </AuthLayout>
  );
};

export default Login;

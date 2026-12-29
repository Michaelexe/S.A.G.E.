import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { authAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { problemText, useTitle } from "../lib/hooks";
import { Field, Notice, PasswordInput } from "../ui";

/* Sign in and create account share one form. SignedOut sends the person on
   as soon as a session starts. */
export default function SignIn({ creating = false }) {
  useTitle(creating ? "Create account" : "Sign in");
  const { login } = useAuth();
  const { state } = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const bind = (id) => ({
    id,
    value: form[id],
    required: true,
    onChange: (e) => setForm({ ...form, [id]: e.target.value }),
  });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    const details = { ...form, name: form.name.trim(), email: form.email.trim() };
    try {
      const { data } = await (creating
        ? authAPI.register(details)
        : authAPI.login(details));
      login(data);
    } catch (err) {
      const wrong = err.response?.status === 401;
      setError(
        wrong
          ? "That email and password don't match. Check both and try again."
          : problemText(err, "Something went wrong. Try again.")
      );
      setSending(false);
    }
  };

  return (
    <div className="auth">
      <h1>{creating ? "Create your account" : "Sign in"}</h1>
      <p className="muted">
        {creating
          ? "One account for every club and event on campus."
          : state?.from
          ? "Sign in to open that page."
          : "Pick up where you left off."}
      </p>
      <form className="form" onSubmit={submit}>
        {creating && (
          <Field id="name" label="Full name">
            <input className="input" autoComplete="name" {...bind("name")} />
          </Field>
        )}
        <Field id="email" label="Email">
          <input className="input" type="email" autoComplete="email" {...bind("email")} />
        </Field>
        <Field id="password" label="Password">
          <PasswordInput
            autoComplete={creating ? "new-password" : "current-password"}
            {...bind("password")}
          />
        </Field>
        <Notice>{error}</Notice>
        <button className="btn btn-main btn-wide" disabled={sending}>
          {sending ? "One moment" : creating ? "Create account" : "Sign in"}
        </button>
      </form>
      <p>
        {creating ? "Already have an account? " : "New here? "}
        <Link to={creating ? "/login" : "/register"} state={state}>
          {creating ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

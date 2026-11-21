import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../services/api.js";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-page">
      <h1>Create your account</h1>
      <form className="form-card" onSubmit={handleSubmit}>
        {error && <p className="notice error">{error}</p>}
        <label>Name
          <input required maxLength="100" autoComplete="name" value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </label>
        <label>Email
          <input type="email" required autoComplete="email" value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })} />
        </label>
        <label>Password
          <input type="password" required minLength="8" autoComplete="new-password" value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })} />
        </label>
        <button disabled={submitting}>{submitting ? "Creating account..." : "Register"}</button>
        <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </section>
  );
}

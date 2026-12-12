import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ShieldAlert, LogIn, AlertCircle } from "lucide-react";
import { useAuth } from "../services/authService";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Unable to sign in. Please verify your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <header className="public-navbar">
        <Link to="/" className="brand-link">
          <span className="brand-logo-box">
            <ShieldAlert size={20} />
          </span>
          <span>
            Rescue<span className="brand-accent">Connect</span>
          </span>
        </Link>
        <div className="public-nav-actions">
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            Dashboard
          </Link>
          <Link to="/register" className="btn btn-primary btn-sm">
            Create Account
          </Link>
        </div>
      </header>

      <main className="auth-container">
        <div className="auth-card">
          <div style={{ marginBottom: "1.4rem" }}>
            <h1 style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--blue-900)" }}>
              Sign in to RescueConnect
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.3rem" }}>
              Access personalized emergency reporting, volunteer tasks, donor preferences, or admin controls.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger">
              <div className="alert-content">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", marginTop: "0.4rem" }}
              disabled={submitting}
            >
              <LogIn size={17} />
              <span>{submitting ? "Signing In..." : "Sign In"}</span>
            </button>
          </form>

          <p style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: "1.15rem" }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ fontWeight: 600 }}>
              Register as Citizen or Volunteer
            </Link>
          </p>

          <div className="demo-creds-box">
            <strong>Seeded Demo Accounts (MySQL seed):</strong>
            <div style={{ marginTop: "0.35rem", display: "grid", gap: "0.2rem" }}>
              <div>Admin: <code>admin@rescueconnect.org</code> / <code>Admin@123</code></div>
              <div>Citizen: <code>user@rescueconnect.org</code> / <code>Citizen@123</code></div>
              <div>Volunteer: <code>volunteer@rescueconnect.org</code> / <code>Volunteer@123</code></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

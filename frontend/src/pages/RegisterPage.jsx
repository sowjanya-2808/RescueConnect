import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, UserPlus, AlertCircle } from "lucide-react";
import { useAuth } from "../services/authService";

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
    phone: "",
    city: "",
    blood_group: "",
    role: "user",
    skills: "",
    donor_consent: false,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        city: form.city,
        blood_group: form.blood_group || null,
        role: form.role, // Strictly 'user' or 'volunteer'
        skills: form.role === "volunteer" ? form.skills : undefined,
        donor_consent: form.donor_consent,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Registration failed. Please review your details.");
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
          <Link to="/login" className="btn btn-outline btn-sm">
            Login
          </Link>
        </div>
      </header>

      <main className="auth-container">
        <div className="auth-card wide">
          <div style={{ marginBottom: "1.25rem" }}>
            <h1 style={{ fontSize: "1.55rem", fontWeight: 800, color: "var(--blue-900)" }}>
              Create Your RescueConnect Account
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
              Register as a Citizen or Relief Volunteer. Administrator accounts are provisioned internally only.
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
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">
                  Full Name *
                </label>
                <input
                  id="reg-name"
                  name="full_name"
                  className="form-control"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="e.g. Neha Verma"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">
                  Email Address *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  name="email"
                  className="form-control"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">
                  Phone Number
                </label>
                <input
                  id="reg-phone"
                  name="phone"
                  className="form-control"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91-98000-12345"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-city">
                  City / Area
                </label>
                <input
                  id="reg-city"
                  name="city"
                  className="form-control"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="e.g. Bengaluru"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-blood">
                  Blood Group (Optional)
                </label>
                <select
                  id="reg-blood"
                  name="blood_group"
                  className="form-control"
                  value={form.blood_group}
                  onChange={handleChange}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg || "none"} value={bg}>
                      {bg || "Prefer not to specify"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-role">
                  Account Type *
                </label>
                <select
                  id="reg-role"
                  name="role"
                  className="form-control"
                  value={form.role}
                  onChange={handleChange}
                >
                  <option value="user">Citizen / Standard User</option>
                  <option value="volunteer">Disaster Relief Volunteer</option>
                </select>
              </div>
            </div>

            {form.role === "volunteer" && (
              <div className="form-group">
                <label className="form-label" htmlFor="reg-skills">
                  Volunteer Skills &amp; Certifications
                </label>
                <input
                  id="reg-skills"
                  name="skills"
                  className="form-control"
                  value={form.skills}
                  onChange={handleChange}
                  placeholder="e.g. First Aid, Swimming, Logistics, Radio Operation"
                />
              </div>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">
                  Password * (min 6 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  name="password"
                  className="form-control"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">
                  Confirm Password *
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  name="confirm_password"
                  className="form-control"
                  value={form.confirm_password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {form.blood_group && (
              <div className="form-group">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    name="donor_consent"
                    checked={form.donor_consent}
                    onChange={handleChange}
                  />
                  <span>
                    I consent to list my blood group and share my phone contact in the Blood Donor
                    Finder during emergencies.
                  </span>
                </label>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", marginTop: "0.35rem" }}
              disabled={submitting}
            >
              <UserPlus size={17} />
              <span>{submitting ? "Creating Account..." : "Register Account"}</span>
            </button>
          </form>

          <p style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: "1rem" }}>
            Already registered?{" "}
            <Link to="/login" style={{ fontWeight: 600 }}>
              Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

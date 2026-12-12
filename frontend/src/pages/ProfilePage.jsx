import React, { useEffect, useState } from "react";
import { UserCircle, Save, AlertTriangle } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";
import { useAuth } from "../services/authService";

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    blood_group: user?.blood_group || "",
    donor_consent: false,
    is_donor_available: true,
  });
  const [volunteerInfo, setVolunteerInfo] = useState(null);
  const [myReports, setMyReports] = useState([]);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfileDetails() {
      try {
        const [me, repRes] = await Promise.all([
          refreshProfile(),
          apiRequest("/reports/my"),
        ]);
        if (me?.user) {
          setForm({
            full_name: me.user.full_name || "",
            phone: me.user.phone || "",
            city: me.user.city || "",
            blood_group: me.user.blood_group || "",
            donor_consent: Boolean(me.donor_profile?.consent_to_share),
            is_donor_available: me.donor_profile ? Boolean(me.donor_profile.is_available) : true,
          });
          setVolunteerInfo(me.volunteer_profile || null);
        }
        setMyReports(repRes?.reports || []);
      } catch {
        // Keep current cached user state if offline
      }
    }
    loadProfileDetails();
  }, [refreshProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      await apiRequest("/auth/profile", {
        method: "PUT",
        body: {
          full_name: form.full_name,
          phone: form.phone,
          city: form.city,
          blood_group: form.blood_group || null,
          donor_consent: form.donor_consent,
          is_donor_available: form.is_donor_available,
        },
      });
      await refreshProfile();
      setMessage({ type: "success", text: "Profile and donor preferences updated." });
    } catch (err) {
      setMessage({ type: "danger", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Profile</h1>
          <p className="page-description">
            Manage your personal contact information, blood donor sharing consent, and submitted incident history.
          </p>
        </div>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>
          <span>{message.text}</span>
        </div>
      )}

      <div className="dashboard-split">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Information</h2>
              <p className="card-subtitle">
                Account Role: <strong style={{ textTransform: "uppercase" }}>{user?.role}</strong> • {user?.email}
              </p>
            </div>
            <UserCircle size={24} color="#0f4c81" />
          </div>

          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-name">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  className="form-control"
                  value={form.full_name}
                  onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-phone">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-city">
                  City
                </label>
                <input
                  id="prof-city"
                  className="form-control"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-bg">
                  Blood Group
                </label>
                <select
                  id="prof-bg"
                  className="form-control"
                  value={form.blood_group}
                  onChange={(e) => setForm((p) => ({ ...p, blood_group: e.target.value }))}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg || "none"} value={bg}>
                      {bg || "Not specified"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {form.blood_group && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", marginBottom: "1rem" }}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.donor_consent}
                    onChange={(e) => setForm((p) => ({ ...p, donor_consent: e.target.checked }))}
                  />
                  <span>Consent to display my phone/email in Blood Donor Finder</span>
                </label>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.is_donor_available}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_donor_available: e.target.checked }))
                    }
                  />
                  <span>Available for emergency blood donation</span>
                </label>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </form>
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: "0.65rem" }}>
              Volunteer Status
            </h2>
            {volunteerInfo ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.9rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Availability:</span>
                  <StatusBadge label={volunteerInfo.availability_status} />
                </div>
                <div>
                  Skills: <strong>{volunteerInfo.skills}</strong>
                </div>
                <div>
                  Verification: <strong>{volunteerInfo.verified ? "Verified Volunteer" : "Pending"}</strong>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                You are not currently registered as a relief volunteer. Visit the Volunteers page to enroll.
              </p>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">My Submitted Emergency Reports ({myReports.length})</h2>
              </div>
              <AlertTriangle size={19} color="#dc2626" />
            </div>
            {myReports.length === 0 ? (
              <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                You have not submitted any emergency reports under this account yet.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                {myReports.map((rep) => (
                  <div
                    key={rep.id}
                    style={{
                      padding: "0.75rem",
                      border: "1px solid var(--border-color)",
                      borderRadius: "var(--radius-md)",
                      background: "var(--bg-page)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.25rem" }}>
                      <strong>{rep.emergency_type}</strong>
                      <div style={{ display: "flex", gap: "0.35rem" }}>
                        <StatusBadge label={rep.severity} />
                        <StatusBadge label={rep.status} />
                      </div>
                    </div>
                    <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                      {rep.location}
                    </div>
                    {rep.admin_notes && (
                      <div style={{ fontSize: "0.8rem", color: "var(--blue-800)", marginTop: "0.3rem" }}>
                        Admin Note: {rep.admin_notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </Layout>
  );
}

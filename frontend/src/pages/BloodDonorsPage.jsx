import React, { useEffect, useMemo, useState } from "react";
import { Search, Phone, Mail, Lock, CheckCircle2, Droplets } from "lucide-react";
import Layout from "../components/Layout";
import { apiRequest } from "../services/api";
import { useAuth } from "../services/authService";
import { getCachedDataset, setCachedDataset } from "../services/offlineDb";

const BLOOD_GROUPS = ["All", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function BloodDonorsPage() {
  const { isAuthenticated, user } = useAuth();
  const [donors, setDonors] = useState([]);
  const [bloodGroup, setBloodGroup] = useState("All");
  const [cityFilter, setCityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [isCached, setIsCached] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);

  const [donorForm, setDonorForm] = useState({
    blood_group: user?.blood_group || "O+",
    city: user?.city || "",
    phone: user?.phone || "",
    consent_to_share: false,
    is_available: true,
  });
  const [saveMessage, setSaveMessage] = useState(null);

  const loadDonors = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/donors");
      const list = res.donors || [];
      setDonors(list);
      setIsCached(false);
      setCachedAt(null);
      await setCachedDataset("donors", list);
    } catch {
      const cached = await getCachedDataset("donors");
      setDonors(cached?.data || []);
      setIsCached(true);
      setCachedAt(cached?.cachedAt || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonors();
  }, []);

  const filteredDonors = useMemo(() => {
    const q = cityFilter.trim().toLowerCase();
    return donors.filter((d) => {
      if (bloodGroup !== "All" && d.blood_group !== bloodGroup) return false;
      if (!q) return true;
      return (
        d.city.toLowerCase().includes(q) ||
        (d.location || "").toLowerCase().includes(q) ||
        d.full_name.toLowerCase().includes(q)
      );
    });
  }, [donors, bloodGroup, cityFilter]);

  const handleDonorSave = async (e) => {
    e.preventDefault();
    setSaveMessage(null);
    try {
      const res = await apiRequest("/donors/profile", {
        method: "POST",
        body: donorForm,
      });
      setSaveMessage({ type: "success", text: res.message });
      await loadDonors();
    } catch (err) {
      setSaveMessage({ type: "danger", text: err.message });
    }
  };

  return (
    <Layout isShowingCached={isCached} cachedTimestamp={cachedAt}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Blood Donor Finder</h1>
          <p className="page-description">
            Search compatible blood donors by group and city. Donor contact details are shown only with explicit consent.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="filter-bar" style={{ marginBottom: "0.85rem" }}>
          <div style={{ position: "relative", flex: "1 1 260px" }}>
            <Search
              size={16}
              style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: "2.2rem" }}
              placeholder="Search by city, area, or donor name..."
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            />
          </div>
        </div>

        <div className="category-pills">
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              type="button"
              className={`pill-btn ${bloodGroup === bg ? "active" : ""}`}
              onClick={() => setBloodGroup(bg)}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      {isAuthenticated && (
        <section className="card" style={{ marginBottom: "1.25rem" }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Update My Blood Donor Consent &amp; Availability</h2>
              <p className="card-subtitle">
                Control whether emergency seekers can see your phone and email.
              </p>
            </div>
            <Droplets size={20} color="#dc2626" />
          </div>

          {saveMessage && (
            <div className={`alert alert-${saveMessage.type}`}>
              <span>{saveMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleDonorSave}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="donor-bg">
                  Blood Group
                </label>
                <select
                  id="donor-bg"
                  className="form-control"
                  value={donorForm.blood_group}
                  onChange={(e) => setDonorForm((p) => ({ ...p, blood_group: e.target.value }))}
                >
                  {BLOOD_GROUPS.filter((g) => g !== "All").map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="donor-city">
                  City
                </label>
                <input
                  id="donor-city"
                  className="form-control"
                  value={donorForm.city}
                  onChange={(e) => setDonorForm((p) => ({ ...p, city: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="donor-phone">
                  Phone Number
                </label>
                <input
                  id="donor-phone"
                  className="form-control"
                  value={donorForm.phone}
                  onChange={(e) => setDonorForm((p) => ({ ...p, phone: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", marginBottom: "0.85rem" }}>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={donorForm.consent_to_share}
                  onChange={(e) =>
                    setDonorForm((p) => ({ ...p, consent_to_share: e.target.checked }))
                  }
                />
                <span>I consent to publicly display my contact number for blood requests</span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={donorForm.is_available}
                  onChange={(e) =>
                    setDonorForm((p) => ({ ...p, is_available: e.target.checked }))
                  }
                />
                <span>Currently available to donate</span>
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-sm">
              Save Donor Preferences
            </button>
          </form>
        </section>
      )}

      {loading ? (
        <div className="card">Loading blood donors...</div>
      ) : filteredDonors.length === 0 ? (
        <div className="empty-state">No matching blood donors found.</div>
      ) : (
        <div className="grid-cards">
          {filteredDonors.map((donor) => (
            <article key={donor.id} className="card">
              <div style={{ display: "flex", gap: "0.9rem", alignItems: "center", marginBottom: "0.8rem" }}>
                <div className="blood-group-badge">{donor.blood_group}</div>
                <div>
                  <h3 className="card-title">{donor.full_name}</h3>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {donor.location ? `${donor.location}, ` : ""}
                    <strong>{donor.city}</strong>
                  </div>
                </div>
              </div>

              {donor.consent_to_share ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: "0.86rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--green-700)", fontWeight: 600 }}>
                    <CheckCircle2 size={15} />
                    <span>Contact shared with consent</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <Phone size={15} color="#dc2626" />
                    <span>{donor.phone}</span>
                  </div>
                  {donor.email && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <Mail size={15} color="#0f4c81" />
                      <span>{donor.email}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  style={{
                    padding: "0.65rem 0.8rem",
                    borderRadius: "var(--radius-md)",
                    background: "#f1f5f9",
                    border: "1px solid var(--border-color)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    fontSize: "0.83rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Lock size={15} />
                  <span>{donor.contact_notice}</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </Layout>
  );
}

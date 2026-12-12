import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Crosshair,
  Send,
  Brain,
  WifiOff,
  CheckCircle2,
  Clock,
} from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";
import { useAuth } from "../services/authService";
import { getPendingReports, queueOfflineReport } from "../services/offlineDb";
import { useOnlineStatus } from "../services/useOnlineStatus";

const EMERGENCY_TYPES = [
  "Flood",
  "Fire",
  "Earthquake",
  "Medical",
  "Building Collapse",
  "Cyclone",
  "Landslide",
  "Other",
];

const SEVERITIES = ["Low", "Medium", "High", "Critical"];

export default function ReportEmergencyPage() {
  const { user } = useAuth();
  const { isOnline, refreshPendingCount } = useOnlineStatus();

  const [form, setForm] = useState({
    emergency_type: "Flood",
    location: "",
    latitude: "",
    longitude: "",
    severity: "High",
    affected_people: 5,
    description: "",
    reporter_name: user?.full_name || "",
    reporter_phone: user?.phone || "",
  });
  const [photoDataUrl, setPhotoDataUrl] = useState(null);
  const [aiPreview, setAiPreview] = useState(null);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const refreshLocalQueue = async () => {
    const list = await getPendingReports();
    setPendingQueue(list);
    await refreshPendingCount();
  };

  useEffect(() => {
    refreshLocalQueue();
    const handler = () => refreshLocalQueue();
    window.addEventListener("rescueconnect:sync-complete", handler);
    return () => window.removeEventListener("rescueconnect:sync-complete", handler);
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        reporter_name: prev.reporter_name || user.full_name || "",
        reporter_phone: prev.reporter_phone || user.phone || "",
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoDataUrl(null);
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setStatusMessage({ type: "danger", text: "Photo must be under 4 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setStatusMessage({ type: "warning", text: "Geolocation is not supported by this browser." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setStatusMessage({ type: "info", text: "GPS coordinates attached." });
      },
      () => {
        setStatusMessage({ type: "warning", text: "Unable to read GPS location. Enter address manually." });
      }
    );
  };

  const handleAiPreview = async () => {
    if (!isOnline) {
      setStatusMessage({
        type: "warning",
        text: "AI prioritization server analysis requires an internet connection.",
      });
      return;
    }
    try {
      const res = await apiRequest("/ai/analyze", {
        method: "POST",
        body: {
          emergency_type: form.emergency_type,
          severity: form.severity,
          affected_people: Number(form.affected_people) || 1,
          description: form.description,
        },
      });
      setAiPreview(res.analysis);
    } catch (err) {
      setStatusMessage({ type: "warning", text: err.message });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    setSubmitting(true);

    const payload = {
      emergency_type: form.emergency_type,
      location: form.location.trim(),
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      severity: form.severity,
      affected_people: Number(form.affected_people) || 1,
      description: form.description.trim(),
      reporter_name: form.reporter_name.trim(),
      reporter_phone: form.reporter_phone.trim(),
      photo_data: photoDataUrl || null,
    };

    const saveOffline = async () => {
      await queueOfflineReport(payload);
      window.dispatchEvent(new Event("rescueconnect:queue-updated"));
      await refreshLocalQueue();
      setStatusMessage({
        type: "warning",
        text: "No live connection detected. Your emergency report has been stored locally in IndexedDB and will automatically sync when internet returns.",
      });
      setForm((prev) => ({ ...prev, location: "", description: "" }));
      setPhotoDataUrl(null);
    };

    try {
      if (!navigator.onLine) {
        await saveOffline();
        return;
      }

      const res = await apiRequest("/reports", {
        method: "POST",
        body: payload,
      });
      setAiPreview(res.ai_analysis || null);
      setStatusMessage({
        type: "success",
        text: `Emergency report #${res.report.id} submitted to RescueConnect Command!`,
      });
      setForm((prev) => ({ ...prev, location: "", description: "" }));
      setPhotoDataUrl(null);
    } catch (err) {
      if (err.isNetworkError || !navigator.onLine) {
        await saveOffline();
      } else {
        setStatusMessage({ type: "danger", text: err.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Report an Emergency</h1>
          <p className="page-description">
            Submit urgent incident reports online or queue them safely in IndexedDB when offline.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className={`alert alert-${statusMessage.type}`}>
          <div className="alert-content">
            {statusMessage.type === "success" ? (
              <CheckCircle2 size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            ) : (
              <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            )}
            <span>{statusMessage.text}</span>
          </div>
        </div>
      )}

      <div className="report-split">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Incident Details</h2>
              <p className="card-subtitle">
                {isOnline
                  ? "Connected — report will be prioritized immediately by Scikit-learn AI."
                  : "Offline Mode — report will be saved to IndexedDB for automatic sync."}
              </p>
            </div>
            {!isOnline && (
              <span className="badge badge-red">
                <WifiOff size={13} />
                <span>Offline Queue</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="rep-type">
                  Emergency Type *
                </label>
                <select
                  id="rep-type"
                  name="emergency_type"
                  className="form-control"
                  value={form.emergency_type}
                  onChange={handleChange}
                >
                  {EMERGENCY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-severity">
                  Severity Level *
                </label>
                <select
                  id="rep-severity"
                  name="severity"
                  className="form-control"
                  value={form.severity}
                  onChange={handleChange}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-people">
                  Estimated Affected People *
                </label>
                <input
                  id="rep-people"
                  type="number"
                  min="1"
                  max="100000"
                  name="affected_people"
                  className="form-control"
                  value={form.affected_people}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-location">
                  Location / Landmark *
                </label>
                <input
                  id="rep-location"
                  name="location"
                  className="form-control"
                  placeholder="Street, neighborhood, or landmark"
                  value={form.location}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="rep-lat">
                  Latitude (Optional)
                </label>
                <input
                  id="rep-lat"
                  name="latitude"
                  className="form-control"
                  placeholder="e.g. 12.9716"
                  value={form.latitude}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-lng">
                  Longitude (Optional)
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    id="rep-lng"
                    name="longitude"
                    className="form-control"
                    placeholder="e.g. 77.5946"
                    value={form.longitude}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleGetLocation}
                    title="Fill GPS Coordinates"
                  >
                    <Crosshair size={16} />
                    <span>GPS</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rep-desc">
                Situation Description * (min 10 characters)
              </label>
              <textarea
                id="rep-desc"
                name="description"
                className="form-control"
                placeholder="Describe injuries, trapped individuals, water level, fire spread, or urgent supply needs..."
                value={form.description}
                onChange={handleChange}
                required
                minLength={10}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="rep-name">
                  Reporter Name
                </label>
                <input
                  id="rep-name"
                  name="reporter_name"
                  className="form-control"
                  value={form.reporter_name}
                  onChange={handleChange}
                  placeholder="Your name"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-phone">
                  Callback Phone
                </label>
                <input
                  id="rep-phone"
                  name="reporter_phone"
                  className="form-control"
                  value={form.reporter_phone}
                  onChange={handleChange}
                  placeholder="+91-..."
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rep-photo">
                Optional Incident Photo (max 4 MB)
              </label>
              <input
                id="rep-photo"
                type="file"
                accept="image/*"
                className="form-control"
                onChange={handlePhotoChange}
              />
              {photoDataUrl && (
                <img src={photoDataUrl} alt="Incident preview" className="photo-preview" />
              )}
            </div>

            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.6rem" }}>
              <button type="submit" className="btn btn-danger" disabled={submitting}>
                <Send size={16} />
                <span>
                  {submitting
                    ? "Submitting..."
                    : isOnline
                    ? "Submit Emergency Report"
                    : "Save Report Offline"}
                </span>
              </button>
              <button type="button" className="btn btn-outline" onClick={handleAiPreview}>
                <Brain size={16} />
                <span>Preview AI Priority</span>
              </button>
            </div>
          </form>
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">AI Priority &amp; Demand Estimate</h2>
                <p className="card-subtitle">Scikit-learn triage prediction</p>
              </div>
              <Brain size={20} color="#0f4c81" />
            </div>

            {aiPreview ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>Predicted Priority:</span>
                  <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
                    <StatusBadge label={aiPreview.priority_label} />
                    <span className="badge badge-blue">Score: {aiPreview.priority_score}/100</span>
                  </div>
                </div>

                <div style={{ background: "var(--bg-blue-soft)", padding: "0.85rem", borderRadius: "var(--radius-md)" }}>
                  <div style={{ fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.45rem", color: "var(--blue-900)" }}>
                    Estimated Resource Demand
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.45rem", fontSize: "0.84rem" }}>
                    <div>Medical Kits: <strong>{aiPreview.estimated_demand.medical_kits}</strong></div>
                    <div>Food &amp; Water: <strong>{aiPreview.estimated_demand.food_water_packs}</strong></div>
                    <div>Rescue Staff: <strong>{aiPreview.estimated_demand.rescue_personnel}</strong></div>
                    <div>Shelter Beds: <strong>{aiPreview.estimated_demand.shelter_beds}</strong></div>
                  </div>
                </div>

                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.84rem", marginBottom: "0.3rem" }}>
                    Recommended Resource Types:
                  </div>
                  <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                    {aiPreview.recommended_resources?.map((cat) => (
                      <span key={cat} className="badge badge-blue">
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Fill in the emergency details and click <strong>Preview AI Priority</strong> or
                submit the report online to compute urgency score and resource demand.
              </p>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pending Offline Queue ({pendingQueue.length})</h2>
                <p className="card-subtitle">Stored in IndexedDB on this device</p>
              </div>
              <Clock size={19} color="#d97706" />
            </div>

            {pendingQueue.length === 0 ? (
              <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                No reports currently waiting in the offline queue.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                {pendingQueue.map((item) => (
                  <div
                    key={item.client_offline_id}
                    style={{
                      padding: "0.7rem",
                      border: "1px solid #fde68a",
                      background: "var(--bg-amber-soft)",
                      borderRadius: "var(--radius-md)",
                      fontSize: "0.84rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.2rem" }}>
                      <strong>{item.emergency_type}</strong>
                      <StatusBadge label={item.severity} />
                    </div>
                    <div>{item.location}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                      Queued at {new Date(item.queuedAt).toLocaleString()}
                    </div>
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

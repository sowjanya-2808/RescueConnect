import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  Home,
  PhoneCall,
  BookOpen,
  Clock,
  MapPin,
  Brain,
} from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";
import {
  getCachedDataset,
  setCachedDataset,
  getEmergencyContactsOffline,
  getSafetyGuidesOffline,
} from "../services/offlineDb";
import { useOnlineStatus } from "../services/useOnlineStatus";

export default function DashboardPage() {
  const { pendingCount } = useOnlineStatus();
  const [reports, setReports] = useState([]);
  const [resources, setResources] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [guides, setGuides] = useState([]);
  const [isCached, setIsCached] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      const [offlineContacts, offlineGuides] = await Promise.all([
        getEmergencyContactsOffline(),
        getSafetyGuidesOffline(),
      ]);
      if (active) {
        setContacts(offlineContacts);
        setGuides(offlineGuides);
      }

      try {
        const [repRes, resRes, shRes] = await Promise.all([
          apiRequest("/reports"),
          apiRequest("/resources"),
          apiRequest("/shelters"),
        ]);
        if (!active) return;

        const rList = repRes.reports || [];
        const resList = resRes.resources || [];
        const sList = shRes.shelters || [];

        setReports(rList);
        setResources(resList);
        setShelters(sList);
        setIsCached(false);
        setCachedAt(null);

        await Promise.all([
          setCachedDataset("reports", rList),
          setCachedDataset("resources", resList),
          setCachedDataset("shelters", sList),
        ]);
      } catch {
        const [cRep, cRes, cSh] = await Promise.all([
          getCachedDataset("reports"),
          getCachedDataset("resources"),
          getCachedDataset("shelters"),
        ]);
        if (!active) return;

        setReports(cRep?.data || []);
        setResources(cRes?.data || []);
        setShelters(cSh?.data || []);
        const latestTime = cRep?.cachedAt || cRes?.cachedAt || cSh?.cachedAt || null;
        setIsCached(true);
        setCachedAt(latestTime);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [pendingCount]);

  const activeReports = reports.filter((r) => r.status !== "Resolved" && r.status !== "Dismissed");
  const openShelterBeds = shelters.reduce((sum, s) => sum + Number(s.available_spaces || 0), 0);
  const availableResources = resources.filter((r) => r.availability_status === "Available").length;

  return (
    <Layout isShowingCached={isCached} cachedTimestamp={cachedAt}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Emergency Operations Dashboard</h1>
          <p className="page-description">
            Real-time overview of active emergency alerts, relief capacity, and offline safety tools.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <Link to="/report-emergency" className="btn btn-danger">
            <AlertTriangle size={17} />
            <span>Report Emergency</span>
          </Link>
          <Link to="/map" className="btn btn-outline">
            <MapPin size={17} />
            <span>Open Map</span>
          </Link>
        </div>
      </div>

      <section className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Active Incidents</div>
            <div className="stat-value">{activeReports.length}</div>
          </div>
          <div className="stat-icon red">
            <AlertTriangle size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Available Resources</div>
            <div className="stat-value">{availableResources}</div>
          </div>
          <div className="stat-icon blue">
            <Building2 size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Open Shelter Beds</div>
            <div className="stat-value">{openShelterBeds}</div>
          </div>
          <div className="stat-icon green">
            <Home size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Queued Offline Reports</div>
            <div className="stat-value">{pendingCount}</div>
          </div>
          <div className="stat-icon amber">
            <Clock size={22} />
          </div>
        </div>
      </section>

      <div className="dashboard-split">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Emergency Reports (AI Prioritized)</h2>
              <p className="card-subtitle">
                Sorted by Scikit-learn priority score and recency
              </p>
            </div>
            <Link to="/report-emergency" className="btn btn-outline btn-sm">
              + New Report
            </Link>
          </div>

          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading emergency reports...</p>
          ) : reports.length === 0 ? (
            <div className="empty-state">
              No cached or live emergency reports available yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {reports.slice(0, 5).map((report) => (
                <div
                  key={report.id || report.client_offline_id}
                  style={{
                    border: "1px solid var(--border-color)",
                    borderRadius: "var(--radius-md)",
                    padding: "0.85rem",
                    background: "var(--bg-page)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.35rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                      <strong>{report.emergency_type}</strong>
                      <StatusBadge label={report.severity} />
                      <StatusBadge label={report.status} />
                    </div>
                    {report.ai_priority_score !== null && report.ai_priority_score !== undefined && (
                      <span className="badge badge-blue">
                        <Brain size={12} />
                        <span>AI Priority: {report.ai_priority_score}</span>
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    {report.description}
                  </p>
                  <div style={{ fontSize: "0.79rem", color: "var(--text-muted)" }}>
                    Location: <strong>{report.location}</strong> • Affected: {report.affected_people}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Cached Emergency Helplines</h2>
                <p className="card-subtitle">Always stored locally in IndexedDB</p>
              </div>
              <PhoneCall size={19} color="#dc2626" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {contacts.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.5rem 0.65rem",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.86rem" }}>{c.service}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{c.notes}</div>
                  </div>
                  <span className="badge badge-red">{c.number}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Offline Safety Instructions</h2>
                <p className="card-subtitle">Quick action checklist during disasters</p>
              </div>
              <BookOpen size={19} color="#0f4c81" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {guides.slice(0, 3).map((g) => (
                <div key={g.id} style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "0.6rem" }}>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--blue-800)", marginBottom: "0.25rem" }}>
                    {g.title}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.81rem", color: "var(--text-secondary)" }}>
                    {g.steps.slice(0, 2).map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}

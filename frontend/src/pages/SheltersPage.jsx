import React, { useEffect, useMemo, useState } from "react";
import { Home, MapPin, Phone, Search } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";
import { useAuth } from "../services/authService";
import { getCachedDataset, setCachedDataset } from "../services/offlineDb";

export default function SheltersPage() {
  const { isAdmin } = useAuth();
  const [shelters, setShelters] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [isCached, setIsCached] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);
  const [editingSpaces, setEditingSpaces] = useState({});
  const [feedback, setFeedback] = useState(null);

  const loadShelters = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/shelters");
      const list = res.shelters || [];
      setShelters(list);
      const map = {};
      list.forEach((s) => {
        map[s.id] = s.available_spaces;
      });
      setEditingSpaces(map);
      setIsCached(false);
      setCachedAt(null);
      await setCachedDataset("shelters", list);
    } catch {
      const cached = await getCachedDataset("shelters");
      const list = cached?.data || [];
      setShelters(list);
      setIsCached(true);
      setCachedAt(cached?.cachedAt || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShelters();
  }, []);

  const filteredShelters = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return shelters.filter((s) => {
      if (statusFilter !== "All" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
      );
    });
  }, [shelters, searchTerm, statusFilter]);

  const handleUpdateSpaces = async (shelterId) => {
    setFeedback(null);
    try {
      const res = await apiRequest(`/shelters/${shelterId}/availability`, {
        method: "PUT",
        body: { available_spaces: Number(editingSpaces[shelterId]) },
      });
      setFeedback({ type: "success", text: `${res.shelter.name} availability updated.` });
      await loadShelters();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  return (
    <Layout isShowingCached={isCached} cachedTimestamp={cachedAt}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Disaster Relief Shelters</h1>
          <p className="page-description">
            Inspect emergency shelter locations, total bed capacity, available spaces, and on-site facilities.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div style={{ position: "relative", flex: "1 1 260px" }}>
            <Search
              size={16}
              style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: "2.2rem" }}
              placeholder="Search shelters by name or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: "auto", minWidth: "170px" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Near Full">Near Full</option>
            <option value="Full">Full</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="card">Loading shelters...</div>
      ) : filteredShelters.length === 0 ? (
        <div className="empty-state">No shelters match your search criteria.</div>
      ) : (
        <div className="grid-cards">
          {filteredShelters.map((shelter) => {
            const occPct = Math.min(100, Math.max(0, shelter.occupancy_percent || 0));
            const fillColor =
              shelter.status === "Full" || occPct >= 95
                ? "#dc2626"
                : occPct >= 80
                ? "#d97706"
                : "#059669";

            return (
              <article key={shelter.id} className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">{shelter.name}</h3>
                    <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                      <MapPin size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
                      {shelter.location}, <strong>{shelter.city}</strong>
                    </div>
                  </div>
                  <StatusBadge label={shelter.status} />
                </div>

                <div style={{ marginBottom: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.35rem" }}>
                    <span>
                      Available Spaces: <strong>{shelter.available_spaces}</strong>
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      Total Capacity: {shelter.total_capacity}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${occPct}%`, backgroundColor: fillColor }}
                    />
                  </div>
                </div>

                {shelter.facilities && (
                  <p style={{ fontSize: "0.83rem", color: "var(--text-secondary)", marginBottom: "0.7rem" }}>
                    <Home size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
                    {shelter.facilities}
                  </p>
                )}

                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  <Phone size={14} color="#dc2626" style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
                  <span>{shelter.contact_phone}</span>
                </div>

                {isAdmin && (
                  <div
                    style={{
                      marginTop: "0.9rem",
                      paddingTop: "0.8rem",
                      borderTop: "1px solid var(--border-color)",
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="number"
                      min="0"
                      max={shelter.total_capacity}
                      className="form-control"
                      style={{ width: "110px", padding: "0.35rem 0.55rem" }}
                      value={editingSpaces[shelter.id] ?? shelter.available_spaces}
                      onChange={(e) =>
                        setEditingSpaces((prev) => ({
                          ...prev,
                          [shelter.id]: e.target.value,
                        }))
                      }
                      aria-label={`Available spaces for ${shelter.name}`}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleUpdateSpaces(shelter.id)}
                    >
                      Update Spaces
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </Layout>
  );
}

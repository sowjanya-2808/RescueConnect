import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  Building2,
  Home,
  Users,
  Brain,
  Trash2,
  Plus,
} from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";

const TABS = [
  { id: "overview", label: "Overview & AI Demand" },
  { id: "reports", label: "Emergency Reports" },
  { id: "resources", label: "Manage Resources" },
  { id: "shelters", label: "Shelters" },
  { id: "volunteers", label: "Volunteers & Tasks" },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [resources, setResources] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reportDrafts, setReportDrafts] = useState({});
  const [shelterDrafts, setShelterDrafts] = useState({});

  const [newResource, setNewResource] = useState({
    name: "",
    category: "Hospital",
    location: "",
    city: "Bengaluru",
    latitude: "12.9716",
    longitude: "77.5946",
    contact_phone: "",
    availability_status: "Available",
    available_units: 20,
    description: "",
  });

  const [newShelter, setNewShelter] = useState({
    name: "",
    location: "",
    city: "Bengaluru",
    latitude: "12.9716",
    longitude: "77.5946",
    total_capacity: 150,
    available_spaces: 150,
    contact_phone: "",
    facilities: "Drinking Water, First Aid, Backup Power",
  });

  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    location: "",
    city: "Bengaluru",
    urgency: "High",
    required_skills: "First Aid, Logistics",
  });

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [stRes, repRes, resRes, shRes, volRes, taskRes] = await Promise.all([
        apiRequest("/admin/stats"),
        apiRequest("/admin/reports"),
        apiRequest("/resources"),
        apiRequest("/shelters"),
        apiRequest("/admin/volunteers"),
        apiRequest("/volunteers/tasks"),
      ]);
      setStats(stRes);
      const rList = repRes.reports || [];
      setReports(rList);
      const rDrafts = {};
      rList.forEach((r) => {
        rDrafts[r.id] = {
          status: r.status,
          severity: r.severity,
          admin_notes: r.admin_notes || "",
        };
      });
      setReportDrafts(rDrafts);

      setResources(resRes.resources || []);

      const sList = shRes.shelters || [];
      setShelters(sList);
      const sDrafts = {};
      sList.forEach((s) => {
        sDrafts[s.id] = {
          available_spaces: s.available_spaces,
          status: s.status,
        };
      });
      setShelterDrafts(sDrafts);

      setVolunteers(volRes.volunteers || []);
      setTasks(taskRes.tasks || []);
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const handleSaveReport = async (reportId) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/reports/${reportId}`, {
        method: "PUT",
        body: reportDrafts[reportId],
      });
      setFeedback({ type: "success", text: `Emergency report #${reportId} updated.` });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleCreateResource = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest("/admin/resources", {
        method: "POST",
        body: {
          ...newResource,
          latitude: Number(newResource.latitude),
          longitude: Number(newResource.longitude),
          available_units: Number(newResource.available_units),
        },
      });
      setFeedback({ type: "success", text: "Emergency resource added." });
      setNewResource((p) => ({ ...p, name: "", location: "", contact_phone: "", description: "" }));
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleToggleResourceStatus = async (resItem, newStatus) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/resources/${resItem.id}`, {
        method: "PUT",
        body: { availability_status: newStatus },
      });
      setFeedback({ type: "success", text: `${resItem.name} marked as ${newStatus}.` });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleDeleteResource = async (id) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/resources/${id}`, { method: "DELETE" });
      setFeedback({ type: "success", text: "Resource deleted." });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleUpdateShelter = async (shelterId) => {
    setFeedback(null);
    try {
      const draft = shelterDrafts[shelterId];
      await apiRequest(`/shelters/${shelterId}/availability`, {
        method: "PUT",
        body: {
          available_spaces: Number(draft.available_spaces),
          status: draft.status,
        },
      });
      setFeedback({ type: "success", text: `Shelter #${shelterId} availability updated.` });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleCreateShelter = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest("/admin/shelters", {
        method: "POST",
        body: {
          ...newShelter,
          latitude: Number(newShelter.latitude),
          longitude: Number(newShelter.longitude),
          total_capacity: Number(newShelter.total_capacity),
          available_spaces: Number(newShelter.available_spaces),
        },
      });
      setFeedback({ type: "success", text: "New shelter created." });
      setNewShelter((p) => ({ ...p, name: "", location: "", contact_phone: "" }));
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleUpdateVolunteerStatus = async (vol, status) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/volunteers/${vol.id}`, {
        method: "PUT",
        body: { availability_status: status, verified: true },
      });
      setFeedback({ type: "success", text: `Volunteer ${vol.full_name} updated.` });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest("/admin/tasks", {
        method: "POST",
        body: newTask,
      });
      setFeedback({ type: "success", text: "Rescue task published to volunteer board." });
      setNewTask((p) => ({ ...p, title: "", description: "", location: "" }));
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const handleDeleteTask = async (taskId) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/tasks/${taskId}`, { method: "DELETE" });
      setFeedback({ type: "success", text: "Task removed." });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  const overview = stats?.overview;
  const aiDemand = stats?.ai_demand_summary;

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ShieldCheck size={26} style={{ display: "inline", verticalAlign: "-5px", marginRight: 8, color: "#dc2626" }} />
            Admin Command Dashboard
          </h1>
          <p className="page-description">
            Manage emergency resources, review AI-prioritized reports, update shelter spaces, and coordinate volunteers.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`pill-btn ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !stats ? (
        <div className="card">Loading command center data...</div>
      ) : (
        <>
          {activeTab === "overview" && overview && (
            <div>
              <section className="stats-grid">
                <div className="stat-card">
                  <div>
                    <div className="stat-label">Pending Reports</div>
                    <div className="stat-value">{overview.pending_reports}</div>
                  </div>
                  <div className="stat-icon red">
                    <AlertTriangle size={22} />
                  </div>
                </div>

                <div className="stat-card">
                  <div>
                    <div className="stat-label">Resources Available</div>
                    <div className="stat-value">
                      {overview.available_resources}/{overview.total_resources}
                    </div>
                  </div>
                  <div className="stat-icon blue">
                    <Building2 size={22} />
                  </div>
                </div>

                <div className="stat-card">
                  <div>
                    <div className="stat-label">Open Shelter Beds</div>
                    <div className="stat-value">
                      {overview.total_shelter_available}/{overview.total_shelter_capacity}
                    </div>
                  </div>
                  <div className="stat-icon green">
                    <Home size={22} />
                  </div>
                </div>

                <div className="stat-card">
                  <div>
                    <div className="stat-label">Volunteers / Open Tasks</div>
                    <div className="stat-value">
                      {overview.total_volunteers} / {overview.open_tasks}
                    </div>
                  </div>
                  <div className="stat-icon amber">
                    <Users size={22} />
                  </div>
                </div>
              </section>

              <div className="dashboard-split">
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Scikit-learn AI Aggregate Resource Demand</h2>
                      <p className="card-subtitle">
                        Predicted supply requirements across {aiDemand?.active_report_count || 0} active incident(s)
                      </p>
                    </div>
                    <Brain size={22} color="#0f4c81" />
                  </div>

                  {aiDemand && (
                    <div className="stats-grid" style={{ marginBottom: 0 }}>
                      <div className="stat-card">
                        <div>
                          <div className="stat-label">Medical Kits</div>
                          <div className="stat-value">{aiDemand.aggregate_estimated_demand.medical_kits}</div>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div>
                          <div className="stat-label">Food &amp; Water Packs</div>
                          <div className="stat-value">{aiDemand.aggregate_estimated_demand.food_water_packs}</div>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div>
                          <div className="stat-label">Rescue Personnel</div>
                          <div className="stat-value">{aiDemand.aggregate_estimated_demand.rescue_personnel}</div>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div>
                          <div className="stat-label">Shelter Beds</div>
                          <div className="stat-value">{aiDemand.aggregate_estimated_demand.shelter_beds}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                <section className="card">
                  <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
                    Incident Breakdown
                  </h2>
                  <div style={{ display: "grid", gap: "0.55rem", fontSize: "0.9rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Pending Review:</span>
                      <strong>{stats.reports_by_status.Pending}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>In Progress:</span>
                      <strong>{stats.reports_by_status["In Progress"]}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Resolved:</span>
                      <strong>{stats.reports_by_status.Resolved}</strong>
                    </div>
                    <hr style={{ border: 0, borderTop: "1px solid var(--border-color)", margin: "0.3rem 0" }} />
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Consented Blood Donors:</span>
                      <strong>
                        {overview.consented_donors} / {overview.total_donors}
                      </strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Registered Users:</span>
                      <strong>{overview.total_users}</strong>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === "reports" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {reports.map((rep) => {
                const draft = reportDrafts[rep.id] || {};
                return (
                  <article key={rep.id} className="card">
                    <div className="card-header">
                      <div>
                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.3rem" }}>
                          <strong>#{rep.id} {rep.emergency_type}</strong>
                          <StatusBadge label={rep.severity} />
                          <StatusBadge label={rep.status} />
                          {rep.ai_priority_score && (
                            <span className="badge badge-blue">
                              AI Score: {rep.ai_priority_score} ({rep.ai_priority_label})
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                          Location: <strong>{rep.location}</strong> • Affected: {rep.affected_people} • Reporter: {rep.reporter_name} ({rep.reporter_phone || "N/A"})
                        </div>
                      </div>
                    </div>

                    <p style={{ fontSize: "0.9rem", marginBottom: "0.75rem" }}>{rep.description}</p>

                    {rep.ai_estimated_demand && (
                      <div style={{ fontSize: "0.82rem", color: "var(--blue-900)", background: "var(--bg-blue-soft)", padding: "0.55rem 0.75rem", borderRadius: "var(--radius-sm)", marginBottom: "0.75rem" }}>
                        <strong>AI Supply Estimate:</strong> {rep.ai_estimated_demand.medical_kits} medical kits •{" "}
                        {rep.ai_estimated_demand.food_water_packs} food/water packs •{" "}
                        {rep.ai_estimated_demand.rescue_personnel} rescue staff •{" "}
                        {rep.ai_estimated_demand.shelter_beds} shelter beds
                      </div>
                    )}

                    <div className="form-grid" style={{ alignItems: "end" }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Status</label>
                        <select
                          className="form-control"
                          value={draft.status || rep.status}
                          onChange={(e) =>
                            setReportDrafts((p) => ({
                              ...p,
                              [rep.id]: { ...p[rep.id], status: e.target.value },
                            }))
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Dismissed">Dismissed</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Severity</label>
                        <select
                          className="form-control"
                          value={draft.severity || rep.severity}
                          onChange={(e) =>
                            setReportDrafts((p) => ({
                              ...p,
                              [rep.id]: { ...p[rep.id], severity: e.target.value },
                            }))
                          }
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Critical">Critical</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Admin Dispatch Notes</label>
                        <input
                          className="form-control"
                          value={draft.admin_notes ?? ""}
                          onChange={(e) =>
                            setReportDrafts((p) => ({
                              ...p,
                              [rep.id]: { ...p[rep.id], admin_notes: e.target.value },
                            }))
                          }
                          placeholder="Add response update..."
                        />
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleSaveReport(rep.id)}
                      >
                        Save Update
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {activeTab === "resources" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <section className="card">
                <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
                  Add Emergency Resource
                </h2>
                <form onSubmit={handleCreateResource}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Facility Name *</label>
                      <input
                        className="form-control"
                        value={newResource.name}
                        onChange={(e) => setNewResource((p) => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select
                        className="form-control"
                        value={newResource.category}
                        onChange={(e) => setNewResource((p) => ({ ...p, category: e.target.value }))}
                      >
                        <option value="Hospital">Hospital</option>
                        <option value="Shelter">Shelter</option>
                        <option value="Blood Bank">Blood Bank</option>
                        <option value="Food Distribution">Food Distribution</option>
                        <option value="Rescue Team">Rescue Team</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Location *</label>
                      <input
                        className="form-control"
                        value={newResource.location}
                        onChange={(e) => setNewResource((p) => ({ ...p, location: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input
                        className="form-control"
                        value={newResource.city}
                        onChange={(e) => setNewResource((p) => ({ ...p, city: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Contact Phone *</label>
                      <input
                        className="form-control"
                        value={newResource.contact_phone}
                        onChange={(e) => setNewResource((p) => ({ ...p, contact_phone: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Available Units</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={newResource.available_units}
                        onChange={(e) =>
                          setNewResource((p) => ({ ...p, available_units: e.target.value }))
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Latitude</label>
                      <input
                        className="form-control"
                        value={newResource.latitude}
                        onChange={(e) => setNewResource((p) => ({ ...p, latitude: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Longitude</label>
                      <input
                        className="form-control"
                        value={newResource.longitude}
                        onChange={(e) => setNewResource((p) => ({ ...p, longitude: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <Plus size={16} />
                    <span>Add Resource</span>
                  </button>
                </form>
              </section>

              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Category</th>
                      <th>City / Location</th>
                      <th>Status</th>
                      <th>Units</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resources.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.name}</strong></td>
                        <td>{r.category}</td>
                        <td>{r.location}, {r.city}</td>
                        <td><StatusBadge label={r.availability_status} /></td>
                        <td>{r.available_units}</td>
                        <td>
                          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                            <select
                              className="form-control"
                              style={{ width: "auto", padding: "0.3rem 0.5rem", fontSize: "0.82rem" }}
                              value={r.availability_status}
                              onChange={(e) => handleToggleResourceStatus(r, e.target.value)}
                            >
                              <option value="Available">Available</option>
                              <option value="Limited">Limited</option>
                              <option value="Full">Full</option>
                              <option value="Unavailable">Unavailable</option>
                            </select>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteResource(r.id)}
                              title="Delete resource"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "shelters" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <section className="card">
                <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
                  Add Relief Shelter
                </h2>
                <form onSubmit={handleCreateShelter}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Shelter Name *</label>
                      <input
                        className="form-control"
                        value={newShelter.name}
                        onChange={(e) => setNewShelter((p) => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Location *</label>
                      <input
                        className="form-control"
                        value={newShelter.location}
                        onChange={(e) => setNewShelter((p) => ({ ...p, location: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input
                        className="form-control"
                        value={newShelter.city}
                        onChange={(e) => setNewShelter((p) => ({ ...p, city: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Contact Phone *</label>
                      <input
                        className="form-control"
                        value={newShelter.contact_phone}
                        onChange={(e) => setNewShelter((p) => ({ ...p, contact_phone: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Total Capacity *</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        value={newShelter.total_capacity}
                        onChange={(e) =>
                          setNewShelter((p) => ({ ...p, total_capacity: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Available Spaces *</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={newShelter.available_spaces}
                        onChange={(e) =>
                          setNewShelter((p) => ({ ...p, available_spaces: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <Plus size={16} />
                    <span>Add Shelter</span>
                  </button>
                </form>
              </section>

              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Shelter</th>
                      <th>City</th>
                      <th>Capacity</th>
                      <th>Available Spaces</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shelters.map((s) => {
                      const draft = shelterDrafts[s.id] || {};
                      return (
                        <tr key={s.id}>
                          <td><strong>{s.name}</strong></td>
                          <td>{s.city}</td>
                          <td>{s.total_capacity}</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              max={s.total_capacity}
                              className="form-control"
                              style={{ width: "95px", padding: "0.3rem 0.5rem" }}
                              value={draft.available_spaces ?? s.available_spaces}
                              onChange={(e) =>
                                setShelterDrafts((p) => ({
                                  ...p,
                                  [s.id]: { ...p[s.id], available_spaces: e.target.value },
                                }))
                              }
                            />
                          </td>
                          <td>
                            <select
                              className="form-control"
                              style={{ width: "auto", padding: "0.3rem 0.5rem" }}
                              value={draft.status ?? s.status}
                              onChange={(e) =>
                                setShelterDrafts((p) => ({
                                  ...p,
                                  [s.id]: { ...p[s.id], status: e.target.value },
                                }))
                              }
                            >
                              <option value="Open">Open</option>
                              <option value="Near Full">Near Full</option>
                              <option value="Full">Full</option>
                              <option value="Closed">Closed</option>
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleUpdateShelter(s.id)}
                            >
                              Save
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "volunteers" && (
            <div className="dashboard-split">
              <section className="card">
                <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
                  Publish New Rescue Task
                </h2>
                <form onSubmit={handleCreateTask}>
                  <div className="form-group">
                    <label className="form-label">Task Title *</label>
                    <input
                      className="form-control"
                      value={newTask.title}
                      onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Location *</label>
                      <input
                        className="form-control"
                        value={newTask.location}
                        onChange={(e) => setNewTask((p) => ({ ...p, location: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input
                        className="form-control"
                        value={newTask.city}
                        onChange={(e) => setNewTask((p) => ({ ...p, city: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Urgency</label>
                      <select
                        className="form-control"
                        value={newTask.urgency}
                        onChange={(e) => setNewTask((p) => ({ ...p, urgency: e.target.value }))}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Required Skills</label>
                      <input
                        className="form-control"
                        value={newTask.required_skills}
                        onChange={(e) =>
                          setNewTask((p) => ({ ...p, required_skills: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Task Description *</label>
                    <textarea
                      className="form-control"
                      value={newTask.description}
                      onChange={(e) => setNewTask((p) => ({ ...p, description: e.target.value }))}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-danger">
                    <Plus size={16} />
                    <span>Publish Task</span>
                  </button>
                </form>

                <hr style={{ border: 0, borderTop: "1px solid var(--border-color)", margin: "1.25rem 0" }} />
                <h3 className="card-title" style={{ marginBottom: "0.7rem" }}>
                  Existing Tasks ({tasks.length})
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                  {tasks.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.65rem",
                        border: "1px solid var(--border-color)",
                        borderRadius: "var(--radius-md)",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "0.88rem" }}>{t.title}</strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                          {t.status} • {t.assigned_volunteer_name || "Unassigned"}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteTask(t.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card">
                <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
                  Registered Volunteers ({volunteers.length})
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                  {volunteers.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        padding: "0.75rem",
                        border: "1px solid var(--border-color)",
                        borderRadius: "var(--radius-md)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                        <strong>{v.full_name}</strong>
                        <StatusBadge label={v.availability_status} />
                      </div>
                      <div style={{ fontSize: "0.83rem", color: "var(--text-secondary)", marginBottom: "0.55rem" }}>
                        {v.city} • {v.phone} • Skills: {v.skills}
                      </div>
                      <select
                        className="form-control"
                        style={{ width: "auto", padding: "0.3rem 0.5rem", fontSize: "0.82rem" }}
                        value={v.availability_status}
                        onChange={(e) => handleUpdateVolunteerStatus(v, e.target.value)}
                      >
                        <option value="Available">Available</option>
                        <option value="On Mission">On Mission</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </Layout>
  );
}

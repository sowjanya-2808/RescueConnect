import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, CheckCircle2, ClipboardList, MapPin } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";
import { useAuth } from "../services/authService";
import { getCachedDataset, setCachedDataset } from "../services/offlineDb";

export default function VolunteersPage() {
  const { isAuthenticated, user, refreshProfile } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [isVolunteerRegistered, setIsVolunteerRegistered] = useState(false);
  const [myVolunteerId, setMyVolunteerId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCached, setIsCached] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);
  const [message, setMessage] = useState(null);

  const [regForm, setRegForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    skills: "",
    availability_status: "Available",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [taskRes, volRes] = await Promise.all([
        apiRequest("/volunteers/tasks"),
        apiRequest("/volunteers"),
      ]);
      const tList = taskRes.tasks || [];
      const vList = volRes.volunteers || [];
      setTasks(tList);
      setVolunteers(vList);
      setIsCached(false);
      setCachedAt(null);
      await setCachedDataset("volunteer_tasks", tList);

      if (isAuthenticated) {
        const me = await refreshProfile();
        if (me?.volunteer_profile) {
          setIsVolunteerRegistered(true);
          setMyVolunteerId(me.volunteer_profile.id);
          setRegForm((prev) => ({
            ...prev,
            skills: me.volunteer_profile.skills || prev.skills,
            availability_status: me.volunteer_profile.availability_status || "Available",
          }));
        }
      }
    } catch {
      const cached = await getCachedDataset("volunteer_tasks");
      setTasks(cached?.data || []);
      setIsCached(true);
      setCachedAt(cached?.cachedAt || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAuthenticated]);

  const handleVolunteerRegister = async (e) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await apiRequest("/volunteers/register", {
        method: "POST",
        body: regForm,
      });
      setMessage({ type: "success", text: res.message });
      setIsVolunteerRegistered(true);
      setMyVolunteerId(res.volunteer.id);
      await loadData();
    } catch (err) {
      setMessage({ type: "danger", text: err.message });
    }
  };

  const handleAcceptTask = async (taskId) => {
    setMessage(null);
    try {
      const res = await apiRequest(`/volunteers/tasks/${taskId}/accept`, {
        method: "POST",
      });
      setMessage({ type: "success", text: res.message });
      await loadData();
    } catch (err) {
      setMessage({ type: "danger", text: err.message });
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    setMessage(null);
    try {
      const res = await apiRequest(`/volunteers/tasks/${taskId}/status`, {
        method: "PUT",
        body: { status: newStatus },
      });
      setMessage({ type: "success", text: res.message });
      await loadData();
    } catch (err) {
      setMessage({ type: "danger", text: err.message });
    }
  };

  const visibleTasks = tasks.filter(
    (t) => statusFilter === "All" || t.status === statusFilter
  );

  return (
    <Layout isShowingCached={isCached} cachedTimestamp={cachedAt}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Volunteer Coordination</h1>
          <p className="page-description">
            Register as a disaster relief volunteer, browse open rescue missions, and accept active tasks.
          </p>
        </div>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>
          <span>{message.text}</span>
        </div>
      )}

      <div className="dashboard-split">
        <section>
          <div className="card" style={{ marginBottom: "1rem" }}>
            <div className="card-header" style={{ marginBottom: "0.75rem" }}>
              <div>
                <h2 className="card-title">Rescue &amp; Relief Tasks</h2>
                <p className="card-subtitle">Accept open assignments to assist affected areas</p>
              </div>
              <ClipboardList size={20} color="#0f4c81" />
            </div>

            <div className="category-pills">
              {["All", "Open", "Assigned", "In Progress", "Completed"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`pill-btn ${statusFilter === st ? "active" : ""}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="card">Loading rescue tasks...</div>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-state">No rescue tasks in this status.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              {visibleTasks.map((task) => {
                const isMine = myVolunteerId && task.assigned_volunteer_id === myVolunteerId;
                return (
                  <article key={task.id} className="card">
                    <div className="card-header">
                      <div>
                        <h3 className="card-title">{task.title}</h3>
                        <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                          <MapPin size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
                          {task.location}, <strong>{task.city}</strong>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                        <StatusBadge label={task.urgency} />
                        <StatusBadge label={task.status} />
                      </div>
                    </div>

                    <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
                      {task.description}
                    </p>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.65rem" }}>
                      <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                        Skills: <strong>{task.required_skills || "General Support"}</strong>
                        {task.assigned_volunteer_name && (
                          <span> • Assigned to: <strong>{task.assigned_volunteer_name}</strong></span>
                        )}
                      </div>

                      <div style={{ display: "flex", gap: "0.45rem" }}>
                        {task.status === "Open" && isAuthenticated && isVolunteerRegistered && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAcceptTask(task.id)}
                          >
                            <CheckCircle2 size={15} />
                            <span>Accept Task</span>
                          </button>
                        )}
                        {isMine && task.status === "Assigned" && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleUpdateTaskStatus(task.id, "In Progress")}
                          >
                            Start Mission
                          </button>
                        )}
                        {isMine && (task.status === "Assigned" || task.status === "In Progress") && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleUpdateTaskStatus(task.id, "Completed")}
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  {isVolunteerRegistered ? "My Volunteer Registration" : "Register as a Volunteer"}
                </h2>
                <p className="card-subtitle">
                  {isAuthenticated
                    ? "Keep your rescue skills and availability updated."
                    : "Sign in to register as a volunteer and accept rescue tasks."}
                </p>
              </div>
              <Users size={20} color="#dc2626" />
            </div>

            {!isAuthenticated ? (
              <div>
                <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginBottom: "0.9rem" }}>
                  You need an authenticated RescueConnect account to enroll as a volunteer and claim assignments.
                </p>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <Link to="/login" className="btn btn-primary btn-sm">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-outline btn-sm">
                    Register as Volunteer
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVolunteerRegister}>
                <div className="form-group">
                  <label className="form-label" htmlFor="vol-name">
                    Full Name
                  </label>
                  <input
                    id="vol-name"
                    className="form-control"
                    value={regForm.full_name}
                    onChange={(e) => setRegForm((p) => ({ ...p, full_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="vol-phone">
                    Phone Number
                  </label>
                  <input
                    id="vol-phone"
                    className="form-control"
                    value={regForm.phone}
                    onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="vol-city">
                    City
                  </label>
                  <input
                    id="vol-city"
                    className="form-control"
                    value={regForm.city}
                    onChange={(e) => setRegForm((p) => ({ ...p, city: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="vol-skills">
                    Rescue / Relief Skills *
                  </label>
                  <input
                    id="vol-skills"
                    className="form-control"
                    placeholder="e.g. First Aid, Boat Rescue, Driving"
                    value={regForm.skills}
                    onChange={(e) => setRegForm((p) => ({ ...p, skills: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="vol-status">
                    Availability Status
                  </label>
                  <select
                    id="vol-status"
                    className="form-control"
                    value={regForm.availability_status}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, availability_status: e.target.value }))
                    }
                  >
                    <option value="Available">Available</option>
                    <option value="On Mission">On Mission</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-danger" style={{ width: "100%" }}>
                  {isVolunteerRegistered ? "Update Volunteer Profile" : "Enroll as Volunteer"}
                </button>
              </form>
            )}
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: "0.75rem" }}>
              Active Volunteer Roster ({volunteers.length})
            </h2>
            {volunteers.length === 0 ? (
              <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                No volunteer records loaded.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                {volunteers.map((v) => (
                  <div
                    key={v.id}
                    style={{
                      padding: "0.65rem",
                      border: "1px solid var(--border-color)",
                      borderRadius: "var(--radius-md)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{v.full_name}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                        {v.city} • {v.skills}
                      </div>
                    </div>
                    <StatusBadge label={v.availability_status} />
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

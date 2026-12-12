import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldAlert,
  MapPin,
  WifiOff,
  Building2,
  Droplets,
  Home,
  Users,
  Brain,
  PhoneCall,
  AlertTriangle,
  Wifi,
} from "lucide-react";
import { useAuth } from "../services/authService";
import { useOnlineStatus } from "../services/useOnlineStatus";
import {
  getEmergencyContactsOffline,
  getSafetyGuidesOffline,
} from "../services/offlineDb";

export default function WelcomePage() {
  const { isAuthenticated } = useAuth();
  const { isOnline } = useOnlineStatus();
  const [contacts, setContacts] = useState([]);
  const [guides, setGuides] = useState([]);

  useEffect(() => {
    getEmergencyContactsOffline().then(setContacts);
    getSafetyGuidesOffline().then(setGuides);
  }, []);

  const features = [
    {
      icon: Building2,
      color: "#0f4c81",
      title: "Emergency Resource Finder",
      desc: "Locate nearby hospitals, shelters, blood banks, food hubs, and rescue squads with live or cached availability.",
    },
    {
      icon: WifiOff,
      color: "#dc2626",
      title: "Offline Reporting & Auto-Sync",
      desc: "Submit emergency reports even without internet using IndexedDB queuing and automatic synchronization on reconnect.",
    },
    {
      icon: Brain,
      color: "#0f4c81",
      title: "AI Priority & Demand Analysis",
      desc: "Scikit-learn models classify incident urgency and estimate required medical kits, food packs, rescue staff, and beds.",
    },
    {
      icon: Droplets,
      color: "#dc2626",
      title: "Consent-First Blood Donors",
      desc: "Search compatible blood donors by group and city while protecting donor phone numbers unless explicit consent is given.",
    },
    {
      icon: Home,
      color: "#0f4c81",
      title: "Shelter Capacity Tracking",
      desc: "Monitor open disaster shelters, available beds, and facilities updated directly by authorized coordinators.",
    },
    {
      icon: MapPin,
      color: "#dc2626",
      title: "Interactive OpenStreetMap",
      desc: "Explore emergency facilities, shelters, and active incidents on an interactive Leaflet map with location search.",
    },
  ];

  return (
    <div className="welcome-page">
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
          <span className={`connectivity-pill ${isOnline ? "online" : "offline"}`}>
            {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span>{isOnline ? "Online" : "Offline Mode"}</span>
          </span>
          <Link to="/resources" className="btn btn-ghost btn-sm">
            Resources
          </Link>
          <Link to="/map" className="btn btn-ghost btn-sm">
            Emergency Map
          </Link>
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-inner">
          <div>
            <div className="hero-eyebrow">
              <AlertTriangle size={15} />
              <span>Smart Disaster Response &amp; Offline Assistance</span>
            </div>
            <h1 className="hero-title">
              Rapid Emergency Relief, <span>Even When Networks Fail.</span>
            </h1>
            <p className="hero-subtitle">
              RescueConnect helps citizens, volunteers, and emergency administrators coordinate
              hospitals, shelters, blood donors, rescue tasks, and AI-prioritized incident reports
              with full Service Worker and IndexedDB offline resilience.
            </p>
            <div className="hero-actions">
              <Link to="/report-emergency" className="btn btn-danger">
                <AlertTriangle size={18} />
                <span>Report an Emergency</span>
              </Link>
              <Link to="/dashboard" className="btn btn-primary">
                <span>Go to Dashboard</span>
              </Link>
              <Link to="/map" className="btn btn-outline">
                <MapPin size={18} />
                <span>View Emergency Map</span>
              </Link>
            </div>
          </div>

          <div className="hero-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.85rem" }}>
              <PhoneCall size={20} color="#dc2626" />
              <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--blue-900)" }}>
                Offline Emergency Contacts
              </h2>
            </div>
            <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: "0.85rem" }}>
              Cached locally on your device for instant offline access during outages.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {contacts.slice(0, 5).map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.55rem 0.75rem",
                    background: "var(--bg-page)",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{c.service}</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>{c.category}</div>
                  </div>
                  <span className="badge badge-red" style={{ fontSize: "0.88rem" }}>
                    {c.number}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-container">
        <div style={{ marginBottom: "1.75rem" }}>
          <h2 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--blue-900)" }}>
            Core Platform Capabilities
          </h2>
          <p style={{ color: "var(--text-secondary)", marginTop: "0.35rem" }}>
            Designed for clarity under pressure with consistent blue-and-red high-contrast workflows.
          </p>
        </div>

        <div className="grid-cards">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card">
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: "10px",
                    background: item.color === "#dc2626" ? "var(--bg-red-soft)" : "var(--bg-blue-soft)",
                    color: item.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "0.85rem",
                  }}
                >
                  <Icon size={22} />
                </div>
                <h3 className="card-title" style={{ marginBottom: "0.4rem" }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section style={{ background: "var(--bg-page)", borderTop: "1px solid var(--border-color)" }}>
        <div className="section-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.35rem" }}>
            <div>
              <h2 style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--blue-900)" }}>
                Offline Survival &amp; Safety Instructions
              </h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                Stored locally in IndexedDB — accessible anytime without internet connectivity.
              </p>
            </div>
            <Link to="/volunteers" className="btn btn-outline btn-sm">
              <Users size={16} />
              <span>Join Volunteer Network</span>
            </Link>
          </div>

          <div className="grid-cards">
            {guides.slice(0, 3).map((guide) => (
              <div key={guide.id} className="card">
                <span className="badge badge-blue" style={{ marginBottom: "0.5rem" }}>
                  {guide.hazard}
                </span>
                <h3 className="card-title" style={{ marginBottom: "0.65rem" }}>
                  {guide.title}
                </h3>
                <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.86rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                  {guide.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

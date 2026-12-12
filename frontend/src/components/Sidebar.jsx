import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  AlertTriangle,
  Droplets,
  Home,
  Users,
  MapPin,
  UserCircle,
  ShieldCheck,
  PhoneCall,
} from "lucide-react";
import { useAuth } from "../services/authService";

export default function Sidebar({ isOpen, onClose }) {
  const { isAuthenticated, isAdmin } = useAuth();

  const linkClass = ({ isActive }) => `sidebar-link${isActive ? " active" : ""}`;
  const emergencyLinkClass = ({ isActive }) =>
    `sidebar-link emergency-cta${isActive ? " active" : ""}`;

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div>
          <div className="sidebar-section-label">Emergency Navigation</div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={linkClass} onClick={onClose}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/report-emergency" className={emergencyLinkClass} onClick={onClose}>
              <AlertTriangle size={18} />
              <span>Report Emergency</span>
            </NavLink>
            <NavLink to="/resources" className={linkClass} onClick={onClose}>
              <Building2 size={18} />
              <span>Emergency Resources</span>
            </NavLink>
            <NavLink to="/map" className={linkClass} onClick={onClose}>
              <MapPin size={18} />
              <span>Emergency Map</span>
            </NavLink>
          </nav>

          <div className="sidebar-section-label">Relief &amp; Community</div>
          <nav className="sidebar-nav">
            <NavLink to="/shelters" className={linkClass} onClick={onClose}>
              <Home size={18} />
              <span>Shelters</span>
            </NavLink>
            <NavLink to="/blood-donors" className={linkClass} onClick={onClose}>
              <Droplets size={18} />
              <span>Blood Donors</span>
            </NavLink>
            <NavLink to="/volunteers" className={linkClass} onClick={onClose}>
              <Users size={18} />
              <span>Volunteers</span>
            </NavLink>
          </nav>

          <div className="sidebar-section-label">Account &amp; Operations</div>
          <nav className="sidebar-nav">
            {isAuthenticated && (
              <NavLink to="/profile" className={linkClass} onClick={onClose}>
                <UserCircle size={18} />
                <span>User Profile</span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={linkClass} onClick={onClose}>
                <ShieldCheck size={18} />
                <span>Admin Dashboard</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-helpline-box">
            <strong>
              <PhoneCall size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
              Offline Helplines
            </strong>
            <div>Emergency: 112 | Ambulance: 108</div>
            <div>Fire: 101 | Disaster: 1078</div>
          </div>
        </div>
      </aside>
    </>
  );
}

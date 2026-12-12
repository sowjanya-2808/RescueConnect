import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldAlert,
  Menu,
  Wifi,
  WifiOff,
  LogOut,
  LogIn,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../services/authService";
import { useOnlineStatus } from "../services/useOnlineStatus";

export default function Navbar({ onToggleSidebar, showSidebarToggle = true }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { isOnline, pendingCount, syncing, triggerSync } = useOnlineStatus();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        {showSidebarToggle && (
          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>
        )}
        <Link to="/" className="brand-link">
          <span className="brand-logo-box">
            <ShieldAlert size={20} />
          </span>
          <span>
            Rescue<span className="brand-accent">Connect</span>
          </span>
        </Link>
      </div>

      <div className="navbar-right">
        <span
          className={`connectivity-pill ${isOnline ? "online" : "offline"}`}
          title={
            isOnline
              ? "Connected to internet"
              : "Offline mode: live updates paused; using cached data & IndexedDB"
          }
        >
          {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{isOnline ? "Online" : "Offline Mode"}</span>
        </span>

        {pendingCount > 0 && isOnline && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={triggerSync}
            disabled={syncing}
            title="Sync queued offline reports"
          >
            <RefreshCw size={14} />
            <span>{syncing ? "Syncing..." : `Sync (${pendingCount})`}</span>
          </button>
        )}

        {isAuthenticated && user ? (
          <>
            <Link to="/profile" className="nav-user-chip" style={{ textDecoration: "none" }}>
              <span className="nav-user-name">{user.full_name}</span>
              <span className="nav-role-tag">{user.role}</span>
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
              title="Log out"
            >
              <LogOut size={16} />
              <span className="nav-user-name">Logout</span>
            </button>
          </>
        ) : (
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Link to="/login" className="btn btn-outline btn-sm">
              <LogIn size={15} />
              <span>Login</span>
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              <span>Register</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

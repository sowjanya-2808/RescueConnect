import React from "react";

const STATUS_CLASS_MAP = {
  Available: "badge-green",
  Open: "badge-green",
  Resolved: "badge-green",
  Completed: "badge-green",
  Low: "badge-blue",
  Assigned: "badge-blue",
  Limited: "badge-amber",
  "Near Full": "badge-amber",
  Medium: "badge-amber",
  Pending: "badge-amber",
  "In Progress": "badge-blue",
  "On Mission": "badge-blue",
  High: "badge-red",
  Critical: "badge-red",
  Full: "badge-red",
  Unavailable: "badge-gray",
  Closed: "badge-gray",
  Dismissed: "badge-gray",
};

export default function StatusBadge({ label }) {
  const cls = STATUS_CLASS_MAP[label] || "badge-gray";
  return <span className={`badge ${cls}`}>{label}</span>;
}

import React from "react";
import { MapPin, Phone, Mail, Package } from "lucide-react";
import StatusBadge from "./StatusBadge";

export default function ResourceCard({ resource }) {
  return (
    <article className="card">
      <div className="card-header">
        <div>
          <span className="badge badge-blue" style={{ marginBottom: "0.45rem" }}>
            {resource.category}
          </span>
          <h3 className="card-title">{resource.name}</h3>
        </div>
        <StatusBadge label={resource.availability_status} />
      </div>

      {resource.description && (
        <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginBottom: "0.85rem" }}>
          {resource.description}
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.42rem", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <MapPin size={15} color="#0f4c81" />
          <span>
            {resource.location}, <strong>{resource.city}</strong>
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Phone size={15} color="#dc2626" />
          <span>{resource.contact_phone}</span>
        </div>
        {resource.contact_email && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Mail size={15} color="#0f4c81" />
            <span>{resource.contact_email}</span>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Package size={15} color="#059669" />
          <span>
            Available capacity / units: <strong>{resource.available_units}</strong>
          </span>
        </div>
      </div>
    </article>
  );
}

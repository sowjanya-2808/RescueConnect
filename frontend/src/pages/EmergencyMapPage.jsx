import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Search, MapPin, Navigation } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../services/api";
import { getCachedDataset, setCachedDataset } from "../services/offlineDb";
import { useOnlineStatus } from "../services/useOnlineStatus";


function createColorIcon(color, label) {
  return L.divIcon({
    className: "rescue-custom-marker",
    html: `
      <div style="
        width: 36px;
        height: 36px;
        background: ${color};
        border: 2px solid #ffffff;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 3px 7px rgba(0,0,0,0.35);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <span style="
          color: #ffffff;
          font-size: 14px;
          font-weight: 800;
          transform: rotate(45deg);
        ">${label}</span>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -34],
  });
}


const CATEGORY_COLORS = {
  Hospital: { color: "#1d4ed8", short: "H" },
  Shelter: { color: "#059669", short: "S" },
  "Blood Bank": { color: "#dc2626", short: "B" },
  "Food Distribution": { color: "#d97706", short: "F" },
  "Rescue Team": { color: "#0f4c81", short: "R" },
  Incident: { color: "#b91c1c", short: "!" },
};

export default function EmergencyMapPage() {
  const { isOnline } = useOnlineStatus();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerLayerRef = useRef(null);

  const [resources, setResources] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showReports, setShowReports] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchNotice, setSearchNotice] = useState("");
  const [isCached, setIsCached] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);

  useEffect(() => {
    async function loadMapData() {
      try {
        const [resRes, shRes, repRes] = await Promise.all([
          apiRequest("/resources"),
          apiRequest("/shelters"),
          apiRequest("/reports"),
        ]);
        const rList = resRes.resources || [];
        const sList = shRes.shelters || [];
        const repList = repRes.reports || [];
        setResources(rList);
        setShelters(sList);
        setReports(repList);
        setIsCached(false);
        setCachedAt(null);
        await Promise.all([
          setCachedDataset("resources", rList),
          setCachedDataset("shelters", sList),
          setCachedDataset("reports", repList),
        ]);
      } catch {
        const [cRes, cSh, cRep] = await Promise.all([
          getCachedDataset("resources"),
          getCachedDataset("shelters"),
          getCachedDataset("reports"),
        ]);
        setResources(cRes?.data || []);
        setShelters(cSh?.data || []);
        setReports(cRep?.data || []);
        setIsCached(true);
        setCachedAt(cRes?.cachedAt || cSh?.cachedAt || null);
      }
    }
    loadMapData();
  }, []);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current).setView([12.9716, 77.5946], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    markerLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  const combinedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = [];

    resources.forEach((r) => {
      if (selectedCategory !== "All" && r.category !== selectedCategory) return;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.location.toLowerCase().includes(q) &&
        !r.city.toLowerCase().includes(q)
      ) {
        return;
      }
      list.push({
        key: `res-${r.id}`,
        title: r.name,
        type: r.category,
        subtitle: `${r.location}, ${r.city}`,
        status: r.availability_status,
        phone: r.contact_phone,
        lat: Number(r.latitude),
        lng: Number(r.longitude),
      });
    });

    if (selectedCategory === "All" || selectedCategory === "Shelter") {
      shelters.forEach((s) => {
        if (
          q &&
          !s.name.toLowerCase().includes(q) &&
          !s.location.toLowerCase().includes(q) &&
          !s.city.toLowerCase().includes(q)
        ) {
          return;
        }
        list.push({
          key: `sh-${s.id}`,
          title: s.name,
          type: "Shelter",
          subtitle: `${s.location}, ${s.city} (${s.available_spaces}/${s.total_capacity} spaces)`,
          status: s.status,
          phone: s.contact_phone,
          lat: Number(s.latitude),
          lng: Number(s.longitude),
        });
      });
    }

    if (showReports) {
      reports.forEach((rep) => {
        if (rep.latitude == null || rep.longitude == null) return;
        if (rep.status === "Resolved" || rep.status === "Dismissed") return;
        if (
          q &&
          !rep.emergency_type.toLowerCase().includes(q) &&
          !rep.location.toLowerCase().includes(q)
        ) {
          return;
        }
        list.push({
          key: `rep-${rep.id}`,
          title: `${rep.emergency_type} Alert (${rep.severity})`,
          type: "Incident",
          subtitle: rep.location,
          status: rep.status,
          phone: rep.reporter_phone || "N/A",
          lat: Number(rep.latitude),
          lng: Number(rep.longitude),
        });
      });
    }

    return list.filter((i) => Number.isFinite(i.lat) && Number.isFinite(i.lng));
  }, [resources, shelters, reports, selectedCategory, showReports, searchQuery]);

  // Update Leaflet Markers when items change
  useEffect(() => {
    const layer = markerLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    const bounds = [];

    combinedItems.forEach((item) => {
      const cfg = CATEGORY_COLORS[item.type] || { color: "#0f4c81", short: "R" };
      const marker = L.marker([item.lat, item.lng], {
        icon: createColorIcon(cfg.color, cfg.short),
      });
      marker.bindPopup(
        `<div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;color:#0f4c81;margin-bottom:4px;">${item.title}</div>
          <div style="font-size:12px;color:#475569;margin-bottom:4px;"><strong>${item.type}</strong> • ${item.status}</div>
          <div style="font-size:12px;margin-bottom:4px;">${item.subtitle}</div>
          <div style="font-size:12px;color:#dc2626;">Contact: ${item.phone}</div>
        </div>`
      );
      marker.addTo(layer);
      bounds.push([item.lat, item.lng]);
    });

    if (bounds.length > 0 && !searchQuery) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [combinedItems, searchQuery]);

  const handleLocationSearch = async (e) => {
    e.preventDefault();
    setSearchNotice("");
    const q = searchQuery.trim();
    if (!q) return;

    // First zoom to matching local resource if present
    if (combinedItems.length > 0 && mapInstanceRef.current) {
      const first = combinedItems[0];
      mapInstanceRef.current.setView([first.lat, first.lng], 14);
      setSearchNotice(`Centered on local match: ${first.title}`);
      return;
    }

    if (!isOnline) {
      setSearchNotice("Offline mode: external OpenStreetMap geocoding is unavailable. Showing local cached markers only.");
      return;
    }

    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`
      );
      const data = await resp.json();
      if (Array.isArray(data) && data.length > 0 && mapInstanceRef.current) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        mapInstanceRef.current.setView([lat, lon], 13);
        setSearchNotice(`Centered map on: ${data[0].display_name}`);
      } else {
        setSearchNotice("No matching geographic location found.");
      }
    } catch {
      setSearchNotice("Location geocoding lookup failed. Try searching local city or facility names.");
    }
  };

  const focusItemOnMap = (item) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([item.lat, item.lng], 15);
    }
  };

  return (
    <Layout isShowingCached={isCached} cachedTimestamp={cachedAt}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Emergency Resource Map</h1>
          <p className="page-description">
            Powered by Leaflet &amp; OpenStreetMap. Explore hospitals, shelters, blood banks, food hubs, and active incidents.
          </p>
        </div>
      </div>

      {!isOnline && (
        <div className="alert alert-info">
          <span>
            Offline notice: OpenStreetMap street tiles require cached browser tiles or internet. Cached marker coordinates and facility details below remain available.
          </span>
        </div>
      )}

      <div className="card" style={{ marginBottom: "1rem" }}>
        <form onSubmit={handleLocationSearch} className="filter-bar" style={{ marginBottom: "0.75rem" }}>
          <div style={{ position: "relative", flex: "1 1 260px" }}>
            <Search
              size={16}
              style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: "2.2rem" }}
              placeholder="Search city, area, or emergency facility..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            <Navigation size={15} />
            <span>Search Location</span>
          </button>
        </form>

        {searchNotice && (
          <div style={{ fontSize: "0.84rem", color: "var(--blue-800)", marginBottom: "0.7rem" }}>
            {searchNotice}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div className="category-pills">
            {["All", "Hospital", "Shelter", "Blood Bank", "Food Distribution", "Rescue Team"].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={showReports}
              onChange={(e) => setShowReports(e.target.checked)}
            />
            <span>Show Active Emergency Alerts</span>
          </label>
        </div>
      </div>

      <div className="map-layout">
        <aside className="card" style={{ maxHeight: "560px", overflowY: "auto" }}>
          <h2 className="card-title" style={{ marginBottom: "0.75rem" }}>
            Map Locations ({combinedItems.length})
          </h2>
          {combinedItems.length === 0 ? (
            <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
              No markers match your filter.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {combinedItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => focusItemOnMap(item)}
                  style={{
                    textAlign: "left",
                    padding: "0.65rem",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-page)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem", marginBottom: "0.2rem" }}>
                    <strong style={{ fontSize: "0.86rem", color: "var(--blue-900)" }}>
                      {item.title}
                    </strong>
                    <StatusBadge label={item.status} />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                    <MapPin size={12} style={{ display: "inline", verticalAlign: "-1px", marginRight: 3 }} />
                    {item.subtitle}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="card map-container-card">
          <div ref={mapContainerRef} className="leaflet-map-box" />
        </section>
      </div>
    </Layout>
  );
}

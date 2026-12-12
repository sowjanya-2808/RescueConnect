import React, { useEffect, useMemo, useState } from "react";
import { Search, RefreshCw } from "lucide-react";
import Layout from "../components/Layout";
import ResourceCard from "../components/ResourceCard";
import { apiRequest } from "../services/api";
import { getCachedDataset, setCachedDataset } from "../services/offlineDb";

const CATEGORIES = [
  "All",
  "Hospital",
  "Shelter",
  "Blood Bank",
  "Food Distribution",
  "Rescue Team",
];

export default function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [isCached, setIsCached] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);

  const loadResources = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/resources");
      const list = res.resources || [];
      setResources(list);
      setIsCached(false);
      setCachedAt(null);
      await setCachedDataset("resources", list);
    } catch {
      const cached = await getCachedDataset("resources");
      setResources(cached?.data || []);
      setIsCached(true);
      setCachedAt(cached?.cachedAt || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, []);

  const filteredResources = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return resources.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (availabilityFilter !== "All" && item.availability_status !== availabilityFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
      );
    });
  }, [resources, selectedCategory, availabilityFilter, searchTerm]);

  return (
    <Layout isShowingCached={isCached} cachedTimestamp={cachedAt}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Emergency Resource Finder</h1>
          <p className="page-description">
            Browse hospitals, relief shelters, blood banks, food distribution hubs, and rescue teams.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadResources}>
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="filter-bar" style={{ marginBottom: "0.9rem" }}>
          <div style={{ position: "relative", flex: "1 1 260px" }}>
            <Search
              size={16}
              style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: "2.2rem" }}
              placeholder="Search by facility name, street, or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: "auto", minWidth: "180px" }}
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="All">All Availability</option>
            <option value="Available">Available</option>
            <option value="Limited">Limited</option>
            <option value="Full">Full</option>
            <option value="Unavailable">Unavailable</option>
          </select>
        </div>

        <div className="category-pills">
          {CATEGORIES.map((cat) => (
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
      </div>

      {loading ? (
        <div className="card">Loading emergency resources...</div>
      ) : filteredResources.length === 0 ? (
        <div className="empty-state">
          No emergency resources match your current filters.
        </div>
      ) : (
        <div className="grid-cards">
          {filteredResources.map((res) => (
            <ResourceCard key={res.id} resource={res} />
          ))}
        </div>
      )}
    </Layout>
  );
}

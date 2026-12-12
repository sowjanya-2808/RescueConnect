import React, { useState } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import OfflineBanner from "./OfflineBanner";

export default function Layout({ children, cachedTimestamp = null, isShowingCached = false }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
      <div className="app-body">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="main-content">
          <OfflineBanner
            cachedTimestamp={cachedTimestamp}
            isShowingCached={isShowingCached}
          />
          {children}
        </main>
      </div>
    </div>
  );
}

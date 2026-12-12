import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./services/authService";
import ProtectedRoute from "./components/ProtectedRoute";
import { seedOfflineSafetyData } from "./services/offlineDb";
import { registerAutoSyncListener, syncPendingReports } from "./services/syncService";

import WelcomePage from "./pages/WelcomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import ResourcesPage from "./pages/ResourcesPage";
import ReportEmergencyPage from "./pages/ReportEmergencyPage";
import BloodDonorsPage from "./pages/BloodDonorsPage";
import SheltersPage from "./pages/SheltersPage";
import VolunteersPage from "./pages/VolunteersPage";
import EmergencyMapPage from "./pages/EmergencyMapPage";
import ProfilePage from "./pages/ProfilePage";
import AdminDashboardPage from "./pages/AdminDashboardPage";

export default function App() {
  useEffect(() => {
    seedOfflineSafetyData();
    if (navigator.onLine) {
      syncPendingReports();
    }
    const cleanup = registerAutoSyncListener();
    return cleanup;
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/report-emergency" element={<ReportEmergencyPage />} />
          <Route path="/blood-donors" element={<BloodDonorsPage />} />
          <Route path="/shelters" element={<SheltersPage />} />
          <Route path="/volunteers" element={<VolunteersPage />} />
          <Route path="/map" element={<EmergencyMapPage />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

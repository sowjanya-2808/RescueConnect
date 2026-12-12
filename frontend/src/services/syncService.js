import { apiRequest } from "./api";
import { getPendingReports, removePendingReport } from "./offlineDb";

let syncInProgress = false;

export async function syncPendingReports() {
  if (syncInProgress) {
    return { synced: 0, failed: 0, skipped: true };
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, failed: 0, offline: true };
  }

  syncInProgress = true;
  let synced = 0;
  let failed = 0;

  try {
    const pending = await getPendingReports();
    for (const item of pending) {
      try {
        await apiRequest("/reports", {
          method: "POST",
          body: {
            emergency_type: item.emergency_type,
            location: item.location,
            latitude: item.latitude,
            longitude: item.longitude,
            description: item.description,
            severity: item.severity,
            affected_people: item.affected_people,
            reporter_name: item.reporter_name,
            reporter_phone: item.reporter_phone,
            photo_data: item.photo_data || null,
            client_offline_id: item.client_offline_id,
          },
        });
        await removePendingReport(item.client_offline_id);
        synced += 1;
      } catch (err) {
        failed += 1;
        if (err.isNetworkError) {
          break;
        }
      }
    }
  } finally {
    syncInProgress = false;
  }

  window.dispatchEvent(
    new CustomEvent("rescueconnect:sync-complete", {
      detail: { synced, failed },
    })
  );

  return { synced, failed };
}

export function registerAutoSyncListener() {
  const handleOnline = () => {
    syncPendingReports();
  };
  window.addEventListener("online", handleOnline);
  return () => window.removeEventListener("online", handleOnline);
}

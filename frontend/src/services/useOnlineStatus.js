import { useEffect, useState, useCallback } from "react";
import { getPendingReports } from "./offlineDb";
import { syncPendingReports } from "./syncService";

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncInfo, setLastSyncInfo] = useState("");

  const refreshPendingCount = useCallback(async () => {
    const list = await getPendingReports();
    setPendingCount(list.length);
  }, []);

  const triggerSync = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await syncPendingReports();
      if (res.synced > 0) {
        setLastSyncInfo(`Synced ${res.synced} queued report(s) to server.`);
      }
      await refreshPendingCount();
      return res;
    } finally {
      setSyncing(false);
    }
  }, [refreshPendingCount]);

  useEffect(() => {
    refreshPendingCount();

    const onOnline = async () => {
      setIsOnline(true);
      await triggerSync();
    };
    const onOffline = () => {
      setIsOnline(false);
    };
    const onQueueUpdated = () => {
      refreshPendingCount();
    };
    const onSyncComplete = (e) => {
      refreshPendingCount();
      if (e.detail?.synced > 0) {
        setLastSyncInfo(`Auto-synced ${e.detail.synced} offline report(s).`);
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("rescueconnect:queue-updated", onQueueUpdated);
    window.addEventListener("rescueconnect:sync-complete", onSyncComplete);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("rescueconnect:queue-updated", onQueueUpdated);
      window.removeEventListener("rescueconnect:sync-complete", onSyncComplete);
    };
  }, [refreshPendingCount, triggerSync]);

  return {
    isOnline,
    pendingCount,
    syncing,
    lastSyncInfo,
    refreshPendingCount,
    triggerSync,
  };
}

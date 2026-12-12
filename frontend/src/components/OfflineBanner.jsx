import React from "react";
import { WifiOff, RefreshCw, Info, CheckCircle2 } from "lucide-react";
import { useOnlineStatus } from "../services/useOnlineStatus";

export default function OfflineBanner({ cachedTimestamp = null, isShowingCached = false }) {
  const { isOnline, pendingCount, syncing, lastSyncInfo, triggerSync } = useOnlineStatus();

  return (
    <>
      {!isOnline && (
        <div className="alert alert-warning" role="status">
          <div className="alert-content">
            <WifiOff size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>You are currently offline.</strong> Live server updates are unavailable.{" "}
              {isShowingCached && cachedTimestamp
                ? `Displaying locally cached data saved at ${new Date(cachedTimestamp).toLocaleString()} (may be outdated).`
                : "Emergency reports submitted now will be saved securely in IndexedDB and auto-synced when connectivity returns."}
            </div>
          </div>
        </div>
      )}

      {isOnline && isShowingCached && (
        <div className="alert alert-info" role="status">
          <div className="alert-content">
            <Info size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Showing cached snapshot</strong>
              {cachedTimestamp
                ? ` from ${new Date(cachedTimestamp).toLocaleString()} because the backend server is unreachable.`
                : " because the backend server could not be reached."}
            </div>
          </div>
        </div>
      )}

      {pendingCount > 0 && (
        <div className="alert alert-danger" role="status">
          <div className="alert-content">
            <Info size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>{pendingCount} offline emergency report(s)</strong> queued in IndexedDB awaiting synchronization.
            </div>
          </div>
          {isOnline && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={triggerSync}
              disabled={syncing}
            >
              <RefreshCw size={14} />
              <span>{syncing ? "Syncing..." : "Sync Now"}</span>
            </button>
          )}
        </div>
      )}

      {lastSyncInfo && isOnline && pendingCount === 0 && (
        <div className="alert alert-success" role="status">
          <div className="alert-content">
            <CheckCircle2 size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{lastSyncInfo}</span>
          </div>
        </div>
      )}
    </>
  );
}

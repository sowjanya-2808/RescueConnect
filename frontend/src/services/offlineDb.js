import { DEFAULT_EMERGENCY_CONTACTS, DEFAULT_SAFETY_GUIDES } from "./offlineData";

const DB_NAME = "rescueconnect_offline_db";
const DB_VERSION = 1;

const STORES = {
  PENDING_REPORTS: "pending_reports",
  CACHED_DATA: "cached_data",
  SAFETY_GUIDES: "safety_guides",
  EMERGENCY_CONTACTS: "emergency_contacts",
};

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORES.PENDING_REPORTS)) {
        db.createObjectStore(STORES.PENDING_REPORTS, { keyPath: "client_offline_id" });
      }
      if (!db.objectStoreNames.contains(STORES.CACHED_DATA)) {
        db.createObjectStore(STORES.CACHED_DATA, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORES.SAFETY_GUIDES)) {
        db.createObjectStore(STORES.SAFETY_GUIDES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.EMERGENCY_CONTACTS)) {
        db.createObjectStore(STORES.EMERGENCY_CONTACTS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(storeName, mode, callback) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const result = callback(store);
    tx.oncomplete = () => resolve(result?.result !== undefined ? result.result : result);
    tx.onerror = () => reject(tx.error);
  });
}

export async function seedOfflineSafetyData() {
  try {
    const db = await openDatabase();
    const tx = db.transaction([STORES.SAFETY_GUIDES, STORES.EMERGENCY_CONTACTS], "readwrite");
    const guideStore = tx.objectStore(STORES.SAFETY_GUIDES);
    const contactStore = tx.objectStore(STORES.EMERGENCY_CONTACTS);

    DEFAULT_SAFETY_GUIDES.forEach((guide) => guideStore.put(guide));
    DEFAULT_EMERGENCY_CONTACTS.forEach((contact) => contactStore.put(contact));

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

export async function getSafetyGuidesOffline() {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORES.SAFETY_GUIDES, "readonly");
      const req = tx.objectStore(STORES.SAFETY_GUIDES).getAll();
      req.onsuccess = () => resolve(req.result?.length ? req.result : DEFAULT_SAFETY_GUIDES);
      req.onerror = () => resolve(DEFAULT_SAFETY_GUIDES);
    });
  } catch {
    return DEFAULT_SAFETY_GUIDES;
  }
}

export async function getEmergencyContactsOffline() {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORES.EMERGENCY_CONTACTS, "readonly");
      const req = tx.objectStore(STORES.EMERGENCY_CONTACTS).getAll();
      req.onsuccess = () => resolve(req.result?.length ? req.result : DEFAULT_EMERGENCY_CONTACTS);
      req.onerror = () => resolve(DEFAULT_EMERGENCY_CONTACTS);
    });
  } catch {
    return DEFAULT_EMERGENCY_CONTACTS;
  }
}

export async function setCachedDataset(key, data) {
  try {
    const payload = {
      key,
      data,
      cachedAt: new Date().toISOString(),
    };
    await withStore(STORES.CACHED_DATA, "readwrite", (store) => store.put(payload));
    return payload;
  } catch {
    return null;
  }
}

export async function getCachedDataset(key) {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORES.CACHED_DATA, "readonly");
      const req = tx.objectStore(STORES.CACHED_DATA).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function queueOfflineReport(reportPayload) {
  const clientOfflineId =
    reportPayload.client_offline_id ||
    `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const record = {
    ...reportPayload,
    client_offline_id: clientOfflineId,
    queuedAt: new Date().toISOString(),
    syncStatus: "pending",
  };

  await withStore(STORES.PENDING_REPORTS, "readwrite", (store) => store.put(record));
  return record;
}

export async function getPendingReports() {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORES.PENDING_REPORTS, "readonly");
      const req = tx.objectStore(STORES.PENDING_REPORTS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function removePendingReport(clientOfflineId) {
  await withStore(STORES.PENDING_REPORTS, "readwrite", (store) =>
    store.delete(clientOfflineId)
  );
}

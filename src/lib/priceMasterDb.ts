import type {
  FixedPriceMasterState,
  PriceHistoryEntry,
  SavedCustomProduct,
  SavedProductHistoryEntry,
  SavedEstimationRecord,
  SavedSaleOrderRecord,
} from '../types/priceMaster';

export interface PriceMasterDbRecord {
  schemaVersion: number;
  savedAt: string;
  rates: FixedPriceMasterState;
  history: PriceHistoryEntry[];
  isLocked: boolean;
  adminPin: string;
  savedCustomProducts?: SavedCustomProduct[];
  savedProductHistory?: SavedProductHistoryEntry[];
  savedEstimations?: SavedEstimationRecord[];
  savedSaleOrders?: SavedSaleOrderRecord[];
}

export interface PriceMasterDbInfo {
  engine: 'Mac Permanent Disk Database' | 'Browser IndexedDB Permanent Store' | 'LocalStorage Fallback';
  dbPath: string;
  exists: boolean;
  hasBackup?: boolean;
  sizeBytes?: number;
  savedAt: string | null;
  isElectron: boolean;
}

interface ElectronPriceMasterBridge {
  isElectronDB?: boolean;
  load: () => Promise<{ ok: boolean; data: PriceMasterDbRecord | null; source?: string; dbPath?: string }>;
  save: (payload: Omit<PriceMasterDbRecord, 'schemaVersion' | 'savedAt'>) => Promise<{
    ok: boolean;
    dbPath?: string;
    savedAt?: string;
    sizeBytes?: number;
    error?: string;
  }>;
  getInfo: () => Promise<{
    engine: string;
    baseDir: string;
    dbPath: string;
    backupPath: string;
    exists: boolean;
    hasBackup: boolean;
    sizeBytes: number;
    savedAt: string | null;
  }>;
  revealInFinder: () => Promise<{ ok: boolean }>;
}

declare global {
  interface Window {
    priceMasterDB?: ElectronPriceMasterBridge;
  }
}

const IDB_NAME = 'NationalSteelCalculatorDB';
const IDB_VERSION = 1;
const IDB_STORE = 'price_master';
const IDB_KEY = 'permanent_price_record_v1';

function openIndexedDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIndexedDB(): Promise<PriceMasterDbRecord | null> {
  const db = await openIndexedDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as PriceMasterDbRecord) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeToIndexedDB(record: PriceMasterDbRecord): Promise<boolean> {
  const db = await openIndexedDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(record, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export function hasElectronDiskDB(): boolean {
  return typeof window !== 'undefined' && Boolean(window.priceMasterDB?.isElectronDB);
}

/**
 * Loads the permanent Price Master database record.
 * Priority:
 * 1. Mac Native Disk Database (`~/Library/Application Support/NationalSteelCalculator/price-master.db.json`)
 * 2. Browser IndexedDB (`NationalSteelCalculatorDB`)
 */
export async function loadPermanentPriceDb(): Promise<PriceMasterDbRecord | null> {
  if (hasElectronDiskDB() && window.priceMasterDB) {
    try {
      const res = await window.priceMasterDB.load();
      if (res?.ok && res.data && res.data.rates) {
        // Mirror to IndexedDB too
        void writeToIndexedDB(res.data);
        return res.data;
      }
    } catch (err) {
      console.warn('[PriceMasterDB] Electron disk load failed, trying IndexedDB:', err);
    }
  }

  return readFromIndexedDB();
}

/**
 * Saves the Price Master database permanently across ALL storage tiers:
 * - Mac Native Disk Database (with rolling backup + atomic rename) when in Desktop App
 * - Browser IndexedDB (`NationalSteelCalculatorDB`)
 */
export async function savePermanentPriceDb(
  payload: Omit<PriceMasterDbRecord, 'schemaVersion' | 'savedAt'>
): Promise<{ savedAt: string; ok: boolean; dbPath?: string }> {
  const savedAt = new Date().toISOString();
  const fullRecord: PriceMasterDbRecord = {
    schemaVersion: 1,
    savedAt,
    ...payload,
  };

  let ok = false;
  let dbPath: string | undefined;

  // 1. Save to Mac Disk Database (Electron)
  if (hasElectronDiskDB() && window.priceMasterDB) {
    try {
      const res = await window.priceMasterDB.save(payload);
      if (res?.ok) {
        ok = true;
        dbPath = res.dbPath;
      }
    } catch (err) {
      console.error('[PriceMasterDB] Electron disk save error:', err);
    }
  }

  // 2. Always mirror to IndexedDB
  const idbOk = await writeToIndexedDB(fullRecord);
  if (idbOk) ok = true;

  return { savedAt, ok, dbPath };
}

export async function getPermanentPriceDbInfo(): Promise<PriceMasterDbInfo> {
  if (hasElectronDiskDB() && window.priceMasterDB) {
    try {
      const info = await window.priceMasterDB.getInfo();
      return {
        engine: 'Mac Permanent Disk Database',
        dbPath: info.dbPath,
        exists: info.exists,
        hasBackup: info.hasBackup,
        sizeBytes: info.sizeBytes,
        savedAt: info.savedAt,
        isElectron: true,
      };
    } catch {
      // fall through
    }
  }

  const idbRecord = await readFromIndexedDB();
  if (typeof window !== 'undefined' && 'indexedDB' in window) {
    return {
      engine: 'Browser IndexedDB Permanent Store',
      dbPath: `IndexedDB://${IDB_NAME}/${IDB_STORE}`,
      exists: Boolean(idbRecord),
      savedAt: idbRecord?.savedAt || null,
      isElectron: false,
    };
  }

  return {
    engine: 'LocalStorage Fallback',
    dbPath: 'localStorage://nsw_fixed_price_master_v1',
    exists: true,
    savedAt: null,
    isElectron: false,
  };
}

export async function revealMacDatabaseInFinder(): Promise<void> {
  if (hasElectronDiskDB() && window.priceMasterDB) {
    await window.priceMasterDB.revealInFinder();
  }
}

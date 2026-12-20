import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ERP_UPDATE_EVENT,
  loadErpState,
  saveErpState,
  getActiveUser,
  canUserModifyRecord,
  filterRecordsByOwner,
  syncCrmLeadStatusOnAdvanceVerified,
} from '../lib/erpStore';
import type { ErpUser } from '../lib/erpStore';
import type {
  FixedPriceMasterState,
  PriceHistoryEntry,
  SavedCustomProduct,
  SavedCustomProductConfig,
  SavedProductHistoryEntry,
  SavedEstimationRecord,
  SavedSaleOrderRecord,
} from '../types/priceMaster';
import {
  DEFAULT_PRICE_MASTER_STATE,
  DEFAULT_ADMIN_PIN,
  MASTER_RATE_METADATA,
} from '../data/defaultPrices';
import {
  loadPermanentPriceDb,
  savePermanentPriceDb,
  getPermanentPriceDbInfo,
  revealMacDatabaseInFinder,
  type PriceMasterDbInfo,
} from '../lib/priceMasterDb';

const STORAGE_KEY_RATES = 'nsw_fixed_price_master_v1';
const STORAGE_KEY_LOCKED = 'nsw_price_master_locked_v1';
const STORAGE_KEY_PIN = 'nsw_admin_pin_v1';
const STORAGE_KEY_HISTORY = 'nsw_price_history_v1';
const STORAGE_KEY_SAVED_PRODUCTS = 'nsw_saved_custom_products_v1';
const STORAGE_KEY_SAVED_PRODUCT_HISTORY = 'nsw_saved_custom_product_history_v1';
const STORAGE_KEY_SAVED_ESTIMATIONS = 'nsw_saved_estimations_v1';
const STORAGE_KEY_SAVED_SALE_ORDERS = 'nsw_saved_sale_orders_v1';

function mergeSavedRates(parsed: Partial<FixedPriceMasterState>): FixedPriceMasterState {
  const effectiveShutter =
    parsed.shutterRate ?? parsed.fertechPoliRate ?? DEFAULT_PRICE_MASTER_STATE.shutterRate;
  return {
    ...DEFAULT_PRICE_MASTER_STATE,
    ...parsed,
    shutterRate: effectiveShutter,
    fertechPoliRate: effectiveShutter,
    pipeRates: { ...DEFAULT_PRICE_MASTER_STATE.pipeRates, ...(parsed.pipeRates || {}) },
    hingeRates:
      Array.isArray(parsed.hingeRates) && parsed.hingeRates.length > 0
        ? parsed.hingeRates
        : DEFAULT_PRICE_MASTER_STATE.hingeRates,
    accessories: { ...DEFAULT_PRICE_MASTER_STATE.accessories, ...(parsed.accessories || {}) },
    doorFrameSectionRates: {
      ...DEFAULT_PRICE_MASTER_STATE.doorFrameSectionRates,
      ...(parsed.doorFrameSectionRates || {}),
    },
    productPriceOverrides: { ...(parsed.productPriceOverrides || {}) },
    fieldTimestamps: { ...(parsed.fieldTimestamps || {}) },
  };
}

export interface SaveNamedCustomProductInput {
  id?: string; // Provide to explicitly update an existing product ID
  productName: string;
  savedFinalPrice: number;
  calculatedPrice: number;
  frameSize: string;
  width: number;
  height: number;
  config: SavedCustomProductConfig;
  updatedBy?: string;
}

interface PriceMasterContextType {
  rates: FixedPriceMasterState;
  isLocked: boolean;
  isAdminUnlocked: boolean;
  history: PriceHistoryEntry[];
  dbInfo: PriceMasterDbInfo | null;
  dbReady: boolean;

  // Saved Named Custom Products (12-Step Measurements + Final Price)
  savedCustomProducts: SavedCustomProduct[];
  savedProductHistory: SavedProductHistoryEntry[];
  findSavedProductByName: (name: string) => SavedCustomProduct | undefined;
  saveNamedCustomProduct: (input: SaveNamedCustomProductInput) => {
    action: 'created' | 'updated';
    product: SavedCustomProduct;
  };
  updateSavedProductPriceOrName: (
    id: string,
    updates: { productName?: string; savedFinalPrice?: number },
    updatedBy?: string
  ) => void;
  deleteSavedCustomProduct: (id: string, updatedBy?: string) => void;
  clearSavedProductHistory: () => void;

  // Saved NMF01 Estimations Database
  savedEstimations: SavedEstimationRecord[];
  saveEstimationToDb: (
    input: Omit<SavedEstimationRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => { action: 'created' | 'updated'; estimation: SavedEstimationRecord };
  deleteEstimationFromDb: (id: string) => void;

  // Saved Sale Orders Database
  savedSaleOrders: SavedSaleOrderRecord[];
  saveSaleOrderToDb: (
    input: Omit<SavedSaleOrderRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => { action: 'created' | 'updated'; saleOrder: SavedSaleOrderRecord };
  deleteSaleOrderFromDb: (id: string) => void;
  clearAllTransactionsFromDb: () => void;

  unlock: (pin: string) => { success: boolean; message: string };
  lock: () => void;
  saveChanges: (updatedBy?: string) => void;
  saveAndLock: (updatedBy?: string) => void;
  verifyPin: (pin: string) => boolean;
  changePin: (oldPin: string, newPin: string) => { success: boolean; message: string };
  resetToDefaults: (pin: string) => { success: boolean; message: string };
  clearHistory: () => void;
  updateRate: (field: keyof FixedPriceMasterState, value: number, rateName?: string) => void;
  updatePipeRate: (category: string, rate: number) => void;
  updateHingeRate: (id: string, rate: number) => void;
  addHingeCategory: (category: string, rate: number) => void;
  deleteHingeCategory: (id: string) => void;
  updateAccessoryRate: (key: keyof FixedPriceMasterState['accessories'], rate: number) => void;
  updateDoorFrameSectionRate: (section: string, withoutSillRate: number, withSillRate: number) => void;
  updateProductPrice: (overrideKey: string, price: number, productName?: string) => void;
  resetProductPrice: (overrideKey: string) => void;
  hasUnsavedChanges: boolean;
  discardChanges: () => void;
  exportDatabaseBackup: () => void;
  importDatabaseBackup: (jsonText: string) => { success: boolean; message: string };
  revealDatabaseInFinder: () => Promise<void>;
}

const PriceMasterContext = createContext<PriceMasterContextType | undefined>(undefined);

export const PriceMasterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Fast synchronous hydration from localStorage mirror first
  const [persistedRates, setPersistedRates] = useState<FixedPriceMasterState>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_RATES);
      if (stored) {
        return mergeSavedRates(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Failed to parse saved price master, falling back to defaults', e);
    }
    return DEFAULT_PRICE_MASTER_STATE;
  });

  const [rates, setRates] = useState<FixedPriceMasterState>(persistedRates);

  const [isLocked, setIsLocked] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_LOCKED);
      if (stored !== null) {
        return JSON.parse(stored);
      }
    } catch {
      // Default to locked
    }
    return true;
  });

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);

  const [history, setHistory] = useState<PriceHistoryEntry[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Empty
    }
    return [];
  });

  const [savedCustomProducts, setSavedCustomProducts] = useState<SavedCustomProduct[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SAVED_PRODUCTS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Empty
    }
    return [];
  });

  const [savedProductHistory, setSavedProductHistory] = useState<SavedProductHistoryEntry[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SAVED_PRODUCT_HISTORY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Empty
    }
    return [];
  });

  const [savedEstimations, setSavedEstimations] = useState<SavedEstimationRecord[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SAVED_ESTIMATIONS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Empty
    }
    return [];
  });

  const savedEstimationsRef = useRef<SavedEstimationRecord[]>(savedEstimations);
  savedEstimationsRef.current = savedEstimations;

  const [savedSaleOrders, setSavedSaleOrders] = useState<SavedSaleOrderRecord[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SAVED_SALE_ORDERS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Empty
    }
    return [];
  });

  const savedSaleOrdersRef = useRef<SavedSaleOrderRecord[]>(savedSaleOrders);
  savedSaleOrdersRef.current = savedSaleOrders;

  const [adminPin, setAdminPin] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PIN) || DEFAULT_ADMIN_PIN;
    } catch {
      return DEFAULT_ADMIN_PIN;
    }
  });

  const [dbInfo, setDbInfo] = useState<PriceMasterDbInfo | null>(null);
  const [dbReady, setDbReady] = useState<boolean>(false);

  // Track authenticated ERP user so all exposed queries enforce strict owner_id RBAC isolation
  const [currentAuthUser, setCurrentAuthUser] = useState<ErpUser>(() => getActiveUser(loadErpState()));
  useEffect(() => {
    const syncAuth = () => setCurrentAuthUser(getActiveUser(loadErpState()));
    window.addEventListener(ERP_UPDATE_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(ERP_UPDATE_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const visibleEstimations = useMemo(
    () => filterRecordsByOwner(savedEstimations, currentAuthUser),
    [savedEstimations, currentAuthUser]
  );

  const visibleSaleOrders = useMemo(
    () => filterRecordsByOwner(savedSaleOrders, currentAuthUser),
    [savedSaleOrders, currentAuthUser]
  );

  const persistAllLayers = useCallback(
    (next: {
      rates: FixedPriceMasterState;
      history: PriceHistoryEntry[];
      isLocked: boolean;
      adminPin: string;
      savedCustomProducts: SavedCustomProduct[];
      savedProductHistory: SavedProductHistoryEntry[];
      savedEstimations?: SavedEstimationRecord[];
      savedSaleOrders?: SavedSaleOrderRecord[];
    }) => {
      const estimationsToSave = next.savedEstimations ?? savedEstimationsRef.current;
      const saleOrdersToSave = next.savedSaleOrders ?? savedSaleOrdersRef.current;
      const fullPayload = {
        ...next,
        savedEstimations: estimationsToSave,
        savedSaleOrders: saleOrdersToSave,
      };
      try {
        localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(fullPayload.rates));
        localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(fullPayload.history));
        localStorage.setItem(STORAGE_KEY_LOCKED, JSON.stringify(fullPayload.isLocked));
        localStorage.setItem(STORAGE_KEY_PIN, fullPayload.adminPin);
        localStorage.setItem(STORAGE_KEY_SAVED_PRODUCTS, JSON.stringify(fullPayload.savedCustomProducts));
        localStorage.setItem(STORAGE_KEY_SAVED_PRODUCT_HISTORY, JSON.stringify(fullPayload.savedProductHistory));
        localStorage.setItem(STORAGE_KEY_SAVED_ESTIMATIONS, JSON.stringify(estimationsToSave));
        localStorage.setItem(STORAGE_KEY_SAVED_SALE_ORDERS, JSON.stringify(saleOrdersToSave));
      } catch (e) {
        console.error('[PriceMaster] LocalStorage sync warning:', e);
      }

      void savePermanentPriceDb(fullPayload).then(async () => {
        const info = await getPermanentPriceDbInfo();
        setDbInfo(info);
      });
    },
    []
  );

  // Hydrate from Permanent Database on mount (Mac Disk DB -> IndexedDB -> migrate localStorage if first run)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const dbRecord = await loadPermanentPriceDb();
        if (!active) return;

        if (dbRecord && dbRecord.rates) {
          const merged = mergeSavedRates(dbRecord.rates);
          const dbHistory = Array.isArray(dbRecord.history) ? dbRecord.history : [];
          const dbLocked = typeof dbRecord.isLocked === 'boolean' ? dbRecord.isLocked : true;
          const dbPin = dbRecord.adminPin || DEFAULT_ADMIN_PIN;
          const dbProducts = Array.isArray(dbRecord.savedCustomProducts)
            ? dbRecord.savedCustomProducts
            : savedCustomProducts;
          const dbProdHistory = Array.isArray(dbRecord.savedProductHistory)
            ? dbRecord.savedProductHistory
            : savedProductHistory;
          const dbEstimations = Array.isArray(dbRecord.savedEstimations)
            ? dbRecord.savedEstimations
            : savedEstimations;
          const dbSaleOrders = Array.isArray(dbRecord.savedSaleOrders)
            ? dbRecord.savedSaleOrders
            : savedSaleOrders;

          setPersistedRates(merged);
          setRates(merged);
          setHistory(dbHistory);
          setIsLocked(dbLocked);
          setAdminPin(dbPin);
          setSavedCustomProducts(dbProducts);
          setSavedProductHistory(dbProdHistory);
          setSavedEstimations(dbEstimations);
          setSavedSaleOrders(dbSaleOrders);

          try {
            localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(merged));
            localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(dbHistory));
            localStorage.setItem(STORAGE_KEY_LOCKED, JSON.stringify(dbLocked));
            localStorage.setItem(STORAGE_KEY_PIN, dbPin);
            localStorage.setItem(STORAGE_KEY_SAVED_PRODUCTS, JSON.stringify(dbProducts));
            localStorage.setItem(STORAGE_KEY_SAVED_PRODUCT_HISTORY, JSON.stringify(dbProdHistory));
            localStorage.setItem(STORAGE_KEY_SAVED_ESTIMATIONS, JSON.stringify(dbEstimations));
          } catch {
            // ignore
          }
        } else {
          await savePermanentPriceDb({
            rates: persistedRates,
            history,
            isLocked,
            adminPin,
            savedCustomProducts,
            savedProductHistory,
            savedEstimations,
          });
        }

        const info = await getPermanentPriceDbInfo();
        if (active) {
          setDbInfo(info);
          setDbReady(true);
        }
      } catch (err) {
        console.error('[PriceMaster] Failed to initialize permanent database:', err);
        if (active) setDbReady(true);
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =========================================================================
  // SAVED NAMED CUSTOM PRODUCTS (Full 12-Step Measurements + Final Price)
  // =========================================================================

  const findSavedProductByName = useCallback(
    (name: string): SavedCustomProduct | undefined => {
      const normalized = name.trim().toLowerCase();
      if (!normalized) return undefined;
      return savedCustomProducts.find((p) => p.productName.trim().toLowerCase() === normalized);
    },
    [savedCustomProducts]
  );

  const saveNamedCustomProduct = useCallback(
    (input: SaveNamedCustomProductInput): { action: 'created' | 'updated'; product: SavedCustomProduct } => {
      const now = new Date().toISOString();
      const cleanName = input.productName.trim();

      const existing = input.id
        ? savedCustomProducts.find((p) => p.id === input.id)
        : undefined;

      const action: 'created' | 'updated' = existing ? 'updated' : 'created';
      const product: SavedCustomProduct = {
        id: existing ? existing.id : `prod-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        productName: cleanName,
        savedFinalPrice: Number(input.savedFinalPrice.toFixed(2)),
        calculatedPrice: Number(input.calculatedPrice.toFixed(2)),
        frameSize: input.frameSize,
        width: input.width,
        height: input.height,
        config: JSON.parse(JSON.stringify(input.config)),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
        updatedBy: input.updatedBy || 'User',
      };

      const nextProducts = existing
        ? [product, ...savedCustomProducts.filter((p) => p.id !== existing.id)]
        : [product, ...savedCustomProducts];

      const histEntry: SavedProductHistoryEntry = {
        id: `sph-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        productId: product.id,
        productName: product.productName,
        action,
        previousPrice: existing ? existing.savedFinalPrice : null,
        newPrice: product.savedFinalPrice,
        dimensions: `${product.width} × ${product.height} cm`,
        frameSize: product.frameSize,
        updatedAt: now,
        updatedBy: input.updatedBy || 'User',
      };

      const nextProdHistory = [histEntry, ...savedProductHistory].slice(0, 500);

      setSavedCustomProducts(nextProducts);
      setSavedProductHistory(nextProdHistory);

      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts: nextProducts,
        savedProductHistory: nextProdHistory,
      });

      return { action, product };
    },
    [
      savedCustomProducts,
      savedProductHistory,
      persistedRates,
      history,
      isLocked,
      adminPin,
      persistAllLayers,
    ]
  );

  const updateSavedProductPriceOrName = useCallback(
    (
      id: string,
      updates: { productName?: string; savedFinalPrice?: number },
      updatedBy: string = 'Admin (Settings)'
    ) => {
      const existing = savedCustomProducts.find((p) => p.id === id);
      if (!existing) return;

      const now = new Date().toISOString();
      const updatedProduct: SavedCustomProduct = {
        ...existing,
        productName: updates.productName?.trim() || existing.productName,
        savedFinalPrice:
          updates.savedFinalPrice !== undefined && Number.isFinite(updates.savedFinalPrice) && updates.savedFinalPrice > 0
            ? Number(updates.savedFinalPrice.toFixed(2))
            : existing.savedFinalPrice,
        updatedAt: now,
        updatedBy,
      };

      const nextProducts = savedCustomProducts.map((p) => (p.id === id ? updatedProduct : p));
      const histEntry: SavedProductHistoryEntry = {
        id: `sph-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        productId: updatedProduct.id,
        productName: updatedProduct.productName,
        action: 'updated',
        previousPrice: existing.savedFinalPrice,
        newPrice: updatedProduct.savedFinalPrice,
        dimensions: `${updatedProduct.width} × ${updatedProduct.height} cm`,
        frameSize: updatedProduct.frameSize,
        updatedAt: now,
        updatedBy,
      };

      const nextProdHistory = [histEntry, ...savedProductHistory].slice(0, 500);

      setSavedCustomProducts(nextProducts);
      setSavedProductHistory(nextProdHistory);

      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts: nextProducts,
        savedProductHistory: nextProdHistory,
      });
    },
    [
      savedCustomProducts,
      savedProductHistory,
      persistedRates,
      history,
      isLocked,
      adminPin,
      persistAllLayers,
    ]
  );

  const deleteSavedCustomProduct = useCallback(
    (id: string, updatedBy: string = 'User') => {
      const existing = savedCustomProducts.find((p) => p.id === id);
      if (!existing) return;

      const nextProducts = savedCustomProducts.filter((p) => p.id !== id);
      const histEntry: SavedProductHistoryEntry = {
        id: `sph-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        productId: existing.id,
        productName: existing.productName,
        action: 'deleted',
        previousPrice: existing.savedFinalPrice,
        newPrice: null,
        dimensions: `${existing.width} × ${existing.height} cm`,
        frameSize: existing.frameSize,
        updatedAt: new Date().toISOString(),
        updatedBy,
      };

      const nextProdHistory = [histEntry, ...savedProductHistory].slice(0, 500);

      setSavedCustomProducts(nextProducts);
      setSavedProductHistory(nextProdHistory);

      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts: nextProducts,
        savedProductHistory: nextProdHistory,
      });
    },
    [
      savedCustomProducts,
      savedProductHistory,
      persistedRates,
      history,
      isLocked,
      adminPin,
      persistAllLayers,
    ]
  );

  const clearSavedProductHistory = useCallback(() => {
    setSavedProductHistory([]);
    persistAllLayers({
      rates: persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory: [],
    });
  }, [persistedRates, history, isLocked, adminPin, savedCustomProducts, persistAllLayers]);

  // =========================================================================
  // SAVED NMF01 ESTIMATIONS PERMANENT DATABASE
  // =========================================================================

  const saveEstimationToDb = useCallback(
    (
      input: Omit<SavedEstimationRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): { action: 'created' | 'updated'; estimation: SavedEstimationRecord } => {
      const authUser = getActiveUser(loadErpState());
      const now = new Date().toISOString();
      const existing = input.id
        ? savedEstimations.find((e) => e.id === input.id)
        : undefined;

      // Enforce ownership check on updates: Sales users cannot overwrite another user's record
      if (existing && !canUserModifyRecord(authUser, existing.owner_id)) {
        console.warn('[RBAC] Blocked unauthorized estimation edit attempt by', authUser.id);
        return { action: 'updated', estimation: existing };
      }

      const action: 'created' | 'updated' = existing ? 'updated' : 'created';
      const sanitizedInput = JSON.parse(JSON.stringify(input));
      // Never trust a caller-supplied owner_id
      delete sanitizedInput.owner_id;
      delete sanitizedInput.owner_name;

      const estimation: SavedEstimationRecord = {
        ...sanitizedInput,
        id: existing ? existing.id : `est-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        owner_id: existing ? existing.owner_id || authUser.id : authUser.id,
        owner_name: existing ? existing.owner_name || authUser.name : authUser.name,
        sales: sanitizedInput.sales || authUser.name,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };

      const nextEstimations = existing
        ? [estimation, ...savedEstimations.filter((e) => e.id !== existing.id)]
        : [estimation, ...savedEstimations];

      setSavedEstimations(nextEstimations);
      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts,
        savedProductHistory,
        savedEstimations: nextEstimations,
      });

      return { action, estimation };
    },
    [
      savedEstimations,
      persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
      persistAllLayers,
    ]
  );

  const deleteEstimationFromDb = useCallback(
    (id: string) => {
      const authUser = getActiveUser(loadErpState());
      const target = savedEstimations.find((e) => e.id === id);
      if (!target || !canUserModifyRecord(authUser, target.owner_id)) {
        console.warn('[RBAC] Blocked unauthorized estimation delete attempt by', authUser.id);
        return;
      }
      const nextEstimations = savedEstimations.filter((e) => e.id !== id);
      setSavedEstimations(nextEstimations);
      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts,
        savedProductHistory,
        savedEstimations: nextEstimations,
      });
    },
    [
      savedEstimations,
      persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
      persistAllLayers,
    ]
  );

  const saveSaleOrderToDb = useCallback(
    (
      input: Omit<SavedSaleOrderRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): { action: 'created' | 'updated'; saleOrder: SavedSaleOrderRecord } => {
      const authUser = getActiveUser(loadErpState());
      const now = new Date().toISOString();
      const existing = input.id
        ? savedSaleOrders.find((o) => o.id === input.id)
        : undefined;

      // Prevent duplicate Sale Order creation from the same Estimation or same Order No. (scoped by owner for estNo/orderNo)
      if (!existing) {
        const dup = savedSaleOrders.find(
          (o) =>
            (input.sourceEstId && o.sourceEstId === input.sourceEstId) ||
            (o.owner_id === authUser.id &&
              ((input.sourceEstNo && o.sourceEstNo === input.sourceEstNo) ||
                ((input.orderNo || '').trim() &&
                  (o.orderNo || '').trim().toLowerCase() ===
                    (input.orderNo || '').trim().toLowerCase())))
        );
        if (dup) {
          console.warn('[Duplicate Blocked] Sale Order already exists:', dup.orderNo);
          return { action: 'updated', saleOrder: dup };
        }
      }

      // Enforce ownership check on updates: Sales users cannot overwrite another user's order
      if (existing && !canUserModifyRecord(authUser, existing.owner_id)) {
        console.warn('[RBAC] Blocked unauthorized sale order edit attempt by', authUser.id);
        return { action: 'updated', saleOrder: existing };
      }

      // Lock Admin-verified payments: non-Admin users cannot reduce or clear verified received amounts
      if (existing && authUser.role !== 'Admin') {
        const verifiedFloor =
          existing.paymentHistory && existing.paymentHistory.length > 0
            ? Number(
                existing.paymentHistory
                  .filter((p) => p.verificationStatus === 'verified')
                  .reduce((s, p) => s + (Number(p.amount) || 0), 0)
                  .toFixed(2)
              )
            : existing.advanceVerificationStatus === 'verified'
              ? Number(existing.advancePaid) || 0
              : 0;
        if (verifiedFloor > 0 && (Number(input.advancePaid) || 0) + 0.01 < verifiedFloor) {
          console.warn('[RBAC] Blocked non-Admin reduction of verified payment by', authUser.id);
          return { action: 'updated', saleOrder: existing };
        }
      }

      const action: 'created' | 'updated' = existing ? 'updated' : 'created';
      const sanitizedInput = JSON.parse(JSON.stringify(input));
      // Never trust a caller-supplied owner_id
      delete sanitizedInput.owner_id;
      delete sanitizedInput.owner_name;

      const saleOrder: SavedSaleOrderRecord = {
        ...sanitizedInput,
        id: existing ? existing.id : `so-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        owner_id: existing ? existing.owner_id || authUser.id : authUser.id,
        owner_name: existing ? existing.owner_name || authUser.name : authUser.name,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };

      const nextOrders = existing
        ? [saleOrder, ...savedSaleOrders.filter((o) => o.id !== existing.id)]
        : [saleOrder, ...savedSaleOrders];

      setSavedSaleOrders(nextOrders);
      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts,
        savedProductHistory,
        savedEstimations,
        savedSaleOrders: nextOrders,
      });

      if (
        saleOrder.advanceVerificationStatus === 'verified' &&
        Number(saleOrder.advancePaid) > 0 &&
        saleOrder.phone
      ) {
        syncCrmLeadStatusOnAdvanceVerified(saleOrder.phone, saleOrder.orderNo);
      }

      return { action, saleOrder };
    },
    [
      savedSaleOrders,
      savedEstimations,
      persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
      persistAllLayers,
    ]
  );

  const clearAllTransactionsFromDb = useCallback(() => {
    const authUser = getActiveUser(loadErpState());
    if (authUser.role !== 'Admin') {
      console.warn('[RBAC] Blocked non-Admin full reset attempt by', authUser.id);
      return;
    }
    setSavedEstimations([]);
    setSavedSaleOrders([]);
    persistAllLayers({
      rates: persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
      savedEstimations: [],
      savedSaleOrders: [],
    });
  }, [
    persistedRates,
    history,
    isLocked,
    adminPin,
    savedCustomProducts,
    savedProductHistory,
    persistAllLayers,
  ]);

  const deleteSaleOrderFromDb = useCallback(
    (id: string) => {
      const freshErpState = loadErpState();
      const authUser = getActiveUser(freshErpState);
      const target = savedSaleOrders.find((o) => o.id === id);
      if (!target || !canUserModifyRecord(authUser, target.owner_id)) {
        console.warn('[RBAC] Blocked unauthorized sale order delete attempt by', authUser.id);
        return;
      }
      const hasVerifiedPayment =
        target.advanceVerificationStatus === 'verified' ||
        (target.paymentHistory || []).some((p) => p.verificationStatus === 'verified');
      if (hasVerifiedPayment && authUser.role !== 'Admin') {
        console.warn('[RBAC] Blocked non-Admin deletion of payment-verified sale order by', authUser.id);
        return;
      }
      const nextOrders = savedSaleOrders.filter((o) => o.id !== id);
      setSavedSaleOrders(nextOrders);
      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked,
        adminPin,
        savedCustomProducts,
        savedProductHistory,
        savedEstimations,
        savedSaleOrders: nextOrders,
      });

      // Cascade delete linked Sale Returns, Purchase Returns, and auto Order Base Cost bills
      const deletedReturnIds = new Set<string>();
      const nextSaleEntries = (freshErpState.saleEntries || []).filter((e) => {
        const isLinkedReturn =
          e.kind === 'sale_return' &&
          (e.sourceOrderId === target.id ||
            (Boolean(target.orderNo) &&
              (e.sourceOrderNo === target.orderNo || e.refNo === `CN-${target.orderNo}`)));
        if (isLinkedReturn) {
          deletedReturnIds.add(e.id);
          return false;
        }
        return true;
      });
      const nextPurchases = (freshErpState.purchases || []).filter((p) => {
        if (p.sourceReturnId && deletedReturnIds.has(p.sourceReturnId)) return false;
        if (p.sourceOrderId === target.id) return false;
        if (Boolean(target.orderNo) && p.sourceOrderNo === target.orderNo && p.type === 'purchase_return') {
          return false;
        }
        return true;
      });
      if (
        nextSaleEntries.length !== (freshErpState.saleEntries || []).length ||
        nextPurchases.length !== (freshErpState.purchases || []).length
      ) {
        saveErpState({
          ...freshErpState,
          saleEntries: nextSaleEntries,
          purchases: nextPurchases,
        });
      }
    },
    [
      savedSaleOrders,
      savedEstimations,
      persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
      persistAllLayers,
    ]
  );

  // =========================================================================
  // MASTER PRICE ENGINE CONTROLS
  // =========================================================================

  const hasUnsavedChanges = JSON.stringify(rates) !== JSON.stringify(persistedRates);

  const discardChanges = () => {
    setRates(persistedRates);
  };

  const verifyPin = (pin: string): boolean => {
    return pin.trim() === adminPin.trim();
  };

  const unlock = (pin: string): { success: boolean; message: string } => {
    if (verifyPin(pin)) {
      setIsAdminUnlocked(true);
      setIsLocked(false);
      persistAllLayers({
        rates: persistedRates,
        history,
        isLocked: false,
        adminPin,
        savedCustomProducts,
        savedProductHistory,
      });
      return { success: true, message: 'Price Master unlocked successfully. Admin edit mode enabled.' };
    }
    return { success: false, message: 'Invalid Admin PIN. Access denied.' };
  };

  const lock = () => {
    setIsAdminUnlocked(false);
    setIsLocked(true);
    persistAllLayers({
      rates: persistedRates,
      history,
      isLocked: true,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
    });
  };

  const changePin = (oldPin: string, newPin: string): { success: boolean; message: string } => {
    if (!verifyPin(oldPin)) {
      return { success: false, message: 'Current Admin PIN is incorrect.' };
    }
    if (!newPin || newPin.trim().length < 4) {
      return { success: false, message: 'New PIN must be at least 4 characters.' };
    }
    const cleanPin = newPin.trim();
    setAdminPin(cleanPin);
    persistAllLayers({
      rates: persistedRates,
      history,
      isLocked,
      adminPin: cleanPin,
      savedCustomProducts,
      savedProductHistory,
    });
    return { success: true, message: 'Admin PIN permanently saved to database.' };
  };

  const computeNextHistory = (
    oldState: FixedPriceMasterState,
    newState: FixedPriceMasterState,
    updatedBy: string = 'Admin'
  ): PriceHistoryEntry[] => {
    const newEntries: PriceHistoryEntry[] = [];
    const timestamp = new Date().toISOString();

    MASTER_RATE_METADATA.forEach((meta) => {
      const oldVal = (oldState as any)[meta.id];
      const newVal = (newState as any)[meta.id];
      if (typeof oldVal === 'number' && typeof newVal === 'number' && oldVal !== newVal) {
        newEntries.push({
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          rateId: meta.id,
          rateName: meta.name,
          category: meta.category,
          previousPrice: oldVal,
          newPrice: newVal,
          unit: meta.unit,
          updatedAt: timestamp,
          updatedBy,
        });
      }
    });

    Object.keys(newState.pipeRates).forEach((cat) => {
      const oldVal = oldState.pipeRates[cat] ?? 0;
      const newVal = newState.pipeRates[cat];
      if (oldVal !== newVal) {
        newEntries.push({
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          rateId: `pipe_${cat}`,
          rateName: `GP Pipe: ${cat}`,
          category: 'accessories_rates',
          previousPrice: oldVal,
          newPrice: newVal,
          unit: '₹ / m',
          updatedAt: timestamp,
          updatedBy,
        });
      }
    });

    newState.hingeRates.forEach((h) => {
      const oldH = oldState.hingeRates.find((x) => x.id === h.id || x.category === h.category);
      const oldVal = oldH ? oldH.xValue : 0;
      if (oldVal !== h.xValue) {
        newEntries.push({
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          rateId: `hinge_${h.category}`,
          rateName: `Hinges: ${h.category}`,
          category: 'accessories_rates',
          previousPrice: oldVal,
          newPrice: h.xValue,
          unit: '₹ / piece',
          updatedAt: timestamp,
          updatedBy,
        });
      }
    });

    const accKeys = Object.keys(newState.accessories) as Array<keyof FixedPriceMasterState['accessories']>;
    accKeys.forEach((k) => {
      const oldVal = oldState.accessories[k];
      const newVal = newState.accessories[k];
      if (oldVal !== newVal) {
        newEntries.push({
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          rateId: `acc_${k}`,
          rateName: `Accessory: ${k}`,
          category: 'accessories_rates',
          previousPrice: oldVal,
          newPrice: newVal,
          unit: '₹ / unit',
          updatedAt: timestamp,
          updatedBy,
        });
      }
    });

    Object.keys(newState.productPriceOverrides).forEach((key) => {
      const oldVal = oldState.productPriceOverrides[key] ?? 0;
      const newVal = newState.productPriceOverrides[key];
      if (oldVal !== newVal) {
        newEntries.push({
          id: `hist-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          rateId: `prod_${key}`,
          rateName: `Catalog Product: ${key}`,
          category: 'product_rates',
          previousPrice: oldVal,
          newPrice: newVal,
          unit: '₹ item',
          updatedAt: timestamp,
          updatedBy,
        });
      }
    });

    if (newEntries.length > 0) {
      return [...newEntries, ...history].slice(0, 500);
    }
    return history;
  };

  const saveChanges = (updatedBy: string = 'Admin') => {
    const updatedRates: FixedPriceMasterState = {
      ...rates,
      lastUpdated: new Date().toISOString(),
    };
    const updatedHistory = computeNextHistory(persistedRates, updatedRates, updatedBy);
    setHistory(updatedHistory);
    setPersistedRates(updatedRates);
    setRates(updatedRates);
    persistAllLayers({
      rates: updatedRates,
      history: updatedHistory,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
    });
  };

  const saveAndLock = (updatedBy: string = 'Admin') => {
    const updatedRates: FixedPriceMasterState = {
      ...rates,
      lastUpdated: new Date().toISOString(),
    };
    const updatedHistory = computeNextHistory(persistedRates, updatedRates, updatedBy);
    setHistory(updatedHistory);
    setPersistedRates(updatedRates);
    setRates(updatedRates);
    setIsAdminUnlocked(false);
    setIsLocked(true);
    persistAllLayers({
      rates: updatedRates,
      history: updatedHistory,
      isLocked: true,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
    });
  };

  const resetToDefaults = (pin: string): { success: boolean; message: string } => {
    if (!verifyPin(pin)) {
      return { success: false, message: 'Invalid Admin PIN. Reset cancelled.' };
    }
    const freshDefaults: FixedPriceMasterState = {
      ...DEFAULT_PRICE_MASTER_STATE,
      lastUpdated: new Date().toISOString(),
    };
    const updatedHistory = computeNextHistory(persistedRates, freshDefaults, 'Admin (Reset Defaults)');
    setHistory(updatedHistory);
    setPersistedRates(freshDefaults);
    setRates(freshDefaults);
    persistAllLayers({
      rates: freshDefaults,
      history: updatedHistory,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
    });
    return {
      success: true,
      message: 'Standard Price Master reset to factory defaults. Saved custom products remain intact.',
    };
  };

  const clearHistory = () => {
    setHistory([]);
    persistAllLayers({
      rates: persistedRates,
      history: [],
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
    });
  };

  const exportDatabaseBackup = () => {
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: 'National Steel Doors & Windows Calculator',
      rates: persistedRates,
      history,
      isLocked,
      adminPin,
      savedCustomProducts,
      savedProductHistory,
      savedEstimations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `national-steel-price-db-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importDatabaseBackup = (jsonText: string): { success: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const rawRates = parsed?.rates || parsed;
      if (!rawRates || typeof rawRates !== 'object' || typeof rawRates.kgRate !== 'number') {
        return { success: false, message: 'Invalid database backup file format.' };
      }
      const restoredRates = mergeSavedRates({
        ...rawRates,
        lastUpdated: new Date().toISOString(),
      });
      const restoredHistory = Array.isArray(parsed.history) ? parsed.history : history;
      const restoredPin =
        typeof parsed.adminPin === 'string' && parsed.adminPin.length >= 4 ? parsed.adminPin : adminPin;
      const restoredProducts = Array.isArray(parsed.savedCustomProducts)
        ? parsed.savedCustomProducts
        : savedCustomProducts;
      const restoredProdHistory = Array.isArray(parsed.savedProductHistory)
        ? parsed.savedProductHistory
        : savedProductHistory;
      const restoredEstimations = Array.isArray(parsed.savedEstimations)
        ? parsed.savedEstimations
        : savedEstimations;

      setPersistedRates(restoredRates);
      setRates(restoredRates);
      setHistory(restoredHistory);
      setAdminPin(restoredPin);
      setSavedCustomProducts(restoredProducts);
      setSavedProductHistory(restoredProdHistory);
      setSavedEstimations(restoredEstimations);
      setIsLocked(true);
      setIsAdminUnlocked(false);

      persistAllLayers({
        rates: restoredRates,
        history: restoredHistory,
        isLocked: true,
        adminPin: restoredPin,
        savedCustomProducts: restoredProducts,
        savedProductHistory: restoredProdHistory,
        savedEstimations: restoredEstimations,
      });

      return { success: true, message: 'Database & saved custom products restored and locked to disk!' };
    } catch {
      return { success: false, message: 'Could not read JSON backup file.' };
    }
  };

  const revealDatabaseInFinder = async () => {
    await revealMacDatabaseInFinder();
  };

  const updateRate = (field: keyof FixedPriceMasterState, value: number) => {
    setRates((prev) => {
      const next: FixedPriceMasterState = {
        ...prev,
        [field]: value,
        fieldTimestamps: {
          ...prev.fieldTimestamps,
          [String(field)]: new Date().toISOString(),
        },
      };
      if (field === 'shutterRate') {
        next.fertechPoliRate = value;
        next.fieldTimestamps.fertechPoliRate = next.fieldTimestamps.shutterRate;
      } else if (field === 'fertechPoliRate') {
        next.shutterRate = value;
        next.fieldTimestamps.shutterRate = next.fieldTimestamps.fertechPoliRate;
      }
      return next;
    });
  };

  const updatePipeRate = (category: string, rate: number) => {
    setRates((prev) => ({
      ...prev,
      pipeRates: {
        ...prev.pipeRates,
        [category]: rate,
      },
      fieldTimestamps: {
        ...prev.fieldTimestamps,
        [`pipe_${category}`]: new Date().toISOString(),
      },
    }));
  };

  const updateHingeRate = (id: string, rate: number) => {
    setRates((prev) => ({
      ...prev,
      hingeRates: prev.hingeRates.map((h) => (h.id === id ? { ...h, xValue: rate } : h)),
      fieldTimestamps: {
        ...prev.fieldTimestamps,
        [`hinge_${id}`]: new Date().toISOString(),
      },
    }));
  };

  const addHingeCategory = (category: string, rate: number) => {
    const newId = `hinge-${Date.now()}`;
    setRates((prev) => ({
      ...prev,
      hingeRates: [...prev.hingeRates, { id: newId, category, xValue: rate }],
      fieldTimestamps: {
        ...prev.fieldTimestamps,
        [`hinge_${newId}`]: new Date().toISOString(),
      },
    }));
  };

  const deleteHingeCategory = (id: string) => {
    setRates((prev) => ({
      ...prev,
      hingeRates: prev.hingeRates.filter((h) => h.id !== id),
    }));
  };

  const updateAccessoryRate = (key: keyof FixedPriceMasterState['accessories'], rate: number) => {
    setRates((prev) => ({
      ...prev,
      accessories: {
        ...prev.accessories,
        [key]: rate,
      },
      fieldTimestamps: {
        ...prev.fieldTimestamps,
        [`acc_${key}`]: new Date().toISOString(),
      },
    }));
  };

  const updateDoorFrameSectionRate = (section: string, withoutSillRate: number, withSillRate: number) => {
    setRates((prev) => ({
      ...prev,
      doorFrameSectionRates: {
        ...prev.doorFrameSectionRates,
        [section]: { withoutSillRate, withSillRate },
      },
      fieldTimestamps: {
        ...prev.fieldTimestamps,
        [`dfs_${section}`]: new Date().toISOString(),
      },
    }));
  };

  const updateProductPrice = (overrideKey: string, price: number) => {
    setRates((prev) => ({
      ...prev,
      productPriceOverrides: {
        ...prev.productPriceOverrides,
        [overrideKey]: price,
      },
      fieldTimestamps: {
        ...prev.fieldTimestamps,
        [`prod_${overrideKey}`]: new Date().toISOString(),
      },
    }));
  };

  const resetProductPrice = (overrideKey: string) => {
    setRates((prev) => {
      const nextOverrides = { ...prev.productPriceOverrides };
      delete nextOverrides[overrideKey];
      return {
        ...prev,
        productPriceOverrides: nextOverrides,
      };
    });
  };

  return (
    <PriceMasterContext.Provider
      value={{
        rates,
        isLocked,
        isAdminUnlocked,
        history,
        dbInfo,
        dbReady,
        savedCustomProducts,
        savedProductHistory,
        findSavedProductByName,
        saveNamedCustomProduct,
        updateSavedProductPriceOrName,
        deleteSavedCustomProduct,
        clearSavedProductHistory,
        savedEstimations: visibleEstimations,
        saveEstimationToDb,
        deleteEstimationFromDb,
        savedSaleOrders: visibleSaleOrders,
        saveSaleOrderToDb,
        deleteSaleOrderFromDb,
        clearAllTransactionsFromDb,
        unlock,
        lock,
        saveChanges,
        saveAndLock,
        verifyPin,
        changePin,
        resetToDefaults,
        clearHistory,
        updateRate,
        updatePipeRate,
        updateHingeRate,
        addHingeCategory,
        deleteHingeCategory,
        updateAccessoryRate,
        updateDoorFrameSectionRate,
        updateProductPrice,
        resetProductPrice,
        hasUnsavedChanges,
        discardChanges,
        exportDatabaseBackup,
        importDatabaseBackup,
        revealDatabaseInFinder,
      }}
    >
      {children}
    </PriceMasterContext.Provider>
  );
};

export const usePriceMaster = (): PriceMasterContextType => {
  const context = useContext(PriceMasterContext);
  if (!context) {
    throw new Error('usePriceMaster must be used within a PriceMasterProvider');
  }
  return context;
};

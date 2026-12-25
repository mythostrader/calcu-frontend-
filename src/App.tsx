import { ThemeToggle } from './components/ThemeToggle';
import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { MetadataForm } from './components/MetadataForm';
import { ConfigurationForm } from './components/ConfigurationForm';
import { IosBottomNav } from './components/IosBottomNav';
const PrintableQuotation = lazy(() =>
  import('./components/PrintableQuotation').then((m) => ({ default: m.PrintableQuotation }))
);
const StPlModal = lazy(() =>
  import('./components/StPlModal').then((m) => ({ default: m.StPlModal }))
);
const CustomFrameCalculator = lazy(() =>
  import('./components/CustomFrameCalculator').then((m) => ({ default: m.CustomFrameCalculator }))
);
const SavedProductsTab = lazy(() =>
  import('./components/SavedProductsTab').then((m) => ({ default: m.SavedProductsTab }))
);
const SavedEstimationsTab = lazy(() =>
  import('./components/SavedEstimationsTab').then((m) => ({ default: m.SavedEstimationsTab }))
);
const SavedSaleOrdersTab = lazy(() =>
  import('./components/SavedSaleOrdersTab').then((m) => ({ default: m.SavedSaleOrdersTab }))
);
import {
  SaleOrderTab,
  PrintableSaleOrder,
  createDefaultSaleOrderDraft,
  estimationRecordToSaleOrderDraft,
  savedSaleOrderToDraft,
  getNextSaleOrderNumber,
} from './components/SaleOrderTab';
import type { SaleOrderDraft } from './components/SaleOrderTab';
import {
  TaxInvoiceTab,
  PrintableTaxInvoice,
  createDefaultTaxInvoiceDraft,
  saleOrderToTaxInvoiceDraft,
  taxInvoiceRecordToDraft,
} from './components/TaxInvoiceTab';
import type { TaxInvoiceDraft } from './components/TaxInvoiceTab';
import {
  Nmf01EstimationTab,
  PrintableNmf01Estimation,
  loadNmf01Draft,
  saveNmf01Draft,
  createDefaultNmf01Draft,
  createEmptyNmf01Row,
  mergeOrAppendNmf01Row,
  quotationItemToNmf01Row,
  getNextEstimationNumberFromList,
  savedEstimationToNmf01Draft,
} from './components/Nmf01EstimationTab';
import type { Nmf01Draft, Nmf01Row } from './components/Nmf01EstimationTab';
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const ChatGptPluginModal = lazy(() =>
  import('./components/ChatGptPluginModal').then((m) => ({ default: m.ChatGptPluginModal }))
);
const ErpDashboard = lazy(() =>
  import('./components/ErpDashboard').then((m) => ({ default: m.ErpDashboard }))
);
import type { ErpSidebarSection } from './components/ErpDashboard';
const CrmModule = lazy(() =>
  import('./components/CrmModule').then((m) => ({ default: m.CrmModule }))
);
const LeadDistributionModule = lazy(() =>
  import('./components/LeadDistributionModule').then((m) => ({ default: m.LeadDistributionModule }))
);
const SmartDeliveryModule = lazy(() =>
  import('./components/SmartDeliveryModule').then((m) => ({ default: m.SmartDeliveryModule }))
);
const StationeryStoreModule = lazy(() =>
  import('./components/StationeryStoreModule').then((m) => ({ default: m.StationeryStoreModule }))
);
const ErpSettingsDashboard = lazy(() =>
  import('./components/ErpSettingsDashboard').then((m) => ({ default: m.ErpSettingsDashboard }))
);
import { ErpLoginScreen } from './components/ErpLoginScreen';
import { FreelancerMonitoringModule } from './components/FreelancerMonitoringModule';
import {
  ERP_UPDATE_EVENT,
  getActiveUser,
  getAuthSessionUserId,
  loadErpState,
  logoutErpSession,
  syncSaleOrdersToPurchaseBills,
} from './lib/erpStore';
import { runSmartOverdueScheduler } from './lib/smartOverdueEngine';
import type { ErpState } from './lib/erpStore';
import {
  SHORTCUTS_EVENT,
  loadShortcutsConfig,
  matchesShortcut,
} from './lib/shortcuts';
import { PriceMasterProvider, usePriceMaster } from './context/PriceMasterContext';
import { Sliders, Scale, BookmarkCheck, FileSpreadsheet, Database, BellRing, X, CheckCircle2, ClipboardCheck, LayoutDashboard, Plus, Calculator, Settings } from 'lucide-react';
import { getLicenseStatus, triggerDesktopOrBrowserNotification } from './lib/license';
import type { SavedCustomProduct, PriceMasterTab } from './types/priceMaster';
import type {
  QuotationMeta,
  QuotationLineItem,
  CommercialTerms,
  ProductCategory,
  ShutterType,
} from './types/quotation';
import {
  SAMPLE_QUOTATION_ITEMS,
  calculateItemPrice,
  calculateCommercialTotals,
  formatStandardCatalogProductTitle,
} from './lib/calculator';

function MainCalculatorApp() {
  const { isLocked, savedCustomProducts, savedEstimations, savedSaleOrders } = usePriceMaster();
  const [licenseStatus, setLicenseStatus] = useState(() => getLicenseStatus());
  const [dismissedExpiryAlert, setDismissedExpiryAlert] = useState<boolean>(false);
  const lastNotifiedKeyRef = useRef<string>('');
  const [quoteAddedToast, setQuoteAddedToast] = useState<{
    heading: string;
    title: string;
    details: string;
    totalRows: number;
    nonce: number;
  } | null>(null);
  const quoteToastTimerRef = useRef<number | null>(null);

  const showQuoteAddedToast = (heading: string, title: string, details: string, totalRows: number) => {
    if (quoteToastTimerRef.current) {
      window.clearTimeout(quoteToastTimerRef.current);
    }
    setQuoteAddedToast({ heading, title, details, totalRows, nonce: Date.now() });
    quoteToastTimerRef.current = window.setTimeout(() => {
      setQuoteAddedToast(null);
      quoteToastTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    const syncLicenseAlert = () => {
      const next = getLicenseStatus();
      setLicenseStatus(next);
      const notifyKey = `${next.expiryDateStr}:${next.daysRemaining}`;
      if ((next.isExpiringSoon || next.isExpired) && lastNotifiedKeyRef.current !== notifyKey) {
        lastNotifiedKeyRef.current = notifyKey;
        setDismissedExpiryAlert(false);
        void triggerDesktopOrBrowserNotification(next.alertTitle, next.alertMessage);
      }
    };

    syncLicenseAlert();
    const timer = window.setInterval(syncLicenseAlert, 10 * 1000);
    window.addEventListener('focus', syncLicenseAlert);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncLicenseAlert);
    };
  }, []);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<PriceMasterTab>('price_master');
  const [showChatGptModal, setShowChatGptModal] = useState<boolean>(false);
  const [chatGptTargetItem, setChatGptTargetItem] = useState<QuotationLineItem | null>(null);
  const [askAiFocusTrigger, setAskAiFocusTrigger] = useState<number>(0);
  const [pendingCustomProductLoad, setPendingCustomProductLoad] = useState<{
    product: SavedCustomProduct;
    newSize?: { width: number; height: number };
    nonce: number;
  } | null>(null);

  const [meta, setMeta] = useState<QuotationMeta>({
    estimationNo: `EST-${new Date().getFullYear()}-001`,
    clientName: 'Apex Infrastructure & Housing',
    clientPhone: '+91 98765 43210',
    clientEmail: 'contact@apexinfra.com',
    clientAddress: 'Plot 104, Jubilee Hills, Hyderabad',
    projectLocation: 'Green Valley Luxury Villas, Site B',
    date: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    salesPerson: 'Anil Sharma (Senior Technical Lead)',
    notes: 'Standard Rule 11 pricing model applied with 10-year manufacturer warranty.',
  });

  const [items, setItems] = useState<QuotationLineItem[]>([]);

  const [terms] = useState<CommercialTerms>({
    advancePercentage: 60,
    balancePercentage: 40,
    deliveryWeeks: 3,
    gstRate: 18,
    includeGst: false,
    warrantyYears: 10,
    adjustmentType: 'discount',
    adjustmentPercentage: 0,
    standardTerms: [
      '60% advance on order confirmation & production drawing approval.',
      '40% balance before dispatch or upon site delivery.',
      'Civil masonry, plastering and scaffolding to be provided by client.',
      '10-Year Manufacturer Warranty on frame extrusions.',
    ],
  });

  const [editingItem, setEditingItem] = useState<QuotationLineItem | null>(null);
  const [showClientDetails, setShowClientDetails] = useState<boolean>(false);
  const [showStPlModal, setShowStPlModal] = useState<boolean>(false);
  const [activeMode, setActiveMode] = useState<'erp_dashboard' | 'erp_settings' | 'crm' | 'lead_distribution' | 'smart_delivery' | 'stationery_store' | 'standard' | 'custom' | 'saved' | 'estimation' | 'saved_estimations' | 'sale_order' | 'saved_sale_orders' | 'tax_invoice'>('erp_dashboard');
  const [erpState, setErpState] = useState<ErpState>(() => loadErpState());
  const [erpSettingsSection, setErpSettingsSection] = useState<string>('application');
  const [erpDashSection, setErpDashSection] = useState<ErpSidebarSection>('home');
  const [saleOrderReturnMode, setSaleOrderReturnMode] = useState<'erp_dashboard' | null>(null);
  const [erpSaleSubTab, setErpSaleSubTab] = useState<
    | 'sale_invoices'
    | 'estimate_quotation'
    | 'proforma_invoice'
    | 'payment_in'
    | 'payment_out'
    | 'sale_order'
    | 'sale_return'
  >('sale_invoices');
  const [fullScreenSubTab, setFullScreenSubTab] = useState<'document' | 'standard_catalog' | 'custom_mode' | 'saved_products' | 'saved_records'>('document');

  useEffect(() => {
    setFullScreenSubTab('document');
  }, [activeMode]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const initial = loadErpState();
    if (!initial.loginConfig?.requireLoginOnStartup) return true;
    return Boolean(getAuthSessionUserId());
  });
  const [showFreelancerPortal, setShowFreelancerPortal] = useState(false);

  const handleLockLogout = () => {
    const next = logoutErpSession(erpState);
    setErpState(next);
    setIsAuthenticated(false);
  };

  useEffect(() => {
    const syncErp = () => setErpState(loadErpState());
    window.addEventListener(ERP_UPDATE_EVENT, syncErp);
    window.addEventListener('storage', syncErp);
    return () => {
      window.removeEventListener(ERP_UPDATE_EVENT, syncErp);
      window.removeEventListener('storage', syncErp);
    };
  }, []);

  // Automatic 12-hour CRM Overdue Alert Background Scheduler (runs even when CRM is closed)
  useEffect(() => {
    runSmartOverdueScheduler(new Date());
    const timer = window.setInterval(() => {
      runSmartOverdueScheduler(new Date());
    }, 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Automatically connect every converted Sale Order's Base Price as a Paid Purchase Bill
  useEffect(() => {
    if (!savedSaleOrders || savedSaleOrders.length === 0) return;
    const latest = loadErpState();
    const { changed, nextState } = syncSaleOrdersToPurchaseBills(latest, savedSaleOrders);
    if (changed) {
      setErpState(nextState);
    }
  }, [savedSaleOrders, erpState.activeFirmId]);

  // Global Navigation Keyboard Shortcuts
  useEffect(() => {
    let cfg = loadShortcutsConfig();
    const syncCfg = () => {
      cfg = loadShortcutsConfig();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!cfg.enabled) return;
      if (matchesShortcut(e, cfg.bindings.navDashboard)) {
        e.preventDefault();
        setActiveMode('erp_dashboard');
      } else if (matchesShortcut(e, cfg.bindings.navStandard)) {
        e.preventDefault();
        setActiveMode('standard');
      } else if (matchesShortcut(e, cfg.bindings.navQuotation)) {
        e.preventDefault();
        setActiveMode('estimation');
      } else if (matchesShortcut(e, cfg.bindings.navSaleOrder)) {
        e.preventDefault();
        setActiveMode('sale_order');
      } else if (matchesShortcut(e, cfg.bindings.navSettings)) {
        const curUser = loadErpState().users.find((u) => u.id === loadErpState().activeUserId);
        if (curUser?.role === 'Sales') return;
        e.preventDefault();
        setErpSettingsSection('shortcuts');
        setActiveMode('erp_settings');
      }
    };
    window.addEventListener(SHORTCUTS_EVENT, syncCfg);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(SHORTCUTS_EVENT, syncCfg);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
  const [nmf01Draft, setNmf01Draft] = useState<Nmf01Draft>(() => loadNmf01Draft());
  const [activeSavedEstimationId, setActiveSavedEstimationId] = useState<string | null>(null);
  const [saleOrderDraft, setSaleOrderDraft] = useState<SaleOrderDraft>(() => createDefaultSaleOrderDraft(savedSaleOrders));
  const [activeSaleOrderId, setActiveSaleOrderId] = useState<string | null>(null);
  const [taxInvoiceDraft, setTaxInvoiceDraft] = useState<TaxInvoiceDraft>(() =>
    createDefaultTaxInvoiceDraft(erpState.taxInvoices || [])
  );
  const [activeTaxInvoiceId, setActiveTaxInvoiceId] = useState<string | null>(null);

  const handleConvertOrderToTaxInvoice = (order: typeof savedSaleOrders[number]) => {
    const converted = saleOrderToTaxInvoiceDraft(order, erpState.taxInvoices || []);
    setTaxInvoiceDraft(converted);
    setActiveTaxInvoiceId(null);
    setActiveMode('tax_invoice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateNmf01Draft = (
    updater: Nmf01Draft | ((prev: Nmf01Draft) => Nmf01Draft)
  ) => {
    setNmf01Draft((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveNmf01Draft(next);
      return next;
    });
  };

  const handleSendRowToNmf01Estimation = (row: {
    name: string;
    width: number;
    height: number;
    qty: number;
    price: number;
  }) => {
    const incoming = createEmptyNmf01Row(row);
    const preview = mergeOrAppendNmf01Row(nmf01Draft.items, incoming);
    const nextRowCount = preview.items.filter((r) => r.name.trim() || r.price > 0).length;

    handleUpdateNmf01Draft((prev) => {
      const { items } = mergeOrAppendNmf01Row(prev.items, createEmptyNmf01Row(row));
      return { ...prev, items };
    });

    showQuoteAddedToast(
      preview.merged ? `Quantity Increased (Qty: ${preview.newQty})` : 'Added to Estimation',
      row.name,
      `${row.width}×${row.height} cm • Qty ${preview.newQty} • ₹${Number(row.price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      nextRowCount
    );
  };

  const { grandTotal } = useMemo(
    () => calculateCommercialTotals(items, terms),
    [items, terms]
  );

  const handleAddItem = (newItemData: Omit<QuotationLineItem, 'id'>) => {
    if (editingItem) {
      const updatedItem: QuotationLineItem = { ...newItemData, id: editingItem.id };
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingItem.id ? updatedItem : item
        )
      );
      let nextRowCount = nmf01Draft.items.filter((r) => r.name.trim() || r.price > 0).length;
      // Sync edited item inside NMF01 Estimation sheet if present
      handleUpdateNmf01Draft((prev) => {
        const nextItems = prev.items.map((row) =>
          row.sourceItemId === editingItem.id || row.id === editingItem.id
            ? { ...quotationItemToNmf01Row(updatedItem), id: row.id }
            : row
        );
        nextRowCount = nextItems.filter((r) => r.name.trim() || r.price > 0).length;
        return {
          ...prev,
          items: nextItems,
        };
      });
      setEditingItem(null);
      if (activeMode === 'estimation' && fullScreenSubTab === 'standard_catalog') {
        setFullScreenSubTab('document');
      }
      showQuoteAddedToast(
        'Item Updated in Quotation',
        updatedItem.title,
        `${updatedItem.width}×${updatedItem.height} cm • Qty ${updatedItem.quantity} • ₹${updatedItem.totalPrice.toLocaleString('en-IN')}`,
        nextRowCount
      );
    } else {
      const newItem: QuotationLineItem = {
        ...newItemData,
        id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      };
      setItems((prev) => [...prev, newItem]);
      const row = quotationItemToNmf01Row(newItem);
      const preview = mergeOrAppendNmf01Row(nmf01Draft.items, row);
      const nextRowCount = preview.items.filter((r) => r.name.trim() || r.price > 0).length;

      // Automatically mirror added Standard Catalog Quote item into NMF01 Estimation (merging repeats by qty)
      handleUpdateNmf01Draft((prev) => {
        const { items: nextItems } = mergeOrAppendNmf01Row(prev.items, row);
        return {
          ...prev,
          items: nextItems,
        };
      });
      showQuoteAddedToast(
        preview.merged ? `Quantity Increased (Qty: ${preview.newQty})` : 'Item Added to Quotation',
        newItem.title,
        `${newItem.width}×${newItem.height} cm • Qty ${preview.newQty} • ₹${newItem.unitPrice.toLocaleString('en-IN')}`,
        nextRowCount
      );
    }
  };

  const handleSelectStPlProduct = (product: {
    category: ProductCategory;
    code: string;
    width: number;
    height: number;
    shutterType: ShutterType;
    panelCount: number;
    doorSection?: string;
    withSill?: boolean;
    title: string;
  }) => {
    const accessories = { boxPartition: 0, splitPartition: 0, louverDesign: 0, checkDesign: 0, simpleDesign: 0 };
    const breakdown = calculateItemPrice({
      category: product.category,
      code: product.code,
      panelCount: product.panelCount,
      width: product.width,
      height: product.height,
      shutterType: product.shutterType,
      doorSection: product.doorSection,
      withSill: product.withSill,
      ss304Enabled: false,
      ss304Rate: 150,
      accessories,
      quantity: 1,
    });

    const formattedTitle = formatStandardCatalogProductTitle({
      category: product.category,
      code: breakdown.matchedCatalogCode,
      panelCount: product.panelCount,
      shutterType: product.shutterType,
      doorSection: product.doorSection,
      withSill: product.withSill,
    });

    const newItem: QuotationLineItem = {
      id: `stpl-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      category: product.category,
      code: breakdown.matchedCatalogCode,
      title: formattedTitle,
      panelCount: product.panelCount,
      width: product.width,
      height: product.height,
      shutterType: product.shutterType,
      doorSection: product.doorSection,
      withSill: product.withSill,
      ss304Enabled: false,
      ss304Rate: 150,
      accessories,
      quantity: 1,
      breakdown,
      unitPrice: breakdown.finalUnitPrice,
      totalPrice: breakdown.totalPrice,
    };

    setItems((prev) => [...prev, newItem]);
    handleUpdateNmf01Draft((prev) => {
      const { items: nextItems } = mergeOrAppendNmf01Row(prev.items, quotationItemToNmf01Row(newItem));
      return {
        ...prev,
        items: nextItems,
      };
    });
  };

  const handleEditEstimationRowInStandardCatalog = (row: Nmf01Row) => {
    const existingQuoteItem = row.sourceItemId
      ? items.find((it) => it.id === row.sourceItemId)
      : undefined;

    const inferredCode =
      row.catalogCode ||
      (row.name.match(/^(KW\d+|FW\d+[A-D]?|W\d+[A-D]?|V1|V2|VF|D1|DS|MD)\b/i)?.[1]?.toUpperCase() || 'W1');
    const inferredCategory =
      row.catalogCategory ||
      (inferredCode === 'CUSTOM'
        ? 'custom'
        : inferredCode.startsWith('KW')
        ? 'kitchen_window'
        : inferredCode.startsWith('FW')
        ? 'french_window'
        : inferredCode.startsWith('V')
        ? 'ventilator'
        : ['D1', 'DS', 'MD'].includes(inferredCode)
        ? 'door_frame'
        : 'window');
    const inferredPanels =
      row.panelCount ||
      Number(inferredCode.match(/\d+/)?.[0]) ||
      1;
    const effectiveMarginPct =
      row.marginPct !== undefined && Number(row.marginPct) > 0
        ? Number(row.marginPct)
        : row.basePrice && row.basePrice > 0 && row.price > row.basePrice
        ? Number((((row.price - row.basePrice) / row.price) * 100).toFixed(2))
        : 0;

    const editTarget: QuotationLineItem = existingQuoteItem
      ? {
          ...existingQuoteItem,
          width: Number(row.width) || existingQuoteItem.width,
          height: Number(row.height) || existingQuoteItem.height,
          quantity: Number(row.qty) || existingQuoteItem.quantity,
          shutterType: row.shutterType || existingQuoteItem.shutterType,
          breakdown: {
            ...existingQuoteItem.breakdown,
            priceIncreasePercentage:
              effectiveMarginPct || existingQuoteItem.breakdown.priceIncreasePercentage || 0,
          },
        }
      : {
          id: row.sourceItemId || row.id,
          category: inferredCategory,
          code: inferredCode,
          title: row.name || inferredCode,
          panelCount: inferredPanels,
          width: Number(row.width) || 100,
          height: Number(row.height) || 140,
          shutterType: row.shutterType || 'with_shutter',
          doorSection: row.doorSection,
          withSill: row.withSill,
          ss304Enabled: false,
          ss304Rate: 150,
          accessories: {
            towerBoltQty: 0,
            doorEyeQty: 0,
            lockType: 'none',
            doorHandleQty: 0,
            safetyLockQty: 0,
            doorCloserQty: 0,
          },
          quantity: Number(row.qty) || 1,
          unitPrice: Number(row.price) || 0,
          totalPrice: Number(((Number(row.qty) || 1) * (Number(row.price) || 0)).toFixed(2)),
          breakdown: {
            matchedCatalogCode: inferredCode,
            matchedBaseSize: { width: Number(row.width) || 100, height: Number(row.height) || 140 },
            basePrice: Number(row.basePrice ?? row.price) || 0,
            heightDiffCm: 0,
            heightSteps: 0,
            heightAdjStepRate: 0,
            heightAdjTotal: 0,
            widthDiffCm: 0,
            widthSteps: 0,
            widthAdjStepRate: 0,
            widthAdjMatchedHeight: Number(row.height) || 140,
            widthAdjTotal: 0,
            doorFrameAdjTotal: 0,
            baseFramePrice: Number(row.basePrice ?? row.price) || 0,
            ss304AreaSqFt: 0,
            ss304Total: 0,
            extraGrillTotal: 0,
            extraGrillItems: [],
            accessoriesTotal: 0,
            accessoriesItems: [],
            calculatedSubtotal: Number(row.basePrice ?? row.price) || 0,
            priceIncreasePercentage: effectiveMarginPct,
            priceIncreaseAmount: Number(row.marginAmount) || 0,
            rawUnitPrice: Number(row.price) || 0,
            originalLastDigit: 0,
            roundedLastDigit: 0,
            roundingAdjustment: 0,
            finalUnitPrice: Number(row.price) || 0,
            quantity: Number(row.qty) || 1,
            totalPrice: Number(((Number(row.qty) || 1) * (Number(row.price) || 0)).toFixed(2)),
          },
        };

    setEditingItem(editTarget);
    if (activeMode === 'estimation') {
      setFullScreenSubTab('standard_catalog');
    } else {
      setActiveMode('standard');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewQuotation = () => {
    if (window.confirm('Start a new quotation? This will reset all configured line items.')) {
      setItems([]);
      setEditingItem(null);
      setMeta((prev) => ({
        ...prev,
        estimationNo: `EST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        date: new Date().toISOString().split('T')[0],
      }));
    }
  };

  const handleLoadSample = () => {
    const sampleItems = SAMPLE_QUOTATION_ITEMS.map((sampleItem, index) => {
      const breakdown = calculateItemPrice({
        category: sampleItem.category,
        code: sampleItem.code,
        panelCount: sampleItem.panelCount,
        width: sampleItem.width,
        height: sampleItem.height,
        shutterType: sampleItem.shutterType,
        doorSection: sampleItem.doorSection,
        withSill: sampleItem.withSill,
        ss304Enabled: sampleItem.ss304Enabled,
        ss304Rate: sampleItem.ss304Rate,
        accessories: sampleItem.accessories,
        quantity: sampleItem.quantity,
      });

      return {
        id: `sample-${index + 1}-${Date.now()}`,
        category: sampleItem.category,
        code: breakdown.matchedCatalogCode,
        title: sampleItem.title,
        panelCount: sampleItem.panelCount,
        width: sampleItem.width,
        height: sampleItem.height,
        shutterType: sampleItem.shutterType,
        doorSection: sampleItem.doorSection,
        withSill: sampleItem.withSill,
        ss304Enabled: sampleItem.ss304Enabled,
        ss304Rate: sampleItem.ss304Rate,
        accessories: sampleItem.accessories,
        quantity: sampleItem.quantity,
        breakdown,
        unitPrice: breakdown.finalUnitPrice,
        totalPrice: breakdown.totalPrice,
      };
    });
    setItems(sampleItems);
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    document.title = '\u200B';
    const restoreTitle = () => {
      document.title = prevTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    window.print();
    setTimeout(restoreTitle, 1000);
  };

  if (showFreelancerPortal) {
    return (
      <FreelancerMonitoringModule
        mode="portal"
        onExitPortal={() => setShowFreelancerPortal(false)}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <ErpLoginScreen
        mode="fullscreen"
        erpState={erpState}
        onAuthenticated={(nextState) => {
          setErpState(nextState);
          setIsAuthenticated(true);
        }}
        onOpenFreelancerPortal={() => setShowFreelancerPortal(true)}
      />
    );
  }

  const openEstimationByPhoneOrNew = (phone: string, clientName?: string) => {
    const cleanDigits = (s: string) => (s || '').replace(/\D/g, '').slice(-10);
    const target = cleanDigits(phone);
    const matched =
      target.length >= 10
        ? savedEstimations.find((e) => cleanDigits(e.phone || '') === target)
        : undefined;
    if (matched) {
      const loaded = savedEstimationToNmf01Draft(matched, savedEstimations);
      handleUpdateNmf01Draft(loaded);
      setActiveSavedEstimationId(matched.id);
      setActiveMode('estimation');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const fresh = createDefaultNmf01Draft();
    fresh.estNo = getNextEstimationNumberFromList(savedEstimations);
    fresh.client = clientName || '';
    fresh.phone = target || phone || '';
    handleUpdateNmf01Draft(fresh);
    setActiveSavedEstimationId(null);
    setActiveMode('estimation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-cyan-500 selection:text-white pb-16 md:pb-0 print:min-h-0 print:bg-white print:text-slate-900 print:pb-0">
      <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-slate-400 text-sm">Loading...</div>}>
      {activeMode === 'erp_dashboard' ? (
        <div className="no-print">
          <ErpDashboard
            erpState={erpState}
            initialSection={erpDashSection}
            initialSaleSubTab={erpSaleSubTab}
            onSyncNavState={(sec, sub) => {
              setErpDashSection(sec);
              setErpSaleSubTab(sub);
            }}
            onConvertEstimationToSaleOrder={(rec) => {
              const converted = estimationRecordToSaleOrderDraft(rec, savedSaleOrders);
              setSaleOrderDraft(converted);
              setActiveSaleOrderId(null);
              setActiveMode('sale_order');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onConvertOrderToTaxInvoice={handleConvertOrderToTaxInvoice}
            onOpenTaxInvoiceRecord={(inv) => {
              setTaxInvoiceDraft(taxInvoiceRecordToDraft(inv));
              setActiveTaxInvoiceId(inv.id);
              setActiveMode('tax_invoice');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNewTaxInvoice={() => {
              setTaxInvoiceDraft(createDefaultTaxInvoiceDraft(erpState.taxInvoices || []));
              setActiveTaxInvoiceId(null);
              setActiveMode('tax_invoice');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onChangeErpState={setErpState}
            onOpenErpSettings={(sec) => {
              setErpSettingsSection(sec || 'application');
              setActiveMode('erp_settings');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateAppMode={(mode) => {
              setActiveMode(mode);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenEstimationRecord={(rec) => {
              const loaded = savedEstimationToNmf01Draft(rec, savedEstimations);
              handleUpdateNmf01Draft(loaded);
              setActiveSavedEstimationId(rec.id);
              setActiveMode('estimation');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSaleOrderRecord={(rec) => {
              const loaded = savedSaleOrderToDraft(rec);
              setSaleOrderDraft(loaded);
              setActiveSaleOrderId(rec.id);
              setSaleOrderReturnMode('erp_dashboard');
              setActiveMode('sale_order');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNewEstimation={() => {
              const fresh = createDefaultNmf01Draft();
              fresh.estNo = getNextEstimationNumberFromList(savedEstimations);
              handleUpdateNmf01Draft(fresh);
              setActiveSavedEstimationId(null);
              setActiveMode('estimation');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNewSaleOrder={() => {
              setSaleOrderDraft(createDefaultSaleOrderDraft(savedSaleOrders));
              setActiveSaleOrderId(null);
              setSaleOrderReturnMode(null);
              setActiveMode('sale_order');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenWhatsAppSettings={() => {
              setSettingsInitialTab('whatsapp_api');
              setShowSettingsModal(true);
            }}
            onOpenPriceMasterSettings={() => {
              setSettingsInitialTab('price_master');
              setShowSettingsModal(true);
            }}
            onOpenStPlModal={() => setShowStPlModal(true)}
            onOpenAskAi={() => {
              setSettingsInitialTab('ask_ai');
              setShowSettingsModal(true);
              setAskAiFocusTrigger((n) => n + 1);
            }}
            onOpenChatGpt={() => {
              setChatGptTargetItem(null);
              setShowChatGptModal(true);
            }}
            onAfterFullReset={() => {
              const freshEst = createDefaultNmf01Draft();
              freshEst.estNo = 'NMF 01';
              handleUpdateNmf01Draft(freshEst);
              setActiveSavedEstimationId(null);
              setSaleOrderDraft(createDefaultSaleOrderDraft([]));
              setActiveSaleOrderId(null);
            }}
            onLockLogout={handleLockLogout}
            onOpenCrm={() => {
              setActiveMode('crm');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLeadDistribution={() => {
              if (getActiveUser(erpState).role === 'Admin') {
                setActiveMode('lead_distribution');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            onOpenSmartDelivery={() => {
              setActiveMode('smart_delivery');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenStationeryStore={() => {
              setActiveMode('stationery_store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'stationery_store' ? (
        <div className="no-print">
          <StationeryStoreModule
            erpState={erpState}
            activeUser={getActiveUser(erpState)}
            onErpStateUpdated={setErpState}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'crm' ? (
        <div className="no-print">
          <CrmModule
            activeUser={getActiveUser(erpState)}
            allUsers={erpState.users}
            savedEstimations={savedEstimations}
            onOpenEstimationByPhone={openEstimationByPhoneOrNew}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'lead_distribution' ? (
        <div className="no-print">
          <LeadDistributionModule
            users={erpState.users}
            onErpStateUpdated={setErpState}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'smart_delivery' ? (
        <div className="no-print">
          <SmartDeliveryModule
            onOpenSaleOrder={(order) => {
              setSaleOrderDraft(savedSaleOrderToDraft(order));
              setActiveSaleOrderId(order.id);
              setActiveMode('sale_order');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'tax_invoice' ? (
        <div className="no-print">
          <TaxInvoiceTab
            draft={taxInvoiceDraft}
            onChangeDraft={setTaxInvoiceDraft}
            activeInvoiceId={activeTaxInvoiceId}
            onChangeActiveInvoiceId={setActiveTaxInvoiceId}
            erpState={erpState}
            onChangeErpState={setErpState}
            onPrint={handlePrint}
            onClose={() => {
              setErpDashSection('sale');
              setErpSaleSubTab('sale_invoices');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'erp_settings' ? (
        <div className="no-print">
          <ErpSettingsDashboard
            erpState={erpState}
            initialSection={erpSettingsSection}
            onChangeErpState={setErpState}
            onBackToDashboard={() => {
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPriceMasterModal={() => {
              setSettingsInitialTab('price_master');
              setShowSettingsModal(true);
            }}
            onOpenStPlModal={() => setShowStPlModal(true)}
            onOpenQuotationTab={() => {
              setActiveMode('estimation');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAfterFullReset={() => {
              const freshEst = createDefaultNmf01Draft();
              freshEst.estNo = 'NMF 01';
              handleUpdateNmf01Draft(freshEst);
              setActiveSavedEstimationId(null);
              setSaleOrderDraft(createDefaultSaleOrderDraft([]));
              setActiveSaleOrderId(null);
            }}
            onLockLogout={handleLockLogout}
            onOpenCrm={() => {
              setActiveMode('crm');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLeadDistribution={() => {
              if (getActiveUser(erpState).role === 'Admin') {
                setActiveMode('lead_distribution');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            onOpenSmartDelivery={() => {
              setActiveMode('smart_delivery');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenStationeryStore={() => {
              setActiveMode('stationery_store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'stationery_store' ? (
        <div className="no-print">
          <StationeryStoreModule
            erpState={erpState}
            activeUser={getActiveUser(erpState)}
            onErpStateUpdated={setErpState}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'crm' ? (
        <div className="no-print">
          <CrmModule
            activeUser={getActiveUser(erpState)}
            allUsers={erpState.users}
            savedEstimations={savedEstimations}
            onOpenEstimationByPhone={openEstimationByPhoneOrNew}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'lead_distribution' ? (
        <div className="no-print">
          <LeadDistributionModule
            users={erpState.users}
            onErpStateUpdated={setErpState}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'smart_delivery' ? (
        <div className="no-print">
          <SmartDeliveryModule
            onOpenSaleOrder={(order) => {
              setSaleOrderDraft(savedSaleOrderToDraft(order));
              setActiveSaleOrderId(order.id);
              setActiveMode('sale_order');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onClose={() => {
              setErpDashSection('home');
              setActiveMode('erp_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : activeMode === 'estimation' || activeMode === 'sale_order' ? (
        <div className="no-print min-h-screen w-full bg-[#f1f5f9] text-slate-900 flex flex-col">
          {/* Full-Screen Browser-Style Tab Bar (Matches Vyapar Fullscreen Pattern) */}
          <div className="sticky top-0 z-40 bg-[#e2e8f0] border-b border-slate-300 px-3 pt-1.5 flex items-center justify-between gap-2 select-none">
            {/* Left: Active Document Tab + Attached Standard Catalog Tab + New (+) Button */}
            <div className="flex items-center gap-1.5 min-w-0">
              <div
                onClick={() => setFullScreenSubTab('document')}
                className={`rounded-t-lg px-4 py-2 border-t border-l border-r -mb-px flex items-center gap-3 text-xs font-bold cursor-pointer transition-colors ${fullScreenSubTab === 'document'
                  ? 'bg-white border-slate-300 text-slate-900 shadow-xs'
                  : 'bg-slate-200/70 border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
              >
                <span className="truncate max-w-[200px]">
                  {activeMode === 'estimation'
                    ? `Estimate #${nmf01Draft.estNo || 'NMF 01'}`
                    : `Sale Order #${saleOrderDraft.orderNo || 'SO-01'}`}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveMode('erp_dashboard');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100 transition-colors"
                  title="Close tab"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Attached Standard Catalog Tab (Inline — Not a Popup) */}
              <button
                type="button"
                onClick={() => setFullScreenSubTab('standard_catalog')}
                className={`rounded-t-lg px-4 py-2 border-t border-l border-r -mb-px flex items-center gap-2 text-xs font-bold transition-colors ${fullScreenSubTab === 'standard_catalog'
                  ? 'bg-white border-slate-300 text-cyan-700 shadow-xs'
                  : 'bg-slate-200/70 border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Standard Catalog</span>
              </button>

              {/* Attached Custom Mode Tab (Inline — Not a Popup) */}
              <button
                type="button"
                onClick={() => setFullScreenSubTab('custom_mode')}
                className={`rounded-t-lg px-4 py-2 border-t border-l border-r -mb-px flex items-center gap-2 text-xs font-bold transition-colors ${fullScreenSubTab === 'custom_mode'
                  ? 'bg-white border-slate-300 text-indigo-700 shadow-xs'
                  : 'bg-slate-200/70 border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
              >
                <Scale className="h-3.5 w-3.5" />
                <span>Custom Mode</span>
              </button>

              {/* Attached Saved Products Tab (Inline — Not a Popup) */}
              <button
                type="button"
                onClick={() => setFullScreenSubTab('saved_products')}
                className={`rounded-t-lg px-4 py-2 border-t border-l border-r -mb-px flex items-center gap-2 text-xs font-bold transition-colors ${fullScreenSubTab === 'saved_products'
                  ? 'bg-white border-slate-300 text-amber-700 shadow-xs'
                  : 'bg-slate-200/70 border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
              >
                <BookmarkCheck className="h-3.5 w-3.5" />
                <span>Saved Products ({savedCustomProducts.length})</span>
              </button>

              {/* Attached Saved Estimations / Saved Orders Tab (Inline — Not a Popup) */}
              <button
                type="button"
                onClick={() => setFullScreenSubTab('saved_records')}
                className={`rounded-t-lg px-4 py-2 border-t border-l border-r -mb-px flex items-center gap-2 text-xs font-bold transition-colors ${fullScreenSubTab === 'saved_records'
                  ? 'bg-white border-slate-300 text-[#1769e8] shadow-xs'
                  : 'bg-slate-200/70 border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
              >
                <Database className="h-3.5 w-3.5" />
                <span>
                  {activeMode === 'estimation'
                    ? `Saved Estimations (${savedEstimations.length})`
                    : `Saved Orders (${savedSaleOrders.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFullScreenSubTab('document');
                  if (activeMode === 'estimation') {
                    const fresh = {
                      ...createDefaultNmf01Draft(),
                      estNo: getNextEstimationNumberFromList(savedEstimations),
                    };
                    handleUpdateNmf01Draft(fresh);
                    setActiveSavedEstimationId(null);
                  } else {
                    setSaleOrderDraft(createDefaultSaleOrderDraft(savedSaleOrders));
                    setActiveSaleOrderId(null);
                  }
                }}
                className="h-6 w-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-xs mb-1 ml-1 transition-colors"
                title={activeMode === 'estimation' ? 'New Estimation' : 'New Sale Order'}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Right: Calculator, Settings, and Close (×) Buttons */}
            <div className="flex items-center gap-2 pb-1.5">
              <ThemeToggle />
              <button
                type="button"
                onClick={() =>
                  setFullScreenSubTab((cur) =>
                    cur === 'standard_catalog' ? 'document' : 'standard_catalog'
                  )
                }
                className={`p-1.5 rounded-lg transition-colors ${fullScreenSubTab === 'standard_catalog'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                  }`}
                title="Toggle Standard Catalog Tab"
              >
                <Calculator className="h-4 w-4" />
              </button>
              {getActiveUser(erpState).role === 'Admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setErpSettingsSection(
                      activeMode === 'estimation' ? 'print_settings' : 'sale_order_print_settings'
                    );
                    setActiveMode('erp_settings');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white/80 transition-colors"
                  title="Print Settings"
                >
                  <Settings className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveMode('erp_dashboard');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-7 w-7 rounded-full bg-slate-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-xs transition-colors"
                title="Close & Return to Dashboard"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Full-Width Edge-to-Edge Content Area */}
          {fullScreenSubTab === 'standard_catalog' ? (
            <div className="light-pages flex-1 w-full bg-slate-950 text-slate-100 px-3 sm:px-6 py-4">
              <ConfigurationForm
                onAddItem={handleAddItem}
                editingItem={editingItem}
                onCancelEdit={() => setEditingItem(null)}
              />
            </div>
          ) : fullScreenSubTab === 'custom_mode' ? (
            <div className="light-pages flex-1 w-full bg-slate-950 text-slate-100 px-3 sm:px-6 py-4">
              <CustomFrameCalculator
                pendingProductLoad={pendingCustomProductLoad}
                onClearPendingLoad={() => setPendingCustomProductLoad(null)}
                onOpenSavedProductsTab={() => {
                  setFullScreenSubTab('saved_products');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSendToEstimation={handleSendRowToNmf01Estimation}
              />
            </div>
          ) : fullScreenSubTab === 'saved_products' ? (
            <div className="light-pages flex-1 w-full bg-slate-950 text-slate-100 px-3 sm:px-6 py-4">
              <SavedProductsTab
                onOpenProduct={(product, newSize) => {
                  setPendingCustomProductLoad({ product, newSize, nonce: Date.now() });
                  setFullScreenSubTab('custom_mode');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onCreateNewCustom={() => {
                  setFullScreenSubTab('custom_mode');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onAddToEstimation={(product) => {
                  handleSendRowToNmf01Estimation({
                    name: `${product.productName} (${product.frameSize})`,
                    width: product.width,
                    height: product.height,
                    qty: 1,
                    price: Number(product.savedFinalPrice.toFixed(2)),
                  });
                }}
              />
            </div>
          ) : fullScreenSubTab === 'saved_records' ? (
            <div
              className="flex-1 w-full px-3 sm:px-6 py-4 transition-colors duration-200"
              style={{ background: 'var(--app-bg)', color: 'var(--text)' }}
            >
              {activeMode === 'estimation' ? (
                <SavedEstimationsTab
                  activeSavedEstimationId={activeSavedEstimationId}
                  onOpenEstimation={(rec, asCopy = false) => {
                    const loaded = savedEstimationToNmf01Draft(rec, savedEstimations, asCopy);
                    handleUpdateNmf01Draft(loaded);
                    setActiveSavedEstimationId(asCopy ? null : rec.id);
                    setFullScreenSubTab('document');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onCreateNewEstimation={() => {
                    const fresh = {
                      ...createDefaultNmf01Draft(),
                      estNo: getNextEstimationNumberFromList(savedEstimations),
                    };
                    handleUpdateNmf01Draft(fresh);
                    setActiveSavedEstimationId(null);
                    setFullScreenSubTab('document');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onConvertToSaleOrder={(rec) => {
                    const converted = estimationRecordToSaleOrderDraft(rec, savedSaleOrders);
                    setSaleOrderDraft(converted);
                    setActiveSaleOrderId(null);
                    setActiveMode('sale_order');
                    setFullScreenSubTab('document');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              ) : (
                <SavedSaleOrdersTab
                  activeSaleOrderId={activeSaleOrderId}
                  onOpenSaleOrder={(rec, asCopy = false) => {
                    const allowCopy = asCopy && getActiveUser(erpState).role === 'Admin';
                    const loaded = savedSaleOrderToDraft(rec);
                    if (allowCopy) {
                      loaded.orderNo = getNextSaleOrderNumber(savedSaleOrders);
                    }
                    setSaleOrderDraft(loaded);
                    setActiveSaleOrderId(allowCopy ? null : rec.id);
                    setFullScreenSubTab('document');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onCreateNewSaleOrder={() => {
                    setSaleOrderDraft(createDefaultSaleOrderDraft(savedSaleOrders));
                    setActiveSaleOrderId(null);
                    setFullScreenSubTab('document');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onConvertToTaxInvoice={handleConvertOrderToTaxInvoice}
                />
              )}
            </div>
          ) : (
            <div className="flex-1 w-full px-3 sm:px-5 py-3">
              {activeMode === 'estimation' ? (
                <Nmf01EstimationTab
                  draft={nmf01Draft}
                  onChangeDraft={handleUpdateNmf01Draft}
                  onPrint={handlePrint}
                  standardItems={items}
                  standardMeta={meta}
                  activeSavedEstimationId={activeSavedEstimationId}
                  onChangeActiveSavedEstimationId={setActiveSavedEstimationId}
                  onOpenSavedEstimationsTab={() => {
                    setFullScreenSubTab('saved_records');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onSwitchToStandardMode={() => {
                    setFullScreenSubTab('standard_catalog');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onAfterSaveResetQuote={() => {
                    setItems([]);
                    setEditingItem(null);
                  }}
                  onEditRowInStandardCatalog={handleEditEstimationRowInStandardCatalog}
                  onBackToCrm={() => {
                    setActiveMode('crm');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              ) : (
                <SaleOrderTab
                  draft={saleOrderDraft}
                  onChangeDraft={setSaleOrderDraft}
                  activeSaleOrderId={activeSaleOrderId}
                  onChangeActiveSaleOrderId={setActiveSaleOrderId}
                  onPrint={handlePrint}
                  onOpenSavedOrdersTab={() => {
                    setFullScreenSubTab('saved_records');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onConvertToTaxInvoice={handleConvertOrderToTaxInvoice}
                  onBack={
                    saleOrderReturnMode === 'erp_dashboard'
                      ? () => {
                          setSaleOrderReturnMode(null);
                          setActiveMode('erp_dashboard');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      : undefined
                  }
                  backLabel={
                    erpDashSection === 'smart_delivery'
                      ? 'Back to Smart Delivery'
                      : erpDashSection === 'parties'
                        ? 'Back to Parties'
                        : erpDashSection === 'sale'
                          ? 'Back to Sales'
                          : erpDashSection === 'reports'
                            ? 'Back to Reports'
                            : 'Back to ERP'
                  }
                />
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Header Bar */}
          <Header
            itemCount={items.length}
            grandTotal={grandTotal}
            showClientDetails={showClientDetails}
            onToggleClientDetails={() => setShowClientDetails(!showClientDetails)}
            onNewQuotation={handleNewQuotation}
            onLoadSample={handleLoadSample}
            onOpenStPlModal={() => setShowStPlModal(true)}
            onOpenSettings={
              getActiveUser(erpState).role === 'Admin'
                ? () => {
                    setSettingsInitialTab('price_master');
                    setShowSettingsModal(true);
                  }
                : undefined
            }
            onOpenChatGptPlugin={() => {
              setChatGptTargetItem(null);
              setShowChatGptModal(true);
            }}
            onFocusAskAi={() => {
              setSettingsInitialTab('ask_ai');
              setShowSettingsModal(true);
              setAskAiFocusTrigger((n) => n + 1);
            }}
            isLocked={isLocked}
            onPrint={handlePrint}
            activeMode={activeMode}
            onChangeMode={setActiveMode}
          />

          {/* Main Container */}
          <main className="keep-colors no-print max-w-7xl mx-auto px-3 sm:px-6 py-6 pb-24 md:pb-8">
            {/* Top-Level Mode Selector Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-slate-900/80 p-2 rounded-2xl border border-slate-800 shadow-xl">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveMode('erp_dashboard')}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/25 transition-all"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>ERP Dashboard</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('standard')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'standard'
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <Sliders className="h-4 w-4" />
                  <span>Standard Catalog Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('custom')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'custom'
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <Scale className="h-4 w-4" />
                  <span>ST-A Custom Mode (Custom Frame)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                    13 Steps
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('saved')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'saved'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <BookmarkCheck className={`h-4 w-4 ${activeMode === 'saved' ? 'text-slate-950' : 'text-amber-400'}`} />
                  <span>Saved Products</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${activeMode === 'saved'
                      ? 'bg-slate-950/20 text-slate-950 border border-slate-950/30'
                      : 'bg-amber-950 text-amber-300 border border-amber-700/60'
                      }`}
                  >
                    {savedCustomProducts.length} Saved
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('estimation')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'estimation'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <FileSpreadsheet className={`h-4 w-4 ${activeMode === 'estimation' ? 'text-white' : 'text-sky-400'}`} />
                  <span>Quotation</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${activeMode === 'estimation'
                      ? 'bg-white/20 text-white border border-white/30'
                      : 'bg-sky-950 text-sky-300 border border-sky-700/60'
                      }`}
                  >
                    {nmf01Draft.items.filter((r) => r.name.trim() || r.price > 0).length} Rows
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('saved_estimations')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'saved_estimations'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <Database className={`h-4 w-4 ${activeMode === 'saved_estimations' ? 'text-white' : 'text-emerald-400'}`} />
                  <span>Saved Estimations</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${activeMode === 'saved_estimations'
                      ? 'bg-white/20 text-white border border-white/30'
                      : 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                      }`}
                  >
                    {savedEstimations.length} Saved
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('sale_order')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'sale_order'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <ClipboardCheck className={`h-4 w-4 ${activeMode === 'sale_order' ? 'text-white' : 'text-violet-400'}`} />
                  <span>Sale Order</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMode('saved_sale_orders')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeMode === 'saved_sale_orders'
                    ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-lg shadow-fuchsia-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  <Database className={`h-4 w-4 ${activeMode === 'saved_sale_orders' ? 'text-white' : 'text-fuchsia-400'}`} />
                  <span>Saved Orders</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${activeMode === 'saved_sale_orders'
                      ? 'bg-white/20 text-white border border-white/30'
                      : 'bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-700/60'
                      }`}
                  >
                    {savedSaleOrders.length} Orders
                  </span>
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 px-3 font-mono">
                <span>Current Workspace: </span>
                <strong className="text-cyan-400">
                  {activeMode === 'standard'
                    ? 'Window & Door Catalog Engine'
                    : activeMode === 'saved'
                      ? 'Saved Custom Products Library'
                      : activeMode === 'estimation'
                        ? 'Quotation Sheet'
                        : activeMode === 'saved_estimations'
                          ? 'Saved Estimations Database'
                          : activeMode === 'sale_order'
                            ? 'Confirmed Sale Order Bill'
                            : activeMode === 'saved_sale_orders'
                              ? 'Saved Sale Orders Database'
                              : 'ST-A Custom Frame Weight Engine'}
                </strong>
              </div>
            </div>

            {/* Quotation Metadata Card */}
            {showClientDetails && (
              <MetadataForm
                meta={meta}
                onChange={setMeta}
                onClose={() => setShowClientDetails(false)}
              />
            )}

            {/* Section View Based on Active Mode */}
            {activeMode === 'saved_sale_orders' ? (
              <SavedSaleOrdersTab
                activeSaleOrderId={activeSaleOrderId}
                onOpenSaleOrder={(rec, asCopy = false) => {
                  const allowCopy = asCopy && getActiveUser(erpState).role === 'Admin';
                  const loaded = savedSaleOrderToDraft(rec);
                  if (allowCopy) {
                    loaded.orderNo = getNextSaleOrderNumber(savedSaleOrders);
                  }
                  setSaleOrderDraft(loaded);
                  setActiveSaleOrderId(allowCopy ? null : rec.id);
                  setActiveMode('sale_order');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onCreateNewSaleOrder={() => {
                  setSaleOrderDraft(createDefaultSaleOrderDraft(savedSaleOrders));
                  setActiveSaleOrderId(null);
                  setActiveMode('sale_order');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onConvertToTaxInvoice={handleConvertOrderToTaxInvoice}
              />
            ) : activeMode === 'sale_order' ? (
              <SaleOrderTab
                draft={saleOrderDraft}
                onChangeDraft={setSaleOrderDraft}
                activeSaleOrderId={activeSaleOrderId}
                onChangeActiveSaleOrderId={setActiveSaleOrderId}
                onPrint={handlePrint}
                onOpenSavedOrdersTab={() => {
                  setActiveMode('saved_sale_orders');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBack={
                  saleOrderReturnMode === 'erp_dashboard'
                    ? () => {
                        setSaleOrderReturnMode(null);
                        setActiveMode('erp_dashboard');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    : undefined
                }
                backLabel={
                  erpDashSection === 'smart_delivery'
                    ? 'Back to Smart Delivery'
                    : erpDashSection === 'parties'
                      ? 'Back to Parties'
                      : erpDashSection === 'sale'
                        ? 'Back to Sales'
                        : erpDashSection === 'reports'
                          ? 'Back to Reports'
                          : 'Back to ERP'
                }
              />
            ) : activeMode === 'saved_estimations' ? (
              <SavedEstimationsTab
                activeSavedEstimationId={activeSavedEstimationId}
                onOpenEstimation={(rec, asCopy = false) => {
                  const loaded = savedEstimationToNmf01Draft(rec, savedEstimations, asCopy);
                  handleUpdateNmf01Draft(loaded);
                  setActiveSavedEstimationId(asCopy ? null : rec.id);
                  setActiveMode('estimation');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onCreateNewEstimation={() => {
                  const fresh = {
                    ...createDefaultNmf01Draft(),
                    estNo: getNextEstimationNumberFromList(savedEstimations),
                  };
                  handleUpdateNmf01Draft(fresh);
                  setActiveSavedEstimationId(null);
                  setActiveMode('estimation');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onConvertToSaleOrder={(rec) => {
                  const existingOrd = savedSaleOrders.find(
                    (o) => o.sourceEstId === rec.id || (rec.estNo && o.sourceEstNo === rec.estNo)
                  );
                  if (existingOrd) {
                    setSaleOrderDraft(savedSaleOrderToDraft(existingOrd));
                    setActiveSaleOrderId(existingOrd.id);
                    setActiveMode('sale_order');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                  }
                  const converted = estimationRecordToSaleOrderDraft(rec, savedSaleOrders);
                  setSaleOrderDraft(converted);
                  setActiveSaleOrderId(null);
                  setActiveMode('sale_order');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ) : activeMode === 'estimation' ? (
              <Nmf01EstimationTab
                draft={nmf01Draft}
                onChangeDraft={handleUpdateNmf01Draft}
                onPrint={handlePrint}
                standardItems={items}
                standardMeta={meta}
                activeSavedEstimationId={activeSavedEstimationId}
                onChangeActiveSavedEstimationId={setActiveSavedEstimationId}
                onOpenSavedEstimationsTab={() => {
                  setActiveMode('saved_estimations');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSwitchToStandardMode={() => {
                  setActiveMode('standard');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onAfterSaveResetQuote={() => {
                  setItems([]);
                  setEditingItem(null);
                }}
                onBackToCrm={() => {
                  setActiveMode('crm');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ) : activeMode === 'saved' ? (
              <SavedProductsTab
                onOpenProduct={(product, newSize) => {
                  setPendingCustomProductLoad({ product, newSize, nonce: Date.now() });
                  setActiveMode('custom');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onCreateNewCustom={() => {
                  setActiveMode('custom');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onAddToEstimation={(product) => {
                  handleSendRowToNmf01Estimation({
                    name: `${product.productName} (${product.frameSize})`,
                    width: product.width,
                    height: product.height,
                    qty: 1,
                    price: Number(product.savedFinalPrice.toFixed(2)),
                  });
                }}
              />
            ) : activeMode === 'custom' ? (
              <CustomFrameCalculator
                pendingProductLoad={pendingCustomProductLoad}
                onClearPendingLoad={() => setPendingCustomProductLoad(null)}
                onOpenSavedProductsTab={() => {
                  setActiveMode('saved');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSendToEstimation={handleSendRowToNmf01Estimation}
              />
            ) : (
              <>
                {/* Configurator Form */}
                <div id="config-form-section">
                  <ConfigurationForm
                    onAddItem={handleAddItem}
                    editingItem={editingItem}
                    onCancelEdit={() => setEditingItem(null)}
                  />
                </div>
              </>
            )}
          </main>
        </>
      )}
      </Suspense>

      {/* ST-PL Price List Modal */}
      {showStPlModal && (
        <Suspense fallback={null}>
          <StPlModal
            isOpen={showStPlModal}
            onClose={() => setShowStPlModal(false)}
            onSelectProduct={handleSelectStPlProduct}
          />
        </Suspense>
      )}

      {/* iOS Floating Bottom Navigation */}
      <IosBottomNav
        itemCount={items.length}
        grandTotal={grandTotal}
        onPrint={handlePrint}
        onOpenSettings={
          getActiveUser(erpState).role === 'Admin'
            ? () => {
                setSettingsInitialTab('price_master');
                setShowSettingsModal(true);
              }
            : undefined
        }
        onOpenChatGptPlugin={() => {
          setChatGptTargetItem(null);
          setShowChatGptModal(true);
        }}
      />

      {/* Enterprise Fixed Price Master Settings Modal */}
      {showSettingsModal && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={showSettingsModal}
            onClose={() => setShowSettingsModal(false)}
            initialTab={settingsInitialTab}
            focusAskAiTrigger={askAiFocusTrigger}
            onAddItem={handleAddItem}
          />
        </Suspense>
      )}

      {/* ChatGPT AI Quotation Plugin Modal */}
      {showChatGptModal && (
        <Suspense fallback={null}>
          <ChatGptPluginModal
            isOpen={showChatGptModal}
            onClose={() => setShowChatGptModal(false)}
            items={items}
            meta={meta}
            terms={terms}
            initialItem={chatGptTargetItem}
          />
        </Suspense>
      )}

      {/* Printable View (Visible only during Print / PDF Export) */}
      {activeMode === 'tax_invoice' ? (
        <div className="hidden print:block">
          <PrintableTaxInvoice draft={taxInvoiceDraft} erpState={erpState} />
        </div>
      ) : activeMode === 'sale_order' ? (
        <PrintableSaleOrder draft={saleOrderDraft} />
      ) : activeMode === 'estimation' ? (
        <PrintableNmf01Estimation draft={nmf01Draft} />
      ) : (
        <Suspense fallback={null}>
          <PrintableQuotation meta={meta} items={items} terms={terms} />
        </Suspense>
      )}

      {/* Item Added to Quote / Estimation Reminder Notification */}
      {quoteAddedToast && (
        <div
          key={quoteAddedToast.nonce}
          role="status"
          className="fixed bottom-20 left-3 right-3 sm:left-auto sm:bottom-6 sm:right-5 sm:w-[390px] z-[9998] print:hidden rounded-2xl border border-emerald-500/60 bg-slate-950/95 shadow-2xl shadow-emerald-950/60 backdrop-blur-xl p-3.5 flex items-start gap-3 animate-fadeIn"
        >
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs sm:text-sm font-extrabold text-emerald-300 tracking-tight">
                {quoteAddedToast.heading}
              </h4>
              <button
                type="button"
                onClick={() => setQuoteAddedToast(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                title="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-xs font-semibold text-white truncate mt-0.5">
              {quoteAddedToast.title}
            </p>
            <p className="text-[11px] font-mono text-slate-300 mt-0.5">
              {quoteAddedToast.details}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-700/60 text-emerald-300">
                Quotation: {quoteAddedToast.totalRows} {quoteAddedToast.totalRows === 1 ? 'Row' : 'Rows'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuoteAddedToast(null);
                  setActiveMode('estimation');
                  setFullScreenSubTab('document');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors"
              >
                View Quotation →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* License Expiry Notification Toast (Admin Only) */}
      {getActiveUser(erpState).role === 'Admin' && licenseStatus.isExpiringSoon && !dismissedExpiryAlert && (
        <div
          role="alert"
          className={`fixed top-3 left-3 right-3 sm:left-auto sm:top-4 sm:right-4 sm:w-[400px] z-[9999] print:hidden rounded-2xl border shadow-2xl backdrop-blur-xl p-4 flex items-start gap-3 transition-all ${licenseStatus.daysRemaining === 0
            ? 'bg-rose-950/95 border-rose-500/60 text-rose-100 shadow-rose-950/60'
            : 'bg-amber-950/95 border-amber-500/60 text-amber-100 shadow-amber-950/60'
            }`}
        >
          <div
            className={`p-2 rounded-xl shrink-0 ${licenseStatus.daysRemaining === 0
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
          >
            <BellRing className="h-5 w-5 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs sm:text-sm font-extrabold tracking-tight text-white">
                {licenseStatus.alertTitle}
              </h4>
              <button
                type="button"
                onClick={() => setDismissedExpiryAlert(true)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                title="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs mt-1 leading-relaxed text-slate-200">
              {licenseStatus.alertMessage}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/30 border border-white/15 text-slate-200">
                Expiry Date: {licenseStatus.expiryDateStr}
              </span>
              {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
                <button
                  type="button"
                  onClick={() => {
                    void triggerDesktopOrBrowserNotification(
                      licenseStatus.alertTitle,
                      licenseStatus.alertMessage
                    );
                  }}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
                >
                  Allow Desktop Alert
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <PriceMasterProvider>
      <MainCalculatorApp />
    </PriceMasterProvider>
  );
}

export default App;

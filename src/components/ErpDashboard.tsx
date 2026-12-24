import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  Users,
  Package,
  TrendingUp,
  ShoppingCart,
  Rocket,
  Landmark,
  BarChart3,
  RefreshCw,
  Grid,
  Wrench,
  Settings,
  Crown,
  Search,
  Plus,
  Bell,
  ChevronDown,
  ChevronUp,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  ClipboardCheck,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  Calculator,
  Building2,
  Calendar,
  Sparkles,
  Bot,
  Sliders,
  Scale,
  BookOpen,
  X,
  Trash2,
  Check,
  ShieldCheck,
  Printer,
  Share2,
  Award,
  Wallet,
  FileText,
  UserCheck,
  MoreVertical,
  Briefcase,
  Pencil,
  Truck,
} from 'lucide-react';
import { FreelancerMonitoringModule } from './FreelancerMonitoringModule';
import { loadFreelancerStore } from '../lib/freelancerStore';
import { usePriceMaster } from '../context/PriceMasterContext';
import {
  COMPLAINT_DEFECT_CATEGORIES,
  appendAuditLog,
  canUserAccessRecord,
  createAutoPurchaseReturnFromSaleReturn,
  createBackupSnapshot,
  downloadJsonBackupFile,
  filterRecordsByFirm,
  getActiveFirm,
  getActiveFirmSettings,
  getActiveUser,
  getUserNotifications,
  isAdminUser,
  isOwnerOrAdminUser,
  loadBackupSnapshots,
  markNotificationsReadForUser,
  resetErpTransactionsKeepSettings,
  saveErpState,
} from '../lib/erpStore';
import type {
  ErpComplaint,
  ErpParty,
  ErpPurchaseExpense,
  ErpSaleSubEntry,
  ErpState,
  ErpTaxInvoice,
} from '../lib/erpStore';
import { isWhatsAppApiReady, loadWhatsAppApiConfig } from '../lib/whatsappApi';
import { getLicenseStatus } from '../lib/license';
import { W02W_CATALOG, DOOR_FRAME_BASE_CATALOG } from '../data/pricing';
import { CashBankModule } from './CashBankModule';
import { ExpensesModule } from './ExpensesModule';
import { ErpLoginScreen } from './ErpLoginScreen';
import { SalesPerformanceModule } from './SalesPerformanceModule';
import { CrmModule } from './CrmModule';
import { LeadDistributionModule } from './LeadDistributionModule';
import { ReportsCenter } from './ReportsCenter';
import { isSaleOrderAdminVerified, SmartDeliveryReportDashboard } from './SmartDeliveryModule';
import {
  getNotificationSoundEnabled,
  playNotificationChime,
  setNotificationSoundEnabled,
} from '../lib/greetingUtils';
import type { SavedEstimationRecord, SavedSaleOrderRecord } from '../types/priceMaster';
import nationalLogoUrl from '../assets/national-logo.png';
import { NumericInput } from './NumericInput';

export type ErpSidebarSection =
  | 'home'
  | 'crm'
  | 'lead_distribution'
  | 'smart_delivery'
  | 'stationery_store'
  | 'parties'
  | 'items'
  | 'sale'
  | 'complaint_register'
  | 'sales_performance'
  | 'freelancer_monitoring'
  | 'reward_claims'
  | 'advance_verification'
  | 'purchase'
  | 'grow'
  | 'cash_bank'
  | 'reports'
  | 'backup'
  | 'other_products'
  | 'utilities'
  | 'plans';

export type ErpReportType =
  | 'sale_report'
  | 'total_receivable'
  | 'all_transactions'
  | 'daybook'
  | 'party_statement'
  | 'stock_report'
  | 'estimation_report'
  | 'delivery_report'
  | 'bank_report'
  | 'cash_report'
  | 'purchase_report'
  | 'expenses_report'
  | 'sale_return_report'
  | 'pnl_report'
  | 'advance_verification_report'
  | 'dealer_statement'
  | 'dealer_outstanding'
  | 'dealer_transactions';

interface ErpDashboardProps {
  erpState: ErpState;
  onChangeErpState: (next: ErpState) => void;
  onOpenErpSettings: (initialSection?: string) => void;
  onNavigateAppMode: (
    mode:
      | 'standard'
      | 'custom'
      | 'saved'
      | 'estimation'
      | 'saved_estimations'
      | 'sale_order'
      | 'saved_sale_orders'
  ) => void;
  onOpenEstimationRecord: (record: SavedEstimationRecord) => void;
  onOpenSaleOrderRecord: (record: SavedSaleOrderRecord) => void;
  onConvertEstimationToSaleOrder?: (record: SavedEstimationRecord) => void;
  onConvertOrderToTaxInvoice?: (record: SavedSaleOrderRecord) => void;
  onOpenTaxInvoiceRecord?: (record: ErpTaxInvoice) => void;
  onNewTaxInvoice?: () => void;
  initialSection?: ErpSidebarSection;
  initialSaleSubTab?:
    | 'sale_invoices'
    | 'estimate_quotation'
    | 'proforma_invoice'
    | 'payment_in'
    | 'payment_out'
    | 'sale_order'
    | 'sale_return';
  onSyncNavState?: (
    section: ErpSidebarSection,
    saleSubTab:
      | 'sale_invoices'
      | 'estimate_quotation'
      | 'proforma_invoice'
      | 'payment_in'
      | 'payment_out'
      | 'sale_order'
      | 'sale_return'
  ) => void;
  onNewEstimation: () => void;
  onNewSaleOrder: () => void;
  onOpenWhatsAppSettings: () => void;
  onOpenPriceMasterSettings: () => void;
  onOpenStPlModal: () => void;
  onOpenAskAi: () => void;
  onOpenChatGpt: () => void;
  onAfterFullReset?: () => void;
  onLockLogout?: () => void;
  onOpenCrm?: () => void;
  onOpenLeadDistribution?: () => void;
  onOpenSmartDelivery?: () => void;
  onOpenStationeryStore?: () => void;
}

const fmtINR = (n: number) =>
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtCompactINR = (n: number) => {
  const val = Number(n) || 0;
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${val.toFixed(0)}`;
};

export const ErpDashboard: React.FC<ErpDashboardProps> = ({
  erpState,
  onChangeErpState,
  onOpenErpSettings,
  onNavigateAppMode,
  onOpenEstimationRecord,
  onOpenSaleOrderRecord,
  onConvertEstimationToSaleOrder,
  onConvertOrderToTaxInvoice,
  onOpenTaxInvoiceRecord,
  onNewTaxInvoice,
  initialSection,
  initialSaleSubTab,
  onSyncNavState,
  onNewEstimation,
  onNewSaleOrder,
  onOpenWhatsAppSettings,
  onOpenPriceMasterSettings,
  onOpenStPlModal,
  onOpenAskAi,
  onOpenChatGpt,
  onAfterFullReset,
  onLockLogout,
  onOpenCrm,
  onOpenLeadDistribution,
  onOpenSmartDelivery,
  onOpenStationeryStore,
}) => {
  const {
    savedEstimations,
    savedSaleOrders,
    savedCustomProducts,
    saveSaleOrderToDb,
    clearAllTransactionsFromDb,
  } = usePriceMaster();

  const [section, setSection] = useState<ErpSidebarSection>(() => initialSection || 'home');
  const [freelancerTick, setFreelancerTick] = useState(0);
  useEffect(() => {
    const refresh = () => setFreelancerTick((n) => n + 1);
    window.addEventListener('nsdw-freelancer-store-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('nsdw-freelancer-store-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  const [saleMenuOpen, setSaleMenuOpen] = useState<boolean>(false);
  const [partiesMenuOpen, setPartiesMenuOpen] = useState<boolean>(false);
  const [partiesSubTab, setPartiesSubTab] = useState<'customer' | 'dealer' | 'wholesale' | 'dealer_ledger' | 'staff_ledger'>('customer');
  const [cashBankMenuOpen, setCashBankMenuOpen] = useState<boolean>(false);
  const [cashBankSubTab, setCashBankSubTab] = useState<'banks' | 'cash'>('banks');
  const [purchaseMenuOpen, setPurchaseMenuOpen] = useState<boolean>(false);
  const [purchaseSubTab, setPurchaseSubTab] = useState<'expenses' | 'purchases' | 'purchase_return'>('expenses');
  const [addExpenseTrigger, setAddExpenseTrigger] = useState<number>(0);
  const [addBankTrigger, setAddBankTrigger] = useState<number>(0);
  const [adjustCashTrigger, setAdjustCashTrigger] = useState<number>(0);
  const [estSearch, setEstSearch] = useState<string>('');
  const [estPeriodFilter, setEstPeriodFilter] = useState<
    'all' | 'today' | 'yesterday' | 'this_week' | 'this_month' | 'this_year' | 'custom'
  >('this_year');
  const [saleDateFrom, setSaleDateFrom] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [saleDateTo, setSaleDateTo] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const matchesSalePeriodDate = (rawDate?: string) => {
    const dt = (rawDate || '').slice(0, 10);
    if (!dt || estPeriodFilter === 'all') return true;
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    if (estPeriodFilter === 'today') return dt === todayStr;
    if (estPeriodFilter === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      return dt === y.toISOString().slice(0, 10);
    }
    if (estPeriodFilter === 'this_week') {
      const w = new Date(now);
      w.setDate(w.getDate() - 6);
      return dt >= w.toISOString().slice(0, 10) && dt <= todayStr;
    }
    if (estPeriodFilter === 'this_month') {
      return dt.startsWith(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    }
    if (estPeriodFilter === 'this_year') {
      return dt.startsWith(String(now.getFullYear()));
    }
    if (estPeriodFilter === 'custom') {
      if (saleDateFrom && dt < saleDateFrom) return false;
      if (saleDateTo && dt > saleDateTo) return false;
      return true;
    }
    return true;
  };
  const [saleSubTab, setSaleSubTab] = useState<
    | 'sale_invoices'
    | 'estimate_quotation'
    | 'proforma_invoice'
    | 'payment_in'
    | 'payment_out'
    | 'sale_order'
    | 'sale_return'
  >(() => initialSaleSubTab || 'sale_invoices');

  useEffect(() => {
    onSyncNavState?.(section, saleSubTab);
  }, [section, saleSubTab]);
  const [showSaleEntryModal, setShowSaleEntryModal] = useState<
    null | 'proforma_invoice' | 'payment_in' | 'payment_out' | 'sale_return'
  >(null);
  const [saleEntryForm, setSaleEntryForm] = useState({
    partyName: '',
    phone: '',
    refNo: '',
    date: new Date().toISOString().slice(0, 10),
    amount: '',
    paymentMode: 'Cash',
    notes: '',
  });
  const [returnOrderId, setReturnOrderId] = useState<string>('');
  const [returnQtyMap, setReturnQtyMap] = useState<Record<number, number>>({});
  const [returnOrderSearch, setReturnOrderSearch] = useState<string>('');

  const getOrderItemUnitPrice = (it: SavedSaleOrderRecord['items'][number]) => {
    const qty = Number(it.qty) || 0;
    const explicit = Number(it.unitPrice) || Number((it as unknown as { price?: number }).price) || 0;
    if (explicit > 0) return explicit;
    return qty > 0 ? (Number(it.total) || 0) / qty : 0;
  };

  const getOrderReturnSummary = (ord: SavedSaleOrderRecord) => {
    const linkedReturns = (erpState.saleEntries || []).filter(
      (e) =>
        e.firmId === erpState.activeFirmId &&
        e.kind === 'sale_return' &&
        e.returnVerificationStatus !== 'rejected' &&
        (e.sourceOrderId === ord.id ||
          (Boolean(ord.orderNo) &&
            (e.sourceOrderNo === ord.orderNo || e.refNo === `CN-${ord.orderNo}`)))
    );
    const returnedByItemName: Record<string, number> = {};
    let totalReturnedAmt = 0;
    for (const r of linkedReturns) {
      totalReturnedAmt += Number(r.amount) || 0;
      for (const ri of r.returnedItems || []) {
        const key = (ri.itemName || '').trim();
        returnedByItemName[key] = (returnedByItemName[key] || 0) + (Number(ri.returnQty) || 0);
      }
    }
    const items = ord.items || [];
    const remainingByIdx: Record<number, number> = {};
    let totalRemainingQty = 0;
    items.forEach((it, idx) => {
      const sold = Number(it.qty) || 0;
      const already = returnedByItemName[(it.name || '').trim()] || 0;
      const rem = Math.max(0, sold - already);
      remainingByIdx[idx] = rem;
      totalRemainingQty += rem;
    });
    const isFullyReturned =
      linkedReturns.length > 0 &&
      (items.length === 0
        ? totalReturnedAmt >= (Number(ord.grandTotal) || 0) - 0.01
        : totalRemainingQty <= 0);
    return {
      linkedReturns,
      returnedByItemName,
      remainingByIdx,
      totalRemainingQty,
      isFullyReturned,
    };
  };

  const openReturnModalForOrder = (ord?: SavedSaleOrderRecord) => {
    if (ord) {
      const summary = getOrderReturnSummary(ord);
      if (summary.isFullyReturned) {
        showToast(`All items in ${ord.orderNo} have already been returned and cannot be returned again.`);
        return;
      }
      const initialQtyMap: Record<number, number> = {};
      let initialTotal = 0;
      const parts: string[] = [];
      (ord.items || []).forEach((it, idx) => {
        const rem = summary.remainingByIdx[idx] ?? (Number(it.qty) || 0);
        const unitPrice = getOrderItemUnitPrice(it);
        if (rem > 0) {
          initialQtyMap[idx] = rem;
          initialTotal += rem * unitPrice;
          parts.push(`${it.name} × ${rem} qty`);
        }
      });
      setReturnOrderId(ord.id);
      setReturnQtyMap(initialQtyMap);
      setReturnOrderSearch('');
      setSaleEntryForm({
        partyName: ord.client || 'Walk-in Client',
        phone: ord.phone || '',
        refNo: `CN-${ord.orderNo || 'SO'}`,
        date: new Date().toISOString().slice(0, 10),
        amount: initialTotal > 0 ? String(Number(initialTotal.toFixed(2))) : String(Number(ord.grandTotal) || ''),
        paymentMode: 'Cash',
        notes:
          parts.length > 0
            ? `Return from ${ord.orderNo}: ${parts.join(', ')}`
            : `Return against ${ord.orderNo}`,
      });
    } else {
      setReturnOrderId('');
      setReturnQtyMap({});
      setReturnOrderSearch('');
      setSaleEntryForm({
        partyName: '',
        phone: '',
        refNo: '',
        date: new Date().toISOString().slice(0, 10),
        amount: '',
        paymentMode: 'Cash',
        notes: '',
      });
    }
    setShowSaleEntryModal('sale_return');
  };

  // ==================== COMPLAINT REGISTER STATE & HANDLERS ====================
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [complaintOrderSearch, setComplaintOrderSearch] = useState('');
  const [complaintOrderId, setComplaintOrderId] = useState('');
  const [complaintQtyMap, setComplaintQtyMap] = useState<Record<number, number>>({});
  const [complaintIssues, setComplaintIssues] = useState<Array<{ category: string; issue: string }>>([]);
  const [complaintImages, setComplaintImages] = useState<string[]>([]);
  const [complaintFilterStatus, setComplaintFilterStatus] = useState<'ALL' | ErpComplaint['status']>('ALL');
  const [complaintFilterCategory, setComplaintFilterCategory] = useState<string>('ALL');
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintForm, setComplaintForm] = useState({
    partyName: '',
    phone: '',
    place: '',
    date: new Date().toISOString().slice(0, 10),
    defectCategory: COMPLAINT_DEFECT_CATEGORIES[0].category,
    defectIssue: COMPLAINT_DEFECT_CATEGORIES[0].issues[0],
    priority: 'Medium' as ErpComplaint['priority'],
    resolutionAction: 'Pending Inspection',
    notes: '',
  });

  const openComplaintModalForOrder = (ord?: SavedSaleOrderRecord) => {
    setComplaintOrderSearch('');
    setComplaintIssues([]);
    setComplaintImages([]);
    if (ord) {
      const nextMap: Record<number, number> = {};
      const parts: string[] = [];
      (ord.items || []).forEach((it, idx) => {
        const sold = Number(it.qty) || 0;
        if (sold > 0) {
          nextMap[idx] = 1;
          parts.push(`${it.name} × 1 qty`);
        }
      });
      setComplaintOrderId(ord.id);
      setComplaintQtyMap(nextMap);
      setComplaintForm({
        partyName: ord.client || 'Walk-in Client',
        phone: ord.phone || '',
        place: (ord as unknown as { place?: string; sitePlace?: string; address?: string }).place ||
          (ord as unknown as { sitePlace?: string }).sitePlace ||
          (ord as unknown as { address?: string }).address ||
          '',
        date: new Date().toISOString().slice(0, 10),
        defectCategory: COMPLAINT_DEFECT_CATEGORIES[0].category,
        defectIssue: COMPLAINT_DEFECT_CATEGORIES[0].issues[0],
        priority: 'Medium',
        resolutionAction: 'Pending Inspection',
        notes: parts.length > 0 ? `Complaint on ${ord.orderNo}: ${parts.join(', ')}` : `Complaint on ${ord.orderNo}`,
      });
    } else {
      setComplaintOrderId('');
      setComplaintQtyMap({});
      setComplaintForm({
        partyName: '',
        phone: '',
        place: '',
        date: new Date().toISOString().slice(0, 10),
        defectCategory: COMPLAINT_DEFECT_CATEGORIES[0].category,
        defectIssue: COMPLAINT_DEFECT_CATEGORIES[0].issues[0],
        priority: 'Medium',
        resolutionAction: 'Pending Inspection',
        notes: '',
      });
    }
    setShowComplaintModal(true);
  };

  const handleUploadComplaintImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const compressImage = (file: File): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Read failed'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => resolve(String(reader.result || ''));
          img.onload = () => {
            const maxDim = 900;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(String(reader.result || ''));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });
    const list = Array.from(files).slice(0, 6);
    const urls = await Promise.all(list.map(compressImage));
    setComplaintImages((prev) => [...prev, ...urls.filter(Boolean)].slice(0, 8));
  };

  const handleSaveComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    const linkedOrd = complaintOrderId
      ? firmSaleOrders.find((o) => o.id === complaintOrderId)
      : undefined;
    const affectedItems = linkedOrd
      ? (linkedOrd.items || [])
          .map((it, idx) => {
            const sold = Number(it.qty) || 0;
            const affQty = Math.min(sold, Math.max(0, Number(complaintQtyMap[idx]) || 0));
            const unitPrice = getOrderItemUnitPrice(it);
            return {
              itemName: it.name || 'Item',
              soldQty: sold,
              affectedQty: affQty,
              unitPrice,
              affectedAmount: Number((affQty * unitPrice).toFixed(2)),
            };
          })
          .filter((x) => x.affectedQty > 0)
      : undefined;

    const finalIssues =
      complaintIssues.length > 0
        ? complaintIssues
        : [{ category: complaintForm.defectCategory, issue: complaintForm.defectIssue }];
    const primaryIssue = finalIssues[0];

    const firmComplaintsAll = (erpState.complaints || []).filter(
      (c) => c.firmId === erpState.activeFirmId
    );
    const complaintNo = `CMP-${String(firmComplaintsAll.length + 1).padStart(3, '0')}`;
    const newComplaint: ErpComplaint = {
      id: `cmp-${Date.now()}`,
      firmId: erpState.activeFirmId,
      owner_id: activeUser.id,
      owner_name: activeUser.name,
      complaintNo,
      date: complaintForm.date,
      partyName: complaintForm.partyName.trim() || linkedOrd?.client || 'Walk-in Client',
      phone: complaintForm.phone.trim() || linkedOrd?.phone || '',
      place: complaintForm.place.trim(),
      sourceOrderId: linkedOrd?.id,
      sourceOrderNo: linkedOrd?.orderNo,
      defectCategory: primaryIssue.category,
      defectIssue: finalIssues.map((x) => x.issue).join(', '),
      defectItems: finalIssues,
      affectedItems: affectedItems && affectedItems.length > 0 ? affectedItems : undefined,
      priority: complaintForm.priority,
      status: 'Open',
      resolutionAction: complaintForm.resolutionAction,
      notes: complaintForm.notes.trim(),
      images: complaintImages.length > 0 ? complaintImages : undefined,
      createdAt: new Date().toISOString(),
    };

    let next: ErpState = {
      ...erpState,
      complaints: [newComplaint, ...(erpState.complaints || [])],
    };
    next = appendAuditLog(
      next,
      'Complaint Register',
      'Registered Complaint',
      `${complaintNo} (${newComplaint.defectCategory}: ${newComplaint.defectIssue}) — ${newComplaint.partyName}`
    );
    saveErpState(next);
    onChangeErpState(next);
    setShowComplaintModal(false);
    setSection('complaint_register');
    showToast(`Complaint ${complaintNo} registered!`);
  };

  const handleUpdateComplaintStatus = (id: string, status: ErpComplaint['status']) => {
    const nowIso = new Date().toISOString();
    let next: ErpState = {
      ...erpState,
      complaints: (erpState.complaints || []).map((c) =>
        c.id === id ? { ...c, status, updatedAt: nowIso } : c
      ),
    };
    const target = (erpState.complaints || []).find((c) => c.id === id);
    next = appendAuditLog(
      next,
      'Complaint Register',
      'Updated Status',
      `${target?.complaintNo || id} -> ${status}`
    );
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Complaint ${target?.complaintNo || ''} marked ${status}`);
  };

  const handleDeleteComplaint = (id: string) => {
    if (!activeUser.permissions.canDeleteRecords) {
      showToast(`Permission denied: ${activeUser.role} role cannot delete complaints.`);
      return;
    }
    const target = (erpState.complaints || []).find((c) => c.id === id);
    let next: ErpState = {
      ...erpState,
      complaints: (erpState.complaints || []).filter((c) => c.id !== id),
    };
    next = appendAuditLog(
      next,
      'Complaint Register',
      'Deleted Complaint',
      `${target?.complaintNo || id}`
    );
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Deleted complaint ${target?.complaintNo || ''}`);
  };
  const [activeReport, setActiveReport] = useState<ErpReportType>('sale_report');
  const [openComplaintActionId, setOpenComplaintActionId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [switchAuthUserId, setSwitchAuthUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Chart Filters
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 5);
    return d.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);

  // Add Purchase / Expense Modal
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    type: 'purchase' as 'purchase' | 'expense' | 'purchase_return',
    partyName: '',
    phone: '',
    category: 'Raw Material (Tata GI Sheets)',
    billNo: '',
    date: new Date().toISOString().slice(0, 10),
    totalAmount: '',
    paidAmount: '',
    paymentMode: 'Cash',
    notes: '',
  });

  // Add / Edit Party Modal
  const [showPartyModal, setShowPartyModal] = useState(false);
  const [editingPartyId, setEditingPartyId] = useState<string | null>(null);
  const [openPartyMenuKey, setOpenPartyMenuKey] = useState<string | null>(null);
  const [partiesSearch, setPartiesSearch] = useState('');
  const [partyForm, setPartyForm] = useState({
    name: '',
    type: 'customer' as 'customer' | 'supplier' | 'dealer' | 'wholesale',
    phone: '',
    email: '',
    address: '',
    gstin: '',
    openingBalance: '0',
    creditLimit: '250000',
  });
  const [selectedPartyName, setSelectedPartyName] = useState<string>('');
  const [selectedDealerName, setSelectedDealerName] = useState<string>('');
  const [daybookDate, setDaybookDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [daybookFirmFilter, setDaybookFirmFilter] = useState<string>('ALL');
  const [daybookSearch, setDaybookSearch] = useState<string>('');

  // Financial Reports (Bank, Cash, Expenses, P&L) Filter State
  const [reportPeriod, setReportPeriod] = useState<'all' | 'this_month' | 'this_year' | 'custom'>('all');
  const [reportFrom, setReportFrom] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [reportTo, setReportTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reportBankId, setReportBankId] = useState<string>('ALL');
  const [reportExpenseCat, setReportExpenseCat] = useState<string>('ALL');

  // Utilities State
  const [utilCm, setUtilCm] = useState('150');
  const [utilGstBase, setUtilGstBase] = useState('50000');
  const [utilGstRate, setUtilGstRate] = useState('18');
  const [showFullResetConfirm, setShowFullResetConfirm] = useState(false);

  const handleConfirmFullReset = () => {
    if (!activeUser.permissions.canDeleteRecords) {
      showToast(`Permission denied: ${activeUser.role} role cannot perform Full Reset.`);
      setShowFullResetConfirm(false);
      return;
    }
    clearAllTransactionsFromDb();
    const next = resetErpTransactionsKeepSettings(erpState);
    onChangeErpState(next);
    onAfterFullReset?.();
    setShowFullResetConfirm(false);
    showToast('Full Reset complete! All dashboard totals, quotes, orders & parties reset to ₹0.00.');
  };

  // Backups
  const [backupSnapshots, setBackupSnapshots] = useState(() => loadBackupSnapshots());

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const activeFirm = getActiveFirm(erpState);
  const activeUser = getActiveUser(erpState);
  const isAdmin = isAdminUser(activeUser);
  const isOwnerOrAdmin = isOwnerOrAdminUser(activeUser);

  // Immediately guard Admin-only sections & financial reports if role switches to Sales or Owner
  useEffect(() => {
    if (
      activeUser.role === 'Owner' &&
      (section === 'purchase' ||
        section === 'cash_bank' ||
        section === 'backup' ||
        section === 'reward_claims' ||
        section === 'advance_verification' ||
        section === 'sales_performance' ||
        section === 'lead_distribution')
    ) {
      setSection('home');
    }
    if (
      activeUser.role === 'Sales' &&
      (section === 'purchase' ||
        section === 'cash_bank' ||
        section === 'backup' ||
        section === 'reward_claims')
    ) {
      setSection('home');
    }
    if (
      activeUser.role === 'Sales' &&
      (activeReport === 'bank_report' ||
        activeReport === 'cash_report' ||
        activeReport === 'expenses_report' ||
        activeReport === 'pnl_report')
    ) {
      setActiveReport('sale_report');
    }
  }, [activeUser.role, section, activeReport]);

  const userNotifications = useMemo(
    () => getUserNotifications(erpState, activeUser),
    [erpState, activeUser]
  );
  const unreadNotifCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );
  const [unreadCrmLeadCount, setUnreadCrmLeadCount] = useState<number>(0);
  const [crmHomeStats, setCrmHomeStats] = useState<{
    total: number;
    newOrUnread: number;
    quoted: number;
    closed: number;
  }>({ total: 0, newOrUnread: 0, quoted: 0, closed: 0 });
  const [leadDistHomeStats, setLeadDistHomeStats] = useState<{
    total: number;
    assigned: number;
    pending: number;
    adSpend: number;
  }>({ total: 0, assigned: 0, pending: 0, adSpend: 0 });

  useEffect(() => {
    const computeUnread = () => {
      try {
        const raw = localStorage.getItem('leads');
        if (!raw) {
          setUnreadCrmLeadCount(0);
          setCrmHomeStats({ total: 0, newOrUnread: 0, quoted: 0, closed: 0 });
        } else {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) {
            setUnreadCrmLeadCount(0);
            setCrmHomeStats({ total: 0, newOrUnread: 0, quoted: 0, closed: 0 });
          } else {
            const scoped = parsed.filter((l: Record<string, unknown>) => {
              if (!l) return false;
              if (isAdmin) return true;
              return String(l.owner_id || '') === activeUser.id;
            });
            const unreadCount = scoped.filter((l: Record<string, unknown>) => Boolean(l.isUnread)).length;
            const newOrUnread = scoped.filter(
              (l: Record<string, unknown>) => Boolean(l.isUnread) || l.status === 'New'
            ).length;
            const quoted = scoped.filter(
              (l: Record<string, unknown>) =>
                l.status === 'Quote Sended' ||
                l.status === 'Quote Sent' ||
                l.status === 'Quote Revised'
            ).length;
            const closed = scoped.filter((l: Record<string, unknown>) => l.status === 'Closed').length;
            setUnreadCrmLeadCount(unreadCount);
            setCrmHomeStats({ total: scoped.length, newOrUnread, quoted, closed });
          }
        }
      } catch {
        setUnreadCrmLeadCount(0);
        setCrmHomeStats({ total: 0, newOrUnread: 0, quoted: 0, closed: 0 });
      }

      try {
        const rawDist = localStorage.getItem('NSDW_LEAD_DISTRIBUTION_RECORDS_V1');
        if (rawDist) {
          const parsedDist = JSON.parse(rawDist);
          const distLeads = Array.isArray(parsedDist?.leads) ? parsedDist.leads : [];
          const assigned = distLeads.filter((l: Record<string, unknown>) => Boolean(l?.assignedToId)).length;
          const pending = distLeads.length - assigned;
          const distCostTxs = Array.isArray(parsedDist?.leadCostTxs) ? parsedDist.leadCostTxs : [];
          const adSpend = distCostTxs.reduce(
            (s: number, t: Record<string, unknown>) => s + (Number(t?.amount) || 0),
            0
          );
          setLeadDistHomeStats({ total: distLeads.length, assigned, pending, adSpend });
        } else {
          setLeadDistHomeStats({ total: 0, assigned: 0, pending: 0, adSpend: 0 });
        }
      } catch {
        setLeadDistHomeStats({ total: 0, assigned: 0, pending: 0, adSpend: 0 });
      }
    };
    computeUnread();
    window.addEventListener('storage', computeUnread);
    window.addEventListener('focus', computeUnread);
    window.addEventListener('nsdw-crm-leads-updated', computeUnread);
    return () => {
      window.removeEventListener('storage', computeUnread);
      window.removeEventListener('focus', computeUnread);
      window.removeEventListener('nsdw-crm-leads-updated', computeUnread);
    };
  }, [activeUser.id, isAdmin, section]);
  const [notifSoundOn, setNotifSoundOn] = useState<boolean>(() =>
    getNotificationSoundEnabled()
  );
  const lastUnreadNotifKeyRef = useRef<string>('');
  useEffect(() => {
    const key = `${activeUser.id}:${unreadNotifCount}`;
    if (unreadNotifCount > 0 && lastUnreadNotifKeyRef.current !== key) {
      playNotificationChime();
    }
    lastUnreadNotifKeyRef.current = key;
  }, [activeUser.id, unreadNotifCount]);
  const pendingRewardClaimsCount = useMemo(
    () =>
      (erpState.rewardClaims || []).filter(
        (c) => c.firmId === erpState.activeFirmId && c.status === 'PENDING'
      ).length,
    [erpState.rewardClaims, erpState.activeFirmId]
  );
  const activeSettings = getActiveFirmSettings(erpState);
  const waCfg = loadWhatsAppApiConfig();
  const waReady = isWhatsAppApiReady(waCfg);
  const license = getLicenseStatus();

  // Admin / Owner staff filter ('ALL' = entire company, or specific user.id)
  const [adminStaffFilter, setAdminStaffFilter] = useState<string>('ALL');
  const effectiveOwnerFilter = isOwnerOrAdmin && adminStaffFilter !== 'ALL' ? adminStaffFilter : null;

  // All firm-level estimations & sale orders (already RBAC-isolated by PriceMasterContext for Sales)
  const allFirmEstimations = useMemo(
    () => filterRecordsByFirm(savedEstimations, erpState),
    [savedEstimations, erpState]
  );
  const allFirmSaleOrders = useMemo(
    () => filterRecordsByFirm(savedSaleOrders, erpState),
    [savedSaleOrders, erpState]
  );

  // Firm + Owner isolated data
  const firmEstimations = useMemo(
    () =>
      effectiveOwnerFilter
        ? allFirmEstimations.filter((e) => e.owner_id === effectiveOwnerFilter)
        : allFirmEstimations,
    [allFirmEstimations, effectiveOwnerFilter]
  );
  const firmSaleOrders = useMemo(
    () =>
      effectiveOwnerFilter
        ? allFirmSaleOrders.filter((o) => o.owner_id === effectiveOwnerFilter)
        : allFirmSaleOrders,
    [allFirmSaleOrders, effectiveOwnerFilter]
  );
  const firmPurchases = useMemo(
    () =>
      activeUser.role === 'Sales'
        ? []
        : erpState.purchases.filter((p) => p.firmId === erpState.activeFirmId),
    [erpState.purchases, erpState.activeFirmId, activeUser.role]
  );
  const firmSaleEntries = useMemo(
    () =>
      (erpState.saleEntries || []).filter(
        (s) =>
          s.firmId === erpState.activeFirmId &&
          canUserAccessRecord(activeUser, s.owner_id) &&
          (!effectiveOwnerFilter || s.owner_id === effectiveOwnerFilter)
      ),
    [erpState.saleEntries, erpState.activeFirmId, activeUser, effectiveOwnerFilter]
  );
  const firmParties = useMemo(
    () =>
      erpState.parties.filter(
        (p) =>
          p.firmId === erpState.activeFirmId &&
          canUserAccessRecord(activeUser, p.owner_id) &&
          (!effectiveOwnerFilter || p.owner_id === effectiveOwnerFilter)
      ),
    [erpState.parties, erpState.activeFirmId, activeUser, effectiveOwnerFilter]
  );

  // Admin & Owner Staff Performance Summary (one company DB, grouped by owner_id)
  const staffPerformance = useMemo(() => {
    if (!isOwnerOrAdmin) return [];
    return erpState.users.map((u) => {
      const ests = allFirmEstimations.filter((e) => e.owner_id === u.id);
      const orders = allFirmSaleOrders.filter((o) => o.owner_id === u.id);
      const customers = new Set<string>();
      ests.forEach((e) => customers.add((e.client || '').trim().toLowerCase()));
      orders.forEach((o) => customers.add((o.client || '').trim().toLowerCase()));
      erpState.parties
        .filter((p) => p.firmId === erpState.activeFirmId && p.owner_id === u.id)
        .forEach((p) => customers.add(p.name.trim().toLowerCase()));
      customers.delete('');
      return {
        user: u,
        estCount: ests.length,
        estValue: ests.reduce((s, e) => s + (Number(e.grandTotal) || 0), 0),
        orderCount: orders.length,
        orderValue: orders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0),
        customerCount: customers.size,
      };
    });
  }, [isOwnerOrAdmin, erpState.users, erpState.parties, erpState.activeFirmId, allFirmEstimations, allFirmSaleOrders]);
  const firmBanks = useMemo(
    () => erpState.bankAccounts.filter((b) => b.firmId === erpState.activeFirmId),
    [erpState.bankAccounts, erpState.activeFirmId]
  );

  // Merge manual parties + live clients from Estimations & Sale Orders
  const mergedParties = useMemo(() => {
    const map = new Map<
      string,
      {
        id?: string;
        name: string;
        type: 'customer' | 'supplier' | 'dealer' | 'wholesale' | 'staff';
        phone: string;
        email?: string;
        address: string;
        gstin: string;
        totalBilled: number;
        totalPaid: number;
        receivable: number;
        payable: number;
        creditLimit: number;
        openingBalance: number;
        estCount: number;
        orderCount: number;
      }
    >();

    for (const p of firmParties) {
      map.set(p.name.trim().toLowerCase(), {
        id: p.id,
        name: p.name,
        type: p.type,
        phone: p.phone,
        email: p.email,
        address: p.address,
        gstin: p.gstin,
        totalBilled: 0,
        totalPaid: 0,
        receivable: p.type === 'supplier' ? 0 : p.openingBalance,
        payable: p.type === 'supplier' ? p.openingBalance : 0,
        creditLimit: p.creditLimit || 0,
        openingBalance: p.openingBalance || 0,
        estCount: 0,
        orderCount: 0,
      });
    }

    for (const est of firmEstimations) {
      const name = (est.client || 'Walk-in Client').trim();
      const key = name.toLowerCase();
      const cur = map.get(key) || {
        name,
        type: 'customer' as const,
        phone: est.phone || '',
        address: est.location || '',
        gstin: '',
        totalBilled: 0,
        totalPaid: 0,
        receivable: 0,
        payable: 0,
        estCount: 0,
        orderCount: 0,
      };
      cur.estCount += 1;
      if (!cur.phone && est.phone) cur.phone = est.phone;
      if (!cur.address && est.location) cur.address = est.location;
      map.set(key, cur);
    }

    for (const so of firmSaleOrders) {
      const name = (so.client || 'Walk-in Client').trim();
      const key = name.toLowerCase();
      const cur = map.get(key) || {
        name,
        type: 'customer' as const,
        phone: so.phone || '',
        address: so.location || '',
        gstin: '',
        totalBilled: 0,
        totalPaid: 0,
        receivable: 0,
        payable: 0,
        estCount: 0,
        orderCount: 0,
      };
      cur.orderCount += 1;
      cur.totalBilled += Number(so.grandTotal) || 0;
      cur.totalPaid += Number(so.advancePaid) || 0;
      cur.receivable += Math.max(0, Number(so.balanceDue) || 0);
      if (!cur.phone && so.phone) cur.phone = so.phone;
      map.set(key, cur);
    }

    for (const pur of firmPurchases) {
      const rawName = (pur.partyName || 'General Supplier').trim();
      const isOrderBaseCost = /^Order Base Cost\s*[—–-]/i.test(rawName);
      const name = isOrderBaseCost
        ? rawName.replace(/^Order Base Cost\s*[—–-]\s*/i, '').trim() || 'Walk-in Client'
        : rawName;
      const key = name.toLowerCase();
      const matchedStaffUser = !isOrderBaseCost
        ? (erpState.users || []).find((u) => u.name.trim().toLowerCase() === key)
        : undefined;
      const cur = map.get(key) || {
        name,
        type: (isOrderBaseCost
          ? 'customer'
          : matchedStaffUser
            ? 'staff'
            : 'supplier') as const,
        phone: pur.phone || matchedStaffUser?.phone || '',
        address: '',
        gstin: '',
        totalBilled: 0,
        totalPaid: 0,
        receivable: 0,
        payable: 0,
        creditLimit: 0,
        openingBalance: 0,
        estCount: 0,
        orderCount: 0,
      };
      cur.payable += Math.max(0, Number(pur.balanceDue) || 0);
      map.set(key, cur);
    }

    for (const u of erpState.users || []) {
      if (u.active === false || !u.name.trim()) continue;
      const key = u.name.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: u.name.trim(),
          type: 'staff',
          phone: u.phone || '',
          email: u.email || '',
          address: '',
          gstin: '',
          totalBilled: 0,
          totalPaid: 0,
          receivable: 0,
          payable: 0,
          creditLimit: 0,
          openingBalance: 0,
          estCount: 0,
          orderCount: 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalBilled + b.receivable - (a.totalBilled + a.receivable));
  }, [firmParties, firmEstimations, firmSaleOrders, firmPurchases, erpState.users]);

  // Core KPI Analytics (100% Real Data)
  const kpis = useMemo(() => {
    const orderSalesTotal = firmSaleOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
    const estPipelineTotal = firmEstimations.reduce((s, e) => s + (Number(e.grandTotal) || 0), 0);
    // Only confirmed Sale Orders count as actual Sales (Estimations are tracked separately)
    const totalSales = orderSalesTotal;

    const totalReceivable =
      firmSaleOrders.reduce((s, o) => s + Math.max(0, Number(o.balanceDue) || 0), 0) +
      firmParties
        .filter((p) => p.type === 'customer')
        .reduce((s, p) => s + Math.max(0, Number(p.openingBalance) || 0), 0);

    const totalPayable =
      firmPurchases.reduce((s, p) => s + Math.max(0, Number(p.balanceDue) || 0), 0) +
      firmParties
        .filter((p) => p.type === 'supplier')
        .reduce((s, p) => s + Math.max(0, Number(p.openingBalance) || 0), 0);

    const totalCollected = firmSaleOrders.reduce((s, o) => s + (Number(o.advancePaid) || 0), 0);
    const totalPaidOut = firmPurchases.reduce((s, p) => s + (Number(p.paidAmount) || 0), 0);

    // This Month vs Last Month comparison
    const now = new Date();
    const thisYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastYM = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

    const salesSource = firmSaleOrders.map((o) => ({
      date: o.orderDate || o.createdAt.slice(0, 10),
      amount: o.grandTotal,
    }));

    const thisMonthSales = salesSource
      .filter((r) => (r.date || '').startsWith(thisYM))
      .reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const lastMonthSales = salesSource
      .filter((r) => (r.date || '').startsWith(lastYM))
      .reduce((s, r) => s + (Number(r.amount) || 0), 0);

    const growthPct =
      lastMonthSales > 0
        ? ((thisMonthSales - lastMonthSales) / lastMonthSales) * 100
        : thisMonthSales > 0
          ? 100
          : 0;

    const customers = mergedParties.filter((p) => p.type === 'customer');
    const repeatCustomers = customers.filter((c) => c.estCount + c.orderCount > 1).length;
    const conversionPct =
      firmEstimations.length > 0
        ? Math.min(100, Math.round((firmSaleOrders.length / firmEstimations.length) * 100))
        : 0;

    const cashInHand = activeSettings.accounting.cashOpeningBalance + totalCollected - totalPaidOut;
    const bankTotal = firmBanks.reduce((s, b) => s + (Number(b.openingBalance) || 0), 0);

    return {
      totalSales,
      orderSalesTotal,
      estPipelineTotal,
      totalReceivable,
      totalPayable,
      totalCollected,
      totalPaidOut,
      thisMonthSales,
      lastMonthSales,
      growthPct,
      totalCustomers: customers.length,
      repeatCustomers,
      conversionPct,
      cashInHand,
      bankTotal,
    };
  }, [
    firmSaleOrders,
    firmEstimations,
    firmPurchases,
    firmParties,
    mergedParties,
    activeSettings.accounting.cashOpeningBalance,
    firmBanks,
  ]);

  // Unified Recent Transactions
  const allTransactions = useMemo(() => {
    const rows: Array<{
      id: string;
      date: string;
      type: 'Sale Order' | 'Estimation' | 'Purchase' | 'Expense';
      refNo: string;
      party: string;
      amount: number;
      balance: number;
      status: string;
      rawEst?: SavedEstimationRecord;
      rawOrder?: SavedSaleOrderRecord;
    }> = [];

    for (const o of firmSaleOrders) {
      rows.push({
        id: `tx-so-${o.id}`,
        date: o.orderDate || o.createdAt.slice(0, 10),
        type: 'Sale Order',
        refNo: o.orderNo,
        party: o.client || 'Walk-in Client',
        amount: o.grandTotal,
        balance: o.balanceDue,
        status: o.balanceDue <= 0 ? 'Paid' : 'Partial / Due',
        rawOrder: o,
      });
    }

    for (const e of firmEstimations) {
      rows.push({
        id: `tx-est-${e.id}`,
        date: e.date || e.createdAt.slice(0, 10),
        type: 'Estimation',
        refNo: e.estNo,
        party: e.client || 'Walk-in Client',
        amount: e.grandTotal,
        balance: 0,
        status: 'Quoted',
        rawEst: e,
      });
    }

    for (const p of firmPurchases) {
      const rawParty = (p.partyName || p.category || '').trim();
      const mappedParty = /^Order Base Cost\s*[—–-]/i.test(rawParty)
        ? rawParty.replace(/^Order Base Cost\s*[—–-]\s*/i, '').trim() || 'Walk-in Client'
        : rawParty;
      rows.push({
        id: `tx-pur-${p.id}`,
        date: p.date,
        type: p.type === 'purchase' ? 'Purchase' : 'Expense',
        refNo: p.billNo || 'EXP',
        party: mappedParty,
        amount: p.totalAmount,
        balance: p.balanceDue,
        status: p.balanceDue <= 0 ? 'Paid' : 'Payable',
      });
    }

    return rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [firmSaleOrders, firmEstimations, firmPurchases]);

  // Daybook Report Rows: ONLY Bank Transactions, Cash Adjustments, and Expenses/Purchases (matching Vyapar Daybook)
  const daybookRows = useMemo(() => {
    const rows: Array<{
      id: string;
      name: string;
      type: string;
      paymentType: string;
      total: number;
      moneyIn: number | null;
      moneyOut: number | null;
      date: string;
      firmId: string;
    }> = [];

    const allBanks = erpState.bankAccounts || [];
    const bankNameById = (id?: string) => allBanks.find((b) => b.id === id)?.name || 'Bank';

    // 1. Bank Transactions & Cash Adjustments
    for (const tx of erpState.cashBankTxs || []) {
      if (daybookFirmFilter !== 'ALL' && tx.firmId !== daybookFirmFilter) continue;
      if (daybookDate && tx.date !== daybookDate) continue;

      if (tx.type === 'bank_to_bank') {
        rows.push({
          id: tx.id,
          name: `${bankNameById(tx.fromAccountId)} TO ${bankNameById(tx.toAccountId)}`,
          type: 'Bank to Bank',
          paymentType: '',
          total: tx.amount,
          moneyIn: 0,
          moneyOut: 0,
          date: tx.date,
          firmId: tx.firmId,
        });
      } else if (tx.type === 'cash_to_bank') {
        rows.push({
          id: tx.id,
          name: `Cash TO ${bankNameById(tx.toAccountId)}`,
          type: 'Cash to Bank',
          paymentType: 'Cash',
          total: tx.amount,
          moneyIn: 0,
          moneyOut: 0,
          date: tx.date,
          firmId: tx.firmId,
        });
      } else if (tx.type === 'bank_to_cash') {
        rows.push({
          id: tx.id,
          name: `${bankNameById(tx.fromAccountId)} TO Cash`,
          type: 'Bank to Cash',
          paymentType: 'Bank',
          total: tx.amount,
          moneyIn: 0,
          moneyOut: 0,
          date: tx.date,
          firmId: tx.firmId,
        });
      } else if (tx.type === 'add_cash') {
        rows.push({
          id: tx.id,
          name: tx.description || 'Cash Adjustment',
          type: 'Cash Increase',
          paymentType: '',
          total: tx.amount,
          moneyIn: tx.amount,
          moneyOut: null,
          date: tx.date,
          firmId: tx.firmId,
        });
      } else if (tx.type === 'reduce_cash') {
        rows.push({
          id: tx.id,
          name: tx.description || 'Cash Adjustment',
          type: 'Cash Reduce',
          paymentType: '',
          total: tx.amount,
          moneyIn: null,
          moneyOut: tx.amount,
          date: tx.date,
          firmId: tx.firmId,
        });
      } else if (tx.type === 'bank_adjust_add') {
        rows.push({
          id: tx.id,
          name: `${bankNameById(tx.toAccountId)} — ${tx.description || 'Bank Adjustment'}`,
          type: 'Bank Increase',
          paymentType: 'Bank',
          total: tx.amount,
          moneyIn: tx.amount,
          moneyOut: null,
          date: tx.date,
          firmId: tx.firmId,
        });
      } else if (tx.type === 'bank_adjust_reduce') {
        rows.push({
          id: tx.id,
          name: `${bankNameById(tx.fromAccountId)} — ${tx.description || 'Bank Adjustment'}`,
          type: 'Bank Reduce',
          paymentType: 'Bank',
          total: tx.amount,
          moneyIn: null,
          moneyOut: tx.amount,
          date: tx.date,
          firmId: tx.firmId,
        });
      }
    }

    // 2. Expenses, Purchases & Payment-Out
    for (const p of erpState.purchases || []) {
      if (daybookFirmFilter !== 'ALL' && p.firmId !== daybookFirmFilter) continue;
      if (daybookDate && p.date !== daybookDate) continue;

      rows.push({
        id: p.id,
        name: p.partyName || p.category,
        type: p.type === 'expense' ? 'Expense' : 'Purchase',
        paymentType: p.paymentMode || 'Cash',
        total: p.totalAmount,
        moneyIn: null,
        moneyOut: p.paidAmount > 0 ? p.paidAmount : p.totalAmount,
        date: p.date,
        firmId: p.firmId,
      });
    }

    for (const se of erpState.saleEntries || []) {
      if (se.kind !== 'payment_out') continue;
      if (daybookFirmFilter !== 'ALL' && se.firmId !== daybookFirmFilter) continue;
      if (daybookDate && se.date !== daybookDate) continue;

      rows.push({
        id: se.id,
        name: `${se.partyName}${se.notes ? ` (${se.notes})` : ''}`,
        type: 'Payment-Out',
        paymentType: se.paymentMode || 'Cash',
        total: se.amount,
        moneyIn: null,
        moneyOut: se.amount,
        date: se.date,
        firmId: se.firmId,
      });
    }

    const q = daybookSearch.trim().toLowerCase();
    return rows.filter((r) => {
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        r.paymentType.toLowerCase().includes(q)
      );
    });
  }, [erpState.cashBankTxs, erpState.purchases, erpState.bankAccounts, daybookDate, daybookFirmFilter, daybookSearch]);

  // Shared Date Matcher for Financial Reports (Bank, Cash, Expenses, P&L)
  const matchesReportDate = (dateStr?: string): boolean => {
    if (reportPeriod === 'all') return true;
    const d = (dateStr || '').slice(0, 10);
    if (!d) return false;
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const ym = `${yyyy}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (reportPeriod === 'this_month') return d.startsWith(ym);
    if (reportPeriod === 'this_year') return d.startsWith(yyyy);
    if (reportPeriod === 'custom') {
      if (reportFrom && d < reportFrom) return false;
      if (reportTo && d > reportTo) return false;
      return true;
    }
    return true;
  };

  // 1. Bank Report Data
  const bankReportData = useMemo(() => {
    const defaultBank = firmBanks.find((b) => b.isDefault) || firmBanks[0] || null;
    const bankNameById = (id?: string) =>
      firmBanks.find((b) => b.id === id)?.name || 'Bank Account';
    const selectedBanks =
      reportBankId === 'ALL' ? firmBanks : firmBanks.filter((b) => b.id === reportBankId);
    const openingBalance = selectedBanks.reduce((s, b) => s + (Number(b.openingBalance) || 0), 0);

    const rows: Array<{
      id: string;
      date: string;
      bankId: string;
      bankName: string;
      type: string;
      particulars: string;
      credit: number;
      debit: number;
    }> = [];

    if (defaultBank) {
      for (const o of firmSaleOrders) {
        const adv = Number(o.advancePaid) || 0;
        if (adv > 0 && o.paymentType !== 'Cash') {
          rows.push({
            id: `br-so-${o.id}`,
            date: o.orderDate || o.createdAt.slice(0, 10),
            bankId: defaultBank.id,
            bankName: defaultBank.name,
            type: 'Sale Advance',
            particulars: `${o.client || 'Walk-in Client'} (${o.orderNo}) • ${o.paymentType || 'Bank'}`,
            credit: adv,
            debit: 0,
          });
        }
      }
      for (const se of firmSaleEntries) {
        if (se.kind === 'payment_in' && se.paymentMode !== 'Cash') {
          rows.push({
            id: `br-pi-${se.id}`,
            date: se.date,
            bankId: defaultBank.id,
            bankName: defaultBank.name,
            type: 'Payment-In',
            particulars: `${se.partyName}${se.refNo ? ` (${se.refNo})` : ''} • ${se.paymentMode}`,
            credit: Number(se.amount) || 0,
            debit: 0,
          });
        } else if (se.kind === 'payment_out' && se.paymentMode !== 'Cash') {
          rows.push({
            id: `br-po-${se.id}`,
            date: se.date,
            bankId: defaultBank.id,
            bankName: defaultBank.name,
            type: 'Payment-Out',
            particulars: `${se.partyName}${se.refNo ? ` (${se.refNo})` : ''} • ${se.paymentMode}`,
            credit: 0,
            debit: Number(se.amount) || 0,
          });
        }
      }
      for (const p of firmPurchases) {
        const paid = Number(p.paidAmount) || 0;
        if (paid > 0 && p.paymentMode !== 'Cash') {
          rows.push({
            id: `br-pur-${p.id}`,
            date: p.date,
            bankId: defaultBank.id,
            bankName: defaultBank.name,
            type: p.type === 'expense' ? 'Expense' : 'Purchase',
            particulars: `${p.partyName || p.category}${p.billNo ? ` (${p.billNo})` : ''} • ${p.paymentMode}`,
            credit: 0,
            debit: paid,
          });
        }
      }
    }

    const firmTxs = (erpState.cashBankTxs || []).filter((t) => t.firmId === erpState.activeFirmId);
    for (const tx of firmTxs) {
      if (tx.type === 'cash_to_bank' && tx.toAccountId) {
        rows.push({
          id: `br-tx-${tx.id}`,
          date: tx.date,
          bankId: tx.toAccountId,
          bankName: bankNameById(tx.toAccountId),
          type: 'Cash Deposit',
          particulars: tx.description || 'Cash deposited to Bank',
          credit: tx.amount,
          debit: 0,
        });
      } else if (tx.type === 'bank_to_cash' && tx.fromAccountId) {
        rows.push({
          id: `br-tx-${tx.id}`,
          date: tx.date,
          bankId: tx.fromAccountId,
          bankName: bankNameById(tx.fromAccountId),
          type: 'Cash Withdraw',
          particulars: tx.description || 'Cash withdrawn from Bank',
          credit: 0,
          debit: tx.amount,
        });
      } else if (tx.type === 'bank_to_bank') {
        if (tx.fromAccountId) {
          rows.push({
            id: `br-tx-out-${tx.id}`,
            date: tx.date,
            bankId: tx.fromAccountId,
            bankName: bankNameById(tx.fromAccountId),
            type: 'Bank Transfer Out',
            particulars: `To ${bankNameById(tx.toAccountId)}${tx.description ? ` — ${tx.description}` : ''}`,
            credit: 0,
            debit: tx.amount,
          });
        }
        if (tx.toAccountId) {
          rows.push({
            id: `br-tx-in-${tx.id}`,
            date: tx.date,
            bankId: tx.toAccountId,
            bankName: bankNameById(tx.toAccountId),
            type: 'Bank Transfer In',
            particulars: `From ${bankNameById(tx.fromAccountId)}${tx.description ? ` — ${tx.description}` : ''}`,
            credit: tx.amount,
            debit: 0,
          });
        }
      } else if (tx.type === 'bank_adjust_add' && tx.toAccountId) {
        rows.push({
          id: `br-tx-${tx.id}`,
          date: tx.date,
          bankId: tx.toAccountId,
          bankName: bankNameById(tx.toAccountId),
          type: 'Bank Adjustment (+)',
          particulars: tx.description || 'Bank Balance Increase',
          credit: tx.amount,
          debit: 0,
        });
      } else if (tx.type === 'bank_adjust_reduce' && tx.fromAccountId) {
        rows.push({
          id: `br-tx-${tx.id}`,
          date: tx.date,
          bankId: tx.fromAccountId,
          bankName: bankNameById(tx.fromAccountId),
          type: 'Bank Adjustment (-)',
          particulars: tx.description || 'Bank Balance Reduce',
          credit: 0,
          debit: tx.amount,
        });
      }
    }

    const filtered = rows
      .filter((r) => (reportBankId === 'ALL' || r.bankId === reportBankId) && matchesReportDate(r.date))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const totalCredits = filtered.reduce((s, r) => s + r.credit, 0);
    const totalDebits = filtered.reduce((s, r) => s + r.debit, 0);
    const closingBalance = openingBalance + totalCredits - totalDebits;

    return { openingBalance, totalCredits, totalDebits, closingBalance, rows: filtered };
  }, [firmBanks, firmSaleOrders, firmSaleEntries, firmPurchases, erpState.cashBankTxs, erpState.activeFirmId, reportBankId, reportPeriod, reportFrom, reportTo]);

  // 2. Cash Report Data
  const cashReportData = useMemo(() => {
    const openingCash = Number(activeSettings.accounting.cashOpeningBalance) || 0;
    const bankNameById = (id?: string) =>
      firmBanks.find((b) => b.id === id)?.name || 'Bank';

    const rows: Array<{
      id: string;
      date: string;
      type: string;
      particulars: string;
      cashIn: number;
      cashOut: number;
    }> = [];

    for (const o of firmSaleOrders) {
      const cashAmt = (Number(o.advancePaid) || 0) > 0 ? Number(o.advancePaid) : Number(o.grandTotal) || 0;
      if (cashAmt > 0) {
        rows.push({
          id: `cr-so-${o.id}`,
          date: o.orderDate || o.createdAt.slice(0, 10),
          type: 'Sale Order',
          particulars: `${o.client || 'Walk-in Client'} (${o.orderNo})`,
          cashIn: cashAmt,
          cashOut: 0,
        });
      }
    }

    for (const se of firmSaleEntries) {
      if (se.kind === 'payment_in' && se.paymentMode === 'Cash') {
        rows.push({
          id: `cr-pi-${se.id}`,
          date: se.date,
          type: 'Payment-In',
          particulars: `${se.partyName}${se.refNo ? ` (${se.refNo})` : ''}`,
          cashIn: Number(se.amount) || 0,
          cashOut: 0,
        });
      } else if (se.kind === 'payment_out' && se.paymentMode === 'Cash') {
        rows.push({
          id: `cr-po-${se.id}`,
          date: se.date,
          type: 'Payment-Out',
          particulars: `${se.partyName}${se.refNo ? ` (${se.refNo})` : ''}`,
          cashIn: 0,
          cashOut: Number(se.amount) || 0,
        });
      }
    }

    for (const p of firmPurchases) {
      const paidAmt =
        p.sourceOrderId || p.paymentStatus === 'Pending'
          ? Number(p.paidAmount) || 0
          : (Number(p.paidAmount) || 0) > 0
          ? Number(p.paidAmount)
          : Number(p.totalAmount) || 0;
      if (paidAmt > 0 && p.paymentMode === 'Cash') {
        rows.push({
          id: `cr-pur-${p.id}`,
          date: p.date,
          type: p.type === 'expense' ? 'Expense' : 'Purchase',
          particulars: `${p.partyName || p.category}${p.billNo ? ` (${p.billNo})` : ''}`,
          cashIn: 0,
          cashOut: paidAmt,
        });
      }
    }

    const firmTxs = (erpState.cashBankTxs || []).filter((t) => t.firmId === erpState.activeFirmId);
    for (const tx of firmTxs) {
      if (tx.type === 'add_cash') {
        rows.push({
          id: `cr-tx-${tx.id}`,
          date: tx.date,
          type: 'Cash Increase',
          particulars: tx.description || 'Manual Cash Added',
          cashIn: tx.amount,
          cashOut: 0,
        });
      } else if (tx.type === 'reduce_cash') {
        rows.push({
          id: `cr-tx-${tx.id}`,
          date: tx.date,
          type: 'Cash Reduce',
          particulars: tx.description || 'Manual Cash Reduced',
          cashIn: 0,
          cashOut: tx.amount,
        });
      } else if (tx.type === 'bank_to_cash') {
        rows.push({
          id: `cr-tx-${tx.id}`,
          date: tx.date,
          type: 'Cash Withdraw',
          particulars: `From ${bankNameById(tx.fromAccountId)}${tx.description ? ` — ${tx.description}` : ''}`,
          cashIn: tx.amount,
          cashOut: 0,
        });
      } else if (tx.type === 'cash_to_bank') {
        rows.push({
          id: `cr-tx-${tx.id}`,
          date: tx.date,
          type: 'Cash Deposit',
          particulars: `To ${bankNameById(tx.toAccountId)}${tx.description ? ` — ${tx.description}` : ''}`,
          cashIn: 0,
          cashOut: tx.amount,
        });
      }
    }

    const filtered = rows
      .filter((r) => matchesReportDate(r.date))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const totalIn = filtered.reduce((s, r) => s + r.cashIn, 0);
    const totalOut = filtered.reduce((s, r) => s + r.cashOut, 0);
    const closingCash = openingCash + totalIn - totalOut;

    return { openingCash, totalIn, totalOut, closingCash, rows: filtered };
  }, [activeSettings.accounting.cashOpeningBalance, firmBanks, firmSaleOrders, firmSaleEntries, firmPurchases, erpState.cashBankTxs, erpState.activeFirmId, reportPeriod, reportFrom, reportTo]);

  // 3. Expenses Report Data (includes SALES STAFF REWARD claims)
  const expensesReportData = useMemo(() => {
    const allExpenses = firmPurchases.filter((p) => p.type === 'expense');
    const categories = Array.from(
      new Set(allExpenses.map((e) => e.category || 'Uncategorized'))
    ).sort();

    const dateFiltered = allExpenses.filter((e) => matchesReportDate(e.date));

    const catMap = new Map<string, { category: string; count: number; total: number; paid: number; pending: number }>();
    for (const e of dateFiltered) {
      const cat = e.category || 'Uncategorized';
      const cur = catMap.get(cat) || { category: cat, count: 0, total: 0, paid: 0, pending: 0 };
      const tot = Number(e.totalAmount) || 0;
      const paid = Number(e.paidAmount) || 0;
      cur.count += 1;
      cur.total += tot;
      cur.paid += paid;
      cur.pending += Math.max(0, tot - paid);
      catMap.set(cat, cur);
    }
    const categoryTotals = Array.from(catMap.values()).sort((a, b) => b.total - a.total);

    const rows = (
      reportExpenseCat === 'ALL'
        ? dateFiltered
        : dateFiltered.filter((e) => (e.category || 'Uncategorized') === reportExpenseCat)
    ).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const totalAmount = rows.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0);
    const paidAmount = rows.reduce((s, r) => s + (Number(r.paidAmount) || 0), 0);
    const pendingAmount = Math.max(0, totalAmount - paidAmount);

    return { categories, categoryTotals, rows, totalAmount, paidAmount, pendingAmount };
  }, [firmPurchases, reportExpenseCat, reportPeriod, reportFrom, reportTo]);

  // 4. Profit & Loss (P&L) Report Data
  const pnlReportData = useMemo(() => {
    const orders = firmSaleOrders.filter((o) =>
      matchesReportDate(o.orderDate || o.createdAt.slice(0, 10))
    );
    const grossSales = orders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);

    const saleReturns = firmSaleEntries
      .filter((e) => e.kind === 'sale_return' && matchesReportDate(e.date))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const netRevenue = grossSales - saleReturns;

    const directPurchases = firmPurchases.filter(
      (p) => p.type === 'purchase' && matchesReportDate(p.date)
    );
    const autoOrderPurchases = directPurchases.filter((p) => Boolean(p.sourceOrderId));
    const manualPurchases = directPurchases.filter((p) => !p.sourceOrderId);
    const autoOrderPurchasesTotal = autoOrderPurchases.reduce(
      (s, p) => s + (Number(p.totalAmount) || 0),
      0
    );
    const manualPurchasesTotal = manualPurchases.reduce(
      (s, p) => s + (Number(p.totalAmount) || 0),
      0
    );
    const purchaseReturnsTotal = firmPurchases
      .filter((p) => p.type === 'purchase_return' && matchesReportDate(p.date))
      .reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
    const totalPurchases = autoOrderPurchasesTotal + manualPurchasesTotal - purchaseReturnsTotal;
    const grossProfit = netRevenue - totalPurchases;

    const opExpenses = firmPurchases.filter(
      (p) => p.type === 'expense' && matchesReportDate(p.date)
    );
    const expCatMap = new Map<string, { category: string; amount: number; count: number }>();
    for (const e of opExpenses) {
      const cat = e.category || 'Uncategorized';
      const cur = expCatMap.get(cat) || { category: cat, amount: 0, count: 0 };
      cur.amount += Number(e.totalAmount) || 0;
      cur.count += 1;
      expCatMap.set(cat, cur);
    }
    const expenseByCategory = Array.from(expCatMap.values()).sort((a, b) => b.amount - a.amount);
    const totalExpenses = opExpenses.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);

    const otherPaymentOut = firmSaleEntries
      .filter((e) => e.kind === 'payment_out' && matchesReportDate(e.date))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);

    const totalOperatingOutflow = totalExpenses + otherPaymentOut;
    const netProfit = grossProfit - totalOperatingOutflow;
    const netMarginPct = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;

    return {
      orderCount: orders.length,
      grossSales,
      saleReturns,
      netRevenue,
      purchaseCount: directPurchases.length,
      autoOrderPurchasesCount: autoOrderPurchases.length,
      autoOrderPurchasesTotal,
      manualPurchasesCount: manualPurchases.length,
      manualPurchasesTotal,
      totalPurchases,
      grossProfit,
      expenseByCategory,
      totalExpenses,
      otherPaymentOut,
      totalOperatingOutflow,
      netProfit,
      netMarginPct,
    };
  }, [firmSaleOrders, firmSaleEntries, firmPurchases, reportPeriod, reportFrom, reportTo]);

  // Interactive Sales Chart Buckets (Daily / Weekly / Monthly / Yearly + Date Range)
  const chartData = useMemo(() => {
    const records = [
      ...firmSaleOrders.map((o) => ({
        date: o.orderDate || o.createdAt.slice(0, 10),
        sales: Number(o.grandTotal) || 0,
        quotes: 0,
      })),
      ...firmEstimations.map((e) => ({
        date: e.date || e.createdAt.slice(0, 10),
        sales: 0,
        quotes: Number(e.grandTotal) || 0,
      })),
    ].filter((r) => (!dateFrom || r.date >= dateFrom) && (!dateTo || r.date <= dateTo));

    const bucketMap = new Map<string, { label: string; sales: number; quotes: number }>();

    const getBucketKey = (dateStr: string): { key: string; label: string } => {
      const d = new Date(dateStr || Date.now());
      if (Number.isNaN(d.getTime())) return { key: 'unknown', label: 'N/A' };

      if (chartPeriod === 'daily') {
        const key = d.toISOString().slice(0, 10);
        return {
          key,
          label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        };
      }
      if (chartPeriod === 'weekly') {
        const start = new Date(d);
        start.setDate(d.getDate() - d.getDay());
        const key = start.toISOString().slice(0, 10);
        return {
          key,
          label: `Wk ${start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`,
        };
      }
      if (chartPeriod === 'yearly') {
        const key = String(d.getFullYear());
        return { key, label: key };
      }
      // monthly
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return {
        key,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      };
    };

    // Pre-seed last 6 months when monthly so chart always looks clean & balanced
    if (chartPeriod === 'monthly') {
      const end = new Date(dateTo || Date.now());
      for (let i = 5; i >= 0; i--) {
        const dt = new Date(end.getFullYear(), end.getMonth() - i, 1);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        bucketMap.set(key, {
          label: dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
          sales: 0,
          quotes: 0,
        });
      }
    }

    for (const r of records) {
      const { key, label } = getBucketKey(r.date);
      const cur = bucketMap.get(key) || { label, sales: 0, quotes: 0 };
      cur.sales += r.sales;
      cur.quotes += r.quotes;
      bucketMap.set(key, cur);
    }

    const sorted = Array.from(bucketMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => ({
        ...val,
        total: val.sales + val.quotes,
      }));

    const maxVal = Math.max(1000, ...sorted.map((s) => Math.max(s.sales, s.quotes, s.total)));
    return { buckets: sorted, maxVal };
  }, [firmSaleOrders, firmEstimations, chartPeriod, dateFrom, dateTo]);

  // Global Search Results
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      kind: 'Estimation' | 'Sale Order' | 'Party' | 'Product';
      title: string;
      subtitle: string;
      onClick: () => void;
    }> = [];

    for (const e of firmEstimations) {
      if (
        e.estNo.toLowerCase().includes(q) ||
        e.client.toLowerCase().includes(q) ||
        (e.phone || '').toLowerCase().includes(q)
      ) {
        results.push({
          id: `sr-est-${e.id}`,
          kind: 'Estimation',
          title: `${e.estNo} — ${e.client || 'Walk-in Client'}`,
          subtitle: `₹${fmtINR(e.grandTotal)} • ${e.date}`,
          onClick: () => {
            setGlobalSearch('');
            onOpenEstimationRecord(e);
          },
        });
      }
    }

    for (const o of firmSaleOrders) {
      if (o.orderNo.toLowerCase().includes(q) || o.client.toLowerCase().includes(q)) {
        results.push({
          id: `sr-so-${o.id}`,
          kind: 'Sale Order',
          title: `${o.orderNo} — ${o.client}`,
          subtitle: `₹${fmtINR(o.grandTotal)} • Balance ₹${fmtINR(o.balanceDue)}`,
          onClick: () => {
            setGlobalSearch('');
            onOpenSaleOrderRecord(o);
          },
        });
      }
    }

    for (const p of mergedParties) {
      if (p.name.toLowerCase().includes(q) || p.phone.toLowerCase().includes(q)) {
        results.push({
          id: `sr-party-${p.name}`,
          kind: 'Party',
          title: p.name,
          subtitle: `${p.type === 'customer' ? 'Customer' : 'Supplier'} • ${p.phone || 'No phone'}`,
          onClick: () => {
            setGlobalSearch('');
            setSelectedPartyName(p.name);
            setActiveReport('party_statement');
            setSection('reports');
          },
        });
      }
    }

    for (const prod of savedCustomProducts) {
      if (prod.productName.toLowerCase().includes(q)) {
        results.push({
          id: `sr-prod-${prod.id}`,
          kind: 'Product',
          title: prod.productName,
          subtitle: `${prod.width}×${prod.height} cm • ₹${fmtINR(prod.savedFinalPrice)}`,
          onClick: () => {
            setGlobalSearch('');
            onNavigateAppMode('saved');
          },
        });
      }
    }

    return results.slice(0, 8);
  }, [globalSearch, firmEstimations, firmSaleOrders, mergedParties, savedCustomProducts, onOpenEstimationRecord, onOpenSaleOrderRecord, onNavigateAppMode]);

  // Actions
  const handleSwitchFirm = (firmId: string) => {
    const firm = erpState.firms.find((f) => f.id === firmId);
    if (!firm) return;
    let next: ErpState = { ...erpState, activeFirmId: firmId };
    next = appendAuditLog(next, 'Multi Firm', 'Switched Firm', `Active firm changed to ${firm.name}`);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Switched active firm to ${firm.name}`);
  };

  const handleSwitchUser = (userId: string) => {
    const user = erpState.users.find((u) => u.id === userId);
    if (!user) return;
    if (user.id === activeUser.id) {
      setShowUserMenu(false);
      return;
    }
    if (erpState.loginConfig?.requirePinOnSwitch && (user.pin || '').trim()) {
      setShowUserMenu(false);
      setSwitchAuthUserId(user.id);
      return;
    }
    let next: ErpState = {
      ...erpState,
      activeUserId: userId,
      loginHistory: [
        {
          id: `login-${Date.now()}`,
          userId: user.id,
          userName: user.name,
          role: user.role,
          timestamp: new Date().toISOString(),
          device: navigator.platform || 'Desktop',
          status: 'Switched' as const,
        },
        ...erpState.loginHistory,
      ].slice(0, 50),
    };
    next = appendAuditLog(next, 'Security', 'User Switched', `Switched session to ${user.name} (${user.role})`);
    saveErpState(next);
    onChangeErpState(next);
    setShowUserMenu(false);
    showToast(`Active user: ${user.name} (${user.role})`);
  };

  const handleSaveSaleEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showSaleEntryModal) return;
    const amt = Math.max(0, Number(saleEntryForm.amount) || 0);
    if (amt <= 0) {
      showToast('Enter a valid amount greater than 0.');
      return;
    }
    const prefixMap = {
      proforma_invoice: 'PI-',
      payment_in: 'RCPT-',
      payment_out: 'PAY-',
      sale_return: 'CN-',
    };
    const labelMap = {
      proforma_invoice: 'Proforma Invoice',
      payment_in: 'Payment-In',
      payment_out: 'Payment-Out',
      sale_return: 'Sale Return / Credit Note',
    };
    const sameKindCount = firmSaleEntries.filter((x) => x.kind === showSaleEntryModal).length;
    const linkedReturnOrder =
      showSaleEntryModal === 'sale_return' && returnOrderId
        ? firmSaleOrders.find((o) => o.id === returnOrderId)
        : undefined;
    const returnSummary = linkedReturnOrder ? getOrderReturnSummary(linkedReturnOrder) : null;
    if (linkedReturnOrder && returnSummary?.isFullyReturned) {
      showToast(`All products in ${linkedReturnOrder.orderNo} are already returned and cannot be returned again.`);
      return;
    }
    const returnedItems = linkedReturnOrder
      ? (linkedReturnOrder.items || [])
          .map((it, idx) => {
            const maxAllowed = returnSummary ? (returnSummary.remainingByIdx[idx] ?? 0) : (Number(it.qty) || 0);
            const retQty = Math.min(maxAllowed, Math.max(0, Number(returnQtyMap[idx]) || 0));
            const unitPrice = getOrderItemUnitPrice(it);
            return {
              itemName: it.name || 'Item',
              soldQty: Number(it.qty) || 0,
              returnQty: retQty,
              unitPrice,
              returnAmount: Number((retQty * unitPrice).toFixed(2)),
            };
          })
          .filter((x) => x.returnQty > 0)
      : undefined;
    if (linkedReturnOrder && (linkedReturnOrder.items || []).length > 0 && (!returnedItems || returnedItems.length === 0)) {
      showToast('No remaining returnable quantity selected for this order.');
      return;
    }

    const entry: ErpSaleSubEntry = {
      id: `sale-entry-${Date.now()}`,
      firmId: erpState.activeFirmId,
      owner_id: activeUser.id,
      owner_name: activeUser.name,
      kind: showSaleEntryModal,
      refNo:
        saleEntryForm.refNo.trim() ||
        `${prefixMap[showSaleEntryModal]}${String(sameKindCount + 1).padStart(3, '0')}`,
      partyName: saleEntryForm.partyName.trim() || 'Walk-in Client',
      phone: saleEntryForm.phone.trim(),
      date: saleEntryForm.date,
      amount: amt,
      paymentMode: saleEntryForm.paymentMode,
      sourceOrderId: linkedReturnOrder?.id,
      sourceOrderNo: linkedReturnOrder?.orderNo,
      returnedItems: returnedItems && returnedItems.length > 0 ? returnedItems : undefined,
      returnVerificationStatus:
        showSaleEntryModal === 'sale_return'
          ? activeUser.role === 'Admin'
            ? 'verified'
            : 'pending'
          : undefined,
      returnVerifiedBy:
        showSaleEntryModal === 'sale_return' && activeUser.role === 'Admin'
          ? activeUser.name
          : undefined,
      returnVerifiedAt:
        showSaleEntryModal === 'sale_return' && activeUser.role === 'Admin'
          ? new Date().toISOString()
          : undefined,
      notes: saleEntryForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    if (linkedReturnOrder && activeUser.role === 'Admin') {
      const nextBal = Math.max(0, Number(((Number(linkedReturnOrder.balanceDue) || 0) - amt).toFixed(2)));
      saveSaleOrderToDb({
        ...linkedReturnOrder,
        balanceDue: nextBal,
      });
    }

    const autoPurchaseReturn =
      showSaleEntryModal === 'sale_return' && activeUser.role === 'Admin'
        ? createAutoPurchaseReturnFromSaleReturn(erpState, entry, linkedReturnOrder)
        : null;

    let next: ErpState = {
      ...erpState,
      purchases: autoPurchaseReturn
        ? [autoPurchaseReturn, ...(erpState.purchases || [])]
        : erpState.purchases,
      saleEntries: [entry, ...(erpState.saleEntries || [])],
    };
    next = appendAuditLog(
      next,
      'Sale',
      `Added ${labelMap[showSaleEntryModal]}`,
      `${entry.refNo} — ${entry.partyName} (₹${fmtINR(entry.amount)})`
    );
    saveErpState(next);
    onChangeErpState(next);
    setSaleSubTab(showSaleEntryModal);
    setSection('sale');
    setShowSaleEntryModal(null);
    setReturnOrderId('');
    setReturnQtyMap({});
    setReturnOrderSearch('');
    setSaleEntryForm({
      partyName: '',
      phone: '',
      refNo: '',
      date: new Date().toISOString().slice(0, 10),
      amount: '',
      paymentMode: 'Cash',
      notes: '',
    });
    showToast(`Saved ${labelMap[entry.kind]} ${entry.refNo} (₹${fmtINR(entry.amount)})`);
  };

  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(purchaseForm.totalAmount) || 0);
    const paid =
      purchaseForm.paidAmount.trim() === ''
        ? total
        : Math.min(total, Math.max(0, Number(purchaseForm.paidAmount) || 0));
    if (total <= 0) {
      showToast('Enter a valid amount greater than 0.');
      return;
    }
    const bal = Number((total - paid).toFixed(2));
    const entry: ErpPurchaseExpense = {
      id: `pur-${Date.now()}`,
      firmId: erpState.activeFirmId,
      type: purchaseForm.type,
      partyName: purchaseForm.partyName.trim() || purchaseForm.category,
      phone: purchaseForm.phone.trim(),
      category: purchaseForm.category,
      billNo:
        purchaseForm.billNo.trim() ||
        `${purchaseForm.type === 'purchase_return' ? 'PR-' : activeSettings.transaction.purchasePrefix}${String(firmPurchases.length + 1).padStart(3, '0')}`,
      date: purchaseForm.date,
      totalAmount: total,
      paidAmount: paid,
      balanceDue: bal,
      paymentMode: purchaseForm.paymentMode,
      paymentStatus: bal <= 0 ? 'Paid' : 'Pending',
      notes: purchaseForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    let next: ErpState = {
      ...erpState,
      purchases: [entry, ...erpState.purchases],
    };
    next = appendAuditLog(
      next,
      'Purchase & Expense',
      `Added ${entry.type === 'purchase' ? 'Purchase' : entry.type === 'purchase_return' ? 'Purchase Return' : 'Expense'}`,
      `${entry.billNo} — ${entry.partyName} (₹${fmtINR(entry.totalAmount)})`
    );
    saveErpState(next);
    onChangeErpState(next);
    setShowPurchaseModal(false);
    setPurchaseForm({
      type: 'purchase',
      partyName: '',
      phone: '',
      category: 'Raw Material (Tata GI Sheets)',
      billNo: '',
      date: new Date().toISOString().slice(0, 10),
      totalAmount: '',
      paidAmount: '',
      paymentMode: 'Cash',
      notes: '',
    });
    showToast(`Saved ${entry.type} ${entry.billNo} (₹${fmtINR(entry.totalAmount)})`);
  };

  const handleMarkPurchasePaid = (id: string) => {
    const target = erpState.purchases.find((p) => p.id === id);
    if (!target) return;
    let next: ErpState = {
      ...erpState,
      purchases: erpState.purchases.map((p) =>
        p.id === id ? { ...p, paidAmount: p.totalAmount, balanceDue: 0 } : p
      ),
    };
    next = appendAuditLog(next, 'Purchase & Expense', 'Marked Paid', `${target.billNo} — ₹${fmtINR(target.totalAmount)}`);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Marked ${target.billNo} as fully paid!`);
  };

  const handleDeletePurchase = (id: string) => {
    if (!activeUser.permissions.canDeleteRecords) {
      showToast(`Permission denied: ${activeUser.role} role cannot delete records.`);
      return;
    }
    const target = erpState.purchases.find((p) => p.id === id);
    const nextIgnored =
      target?.type === 'purchase' && target?.sourceOrderId
        ? Array.from(new Set([...(erpState.ignoredOrderPurchaseIds || []), target.sourceOrderId]))
        : erpState.ignoredOrderPurchaseIds || [];
    let next: ErpState = {
      ...erpState,
      purchases: erpState.purchases.filter((p) => p.id !== id),
      ignoredOrderPurchaseIds: nextIgnored,
    };
    next = appendAuditLog(next, 'Purchase & Expense', 'Deleted', `${target?.billNo || id}`);
    saveErpState(next);
    onChangeErpState(next);
    showToast('Entry removed.');
  };

  const handleDeleteSaleEntry = (entry: ErpSaleSubEntry) => {
    if (!activeUser.permissions.canDeleteRecords) {
      showToast(`Permission denied: ${activeUser.role} role cannot delete records.`);
      return;
    }
    if (entry.kind === 'sale_return' && entry.returnVerificationStatus !== 'pending' && entry.returnVerificationStatus !== 'rejected') {
      const linkedOrd = allFirmSaleOrders.find(
        (o) => (entry.sourceOrderId && o.id === entry.sourceOrderId) || (entry.sourceOrderNo && o.orderNo === entry.sourceOrderNo)
      );
      if (linkedOrd) {
        const maxBal = Math.max(0, Number(linkedOrd.grandTotal) - (Number(linkedOrd.advancePaid) || 0));
        const restoredBal = Math.min(maxBal, Number(((Number(linkedOrd.balanceDue) || 0) + (Number(entry.amount) || 0)).toFixed(2)));
        saveSaleOrderToDb({ ...linkedOrd, balanceDue: restoredBal });
      }
    }
    const nextPurchases = (erpState.purchases || []).filter((p) => {
      if (p.type !== 'purchase_return') return true;
      if (p.sourceReturnId === entry.id || p.id === `pr-${entry.id}`) return false;
      if (!p.sourceReturnId) {
        if (entry.sourceOrderId && p.sourceOrderId === entry.sourceOrderId) return false;
        if (entry.sourceOrderNo && p.sourceOrderNo === entry.sourceOrderNo) return false;
        if (
          p.billNo === `PR-${entry.refNo}` ||
          (entry.sourceOrderNo && p.billNo === `PR-${entry.sourceOrderNo}`)
        ) {
          return false;
        }
      }
      return true;
    });
    let next: ErpState = {
      ...erpState,
      saleEntries: (erpState.saleEntries || []).filter((s) => s.id !== entry.id),
      purchases: nextPurchases,
    };
    next = appendAuditLog(
      next,
      'Sale',
      `Deleted ${entry.kind === 'sale_return' ? 'Sale Return' : entry.kind}`,
      `${entry.refNo} — ${entry.partyName} (₹${fmtINR(entry.amount)})`
    );
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Deleted ${entry.refNo}${entry.kind === 'sale_return' ? ' & linked Purchase Return' : ''}.`);
  };

  const handleSaveParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyForm.name.trim()) {
      showToast('Enter party name.');
      return;
    }
    if (editingPartyId) {
      let next: ErpState = {
        ...erpState,
        parties: erpState.parties.map((p) =>
          p.id === editingPartyId
            ? {
                ...p,
                name: partyForm.name.trim(),
                type: partyForm.type,
                phone: partyForm.phone.trim(),
                email: partyForm.email.trim(),
                address: partyForm.address.trim(),
                gstin: partyForm.gstin.trim().toUpperCase(),
                openingBalance: Number(partyForm.openingBalance) || 0,
                creditLimit: Number(partyForm.creditLimit) || 0,
              }
            : p
        ),
      };
      next = appendAuditLog(
        next,
        'Parties',
        'Updated Party',
        `${partyForm.name.trim()} (${partyForm.type})`
      );
      saveErpState(next);
      onChangeErpState(next);
      setShowPartyModal(false);
      setEditingPartyId(null);
      setPartyForm({
        name: '',
        type: 'customer',
        phone: '',
        email: '',
        address: '',
        gstin: '',
        openingBalance: '0',
        creditLimit: '250000',
      });
      showToast(`Updated ${partyForm.type}: ${partyForm.name.trim()}`);
      return;
    }
    const newParty: ErpParty = {
      id: `party-${Date.now()}`,
      firmId: erpState.activeFirmId,
      owner_id: activeUser.id,
      owner_name: activeUser.name,
      name: partyForm.name.trim(),
      type: partyForm.type,
      phone: partyForm.phone.trim(),
      email: partyForm.email.trim(),
      address: partyForm.address.trim(),
      gstin: partyForm.gstin.trim().toUpperCase(),
      openingBalance: Number(partyForm.openingBalance) || 0,
      creditLimit: Number(partyForm.creditLimit) || 0,
      createdAt: new Date().toISOString(),
    };
    let next: ErpState = { ...erpState, parties: [newParty, ...erpState.parties] };
    next = appendAuditLog(next, 'Parties', 'Added Party', `${newParty.name} (${newParty.type})`);
    saveErpState(next);
    onChangeErpState(next);
    setShowPartyModal(false);
    setEditingPartyId(null);
    setPartyForm({
      name: '',
      type: 'customer',
      phone: '',
      email: '',
      address: '',
      gstin: '',
      openingBalance: '0',
      creditLimit: '250000',
    });
    showToast(`Added ${newParty.type}: ${newParty.name}`);
  };

  const handleDeleteParty = (partyId: string | undefined, partyName: string) => {
    if (!partyId) {
      showToast(`"${partyName}" is auto-synced from Quotes/Orders and cannot be deleted directly.`);
      return;
    }
    if (!window.confirm(`Delete party "${partyName}"?`)) return;
    let next: ErpState = {
      ...erpState,
      parties: erpState.parties.filter((p) => p.id !== partyId),
    };
    next = appendAuditLog(next, 'Parties', 'Deleted Party', partyName);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Deleted party: ${partyName}`);
  };

  const handleManualBackup = () => {
    if (!activeUser.permissions.canExportBackup) {
      showToast(`Permission denied: ${activeUser.role} role cannot export backups.`);
      return;
    }
    const { nextState } = createBackupSnapshot(erpState, 'Manual Full Backup', {
      estimations: firmEstimations.length,
      saleOrders: firmSaleOrders.length,
      customProducts: savedCustomProducts.length,
    });
    onChangeErpState(nextState);
    setBackupSnapshots(loadBackupSnapshots());
    downloadJsonBackupFile(nextState, {
      savedEstimations,
      savedSaleOrders,
      savedCustomProducts,
    });
    showToast('Backup snapshot saved & JSON file downloaded!');
  };

  const handleRestoreSnapshot = (snapshotId: string) => {
    if (!activeUser.permissions.canExportBackup) {
      showToast(`Permission denied: ${activeUser.role} role cannot restore backups.`);
      return;
    }
    const snap = backupSnapshots.find((b) => b.id === snapshotId);
    if (!snap) return;
    let restored = appendAuditLog(
      snap.erpState,
      'Backup & History',
      'Restored Snapshot',
      `Restored backup "${snap.label}" from ${new Date(snap.createdAt).toLocaleString()}`
    );
    saveErpState(restored);
    onChangeErpState(restored);
    showToast(`Restored backup: ${snap.label}`);
  };

  const handleRestoreFromFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed.erpState || !Array.isArray(parsed.erpState.firms)) {
          showToast('Invalid ERP backup file.');
          return;
        }
        const restored = appendAuditLog(
          parsed.erpState,
          'Backup & History',
          'Restored JSON File',
          `Imported backup file ${file.name}`
        );
        saveErpState(restored);
        onChangeErpState(restored);
        showToast(`Restored ERP data from ${file.name}!`);
      } catch {
        showToast('Failed to read JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  const exportCsv = (filename: string, headers: string[], rows: Array<Array<string | number>>) => {
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast(`Exported ${filename}`);
  };

  const ALL_SIDEBAR_ITEMS: Array<{
    id: ErpSidebarSection | 'settings_trigger';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    adminOnly?: boolean;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    {
      id: 'crm',
      label: 'CRM',
      icon: UserCheck,
      badge: unreadCrmLeadCount > 0 ? String(unreadCrmLeadCount) : undefined,
    },
    { id: 'lead_distribution', label: 'Lead Distribution', icon: Share2, adminOnly: true },
    { id: 'smart_delivery', label: 'Smart Delivery', icon: Truck },
    {
      id: 'stationery_store',
      label: 'Stationery Store',
      icon: ClipboardCheck,
      badge: (() => {
        if (!isAdmin) return undefined;
        const cnt = (erpState.stationeryRequests || []).filter(
          (r) => r.status === 'pending' && (!r.firmId || r.firmId === erpState.activeFirmId)
        ).length;
        return cnt > 0 ? String(cnt) : undefined;
      })(),
    },
    { id: 'parties', label: 'Parties', icon: Users, badge: String(mergedParties.length) },
    { id: 'items', label: 'Items', icon: Package },
    { id: 'sale', label: 'Sale', icon: TrendingUp, badge: String(firmSaleOrders.length + firmEstimations.length) },
    { id: 'purchase', label: 'Purchase & Expense', icon: ShoppingCart, adminOnly: true },
    {
      id: 'complaint_register',
      label: 'Complaint Register',
      icon: AlertTriangle,
      badge: (() => {
        const cnt = (erpState.complaints || []).filter(
          (c) =>
            c.firmId === erpState.activeFirmId &&
            canUserAccessRecord(activeUser, c.owner_id) &&
            (c.status === 'Open' || c.status === 'In Progress')
        ).length;
        return cnt > 0 ? String(cnt) : undefined;
      })(),
    },
    { id: 'sales_performance', label: isOwnerOrAdmin ? 'Sales Performance' : 'My Performance', icon: Award },
    {
      id: 'freelancer_monitoring',
      label: 'Freelancer Monitoring',
      icon: Briefcase,
      badge: (() => {
        void freelancerTick;
        const cnt = loadFreelancerStore().sales.filter((s) => s.verifiedStatus === 'pending').length;
        return cnt > 0 ? String(cnt) : undefined;
      })(),
      adminOnly: true,
    },
    {
      id: 'reward_claims',
      label: 'Reward Claim Requests',
      icon: Wallet,
      badge: pendingRewardClaimsCount > 0 ? String(pendingRewardClaimsCount) : undefined,
      adminOnly: true,
    },
    {
      id: 'advance_verification',
      label: 'Advance Verification',
      icon: CheckCircle2,
      badge: (() => {
        const cnt = allFirmSaleOrders.filter(
          (o) =>
            o.advanceVerificationStatus === 'pending' ||
            (o.paymentHistory || []).some((p) => p.verificationStatus === 'pending')
        ).length;
        return cnt > 0 ? String(cnt) : undefined;
      })(),
      adminOnly: true,
    },
    { id: 'grow', label: 'Grow Your Business', icon: Rocket },
    { id: 'cash_bank', label: 'Cash & Bank', icon: Landmark, adminOnly: true },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'backup', label: 'Sync, Share & Backup', icon: RefreshCw, adminOnly: true },
    { id: 'other_products', label: 'Other Products', icon: Grid },
    { id: 'utilities', label: 'Utilities', icon: Wrench },
    { id: 'settings_trigger', label: 'Settings', icon: Settings, adminOnly: true },
    { id: 'plans', label: 'Plans & Pricing', icon: Crown },
  ];
  const isSuggestedFreelancerVerifier = (loadFreelancerStore().authorizedVerifierUserIds || []).includes(
    activeUser.id
  );
  const canAccessFreelancerMonitoring = isAdmin || isSuggestedFreelancerVerifier;
  const SIDEBAR_ITEMS = ALL_SIDEBAR_ITEMS.filter(
    (item) =>
      !(item.id === 'lead_distribution' && !isAdmin) &&
      !(item.id === 'freelancer_monitoring' && !canAccessFreelancerMonitoring) &&
      !(
        activeUser.role === 'Owner' &&
        ((item.adminOnly && !(item.id === 'freelancer_monitoring' && canAccessFreelancerMonitoring)) ||
          item.id === 'sales_performance')
      ) &&
      !(
        activeUser.role === 'Sales' &&
        item.adminOnly &&
        !(item.id === 'freelancer_monitoring' && canAccessFreelancerMonitoring)
      )
  );

  const ALL_REPORTS: Array<{
    id: ErpReportType;
    title: string;
    desc: string;
    count: string;
    accent: string;
    adminOnly?: boolean;
  }> = [
    {
      id: 'sale_report',
      title: 'Sale Report',
      desc: 'Confirmed sale orders & revenue',
      count: `${firmSaleOrders.length} Orders`,
      accent: 'text-blue-600 bg-blue-50 border-blue-200',
    },
    {
      id: 'total_receivable',
      title: 'Total Receivable',
      desc: 'Open customer orders with balance due',
      count: `${firmSaleOrders.filter((o) => o.balanceDue > 0).length} Open`,
      accent: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      id: 'all_transactions',
      title: 'All Transactions',
      desc: 'Unified sales, quotes & expenses',
      count: `${allTransactions.length} Entries`,
      accent: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'daybook',
      title: 'Daybook Report',
      desc: 'Daily cash inflow & outflow log',
      count: 'Live Today',
      accent: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      id: 'party_statement',
      title: 'Party Statement',
      desc: 'Customer & supplier ledger balance',
      count: `${mergedParties.length} Parties`,
      accent: 'text-violet-600 bg-violet-50 border-violet-200',
    },
    {
      id: 'stock_report',
      title: 'Stock Report',
      desc: 'Catalog series & saved custom items',
      count: `${W02W_CATALOG.length + DOOR_FRAME_BASE_CATALOG.length + savedCustomProducts.length} SKUs`,
      accent: 'text-amber-600 bg-amber-50 border-amber-200',
    },
    {
      id: 'estimation_report',
      title: 'Estimation Report',
      desc: 'NMF01 / NMF02 quotations pipeline',
      count: `${firmEstimations.length} Quotes`,
      accent: 'text-sky-600 bg-sky-50 border-sky-200',
    },
    {
      id: 'delivery_report',
      title: 'Smart Delivery Report',
      desc: 'Admin-verified orders, due dates, alerts & delivery status',
      count: `${firmSaleOrders.filter(isSaleOrderAdminVerified).length} Verified`,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'bank_report',
      title: 'Bank Report',
      desc: 'Bank accounts ledger & closing balance',
      count: `${firmBanks.length} Banks`,
      accent: 'text-cyan-700 bg-cyan-50 border-cyan-200',
      adminOnly: true,
    },
    {
      id: 'cash_report',
      title: 'Cash Report',
      desc: 'Cash-in-hand inflow & outflow statement',
      count: `₹${fmtINR(cashReportData.closingCash)}`,
      accent: 'text-teal-700 bg-teal-50 border-teal-200',
      adminOnly: true,
    },
    {
      id: 'expenses_report',
      title: 'Expenses Report',
      desc: 'Company & reward expenses by category',
      count: `${expensesReportData.rows.length} Entries`,
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
      adminOnly: true,
    },
    {
      id: 'pnl_report',
      title: 'Profit & Loss (P&L)',
      desc: 'Revenue, direct cost, expenses & net profit',
      count: pnlReportData.netProfit >= 0 ? 'Profit' : 'Loss',
      accent: 'text-purple-700 bg-purple-50 border-purple-200',
      adminOnly: true,
    },
    {
      id: 'advance_verification_report',
      title: 'Advance Verification Report',
      desc: 'Pending, verified & rejected advance payments',
      count: `${allFirmSaleOrders.filter((o) => Number(o.advancePaid) > 0 && o.advanceVerificationStatus === 'pending').length} Pending`,
      accent: 'text-amber-700 bg-amber-50 border-amber-200',
      adminOnly: true,
    },
    {
      id: 'dealer_statement',
      title: 'Dealer Statement',
      desc: 'Dealer & wholesale party running ledger',
      count: `${mergedParties.filter((p) => p.type === 'dealer' || p.type === 'wholesale').length} Dealers`,
      accent: 'text-blue-700 bg-blue-50 border-blue-200',
    },
    {
      id: 'dealer_outstanding',
      title: 'Dealer Outstanding',
      desc: 'Pending receivable balance across dealers',
      count: `${mergedParties.filter((p) => (p.type === 'dealer' || p.type === 'wholesale') && p.receivable > 0).length} Due`,
      accent: 'text-amber-700 bg-amber-50 border-amber-200',
    },
    {
      id: 'dealer_transactions',
      title: 'Dealer Transaction History',
      desc: 'All dealer quotes, orders & payments log',
      count: 'Live Log',
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    },
  ];
  const MOST_USED_REPORTS = ALL_REPORTS.filter(
    (r) => !(activeUser.role === 'Sales' && r.adminOnly)
  );

  return (
    <div className="min-h-screen flex bg-[#f3f6fc] text-[#182235]">
      {/* ==================== DARK NAVY ERP LEFT SIDEBAR (STORE PRO THEME) ==================== */}
      <aside className="w-60 shrink-0 bg-[#1e2235] text-slate-200 flex flex-col border-r border-white/10 select-none">
        {/* Firm Switcher Header */}
        <div className="px-4 py-4 border-b border-white/10 bg-[#1e2235]">
          <div className="flex items-center gap-2.5 mb-2.5">
            <img
              src={nationalLogoUrl}
              alt={activeFirm.name}
              className="h-9 w-9 rounded-xl object-contain bg-white p-1 shrink-0 shadow-lg shadow-indigo-500/20"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-white truncate">{activeFirm.name}</div>
              <div className="text-[10px] tracking-wide text-slate-300/75 uppercase truncate">ERP Business Suite</div>
            </div>
          </div>
          {erpState.firms.length > 1 ? (
            <select
              value={erpState.activeFirmId}
              onChange={(e) => handleSwitchFirm(e.target.value)}
              className="w-full px-2 py-1 rounded bg-[#1d2740] border border-slate-700 text-[11px] font-semibold text-sky-200 focus:outline-none focus:border-blue-400"
            >
              {erpState.firms.map((f) => (
                <option key={f.id} value={f.id}>
                  Firm: {f.name}
                </option>
              ))}
            </select>
          ) : isAdmin ? (
            <button
              type="button"
              onClick={() => onOpenErpSettings('multi_firm')}
              className="w-full text-left px-2 py-1 rounded bg-[#1d2740] hover:bg-[#243150] text-[10px] text-sky-300 font-semibold flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <Building2 className="h-3 w-3" /> Multi-Firm Ready
              </span>
              <span>+ Add</span>
            </button>
          ) : null}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {SIDEBAR_ITEMS.map((item) => {
            if (item.id === 'sale') {
              const isSaleActive = section === 'sale';
              const SALE_SUB_ITEMS: Array<{
                id:
                  | 'sale_invoices'
                  | 'estimate_quotation'
                  | 'proforma_invoice'
                  | 'payment_in'
                  | 'payment_out'
                  | 'sale_order'
                  | 'sale_return';
                label: string;
                onPlus: () => void;
              }> = [
                {
                  id: 'estimate_quotation',
                  label: 'Estimate/ Quotation',
                  onPlus: onNewEstimation,
                },
                {
                  id: 'sale_order',
                  label: 'Sale Order',
                  onPlus: onNewSaleOrder,
                },
                {
                  id: 'sale_invoices',
                  label: 'Sale Invoices',
                  onPlus: onNewTaxInvoice || onNewSaleOrder,
                },
                {
                  id: 'proforma_invoice',
                  label: 'Proforma Invoice',
                  onPlus: () => setShowSaleEntryModal('proforma_invoice'),
                },
                {
                  id: 'payment_in',
                  label: 'Payment-In',
                  onPlus: () => setShowSaleEntryModal('payment_in'),
                },
                {
                  id: 'payment_out',
                  label: 'Payment-Out',
                  onPlus: () => setShowSaleEntryModal('payment_out'),
                },
                {
                  id: 'sale_return',
                  label: 'Sale Return/ Credit Note',
                  onPlus: () => setShowSaleEntryModal('sale_return'),
                },
              ];

              return (
                <div key="sale-accordion" className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setSaleMenuOpen((open) => !open)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      isSaleActive || saleMenuOpen
                        ? 'bg-[#232b45] text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Receipt className="h-4 w-4 shrink-0 text-white" />
                      <span className="truncate">Sale</span>
                    </span>
                    {saleMenuOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    )}
                  </button>

                  {saleMenuOpen && (
                    <div className="rounded-lg bg-[#101627] py-1 space-y-0.5 border border-slate-800/70">
                      {SALE_SUB_ITEMS.map((sub) => {
                        const subActive = section === 'sale' && saleSubTab === sub.id;
                        return (
                          <div
                            key={sub.id}
                            className={`flex items-center justify-between rounded-md transition-colors ${
                              subActive
                                ? 'bg-[#232c49] text-white'
                                : 'text-slate-300 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSaleSubTab(sub.id);
                                setSection('sale');
                              }}
                              className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium leading-snug"
                            >
                              {sub.label}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sub.onPlus();
                              }}
                              title={`Add ${sub.label}`}
                              className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'purchase') {
              const isPurActive = section === 'purchase';
              return (
                <div key="purchase-accordion" className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setPurchaseMenuOpen((open) => !open)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      isPurActive || purchaseMenuOpen
                        ? 'bg-[#232b45] text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <ShoppingCart className="h-4 w-4 shrink-0 text-white" />
                      <span className="truncate">Purchase & Expense</span>
                    </span>
                    {purchaseMenuOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    )}
                  </button>

                  {purchaseMenuOpen && (
                    <div className="rounded-lg bg-[#101627] py-1 space-y-0.5 border border-slate-800/70">
                      <div
                        className={`flex items-center justify-between rounded-md transition-colors ${
                          isPurActive && purchaseSubTab === 'expenses'
                            ? 'bg-[#232c49] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPurchaseSubTab('expenses');
                            setSection('purchase');
                          }}
                          className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                        >
                          Expenses
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPurchaseSubTab('expenses');
                            setSection('purchase');
                            setAddExpenseTrigger((n) => n + 1);
                          }}
                          title="Add Expense"
                          className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div
                        className={`flex items-center justify-between rounded-md transition-colors ${
                          section === 'sale' && saleSubTab === 'payment_out'
                            ? 'bg-[#232c49] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSaleSubTab('payment_out');
                            setSection('sale');
                          }}
                          className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                        >
                          Payment-Out
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowSaleEntryModal('payment_out');
                          }}
                          title="Record Payment-Out"
                          className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div
                        className={`flex items-center justify-between rounded-md transition-colors ${
                          isPurActive && purchaseSubTab === 'purchases'
                            ? 'bg-[#232c49] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPurchaseSubTab('purchases');
                            setSection('purchase');
                          }}
                          className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                        >
                          Purchase Bills
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPurchaseSubTab('purchases');
                            setSection('purchase');
                            setPurchaseForm((prev) => ({ ...prev, type: 'purchase' }));
                            setShowPurchaseModal(true);
                          }}
                          title="Add Purchase Bill"
                          className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div
                        className={`flex items-center justify-between rounded-md transition-colors ${
                          isPurActive && purchaseSubTab === 'purchase_return'
                            ? 'bg-[#232c49] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPurchaseSubTab('purchase_return');
                            setSection('purchase');
                          }}
                          className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                        >
                          Purchase Return
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPurchaseSubTab('purchase_return');
                            setSection('purchase');
                            setPurchaseForm((prev) => ({
                              ...prev,
                              type: 'purchase_return',
                              category: 'Purchase Return / Debit Note',
                            }));
                            setShowPurchaseModal(true);
                          }}
                          title="Add Purchase Return"
                          className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'cash_bank') {
              const isCbActive = section === 'cash_bank';
              return (
                <div key="cash-bank-accordion" className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setCashBankMenuOpen((open) => !open)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      isCbActive || cashBankMenuOpen
                        ? 'bg-[#232b45] text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Landmark className="h-4 w-4 shrink-0 text-white" />
                      <span className="truncate">Cash & Bank</span>
                    </span>
                    {cashBankMenuOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    )}
                  </button>

                  {cashBankMenuOpen && (
                    <div className="rounded-lg bg-[#101627] py-1 space-y-0.5 border border-slate-800/70">
                      <div
                        className={`flex items-center justify-between rounded-md transition-colors ${
                          isCbActive && cashBankSubTab === 'banks'
                            ? 'bg-[#232c49] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCashBankSubTab('banks');
                            setSection('cash_bank');
                          }}
                          className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                        >
                          Bank Accounts
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCashBankSubTab('banks');
                            setSection('cash_bank');
                            setAddBankTrigger((n) => n + 1);
                          }}
                          title="Add Bank Account"
                          className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div
                        className={`flex items-center justify-between rounded-md transition-colors ${
                          isCbActive && cashBankSubTab === 'cash'
                            ? 'bg-[#232c49] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCashBankSubTab('cash');
                            setSection('cash_bank');
                          }}
                          className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                        >
                          Cash In Hand
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCashBankSubTab('cash');
                            setSection('cash_bank');
                            setAdjustCashTrigger((n) => n + 1);
                          }}
                          title="Adjust Cash"
                          className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'parties') {
              const isPartiesActive = section === 'parties';
              const partySubItems: Array<{
                id: 'customer' | 'dealer' | 'wholesale' | 'dealer_ledger' | 'staff_ledger';
                label: string;
                addType?: 'customer' | 'dealer' | 'wholesale';
              }> = [
                { id: 'customer', label: 'Customer Master', addType: 'customer' },
                { id: 'dealer', label: 'Dealer Master', addType: 'dealer' },
                { id: 'wholesale', label: 'Wholesale Parties', addType: 'wholesale' },
                { id: 'dealer_ledger', label: 'Dealer Ledger' },
                { id: 'staff_ledger', label: 'Staff Ledger' },
              ];
              return (
                <div key="parties-accordion" className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPartiesMenuOpen((open) => !open);
                      setSection('parties');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      isPartiesActive || partiesMenuOpen
                        ? 'bg-[#232b45] text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Users className="h-4 w-4 shrink-0 text-white" />
                      <span className="truncate">Parties</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] min-w-[20px] text-center px-1.5 py-0.5 rounded-full font-mono border bg-white/5 border-white/20 text-slate-300">
                        {mergedParties.length}
                      </span>
                      {partiesMenuOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-slate-300" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </span>
                  </button>
                  {partiesMenuOpen && (
                    <div className="rounded-lg bg-[#101627] py-1 space-y-0.5 border border-slate-800/70">
                      {partySubItems.map((sub) => (
                        <div
                          key={sub.id}
                          className={`flex items-center justify-between rounded-md transition-colors ${
                            isPartiesActive && partiesSubTab === sub.id
                              ? 'bg-[#232c49] text-white'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPartiesSubTab(sub.id);
                              setSection('parties');
                            }}
                            className="flex-1 text-left pl-9 pr-2 py-2 text-[12px] font-medium"
                          >
                            {sub.label}
                          </button>
                          {sub.addType && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPartyForm((prev) => ({ ...prev, type: sub.addType! }));
                                setShowPartyModal(true);
                              }}
                              title={`Add ${sub.label}`}
                              className="px-2.5 py-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-r-md transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            const Icon = item.icon;
            const isActive = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'settings_trigger') {
                    onOpenErpSettings('application');
                  } else if (item.id === 'crm' && onOpenCrm) {
                    onOpenCrm();
                  } else if (item.id === 'lead_distribution' && isAdmin && onOpenLeadDistribution) {
                    onOpenLeadDistribution();
                  } else if (item.id === 'smart_delivery' && onOpenSmartDelivery) {
                    onOpenSmartDelivery();
                  } else if (item.id === 'stationery_store' && onOpenStationeryStore) {
                    onOpenStationeryStore();
                  } else {
                    setSection(item.id);
                  }
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-white/15 text-white border border-white/20 shadow-sm'
                    : 'text-slate-300/90 hover:bg-white/10 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-300/85'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`text-[10px] min-w-[20px] text-center px-1.5 py-0.5 rounded-full font-mono border ${
                      item.id === 'freelancer_monitoring'
                        ? 'bg-amber-400 border-amber-300 text-slate-950 font-black'
                        : isActive
                          ? 'bg-white/20 border-white/30 text-white'
                          : 'bg-white/5 border-white/20 text-slate-300'
                    }`}
                    title={item.id === 'freelancer_monitoring' ? `${item.badge} pending freelancer converted sale(s) to verify` : undefined}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Jump to Calculator Engine */}
        <div className="p-3 border-t border-white/10 bg-[#1e2235] space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigateAppMode('estimation')}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow transition-colors"
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>Open Quotation Engine</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateAppMode('standard')}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition-colors"
          >
            <Sliders className="h-3 w-3" />
            <span>Standard & ST-A Calculator</span>
          </button>
        </div>
      </aside>

      {/* ==================== RIGHT WORKSPACE ==================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP NAVIGATION BAR */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          {/* Global Search */}
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search Transactions, Parties, Estimations, Products..."
              className="w-full pl-9 pr-8 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
                {searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={res.onClick}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50 flex items-center justify-between gap-2 border-b border-slate-100 last:border-0"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{res.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{res.subtitle}</div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                      {res.kind}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Top Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNewSaleOrder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Sale</span>
            </button>

            {activeUser.role !== 'Sales' && (
              <button
                type="button"
                onClick={() => setShowPurchaseModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Purchase</span>
              </button>
            )}

            {/* Quick Actions */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowQuickActions((v) => !v);
                  setShowNotifications(false);
                  setShowUserMenu(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
              >
                <span>Quick Actions</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {showQuickActions && (
                <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickActions(false);
                      onNewEstimation();
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-sky-600" /> New Estimation (NMF01)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickActions(false);
                      onNewSaleOrder();
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 text-violet-600" /> New Sale Order Bill
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickActions(false);
                      onNavigateAppMode('standard');
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                  >
                    <Sliders className="h-3.5 w-3.5 text-cyan-600" /> Standard Catalog Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickActions(false);
                      onNavigateAppMode('custom');
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                  >
                    <Scale className="h-3.5 w-3.5 text-indigo-600" /> ST-A Custom 13-Step
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickActions(false);
                      onOpenStPlModal();
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-amber-600" /> ST-PL Price List
                  </button>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications((v) => !v);
                  setShowQuickActions(false);
                  setShowUserMenu(false);
                }}
                className="relative p-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifCount > 0 ? (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                ) : (license.isExpiringSoon || kpis.totalReceivable > 0) ? (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500" />
                ) : null}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-50 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-xs font-bold text-slate-900">
                      Notifications &amp; Alerts {unreadNotifCount > 0 ? `(${unreadNotifCount})` : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !notifSoundOn;
                          setNotifSoundOn(next);
                          setNotificationSoundEnabled(next);
                          if (next) playNotificationChime();
                        }}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          notifSoundOn
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                        title={notifSoundOn ? 'Notification Sound On' : 'Notification Sound Muted'}
                      >
                        {notifSoundOn ? '🔊 Sound On' : '🔇 Muted'}
                      </button>
                      {unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = markNotificationsReadForUser(erpState);
                            onChangeErpState(next);
                          }}
                          className="text-[10px] font-bold text-blue-600 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>

                  {userNotifications.length > 0 && (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {userNotifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            const next = markNotificationsReadForUser(erpState);
                            onChangeErpState(next);
                            setShowNotifications(false);
                            if (n.title.toLowerCase().includes('crm leads') && onOpenCrm) {
                              onOpenCrm();
                            } else {
                              setSection(isAdmin ? 'reward_claims' : 'sales_performance');
                            }
                          }}
                          className={`w-full text-left p-2 rounded-lg border text-[11px] transition-colors ${
                            n.kind === 'success'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : n.kind === 'error'
                                ? 'bg-rose-50 border-rose-200 text-rose-900'
                                : n.kind === 'warning'
                                  ? 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-950'
                                  : 'bg-blue-50 border-blue-200 text-blue-900'
                          } ${!n.read ? 'ring-1 ring-fuchsia-300 font-semibold' : 'opacity-80'}`}
                        >
                          <div className="font-bold flex items-center justify-between gap-1">
                            <span>{n.title}</span>
                            {!n.read && (
                              <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-600 shrink-0" />
                            )}
                          </div>
                          <div className="mt-0.5 leading-snug">{n.message}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {isAdmin && (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                      <strong>License:</strong> {license.daysRemaining} day(s) remaining (Expires{' '}
                      {license.expiryDateStr})
                    </div>
                  )}
                  {kpis.totalReceivable > 0 && (
                    <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
                      <strong>Pending Receivables:</strong> ₹{fmtINR(kpis.totalReceivable)} across sale orders.
                    </div>
                  )}
                  {userNotifications.length === 0 && !isAdmin && kpis.totalReceivable <= 0 && (
                    <div className="text-[11px] text-slate-400 text-center py-2">
                      No new notifications.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu((v) => !v);
                  setShowQuickActions(false);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50"
              >
                <div className="h-7 w-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                  {activeUser.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-[11px] font-bold text-slate-800">{activeUser.name}</div>
                  <div className="text-[9.5px] text-slate-500">{activeUser.role}</div>
                </div>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
              {showUserMenu && (
                <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-50 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">
                    Switch Active Staff / Role
                  </div>
                  {erpState.users
                    .filter((u) => u.active)
                    .map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleSwitchUser(u.id)}
                        className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between ${
                          u.id === activeUser.id
                            ? 'bg-blue-50 text-blue-700 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span>{u.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {u.role}
                        </span>
                      </button>
                    ))}
                  <div className="border-t border-slate-100 pt-1 mt-1 space-y-1">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenErpSettings('user_management');
                        }}
                        className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        Login Setup & Users →
                      </button>
                    )}
                    {onLockLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onLockLogout();
                        }}
                        className="w-full px-2.5 py-1.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg flex items-center justify-between"
                      >
                        <span>Lock / Sign Out</span>
                        <span className="text-[10px] font-mono opacity-75">Logout</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* TOAST */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* ==================== MAIN CONTENT AREA ==================== */}
        <main className="flex-1 p-5 overflow-y-auto space-y-5">
          {/* ---------------- 1. HOME DASHBOARD ---------------- */}
          {section === 'home' && (
            <div className="space-y-4">
              {/* Role & Ownership Scope Banner */}
              {isOwnerOrAdmin ? (
                <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
                    <span className="font-extrabold text-slate-800">
                      {isAdmin ? 'Admin Oversight Mode' : 'Owner Oversight Mode'}
                    </span>
                    <span className="text-slate-500 hidden sm:inline">
                      — Full access to all company estimations, orders, parties & staff performance
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500">Staff View:</span>
                    <select
                      value={adminStaffFilter}
                      onChange={(e) => setAdminStaffFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800"
                    >
                      <option value="ALL">All Staff ({erpState.users.length})</option>
                      {erpState.users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : activeUser.role === 'Sales' ? (
                <div className="bg-blue-50/80 rounded-xl border border-blue-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-blue-900">
                    <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
                    <span className="font-extrabold">Personal Sales Workspace ({activeUser.name})</span>
                    <span className="text-blue-700">
                      — Showing only estimations, sale orders, customers & reports owned by your account.
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold">
                    ID: {activeUser.id}
                  </span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Left 9 Columns: KPIs + Chart + Most Used Reports + Recent Transactions */}
              <div className="xl:col-span-9 space-y-5">
                {/* Top KPI Cards Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  {/* Total Receivable */}
                  <div
                    onClick={() => {
                      setActiveReport('total_receivable');
                      setSection('reports');
                    }}
                    title="View Total Receivable Report"
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-500">Total Receivable</span>
                      <span className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <ArrowDownRight className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      ₹{fmtINR(kpis.totalReceivable)}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-semibold mt-1">
                      From {firmSaleOrders.filter((o) => o.balanceDue > 0).length} open order(s)
                    </div>
                  </div>

                  {/* Total Payable */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-500">Total Payable</span>
                      <span className="h-7 w-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      ₹{fmtINR(kpis.totalPayable)}
                    </div>
                    <div className="text-[11px] text-rose-600 font-semibold mt-1">
                      Across {firmPurchases.filter((p) => p.balanceDue > 0).length} unpaid bill(s)
                    </div>
                  </div>

                  {/* Total Sales (Confirmed Sale Orders ONLY) */}
                  <div
                    onClick={() => {
                      setSaleSubTab('sale_order');
                      setSection('sale');
                    }}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-500">Total Sales</span>
                      <span className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <TrendingUp className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      ₹{fmtINR(kpis.totalSales)}
                    </div>
                    <div className="text-[11px] text-blue-600 font-semibold mt-1">
                      {firmSaleOrders.length} Confirmed Sale Order(s)
                    </div>
                  </div>

                  {/* Total Estimations (Separate Price Proposals Card) */}
                  <div
                    onClick={() => {
                      setSaleSubTab('estimate_quotation');
                      setSection('sale');
                    }}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md hover:border-sky-300 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-500">Total Estimations</span>
                      <span className="h-7 w-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                        <FileSpreadsheet className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      ₹{fmtINR(kpis.estPipelineTotal)}
                    </div>
                    <div className="text-[11px] text-sky-600 font-semibold mt-1">
                      {firmEstimations.length} Saved Estimation(s)
                    </div>
                  </div>

                  {/* Monthly Performance & Comparison */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-500">This Month Sales</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          kpis.growthPct >= 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {kpis.growthPct >= 0 ? '+' : ''}
                        {kpis.growthPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      ₹{fmtINR(kpis.thisMonthSales)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Last mo: ₹{fmtINR(kpis.lastMonthSales)}
                    </div>
                  </div>
                </div>

                {/* Secondary Customer Statistics + Sales Comparison Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500">Customer Statistics</div>
                      <div className="text-lg font-black text-slate-900">{kpis.totalCustomers} Clients</div>
                      <div className="text-[11px] text-slate-500">{kpis.repeatCustomers} repeat buyers</div>
                    </div>
                    <Users className="h-8 w-8 text-blue-500/80" />
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500">Quote → Order Conversion</div>
                      <div className="text-lg font-black text-emerald-600">{kpis.conversionPct}%</div>
                      <div className="text-[11px] text-slate-500">
                        {firmSaleOrders.length} confirmed / {firmEstimations.length} quoted
                      </div>
                    </div>
                    <ClipboardCheck className="h-8 w-8 text-emerald-500/80" />
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500">Cash & Bank Balance</div>
                      <div className="text-lg font-black font-mono text-indigo-700">
                        ₹{fmtINR(kpis.cashInHand + kpis.bankTotal)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Collected: ₹{fmtINR(kpis.totalCollected)}
                      </div>
                    </div>
                    <Landmark className="h-8 w-8 text-indigo-500/80" />
                  </div>
                </div>

                {/* Connected Modules Live Summary: CRM, Stationery Store & Lead Distribution */}
                {(() => {
                  const storeItems = (erpState.stationeryItems || []).filter(
                    (i) => !i.firmId || i.firmId === erpState.activeFirmId
                  );
                  const storeUnits = storeItems.reduce((s, i) => s + (Number(i.stock) || 0), 0);
                  const storeStockValue = storeItems.reduce(
                    (s, i) => s + (Number(i.stock) || 0) * (Number(i.purchase_price) || 0),
                    0
                  );
                  const storePendingReqs = (erpState.stationeryRequests || []).filter(
                    (r) => r.status === 'pending' && (!r.firmId || r.firmId === erpState.activeFirmId)
                  ).length;
                  const storeLowStock = storeItems.filter(
                    (i) => (Number(i.stock) || 0) <= (Number(i.minimum_stock) || 0)
                  ).length;

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {/* CRM Live Card */}
                      <div
                        onClick={() => (onOpenCrm ? onOpenCrm() : setSection('crm'))}
                        title="Open CRM Leads"
                        className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between hover:shadow-md hover:border-violet-300 transition-all cursor-pointer"
                      >
                        <div>
                          <div className="text-[11px] font-bold text-slate-500">CRM Leads</div>
                          <div className="text-lg font-black text-violet-700">
                            {crmHomeStats.total} Leads
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {crmHomeStats.newOrUnread} New · {crmHomeStats.quoted} Quoted · {crmHomeStats.closed} Closed
                          </div>
                        </div>
                        <UserCheck className="h-8 w-8 text-violet-500/80" />
                      </div>

                      {/* Stationery Store Live Card */}
                      <div
                        onClick={() => (onOpenStationeryStore ? onOpenStationeryStore() : setSection('stationery_store'))}
                        title="Open Stationery Store"
                        className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between hover:shadow-md hover:border-amber-300 transition-all cursor-pointer"
                      >
                        <div>
                          <div className="text-[11px] font-bold text-slate-500">Stationery Store</div>
                          <div className="text-lg font-black font-mono text-amber-700">
                            ₹{fmtINR(storeStockValue)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {storeItems.length} items ({storeUnits} units) · {storePendingReqs} Pending{storeLowStock > 0 ? ` · ${storeLowStock} Low` : ''}
                          </div>
                        </div>
                        <ClipboardCheck className="h-8 w-8 text-amber-500/80" />
                      </div>

                      {/* Lead Distribution Live Card (Admin) / Staff Performance (Non-Admin) */}
                      {isAdmin ? (
                        <div
                          onClick={() => (onOpenLeadDistribution ? onOpenLeadDistribution() : setSection('lead_distribution'))}
                          title="Open Lead Distribution"
                          className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between hover:shadow-md hover:border-cyan-300 transition-all cursor-pointer"
                        >
                          <div>
                            <div className="text-[11px] font-bold text-slate-500">Lead Distribution</div>
                            <div className="text-lg font-black text-cyan-700">
                              {leadDistHomeStats.total} Distributed
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {leadDistHomeStats.assigned} Assigned · {leadDistHomeStats.pending} Pending · Spend ₹{fmtINR(leadDistHomeStats.adSpend)}
                            </div>
                          </div>
                          <Share2 className="h-8 w-8 text-cyan-500/80" />
                        </div>
                      ) : (
                        <div
                          onClick={() => setSection('sales_performance')}
                          title="Open My Performance"
                          className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between hover:shadow-md hover:border-cyan-300 transition-all cursor-pointer"
                        >
                          <div>
                            <div className="text-[11px] font-bold text-slate-500">My Performance</div>
                            <div className="text-lg font-black text-cyan-700">
                              {firmSaleOrders.length} Orders
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {firmEstimations.length} Estimations
                            </div>
                          </div>
                          <Award className="h-8 w-8 text-cyan-500/80" />
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* INTERACTIVE SALES CHART */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900 m-0">
                        Sales & Estimation Performance
                      </h2>
                      <p className="text-[11px] text-slate-500 m-0">
                        Real-time database figures for {activeFirm.name}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Period Filters */}
                      <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                        {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setChartPeriod(p)}
                            className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                              chartPeriod === p
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>

                      {/* Date Range */}
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="date"
                          value={dateFrom}
                          onChange={(e) => setDateFrom(e.target.value)}
                          className="px-2 py-1 rounded border border-slate-200 text-slate-700 bg-slate-50"
                        />
                        <span className="text-slate-400">to</span>
                        <input
                          type="date"
                          value={dateTo}
                          onChange={(e) => setDateTo(e.target.value)}
                          className="px-2 py-1 rounded border border-slate-200 text-slate-700 bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Interactive SVG Bar + Trend Chart */}
                  <div className="relative h-56 w-full">
                    {chartData.buckets.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">
                        No transactions in the selected date range.
                      </div>
                    ) : (
                      <svg viewBox="0 0 760 210" className="w-full h-full overflow-visible">
                        {/* Grid lines */}
                        {[0, 0.25, 0.5, 0.75, 1].map((f, idx) => {
                          const y = 175 - f * 150;
                          return (
                            <g key={idx}>
                              <line x1={55} y1={y} x2={745} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                              <text x={48} y={y + 4} textAnchor="end" fontSize="9.5" fill="#64748b">
                                {fmtCompactINR(chartData.maxVal * f)}
                              </text>
                            </g>
                          );
                        })}

                        {/* Bars */}
                        {chartData.buckets.map((b, i) => {
                          const count = chartData.buckets.length;
                          const slotW = (745 - 65) / Math.max(1, count);
                          const barW = Math.min(30, slotW * 0.34);
                          const cx = 65 + i * slotW + slotW / 2;
                          const salesH = (b.sales / chartData.maxVal) * 150;
                          const quotesH = (b.quotes / chartData.maxVal) * 150;

                          return (
                            <g
                              key={i}
                              onMouseEnter={() => setHoveredBucket(i)}
                              onMouseLeave={() => setHoveredBucket(null)}
                              className="cursor-pointer"
                            >
                              {/* Sales Bar (Blue) */}
                              <rect
                                x={cx - barW - 2}
                                y={175 - salesH}
                                width={barW}
                                height={Math.max(2, salesH)}
                                rx={4}
                                fill="#2563eb"
                                opacity={hoveredBucket === null || hoveredBucket === i ? 0.95 : 0.45}
                              />
                              {/* Quotations Bar (Sky/Teal) */}
                              <rect
                                x={cx + 2}
                                y={175 - quotesH}
                                width={barW}
                                height={Math.max(2, quotesH)}
                                rx={4}
                                fill="#0ea5e9"
                                opacity={hoveredBucket === null || hoveredBucket === i ? 0.85 : 0.35}
                              />
                              <text x={cx} y={194} textAnchor="middle" fontSize="10" fill="#475569" fontWeight={600}>
                                {b.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    )}

                    {/* Hover Tooltip */}
                    {hoveredBucket !== null && chartData.buckets[hoveredBucket] && (
                      <div className="absolute top-2 right-2 bg-slate-900 text-white px-3 py-2 rounded-lg shadow-lg text-[11px] pointer-events-none">
                        <div className="font-bold text-sky-300">
                          {chartData.buckets[hoveredBucket].label}
                        </div>
                        <div>Sale Orders: ₹{fmtINR(chartData.buckets[hoveredBucket].sales)}</div>
                        <div>Estimations: ₹{fmtINR(chartData.buckets[hoveredBucket].quotes)}</div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-5 mt-2 text-[11px] text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#2563eb]" /> Confirmed Sale Orders
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#0ea5e9]" /> Saved Estimations (NMF01/02)
                    </span>
                  </div>
                </div>

                {/* MOST USED REPORTS */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900 m-0">Most Used Reports</h2>
                    <button
                      type="button"
                      onClick={() => setSection('reports')}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      View All Reports →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {MOST_USED_REPORTS.map((rep) => (
                      <button
                        key={rep.id}
                        type="button"
                        onClick={() => {
                          setActiveReport(rep.id);
                          setSection('reports');
                        }}
                        className="bg-white rounded-xl border border-slate-200 p-3.5 text-left hover:border-blue-400 hover:shadow-md transition-all flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-extrabold text-slate-900">{rep.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{rep.desc}</div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${rep.accent}`}
                        >
                          {rep.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* RECENT TRANSACTIONS */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-slate-900 m-0">Recent Transactions</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReport('all_transactions');
                        setSection('reports');
                      }}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      See All ({allTransactions.length})
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5">Type</th>
                          <th className="px-4 py-2.5">Ref No.</th>
                          <th className="px-4 py-2.5">Party / Client</th>
                          <th className="px-4 py-2.5 text-right">Amount</th>
                          <th className="px-4 py-2.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {allTransactions.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                              No transactions yet. Create an Estimation, Sale Order, or Purchase to see live data.
                            </td>
                          </tr>
                        ) : (
                          allTransactions.slice(0, 7).map((tx) => (
                            <tr
                              key={tx.id}
                              onClick={() => {
                                if (tx.rawEst) onOpenEstimationRecord(tx.rawEst);
                                else if (tx.rawOrder) onOpenSaleOrderRecord(tx.rawOrder);
                              }}
                              className={`hover:bg-blue-50/50 ${
                                tx.rawEst || tx.rawOrder ? 'cursor-pointer' : ''
                              }`}
                            >
                              <td className="px-4 py-2.5 font-mono text-slate-600">{tx.date}</td>
                              <td className="px-4 py-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    tx.type === 'Sale Order'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : tx.type === 'Estimation'
                                        ? 'bg-sky-50 text-sky-700'
                                        : 'bg-rose-50 text-rose-700'
                                  }`}
                                >
                                  {tx.type}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 font-mono font-bold text-slate-800">{tx.refNo}</td>
                              <td className="px-4 py-2.5 font-semibold text-slate-700">{tx.party}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                                ₹{fmtINR(tx.amount)}
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Right 3 Columns: Information Panel */}
              <div className="xl:col-span-3 space-y-4">
                {/* WhatsApp Integration Card */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <MessageCircle className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">WhatsApp Business</div>
                        <div className="text-[10px] text-slate-500">Auto PDF Quote Delivery</div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        waReady ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {waReady ? 'Connected' : 'Setup Needed'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 m-0 leading-relaxed">
                    {waReady
                      ? 'WhatsApp Cloud API is active. Quotations & Sale Orders send PDFs directly to client numbers.'
                      : 'Connect Meta WhatsApp Cloud API to send Estimation & Sale Order PDFs automatically in 1 click.'}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenWhatsAppSettings}
                    className="w-full py-2 rounded-lg bg-[#20b446] hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
                  >
                    {waReady ? 'Manage WhatsApp API' : 'Connect WhatsApp Now'}
                  </button>
                </div>

                {/* Notifications Card */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">Notifications</span>
                    <Bell className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  {isAdmin && (
                    <div
                      className={`p-2.5 rounded-lg border text-[11px] ${
                        license.isExpired || license.isExpiringSoon
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" /> Software License
                      </div>
                      <div className="mt-0.5">
                        {license.daysRemaining} day(s) remaining • Valid till {license.expiryDateStr}
                      </div>
                    </div>
                  )}
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700">
                    <div className="font-bold text-slate-900">Last Backup</div>
                    <div>
                      {activeSettings.general.lastBackupAt
                        ? new Date(activeSettings.general.lastBackupAt).toLocaleString()
                        : 'Not backed up yet'}
                    </div>
                    <button
                      type="button"
                      onClick={handleManualBackup}
                      className="mt-1.5 text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Run Instant Backup →
                    </button>
                  </div>
                </div>

                {/* National Steel Business Systems Card */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">Business Updates</span>
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      { label: 'ST-A 13-Step Pricing Engine', status: 'Active' },
                      { label: 'ST-PL Standard Price List', status: 'Active' },
                      { label: 'NMF01 & NMF02 Templates', status: 'Protected' },
                      { label: 'T01 & T02 Terms Presets', status: 'Synced' },
                      { label: 'W1–W10 • KW • FW • Doors', status: 'Ready' },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0"
                      >
                        <span className="text-slate-700 font-medium">{s.label}</span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          {s.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Admin & Owner Staff Performance Overview */}
            {isOwnerOrAdmin && staffPerformance.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900 m-0">
                      Staff Performance & Ownership Breakdown
                    </h3>
                    <p className="text-[11px] text-slate-500 m-0">
                      Individual estimations, sale orders & customers per staff account (single company database)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSection('sales_performance')}
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Full Sales Performance & Charts →
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenErpSettings('user_management')}
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Manage Staff & Logins →
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                      <tr>
                        <th className="px-4 py-2.5">Staff Member</th>
                        <th className="px-4 py-2.5">Role</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Estimations</th>
                        <th className="px-4 py-2.5 text-right">Sale Orders</th>
                        <th className="px-4 py-2.5 text-right">Customers</th>
                        <th className="px-4 py-2.5 text-right">View</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffPerformance.map((row) => (
                        <tr key={row.user.id} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-slate-900">{row.user.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              @{row.user.username || 'user'} • {row.user.id}
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                row.user.role === 'Admin'
                                  ? 'bg-blue-100 text-blue-700'
                                  : row.user.role === 'Sales'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {row.user.role}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                row.user.active
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {row.user.active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono">
                            <div className="font-bold text-slate-900">{row.estCount}</div>
                            <div className="text-[10px] text-slate-500">₹{fmtINR(row.estValue)}</div>
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono">
                            <div className="font-bold text-blue-700">{row.orderCount}</div>
                            <div className="text-[10px] text-slate-500">₹{fmtINR(row.orderValue)}</div>
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-700">
                            {row.customerCount}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setAdminStaffFilter((cur) =>
                                  cur === row.user.id ? 'ALL' : row.user.id
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                adminStaffFilter === row.user.id
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700'
                              }`}
                            >
                              {adminStaffFilter === row.user.id ? 'Showing' : 'Filter'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            </div>
          )}

          {/* ---------------- CRM (LEAD PRO) ---------------- */}
          {section === 'crm' && (
            <CrmModule
              activeUser={activeUser}
              allUsers={erpState.users}
              savedEstimations={firmEstimations}
              onOpenEstimationByPhone={(phone, clientName) => {
                const cleanDigits = (s: string) => (s || '').replace(/\D/g, '').slice(-10);
                const target = cleanDigits(phone);
                const matched =
                  target.length >= 10
                    ? firmEstimations.find((e) => cleanDigits(e.phone || '') === target)
                    : undefined;
                if (matched) {
                  onOpenEstimationRecord(matched);
                } else {
                  onNewEstimation();
                }
              }}
            />
          )}
          {section === 'lead_distribution' && isAdmin && (
            <LeadDistributionModule users={erpState.users} />
          )}
          {section === 'lead_distribution' && !isAdmin && (
            <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-2">
              <div className="text-base font-extrabold text-rose-700">Admin Access Only</div>
              <p className="text-xs text-slate-500 m-0">
                Lead Distribution is restricted to Admin accounts only.
              </p>
            </div>
          )}

          {/* ---------------- SALES PERFORMANCE & REWARD CLAIM REQUESTS ---------------- */}
          {section === 'freelancer_monitoring' && canAccessFreelancerMonitoring && (
            <FreelancerMonitoringModule
              mode="admin"
              activeAdminName={activeUser.name}
              isAdmin={isAdmin}
              activeUserId={activeUser.id}
              erpUsers={erpState.users}
              erpState={erpState}
              onChangeErpState={onChangeErpState}
            />
          )}

          {(section === 'sales_performance' || section === 'reward_claims' || section === 'advance_verification') && (
            <SalesPerformanceModule
              erpState={erpState}
              onChangeErpState={onChangeErpState}
              firmEstimations={allFirmEstimations}
              firmSaleOrders={allFirmSaleOrders}
              initialSubView={
                section === 'advance_verification'
                  ? 'advance_verification'
                  : section === 'reward_claims'
                    ? 'claim_requests'
                    : 'overview'
              }
              onToast={showToast}
            />
          )}

          {/* ---------------- 2. PARTIES ---------------- */}
          {section === 'parties' && (() => {
            const dealerWholesaleParties = mergedParties.filter(
              (p) => p.type === 'dealer' || p.type === 'wholesale'
            );
            const activeDealerParty =
              dealerWholesaleParties.find((p) => p.name === selectedDealerName) ||
              dealerWholesaleParties[0];
            const dealerTxs = activeDealerParty
              ? allTransactions.filter(
                  (tx) =>
                    tx.type === 'Sale Order' &&
                    tx.party.trim().toLowerCase() === activeDealerParty.name.trim().toLowerCase()
                )
              : [];

            const filteredParties = mergedParties.filter((p) => {
              if (
                partiesSubTab === 'customer' &&
                p.type !== 'customer' &&
                p.type !== 'supplier' &&
                p.type !== 'staff'
              ) {
                return false;
              }
              if (partiesSubTab === 'dealer' && p.type !== 'dealer') return false;
              if (partiesSubTab === 'wholesale' && p.type !== 'wholesale') return false;
              if (partiesSubTab === 'dealer_ledger' && p.type !== 'dealer' && p.type !== 'wholesale') {
                return false;
              }
              if (partiesSubTab === 'staff_ledger' && p.type !== 'staff') return false;
              const q = partiesSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                p.name.toLowerCase().includes(q) ||
                (p.phone || '').toLowerCase().includes(q) ||
                p.type.toLowerCase().includes(q)
              );
            });

            return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 m-0">
                    {partiesSubTab === 'dealer'
                      ? 'Dealer Master'
                      : partiesSubTab === 'wholesale'
                        ? 'Wholesale Parties'
                        : partiesSubTab === 'dealer_ledger'
                          ? 'Dealer Ledger'
                          : partiesSubTab === 'staff_ledger'
                            ? 'Staff Ledger'
                            : 'Customer Master (Customers & Suppliers)'}
                  </h2>
                  <p className="text-xs text-slate-500 m-0">
                    Auto-synced with Estimations, Sale Orders & Purchases for {activeFirm.name}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-white border border-slate-300 rounded-lg overflow-hidden shadow-xs">
                    <div className="relative flex items-center">
                      <Search className="h-3.5 w-3.5 text-slate-400 ml-2.5 shrink-0" />
                      <input
                        type="text"
                        value={partiesSearch}
                        onChange={(e) => setPartiesSearch(e.target.value)}
                        placeholder="Search party name, phone, type..."
                        className="w-48 sm:w-56 px-2 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                      />
                      {partiesSearch && (
                        <button
                          type="button"
                          onClick={() => setPartiesSearch('')}
                          className="px-1.5 text-slate-400 hover:text-slate-700"
                          title="Clear search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPartiesSearch((s) => s.trim())}
                      className="px-3 py-1.5 bg-[#1e2235] hover:bg-[#363c57] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Search className="h-3.5 w-3.5" /> Search
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPartyId(null);
                      setPartyForm({
                        name: '',
                        type:
                          partiesSubTab === 'dealer'
                            ? 'dealer'
                            : partiesSubTab === 'wholesale'
                              ? 'wholesale'
                              : 'customer',
                        phone: '',
                        email: '',
                        address: '',
                        gstin: '',
                        openingBalance: '0',
                        creditLimit: '250000',
                      });
                      setShowPartyModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Plus className="h-4 w-4" />
                    {partiesSubTab === 'dealer'
                      ? 'Add Dealer'
                      : partiesSubTab === 'wholesale'
                        ? 'Add Wholesale Party'
                        : 'Add Party'}
                  </button>
                </div>
              </div>

              {/* Sub-tab switcher pills */}
              <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs w-fit">
                {(
                  [
                    { id: 'customer', label: 'Customer Master' },
                    { id: 'dealer', label: 'Dealer Master' },
                    { id: 'wholesale', label: 'Wholesale Parties' },
                    { id: 'dealer_ledger', label: 'Dealer Ledger' },
                    { id: 'staff_ledger', label: 'Staff Ledger' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPartiesSubTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      partiesSubTab === t.id
                        ? 'bg-[#1e2235] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(() => {
                const isDealerTab =
                  partiesSubTab === 'dealer' ||
                  partiesSubTab === 'wholesale' ||
                  partiesSubTab === 'dealer_ledger';
                const activeCust =
                  filteredParties.find((p) => p.name === selectedPartyName) ||
                  filteredParties[0];
                const custTxs = activeCust
                  ? allTransactions.filter(
                      (tx) =>
                        (!isDealerTab || tx.type === 'Sale Order') &&
                        tx.party.trim().toLowerCase() === activeCust.name.trim().toLowerCase()
                    )
                  : [];
                return (
                  <div className="flex flex-col lg:flex-row gap-4 items-stretch min-h-[520px]">
                    {/* Left Master List (Vyapar-style) */}
                    <div className="w-full lg:w-80 shrink-0 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
                      <div className="p-2.5 border-b border-slate-200 bg-slate-50/70">
                        <div className="relative flex items-center">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5" />
                          <input
                            type="text"
                            value={partiesSearch}
                            onChange={(e) => setPartiesSearch(e.target.value)}
                            placeholder="Search Party Name"
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-12 px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                        <span className="col-span-8">Party Name</span>
                        <span className="col-span-4 text-right">Amount</span>
                      </div>
                      <div className="flex-1 overflow-y-auto max-h-[520px] divide-y divide-slate-100">
                        {filteredParties.map((p) => {
                          const isSelected = activeCust?.name === p.name;
                          const netAmt = p.receivable > 0 ? p.receivable : p.payable > 0 ? -p.payable : 0;
                          return (
                            <button
                              key={`${p.type}-${p.name}`}
                              type="button"
                              onClick={() => setSelectedPartyName(p.name)}
                              className={`w-full grid grid-cols-12 items-center px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-50/90 border-l-4 border-l-blue-600'
                                  : 'hover:bg-slate-50'
                              }`}
                            >
                              <span className="col-span-8 font-semibold text-slate-800 truncate pr-2">
                                {p.name}
                              </span>
                              <span
                                className={`col-span-4 text-right font-mono font-bold ${
                                  netAmt < 0 ? 'text-rose-600' : 'text-emerald-600'
                                }`}
                              >
                                {Math.abs(netAmt).toFixed(2)}
                              </span>
                            </button>
                          );
                        })}
                        {filteredParties.length === 0 && (
                          <div className="p-6 text-center text-xs text-slate-400">
                            No parties found in this category.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Detail & Transactions Pane */}
                    <div className="flex-1 min-w-0 flex flex-col gap-3">
                      {activeCust ? (
                        <>
                          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h3 className="text-base font-extrabold text-slate-900 m-0">
                                  {activeCust.name}
                                </h3>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    activeCust.type === 'customer'
                                      ? 'bg-blue-50 text-blue-700'
                                      : activeCust.type === 'dealer'
                                        ? 'bg-indigo-50 text-indigo-700'
                                        : activeCust.type === 'wholesale'
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : activeCust.type === 'staff'
                                            ? 'bg-purple-50 text-purple-700'
                                            : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {activeCust.type}
                                </span>
                                <div className="relative inline-block text-left align-middle">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const rowKey = `${activeCust.type}-${activeCust.name}`;
                                      setOpenPartyMenuKey((cur) => (cur === rowKey ? null : rowKey));
                                    }}
                                    title="More actions"
                                    aria-label="More actions"
                                    className="inline-flex items-center justify-center p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  >
                                    <MoreVertical className="h-4 w-4" />
                                  </button>
                                  {openPartyMenuKey === `${activeCust.type}-${activeCust.name}` && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute right-0 mt-1 w-32 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-40 text-left"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenPartyMenuKey(null);
                                          setEditingPartyId(activeCust.id || null);
                                          setPartyForm({
                                            name: activeCust.name,
                                            type: activeCust.type === 'staff' ? 'supplier' : activeCust.type,
                                            phone: activeCust.phone || '',
                                            email: activeCust.email || '',
                                            address: activeCust.address || '',
                                            gstin: activeCust.gstin || '',
                                            openingBalance: String(activeCust.openingBalance || 0),
                                            creditLimit: String(activeCust.creditLimit || 250000),
                                          });
                                          setShowPartyModal(true);
                                        }}
                                        className="w-full px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Edit
                                      </button>
                                      {activeCust.id && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenPartyMenuKey(null);
                                            handleDeleteParty(activeCust.id, activeCust.name);
                                          }}
                                          className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-mono">
                                <span>Phone: {activeCust.phone || '—'}</span>
                                {(() => {
                                  const matchedParty = firmParties.find(
                                    (p) => p.name.trim().toLowerCase() === activeCust.name.trim().toLowerCase()
                                  );
                                  const reps = Array.from(
                                    new Set(
                                      [
                                        ...custTxs.map(
                                          (tx) =>
                                            tx.rawOrder?.salesRep ||
                                            tx.rawOrder?.owner_name ||
                                            tx.rawEst?.sales ||
                                            tx.rawEst?.owner_name ||
                                            ''
                                        ),
                                        matchedParty?.owner_name || '',
                                      ]
                                        .map((s) => s.trim())
                                        .filter(Boolean)
                                    )
                                  );
                                  return (
                                    <span>
                                      · Sales Rep:{' '}
                                      <strong className="text-slate-700">
                                        {reps.length > 0 ? reps.join(', ') : '—'}
                                      </strong>
                                    </span>
                                  );
                                })()}
                                {activeCust.address && <span>· {activeCust.address}</span>}
                                {activeCust.gstin && <span>· GSTIN: {activeCust.gstin}</span>}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-mono font-bold">
                                Receivable: ₹{fmtINR(activeCust.receivable)}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPartyName(activeCust.name);
                                  setActiveReport(
                                    activeCust.type === 'dealer' || activeCust.type === 'wholesale'
                                      ? 'dealer_statement'
                                      : 'party_statement'
                                  );
                                  setSection('reports');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                              >
                                Statement →
                              </button>
                            </div>
                          </div>

                          <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex-1 flex flex-col overflow-hidden">
                            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
                              <h4 className="text-xs font-extrabold text-slate-800 m-0">
                                Transactions ({custTxs.length})
                              </h4>
                              <button
                                type="button"
                                onClick={() => {
                                  const header = ['Type', 'Number', 'Date', 'Total', 'Balance'];
                                  const rows = custTxs.map((tx) => [
                                    tx.type,
                                    tx.refNo,
                                    tx.date,
                                    tx.amount.toFixed(2),
                                    tx.balance.toFixed(2),
                                  ]);
                                  const csv = [header, ...rows]
                                    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
                                    .join('\n');
                                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                                  const url = URL.createObjectURL(blob);
                                  const a = document.createElement('a');
                                  a.href = url;
                                  a.download = `${activeCust.name.replace(/\s+/g, '_')}_Transactions.csv`;
                                  a.click();
                                  URL.revokeObjectURL(url);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel / CSV
                              </button>
                            </div>
                            <div className="overflow-x-auto flex-1">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                                  <tr>
                                    <th className="px-4 py-2.5">Type</th>
                                    <th className="px-4 py-2.5">Number</th>
                                    <th className="px-4 py-2.5">Date</th>
                                    <th className="px-4 py-2.5 text-right">Total</th>
                                    <th className="px-4 py-2.5 text-right">Balance</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {custTxs.map((tx) => {
                                    const canOpen =
                                      Boolean(tx.rawOrder || tx.rawEst) ||
                                      tx.type === 'Purchase' ||
                                      tx.type === 'Purchase Return' ||
                                      tx.type === 'Expense';
                                    const handleOpenTx = () => {
                                      if (tx.rawOrder) onOpenSaleOrderRecord(tx.rawOrder);
                                      else if (tx.rawEst) onOpenEstimationRecord(tx.rawEst);
                                      else if (tx.type === 'Purchase' || tx.type === 'Purchase Return') {
                                        setSection('purchases');
                                      } else if (tx.type === 'Expense') {
                                        setSection('expenses');
                                      }
                                    };
                                    return (
                                      <tr
                                        key={tx.id}
                                        onClick={canOpen ? handleOpenTx : undefined}
                                        title={canOpen ? `Click to open ${tx.type} ${tx.refNo}` : undefined}
                                        className={
                                          canOpen
                                            ? 'hover:bg-blue-50/60 cursor-pointer transition-colors'
                                            : 'hover:bg-slate-50'
                                        }
                                      >
                                        <td className="px-4 py-2.5 font-semibold text-slate-800">{tx.type}</td>
                                        <td
                                          className={`px-4 py-2.5 font-mono font-bold ${
                                            canOpen ? 'text-blue-700 hover:underline' : 'text-slate-900'
                                          }`}
                                        >
                                          {tx.refNo}
                                        </td>
                                        <td className="px-4 py-2.5 font-mono text-slate-600">{tx.date}</td>
                                        <td className="px-4 py-2.5 text-right font-mono font-bold">
                                          ₹{fmtINR(tx.amount)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                                          {tx.balance > 0 ? `₹${fmtINR(tx.balance)}` : '₹0.00'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                  {custTxs.length === 0 && (
                                    <tr>
                                      <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                                        No transactions for {activeCust.name} yet.
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-400">
                          Select a party from the left list to view details &amp; transactions.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
            );
          })()}

          {/* ---------------- 3. ITEMS ---------------- */}
          {section === 'items' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 m-0">
                    Items & National Steel Product Series
                  </h2>
                  <p className="text-xs text-slate-500 m-0">
                    Protected ST-A, ST-PL, W1–W10, KW, FW, Door Series & Saved Custom Products
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateAppMode('standard')}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    Open Standard Catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateAppMode('custom')}
                    className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    ST-A Custom Calculator
                  </button>
                  <button
                    type="button"
                    onClick={onOpenStPlModal}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
                  >
                    View ST-PL Price List
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    title: 'W1–W10 Window Series',
                    count: W02W_CATALOG.filter((i) => i.code.startsWith('W')).length,
                    desc: 'Single, Double, Triple & Multi-panel 16G Tata GI Windows',
                  },
                  {
                    title: 'KW & FW Series',
                    count: W02W_CATALOG.filter((i) => i.code.startsWith('KW') || i.code.startsWith('FW')).length,
                    desc: 'Kitchen Windows & French Windows with standard Rule 11 pricing',
                  },
                  {
                    title: 'Door Frame Series',
                    count: DOOR_FRAME_BASE_CATALOG.length,
                    desc: 'D1, DS, MD Main Door Frames (With & Without Sill)',
                  },
                ].map((cat) => (
                  <div key={cat.title} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                    <div className="text-xs font-bold text-blue-600">{cat.count} Catalog Models</div>
                    <div className="text-sm font-extrabold text-slate-900 mt-1">{cat.title}</div>
                    <div className="text-xs text-slate-500 mt-1">{cat.desc}</div>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-visible shadow-xs">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">
                    Saved ST-A Custom Products ({savedCustomProducts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateAppMode('saved')}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    Manage Saved Products →
                  </button>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="px-4 py-2.5">Product Name</th>
                      <th className="px-4 py-2.5">Frame Size</th>
                      <th className="px-4 py-2.5">Dimensions</th>
                      <th className="px-4 py-2.5 text-right">Saved Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {savedCustomProducts.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                          No saved custom products yet. Save one from ST-A Custom Mode.
                        </td>
                      </tr>
                    ) : (
                      savedCustomProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-bold text-slate-900">{p.productName}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{p.frameSize}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">
                            {p.width} × {p.height} cm
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                            ₹{fmtINR(p.savedFinalPrice)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- 4. SALE (6 SUB-MODULES) ---------------- */}
          {section === 'sale' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'estimate_quotation', label: 'Estimate/ Quotation' },
                      { id: 'sale_order', label: 'Sale Order' },
                      { id: 'sale_invoices', label: 'Sale Invoices' },
                      { id: 'proforma_invoice', label: 'Proforma Invoice' },
                      { id: 'payment_in', label: 'Payment-In' },
                      { id: 'payment_out', label: 'Payment-Out' },
                      { id: 'sale_return', label: 'Sale Return/ Credit Note' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSaleSubTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        saleSubTab === tab.id
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {saleSubTab === 'estimate_quotation' ? (
                    <button
                      type="button"
                      onClick={onNewEstimation}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Estimate/ Quotation
                    </button>
                  ) : saleSubTab === 'sale_invoices' ? (
                    <button
                      type="button"
                      onClick={() => (onNewTaxInvoice ? onNewTaxInvoice() : onNewSaleOrder())}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Tax Invoice
                    </button>
                  ) : saleSubTab === 'sale_order' ? (
                    <button
                      type="button"
                      onClick={onNewSaleOrder}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Sale Order
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowSaleEntryModal(saleSubTab)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" />{' '}
                      {saleSubTab === 'proforma_invoice'
                        ? 'Add Proforma Invoice'
                        : saleSubTab === 'payment_in'
                          ? 'Record Payment-In'
                          : saleSubTab === 'payment_out'
                            ? 'Record Payment-Out'
                            : 'Add Credit Note'}
                    </button>
                  )}
                </div>
              </div>

              {saleSubTab === 'estimate_quotation' && (() => {
                const now = new Date();
                const thisYear = String(now.getFullYear());
                const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

                const convertedByEstId = new Map<string, SavedSaleOrderRecord>();
                for (const so of allFirmSaleOrders) {
                  if (so.sourceEstId) convertedByEstId.set(so.sourceEstId, so);
                  if (so.sourceEstNo) convertedByEstId.set(so.sourceEstNo.trim().toLowerCase(), so);
                }

                const filteredEsts = firmEstimations.filter((e) => {
                  const dt = (e.date || e.createdAt || '').slice(0, 10);
                  if (!matchesSalePeriodDate(dt)) return false;
                  const q = estSearch.trim().toLowerCase();
                  if (q) {
                    const match =
                      (e.estNo || '').toLowerCase().includes(q) ||
                      (e.client || '').toLowerCase().includes(q) ||
                      (e.phone || '').toLowerCase().includes(q);
                    if (!match) return false;
                  }
                  return true;
                });

                let totalQuotesAmt = 0;
                let convertedAmt = 0;
                let openAmt = 0;
                for (const e of filteredEsts) {
                  const amt = Number(e.grandTotal) || 0;
                  totalQuotesAmt += amt;
                  const linked =
                    convertedByEstId.get(e.id) ||
                    convertedByEstId.get((e.estNo || '').trim().toLowerCase());
                  if (linked) convertedAmt += amt;
                  else openAmt += amt;
                }

                return (
                  <div className="space-y-4">
                    {/* Vyapar-style Estimate/Quotation Header + Filter + KPI Card */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-base font-extrabold text-slate-900 m-0 flex items-center gap-1.5">
                          <span>Estimate/Quotation</span>
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        </h3>
                        <button
                          type="button"
                          onClick={onNewEstimation}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Estimate
                        </button>
                      </div>

                      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="font-bold text-slate-500">Filter by :</span>
                        <select
                          value={estPeriodFilter}
                          onChange={(e) =>
                            setEstPeriodFilter(e.target.value as typeof estPeriodFilter)
                          }
                          className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-800 font-bold border border-blue-200 focus:outline-none"
                        >
                          <option value="today">Today</option>
                          <option value="yesterday">Yesterday</option>
                          <option value="this_week">This Week</option>
                          <option value="this_month">This Month</option>
                          <option value="this_year">This Year ({thisYear})</option>
                          <option value="all">All Time</option>
                          <option value="custom">Custom Date</option>
                        </select>
                        {estPeriodFilter === 'custom' && (
                          <div className="inline-flex items-center gap-1.5 bg-white border border-blue-200 rounded-full px-3 py-1">
                            <input
                              type="date"
                              value={saleDateFrom}
                              onChange={(e) => setSaleDateFrom(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={saleDateTo}
                              onChange={(e) => setSaleDateTo(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                          </div>
                        )}
                        <span className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-700 font-semibold border border-blue-200">
                          {activeFirm.name}
                        </span>
                      </div>

                      <div className="p-5">
                        <div className="inline-block min-w-[280px] rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3.5 shadow-2xs">
                          <div className="text-xs font-semibold text-slate-500">Total Quotations</div>
                          <div className="text-xl font-black font-mono text-slate-900 mt-1">
                            ₹ {fmtINR(totalQuotesAmt)}
                          </div>
                          <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-3 text-[11px] font-semibold">
                            <span className="text-slate-600">
                              Converted: <strong className="font-mono text-slate-900">₹ {fmtINR(convertedAmt)}</strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-600">
                              Open: <strong className="font-mono text-slate-900">₹ {fmtINR(openAmt)}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Vyapar-style Transactions Table */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-extrabold text-slate-900">Transactions</span>
                        <div className="relative w-64">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={estSearch}
                            onChange={(e) => setEstSearch(e.target.value)}
                            placeholder="Search party, ref no, phone..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="px-4 py-2.5">Date</th>
                              <th className="px-4 py-2.5">Reference no</th>
                              <th className="px-4 py-2.5">Party Name</th>
                              <th className="px-4 py-2.5">Sales Person</th>
                              <th className="px-4 py-2.5 text-right">Amount</th>
                              <th className="px-4 py-2.5 text-right">Balance</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredEsts.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                                  No estimations found. Click <strong>+ Add Estimate</strong> to create one.
                                </td>
                              </tr>
                            ) : (
                              filteredEsts.map((e, idx) => {
                                const linkedOrder =
                                  convertedByEstId.get(e.id) ||
                                  convertedByEstId.get((e.estNo || '').trim().toLowerCase());
                                const isConverted = Boolean(linkedOrder);
                                const dispDate = (e.date || '').includes('-')
                                  ? e.date.split('-').reverse().join('/')
                                  : e.date || '—';

                                return (
                                  <tr
                                    key={e.id}
                                    onClick={() => onOpenEstimationRecord(e)}
                                    className={`cursor-pointer transition-colors ${
                                      idx === 0
                                        ? 'bg-[#dbeafe]/50 hover:bg-[#dbeafe]/80'
                                        : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="px-4 py-3 font-mono text-slate-700 font-semibold">
                                      {dispDate}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-slate-600">
                                      {e.estNo || '—'}
                                    </td>
                                    <td className="px-4 py-3 font-bold text-slate-900">
                                      {e.client || 'Walk-in Client'}
                                    </td>
                                    <td className="px-4 py-3">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                                        {e.sales || e.owner_name || 'Admin'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                      ₹ {fmtINR(e.grandTotal)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                                      ₹ {fmtINR(linkedOrder ? linkedOrder.balanceDue : e.grandTotal)}
                                    </td>
                                    <td className="px-4 py-3 font-bold">
                                      {isConverted ? (
                                        <span className="text-blue-600">
                                          Sale Order ({linkedOrder?.orderNo})
                                        </span>
                                      ) : (
                                        <span className="text-amber-600">Open</span>
                                      )}
                                    </td>
                                    <td
                                      className="px-4 py-3 text-right"
                                      onClick={(ev) => ev.stopPropagation()}
                                    >
                                      {isConverted ? (
                                        <button
                                          type="button"
                                          onClick={() => linkedOrder && onOpenSaleOrderRecord(linkedOrder)}
                                          className="text-slate-400 hover:text-blue-600 font-semibold text-xs"
                                        >
                                          Converted
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => onConvertEstimationToSaleOrder?.(e)}
                                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold text-xs"
                                        >
                                          <span>Convert</span>
                                          <ChevronDown className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {saleSubTab === 'sale_invoices' && (() => {
                const thisYear = String(new Date().getFullYear());
                const q = estSearch.trim().toLowerCase();
                const firmTaxInvoices = (erpState.taxInvoices || []).filter((inv) => {
                  if (inv.firmId !== erpState.activeFirmId) return false;
                  if (!canUserAccessRecord(activeUser, inv.owner_id)) return false;
                  if (effectiveOwnerFilter && inv.owner_id !== effectiveOwnerFilter) return false;
                  if (!matchesSalePeriodDate(inv.invoiceDate)) return false;
                  if (q) {
                    const match =
                      (inv.invoiceNo || '').toLowerCase().includes(q) ||
                      (inv.client || '').toLowerCase().includes(q) ||
                      (inv.phone || '').toLowerCase().includes(q);
                    if (!match) return false;
                  }
                  return true;
                });
                const totalInvAmt = firmTaxInvoices.reduce((s, i) => s + (Number(i.grandTotal) || 0), 0);
                const receivedInvAmt = firmTaxInvoices.reduce((s, i) => s + (Number(i.receivedAmount) || 0), 0);
                const dueInvAmt = firmTaxInvoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0);
                return (
                  <div className="space-y-4">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-base font-extrabold text-slate-900 m-0 flex items-center gap-1.5">
                          <span>Sale Invoices</span>
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        </h3>
                        <button
                          type="button"
                          onClick={() => (onNewTaxInvoice ? onNewTaxInvoice() : onNewSaleOrder())}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Tax Invoice
                        </button>
                      </div>
                      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="font-bold text-slate-500">Filter by :</span>
                        <select
                          value={estPeriodFilter}
                          onChange={(e) => setEstPeriodFilter(e.target.value as typeof estPeriodFilter)}
                          className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-800 font-bold border border-blue-200 focus:outline-none"
                        >
                          <option value="today">Today</option>
                          <option value="yesterday">Yesterday</option>
                          <option value="this_week">This Week</option>
                          <option value="this_month">This Month</option>
                          <option value="this_year">This Year ({thisYear})</option>
                          <option value="all">All Time</option>
                          <option value="custom">Custom Date</option>
                        </select>
                        {estPeriodFilter === 'custom' && (
                          <div className="inline-flex items-center gap-1.5 bg-white border border-blue-200 rounded-full px-3 py-1">
                            <input
                              type="date"
                              value={saleDateFrom}
                              onChange={(e) => setSaleDateFrom(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={saleDateTo}
                              onChange={(e) => setSaleDateTo(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                          </div>
                        )}
                        <span className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-700 font-semibold border border-blue-200">
                          {activeFirm.name}
                        </span>
                      </div>
                      <div className="p-5">
                        <div className="inline-block min-w-[280px] rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3.5 shadow-2xs">
                          <div className="text-xs font-semibold text-slate-500">Total Sale Invoices</div>
                          <div className="text-xl font-black font-mono text-slate-900 mt-1">
                            ₹ {fmtINR(totalInvAmt)}
                          </div>
                          <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-3 text-[11px] font-semibold">
                            <span className="text-slate-600">
                              Received: <strong className="font-mono text-emerald-700">₹ {fmtINR(receivedInvAmt)}</strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-600">
                              Due: <strong className="font-mono text-amber-700">₹ {fmtINR(dueInvAmt)}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-extrabold text-slate-900">Transactions</span>
                        <div className="relative w-64">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={estSearch}
                            onChange={(e) => setEstSearch(e.target.value)}
                            placeholder="Search party, ref no, phone..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="px-4 py-2.5">Date</th>
                              <th className="px-4 py-2.5">Reference no</th>
                              <th className="px-4 py-2.5">Party Name</th>
                              <th className="px-4 py-2.5">Sales Person</th>
                              <th className="px-4 py-2.5 text-right">Amount</th>
                              <th className="px-4 py-2.5 text-right">Balance</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {firmTaxInvoices.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                                  No Tax Invoices found. Convert any Sale Order or click <strong>+ Add Tax Invoice</strong>.
                                </td>
                              </tr>
                            ) : (
                              firmTaxInvoices.map((inv, idx) => {
                                const dispDate = (inv.invoiceDate || '').includes('-')
                                  ? inv.invoiceDate.split('-').reverse().join('/')
                                  : inv.invoiceDate || '—';
                                return (
                                  <tr
                                    key={inv.id}
                                    onClick={() => onOpenTaxInvoiceRecord?.(inv)}
                                    className={`cursor-pointer transition-colors ${
                                      idx === 0 ? 'bg-[#dbeafe]/50 hover:bg-[#dbeafe]/80' : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="px-4 py-3 font-mono text-slate-700 font-semibold">{dispDate}</td>
                                    <td className="px-4 py-3 font-mono text-slate-600">{inv.invoiceNo}</td>
                                    <td className="px-4 py-3 font-bold text-slate-900">{inv.client}</td>
                                    <td className="px-4 py-3">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                                        {inv.owner_name || 'Admin'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                      ₹ {fmtINR(inv.grandTotal)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                                      ₹ {fmtINR(inv.balanceDue)}
                                    </td>
                                    <td className="px-4 py-3 font-bold">
                                      {inv.balanceDue <= 0 ? (
                                        <span className="text-emerald-600">Paid</span>
                                      ) : (
                                        <span className="text-amber-600">Due</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => onOpenTaxInvoiceRecord?.(inv)}
                                          className="text-blue-600 hover:text-blue-800 font-bold text-xs"
                                        >
                                          Open
                                        </button>
                                        {activeUser.permissions.canDeleteRecords && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (!window.confirm(`Delete Tax Invoice ${inv.invoiceNo}?`)) return;
                                              let next: ErpState = {
                                                ...erpState,
                                                taxInvoices: (erpState.taxInvoices || []).filter((x) => x.id !== inv.id),
                                              };
                                              next = appendAuditLog(next, 'Tax Invoice', 'Deleted', inv.invoiceNo);
                                              saveErpState(next);
                                              onChangeErpState(next);
                                              showToast(`Deleted Tax Invoice ${inv.invoiceNo}`);
                                            }}
                                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                                            title="Delete Tax Invoice"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {saleSubTab === 'sale_order' && (() => {
                const thisYear = String(new Date().getFullYear());
                const q = estSearch.trim().toLowerCase();
                const invoiceByOrderKey = new Map<string, ErpTaxInvoice>();
                for (const inv of erpState.taxInvoices || []) {
                  if (inv.firmId !== erpState.activeFirmId) continue;
                  if (inv.sourceOrderId) invoiceByOrderKey.set(inv.sourceOrderId, inv);
                  if (inv.sourceOrderNo) {
                    invoiceByOrderKey.set(inv.sourceOrderNo.trim().toLowerCase(), inv);
                  }
                }
                const filteredSaleOrders = firmSaleOrders.filter((o) => {
                  const dt = (o.orderDate || o.createdAt || '').slice(0, 10);
                  if (!matchesSalePeriodDate(dt)) return false;
                  if (q) {
                    const match =
                      (o.orderNo || '').toLowerCase().includes(q) ||
                      (o.client || '').toLowerCase().includes(q) ||
                      (o.phone || '').toLowerCase().includes(q);
                    if (!match) return false;
                  }
                  return true;
                });
                const totalSoAmt = filteredSaleOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
                const receivedSoAmt = filteredSaleOrders.reduce((s, o) => s + (Number(o.advancePaid) || 0), 0);
                const dueSoAmt = filteredSaleOrders.reduce((s, o) => s + (Number(o.balanceDue) || 0), 0);
                return (
                  <div className="space-y-4">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-base font-extrabold text-slate-900 m-0 flex items-center gap-1.5">
                          <span>Sale Order</span>
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onNavigateAppMode('saved_sale_orders')}
                            className="px-3 py-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-blue-600"
                          >
                            Open Saved Orders →
                          </button>
                          <button
                            type="button"
                            onClick={onNewSaleOrder}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Sale Order
                          </button>
                        </div>
                      </div>
                      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="font-bold text-slate-500">Filter by :</span>
                        <select
                          value={estPeriodFilter}
                          onChange={(e) => setEstPeriodFilter(e.target.value as typeof estPeriodFilter)}
                          className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-800 font-bold border border-blue-200 focus:outline-none"
                        >
                          <option value="today">Today</option>
                          <option value="yesterday">Yesterday</option>
                          <option value="this_week">This Week</option>
                          <option value="this_month">This Month</option>
                          <option value="this_year">This Year ({thisYear})</option>
                          <option value="all">All Time</option>
                          <option value="custom">Custom Date</option>
                        </select>
                        {estPeriodFilter === 'custom' && (
                          <div className="inline-flex items-center gap-1.5 bg-white border border-blue-200 rounded-full px-3 py-1">
                            <input
                              type="date"
                              value={saleDateFrom}
                              onChange={(e) => setSaleDateFrom(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={saleDateTo}
                              onChange={(e) => setSaleDateTo(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                          </div>
                        )}
                        <span className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-700 font-semibold border border-blue-200">
                          {activeFirm.name}
                        </span>
                      </div>
                      <div className="p-5">
                        <div className="inline-block min-w-[280px] rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3.5 shadow-2xs">
                          <div className="text-xs font-semibold text-slate-500">Total Sale Orders</div>
                          <div className="text-xl font-black font-mono text-slate-900 mt-1">
                            ₹ {fmtINR(totalSoAmt)}
                          </div>
                          <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-3 text-[11px] font-semibold">
                            <span className="text-slate-600">
                              Received: <strong className="font-mono text-emerald-700">₹ {fmtINR(receivedSoAmt)}</strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-600">
                              Balance: <strong className="font-mono text-amber-700">₹ {fmtINR(dueSoAmt)}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-extrabold text-slate-900">Transactions</span>
                        <div className="relative w-64">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={estSearch}
                            onChange={(e) => setEstSearch(e.target.value)}
                            placeholder="Search party, ref no, phone..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="px-4 py-2.5">Date</th>
                              <th className="px-4 py-2.5">Reference no</th>
                              <th className="px-4 py-2.5">Party Name</th>
                              <th className="px-4 py-2.5">Sales Person</th>
                              <th className="px-4 py-2.5 text-right">Amount</th>
                              <th className="px-4 py-2.5 text-right">Balance</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredSaleOrders.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                                  No Sale Orders found. Confirm an Estimation or click <strong>+ Add Sale Order</strong>.
                                </td>
                              </tr>
                            ) : (
                              filteredSaleOrders.map((o, idx) => {
                                const linkedInvoice =
                                  invoiceByOrderKey.get(o.id) ||
                                  invoiceByOrderKey.get((o.orderNo || '').trim().toLowerCase());
                                const isConverted = Boolean(linkedInvoice);
                                const dispDate = (o.orderDate || '').includes('-')
                                  ? o.orderDate.split('-').reverse().join('/')
                                  : o.orderDate || '—';
                                return (
                                  <tr
                                    key={o.id}
                                    onClick={() => onOpenSaleOrderRecord(o)}
                                    className={`cursor-pointer transition-colors ${
                                      idx === 0 ? 'bg-[#dbeafe]/50 hover:bg-[#dbeafe]/80' : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="px-4 py-3 font-mono text-slate-700 font-semibold">{dispDate}</td>
                                    <td className="px-4 py-3 font-mono text-slate-600">{o.orderNo}</td>
                                    <td className="px-4 py-3 font-bold text-slate-900">{o.client}</td>
                                    <td className="px-4 py-3">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                                        {o.owner_name || 'Admin'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                      ₹ {fmtINR(o.grandTotal)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                                      ₹ {fmtINR(o.balanceDue)}
                                    </td>
                                    <td className="px-4 py-3 font-bold">
                                      {isConverted ? (
                                        <span className="text-blue-600">Tax Invoice ({linkedInvoice?.invoiceNo})</span>
                                      ) : (
                                        <span className="text-amber-600">Open</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => openComplaintModalForOrder(o)}
                                          className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold"
                                          title={`Register Complaint for ${o.orderNo}`}
                                        >
                                          Complaint
                                        </button>
                                        {getOrderReturnSummary(o).isFullyReturned ? (
                                          <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 text-[11px] font-bold">
                                            Returned
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => openReturnModalForOrder(o)}
                                            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold"
                                            title={`Record Sale Return for ${o.orderNo}`}
                                          >
                                            Return
                                          </button>
                                        )}
                                        {isConverted ? (
                                          <button
                                            type="button"
                                            onClick={() => linkedInvoice && onOpenTaxInvoiceRecord?.(linkedInvoice)}
                                            className="text-slate-400 hover:text-blue-600 font-semibold text-xs"
                                          >
                                            Converted
                                          </button>
                                        ) : onConvertOrderToTaxInvoice ? (
                                          <button
                                            type="button"
                                            onClick={() => onConvertOrderToTaxInvoice(o)}
                                            className="text-blue-600 hover:text-blue-800 font-bold text-xs"
                                          >
                                            Convert
                                          </button>
                                        ) : null}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {(saleSubTab === 'proforma_invoice' ||
                saleSubTab === 'payment_in' ||
                saleSubTab === 'payment_out' ||
                saleSubTab === 'sale_return') && (() => {
                const thisYear = String(new Date().getFullYear());
                const q = estSearch.trim().toLowerCase();
                const tabTitleMap = {
                  proforma_invoice: { title: 'Proforma Invoice', addLabel: 'Add Proforma', totalLabel: 'Total Proforma' },
                  payment_in: { title: 'Payment-In', addLabel: 'Add Payment-In', totalLabel: 'Total Payment-In' },
                  payment_out: { title: 'Payment-Out', addLabel: 'Add Payment-Out', totalLabel: 'Total Payment-Out' },
                  sale_return: { title: 'Sale Return / Credit Note', addLabel: 'Add Sale Return', totalLabel: 'Total Sale Returns' },
                }[saleSubTab];
                const filteredEntries = firmSaleEntries.filter((x) => {
                  if (x.kind !== saleSubTab) return false;
                  if (!matchesSalePeriodDate(x.date)) return false;
                  if (q) {
                    const match =
                      (x.refNo || '').toLowerCase().includes(q) ||
                      (x.partyName || '').toLowerCase().includes(q) ||
                      (x.phone || '').toLowerCase().includes(q) ||
                      (x.notes || '').toLowerCase().includes(q);
                    if (!match) return false;
                  }
                  return true;
                });
                const totalEntriesAmt = filteredEntries.reduce((s, e) => s + (Number(e.amount) || 0), 0);
                return (
                  <div className="space-y-4">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-base font-extrabold text-slate-900 m-0 flex items-center gap-1.5">
                          <span>{tabTitleMap.title}</span>
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            if (saleSubTab === 'sale_return') openReturnModalForOrder();
                            else setShowSaleEntryModal(saleSubTab);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
                        >
                          <Plus className="h-3.5 w-3.5" /> {tabTitleMap.addLabel}
                        </button>
                      </div>
                      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="font-bold text-slate-500">Filter by :</span>
                        <select
                          value={estPeriodFilter}
                          onChange={(e) => setEstPeriodFilter(e.target.value as typeof estPeriodFilter)}
                          className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-800 font-bold border border-blue-200 focus:outline-none"
                        >
                          <option value="today">Today</option>
                          <option value="yesterday">Yesterday</option>
                          <option value="this_week">This Week</option>
                          <option value="this_month">This Month</option>
                          <option value="this_year">This Year ({thisYear})</option>
                          <option value="all">All Time</option>
                          <option value="custom">Custom Date</option>
                        </select>
                        {estPeriodFilter === 'custom' && (
                          <div className="inline-flex items-center gap-1.5 bg-white border border-blue-200 rounded-full px-3 py-1">
                            <input
                              type="date"
                              value={saleDateFrom}
                              onChange={(e) => setSaleDateFrom(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={saleDateTo}
                              onChange={(e) => setSaleDateTo(e.target.value)}
                              className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                            />
                          </div>
                        )}
                        <span className="px-3 py-1.5 rounded-full bg-[#dbeafe]/70 text-slate-700 font-semibold border border-blue-200">
                          {activeFirm.name}
                        </span>
                      </div>
                      <div className="p-5">
                        <div className="inline-block min-w-[280px] rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3.5 shadow-2xs">
                          <div className="text-xs font-semibold text-slate-500">{tabTitleMap.totalLabel}</div>
                          <div className="text-xl font-black font-mono text-slate-900 mt-1">
                            ₹ {fmtINR(totalEntriesAmt)}
                          </div>
                          <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-3 text-[11px] font-semibold">
                            <span className="text-slate-600">
                              Records: <strong className="font-mono text-slate-900">{filteredEntries.length}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-extrabold text-slate-900">Transactions</span>
                        <div className="relative w-64">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={estSearch}
                            onChange={(e) => setEstSearch(e.target.value)}
                            placeholder="Search party, ref no, phone..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="px-4 py-2.5">Date</th>
                              <th className="px-4 py-2.5">Reference no</th>
                              <th className="px-4 py-2.5">Party Name</th>
                              <th className="px-4 py-2.5">Mode</th>
                              <th className="px-4 py-2.5 text-right">Amount</th>
                              <th className="px-4 py-2.5">Status</th>
                              {activeUser.permissions.canDeleteRecords && (
                                <th className="px-4 py-2.5 text-right">Actions</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredEntries.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={activeUser.permissions.canDeleteRecords ? 7 : 6}
                                  className="px-4 py-10 text-center text-slate-400"
                                >
                                  No entries found. Click <strong>+ {tabTitleMap.addLabel}</strong> to create one.
                                </td>
                              </tr>
                            ) : (
                              filteredEntries.map((entry, idx) => {
                                const dispDate = (entry.date || '').includes('-')
                                  ? entry.date.split('-').reverse().join('/')
                                  : entry.date || '—';
                                return (
                                  <tr
                                    key={entry.id}
                                    className={`transition-colors ${
                                      idx === 0 ? 'bg-[#dbeafe]/50 hover:bg-[#dbeafe]/80' : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="px-4 py-3 font-mono text-slate-700 font-semibold">{dispDate}</td>
                                    <td className="px-4 py-3 font-mono text-slate-600">{entry.refNo}</td>
                                    <td className="px-4 py-3">
                                      <div className="font-bold text-slate-900">{entry.partyName}</div>
                                      {entry.notes && (
                                        <div className="text-[10px] text-slate-500">{entry.notes}</div>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">{entry.paymentMode}</td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                      ₹ {fmtINR(entry.amount)}
                                    </td>
                                    <td className="px-4 py-3 font-bold">
                                      {entry.kind === 'sale_return' ? (
                                        <span
                                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                            entry.returnVerificationStatus === 'rejected'
                                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                                              : entry.returnVerificationStatus === 'pending'
                                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          }`}
                                        >
                                          {entry.returnVerificationStatus === 'rejected'
                                            ? 'Rejected'
                                            : entry.returnVerificationStatus === 'pending'
                                              ? 'Pending Admin Verification'
                                              : 'Verified'}
                                        </span>
                                      ) : (
                                        <span className="text-emerald-600">Recorded</span>
                                      )}
                                    </td>
                                    {activeUser.permissions.canDeleteRecords && (
                                      <td className="px-4 py-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSaleEntry(entry)}
                                          className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                                          title={`Delete ${entry.refNo}`}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ---------------- 5. PURCHASE & EXPENSE ---------------- */}
          {section === 'purchase' && (
            <div className="space-y-4">
              {purchaseSubTab === 'expenses' ? (
                <ExpensesModule
                  erpState={erpState}
                  onChangeErpState={onChangeErpState}
                  openAddExpenseTrigger={addExpenseTrigger}
                  onToast={showToast}
                />
              ) : purchaseSubTab === 'purchase_return' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 m-0">
                        Purchase Return / Debit Note
                      </h2>
                      <p className="text-xs text-slate-500 m-0">
                        Automatically synced from verified Sale Returns &amp; manual supplier purchase returns
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPurchaseSubTab('purchases')}
                        className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                      >
                        Purchase Bills
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPurchaseForm((prev) => ({
                            ...prev,
                            type: 'purchase_return',
                            category: 'Purchase Return / Debit Note',
                          }));
                          setShowPurchaseModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                      >
                        <Plus className="h-4 w-4" /> Add Purchase Return
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const purchaseReturnsOnly = firmPurchases.filter((p) => p.type === 'purchase_return');
                    const totalReturnAmt = purchaseReturnsOnly.reduce(
                      (s, p) => s + (Number(p.totalAmount) || 0),
                      0
                    );
                    const autoFromSalesCount = purchaseReturnsOnly.filter((p) => Boolean(p.sourceReturnId)).length;
                    return (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                            <div className="text-[11px] font-bold text-slate-500 uppercase">Purchase Returns</div>
                            <div className="text-lg font-black text-slate-900 mt-0.5">{purchaseReturnsOnly.length}</div>
                            <div className="text-[10px] text-rose-600 font-semibold mt-0.5">
                              {autoFromSalesCount} auto from Sale Returns
                            </div>
                          </div>
                          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 shadow-xs">
                            <div className="text-[11px] font-bold text-rose-700 uppercase">Total Purchase Return</div>
                            <div className="text-lg font-black font-mono text-rose-700 mt-0.5">
                              ₹{fmtINR(totalReturnAmt)}
                            </div>
                          </div>
                          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 shadow-xs">
                            <div className="text-[11px] font-bold text-blue-700 uppercase">P&amp;L Cost Reduction</div>
                            <div className="text-xs font-semibold text-blue-800 mt-1">
                              Automatically deducted from Total Direct Purchases
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 overflow-visible shadow-xs">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                              <tr>
                                <th className="px-4 py-3">Date</th>
                                <th className="px-4 py-3">Return No</th>
                                <th className="px-4 py-3">Order / Supplier</th>
                                <th className="px-4 py-3">Linked Sale Return / Notes</th>
                                <th className="px-4 py-3 text-right">Return Amount (₹)</th>
                                <th className="px-4 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {purchaseReturnsOnly.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                                    No purchase returns yet. Verified Sale Returns automatically create a Purchase Return here.
                                  </td>
                                </tr>
                              ) : (
                                purchaseReturnsOnly.map((p) => (
                                  <tr key={p.id} className="hover:bg-slate-50">
                                    <td className="px-4 py-2.5 text-slate-500">{p.date}</td>
                                    <td className="px-4 py-2.5 font-mono font-bold text-rose-700">{p.billNo}</td>
                                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                                      {p.partyName}
                                      {p.sourceOrderNo && (
                                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">
                                          {p.sourceOrderNo}
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 text-slate-600">{p.notes || p.category}</td>
                                    <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-700">
                                      ₹{fmtINR(p.totalAmount)}
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                      {activeUser.permissions.canDeleteRecords && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeletePurchase(p.id)}
                                          className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                                          title="Delete Purchase Return"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </>
                    );
                  })()}
                </>
              ) : (
                <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 m-0">Purchase Bills</h2>
                  <p className="text-xs text-slate-500 m-0">
                    Auto-connected converted Sale Order base prices &amp; manual supplier bills
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPurchaseSubTab('expenses')}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                  >
                    Switch to Expenses
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPurchaseModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Plus className="h-4 w-4" /> Add Purchase Bill
                  </button>
                </div>
              </div>

              {(() => {
                const purchaseBillsOnly = firmPurchases.filter((p) => p.type === 'purchase');
                const totalBasePurchase = purchaseBillsOnly.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
                const totalPaid = purchaseBillsOnly.reduce((s, p) => s + (Number(p.paidAmount) || 0), 0);
                const totalPayable = purchaseBillsOnly.reduce((s, p) => s + (Number(p.balanceDue) || 0), 0);
                const autoLinkedCount = purchaseBillsOnly.filter((p) => Boolean(p.sourceOrderId)).length;
                return (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-slate-500 uppercase">Purchase Bills</div>
                        <div className="text-lg font-black text-slate-900 mt-0.5">{purchaseBillsOnly.length}</div>
                        <div className="text-[10px] text-blue-600 font-semibold mt-0.5">
                          {autoLinkedCount} auto from Sale Orders
                        </div>
                      </div>
                      <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-blue-700 uppercase">Total Purchase / Base Cost</div>
                        <div className="text-lg font-black font-mono text-blue-800 mt-0.5">
                          ₹{fmtINR(totalBasePurchase)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-emerald-700 uppercase">Paid Amount</div>
                        <div className="text-lg font-black font-mono text-emerald-700 mt-0.5">
                          ₹{fmtINR(totalPaid)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-rose-700 uppercase">Pending Payable</div>
                        <div className="text-lg font-black font-mono text-rose-600 mt-0.5">
                          ₹{fmtINR(totalPayable)}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 overflow-visible shadow-xs">
                <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Bill No</th>
                            <th className="px-4 py-3">Order / Supplier</th>
                            <th className="px-4 py-3 text-right">Purchase / Base Price</th>
                            <th className="px-4 py-3 text-right">Paid</th>
                            <th className="px-4 py-3 text-right">Payable</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {purchaseBillsOnly.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                                No purchase bills yet. Convert an Estimation to Sale Order or click "+ Add Purchase Bill".
                              </td>
                            </tr>
                          ) : (
                            purchaseBillsOnly.map((p) => {
                              const marginDiff =
                                p.saleOrderTotal && p.saleOrderTotal > p.totalAmount
                                  ? p.saleOrderTotal - p.totalAmount
                                  : 0;
                              return (
                                <tr key={p.id} className="hover:bg-slate-50">
                                  <td className="px-4 py-2.5 font-mono text-slate-600">{p.date}</td>
                                  <td className="px-4 py-2.5">
                                    <div className="font-mono font-bold text-slate-900">{p.billNo}</div>
                                    {p.sourceOrderNo && (
                                      <span className="inline-flex items-center px-1.5 py-0.5 mt-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                                        Auto • {p.sourceOrderNo}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="font-bold text-slate-900">{p.partyName}</div>
                                    <div className="text-[10px] text-slate-500">
                                      {p.category}
                                      {p.saleOrderTotal ? (
                                        <span className="ml-1.5 text-emerald-700 font-semibold">
                                          • Sale: ₹{fmtINR(p.saleOrderTotal)}
                                          {marginDiff > 0 ? ` (Margin: +₹${fmtINR(marginDiff)})` : ''}
                                        </span>
                                      ) : null}
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                                    ₹{fmtINR(p.totalAmount)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                                    ₹{fmtINR(p.paidAmount)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">
                                    {p.balanceDue > 0 ? (
                                      `₹${fmtINR(p.balanceDue)}`
                                    ) : (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                        Paid
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 text-right space-x-2">
                                    {p.balanceDue > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => handleMarkPurchasePaid(p.id)}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[10px]"
                                      >
                                        <Check className="h-3 w-3" /> Mark Paid
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePurchase(p.id)}
                                      className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                                      title="Delete"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
                </>
              )}
            </div>
          )}

          {/* ---------------- 6. GROW YOUR BUSINESS ---------------- */}
          {section === 'grow' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <MessageCircle className="h-7 w-7 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900 m-0">WhatsApp Quotation Automation</h3>
                <p className="text-xs text-slate-600 m-0">
                  Status: <strong>{waReady ? 'Connected & Ready' : 'Not Configured'}</strong>. Send branded
                  NMF01/NMF02 PDFs directly to clients.
                </p>
                <button
                  type="button"
                  onClick={onOpenWhatsAppSettings}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  Configure WhatsApp API
                </button>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <Rocket className="h-7 w-7 text-blue-600" />
                <h3 className="text-sm font-extrabold text-slate-900 m-0">Conversion Funnel</h3>
                <p className="text-xs text-slate-600 m-0">
                  <strong>{kpis.conversionPct}%</strong> of estimations converted into confirmed Sale Orders.
                  Follow up on pending quotes to boost revenue.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateAppMode('saved_estimations')}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold"
                >
                  Review Pending Estimations
                </button>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <Sparkles className="h-7 w-7 text-violet-600" />
                <h3 className="text-sm font-extrabold text-slate-900 m-0">AI Quotation Assistants</h3>
                <p className="text-xs text-slate-600 m-0">
                  Use Gemini Ask AI & ChatGPT Plugin for rapid custom fabrication math and client proposals.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onOpenAskAi}
                    className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                  >
                    Ask AI
                  </button>
                  <button
                    type="button"
                    onClick={onOpenChatGpt}
                    className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                  >
                    ChatGPT Plugin
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------- 7. CASH & BANK (BANKS + CASH IN HAND) ---------------- */}
          {section === 'cash_bank' && (
            <CashBankModule
              erpState={erpState}
              subTab={cashBankSubTab}
              onChangeSubTab={setCashBankSubTab}
              onChangeErpState={onChangeErpState}
              firmSaleOrders={firmSaleOrders}
              firmPurchases={firmPurchases}
              firmSaleEntries={firmSaleEntries}
              openAddBankTrigger={addBankTrigger}
              openAdjustCashTrigger={adjustCashTrigger}
              onToast={showToast}
            />
          )}

          {/* ---------------- 8. REPORTS ---------------- */}
          {section === 'reports' && (
            <ReportsCenter
              activeFirm={activeFirm}
              isAdmin={isAdmin}
              erpState={erpState}
              activeReport={activeReport}
              onChangeActiveReport={setActiveReport}
              firmSaleOrders={firmSaleOrders}
              allFirmSaleOrders={allFirmSaleOrders}
              firmEstimations={firmEstimations}
              firmPurchases={firmPurchases}
              firmSaleEntries={firmSaleEntries}
              savedCustomProducts={savedCustomProducts}
              allTransactions={allTransactions}
            />
          )}

          {/* ---------------- 8B. LEGACY REPORTS (hidden) ---------------- */}
          {false && section === 'reports' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {MOST_USED_REPORTS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveReport(r.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        activeReport === r.id
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {r.title}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (activeReport === 'delivery_report') {
                      const trackingRaw = localStorage.getItem('nsdw_smart_delivery_tracking_v1');
                      const trackingMap = trackingRaw ? JSON.parse(trackingRaw) : {};
                      exportCsv(
                        'Smart_Delivery_Report.csv',
                        ['Order No', 'Customer', 'Location', 'Order Date', 'Due Date', 'Status', 'Actual Delivery Date'],
                        firmSaleOrders.filter(isSaleOrderAdminVerified).map((o) => {
                          const tr = trackingMap[o.id];
                          return [
                            o.orderNo,
                            o.client,
                            o.location || '',
                            o.orderDate,
                            o.dueDate,
                            tr?.delivered ? 'Delivered' : 'Pending',
                            tr?.actualDeliveryDate || '',
                          ];
                        })
                      );
                    } else if (activeReport === 'estimation_report') {
                      exportCsv(
                        'Estimation_Report.csv',
                        ['Est No', 'Date', 'Client', 'Phone', 'Qty', 'Grand Total'],
                        firmEstimations.map((e) => [e.estNo, e.date, e.client, e.phone, e.totalQty, e.grandTotal])
                      );
                    } else if (activeReport === 'sale_report') {
                      exportCsv(
                        'Sale_Report.csv',
                        ['Order No', 'Date', 'Client', 'Grand Total', 'Advance', 'Balance Due'],
                        firmSaleOrders.map((o) => [
                          o.orderNo,
                          o.orderDate,
                          o.client,
                          o.grandTotal,
                          o.advancePaid,
                          o.balanceDue,
                        ])
                      );
                    } else if (activeReport === 'total_receivable') {
                      exportCsv(
                        'Total_Receivable_Report.csv',
                        ['Order No', 'Date', 'Client', 'Phone', 'Grand Total', 'Advance Paid', 'Receivable Balance'],
                        firmSaleOrders
                          .filter((o) => o.balanceDue > 0)
                          .map((o) => [
                            o.orderNo,
                            o.orderDate,
                            o.client,
                            o.phone || '',
                            o.grandTotal,
                            o.advancePaid,
                            o.balanceDue,
                          ])
                      );
                    } else if (activeReport === 'advance_verification_report') {
                      exportCsv(
                        'Advance_Verification_Report.csv',
                        ['Order No', 'Order Date', 'Client', 'Payment Type', 'Order Total', 'Advance Paid', 'Balance Due', 'Status', 'Entered By', 'Verified By'],
                        allFirmSaleOrders
                          .filter((o) => Number(o.advancePaid) > 0 || o.advanceVerificationStatus === 'rejected')
                          .map((o) => [
                            o.orderNo,
                            o.orderDate,
                            o.client,
                            o.paymentType || 'Cash',
                            o.grandTotal,
                            o.advancePaid,
                            o.balanceDue,
                            o.advanceVerificationStatus || 'verified',
                            o.advanceReportedBy || '',
                            o.advanceVerifiedBy || '',
                          ])
                      );
                    } else if (activeReport === 'daybook') {
                      exportCsv(
                        `Daybook_${daybookDate || 'All'}.csv`,
                        ['Date', 'Name', 'Type', 'Payment Type', 'Total', 'Money In', 'Money Out'],
                        daybookRows.map((r) => [
                          r.date,
                          r.name,
                          r.type,
                          r.paymentType,
                          r.total,
                          r.moneyIn ?? '',
                          r.moneyOut ?? '',
                        ])
                      );
                    } else if (activeReport === 'bank_report') {
                      exportCsv(
                        `Bank_Report_${reportPeriod}.csv`,
                        ['Date', 'Bank Account', 'Type', 'Particulars', 'Credit (In)', 'Debit (Out)'],
                        bankReportData.rows.map((r) => [
                          r.date,
                          r.bankName,
                          r.type,
                          r.particulars,
                          r.credit || '',
                          r.debit || '',
                        ])
                      );
                    } else if (activeReport === 'cash_report') {
                      exportCsv(
                        `Cash_Report_${reportPeriod}.csv`,
                        ['Date', 'Type', 'Particulars', 'Cash In', 'Cash Out'],
                        cashReportData.rows.map((r) => [
                          r.date,
                          r.type,
                          r.particulars,
                          r.cashIn || '',
                          r.cashOut || '',
                        ])
                      );
                    } else if (activeReport === 'expenses_report') {
                      exportCsv(
                        `Expenses_Report_${reportPeriod}.csv`,
                        ['Date', 'Category', 'Party / Staff', 'Bill / Ref', 'Payment Mode', 'Total', 'Paid', 'Pending'],
                        expensesReportData.rows.map((r) => [
                          r.date,
                          r.category || 'Uncategorized',
                          r.partyName || '',
                          r.billNo || '',
                          r.paymentMode || 'Cash',
                          r.totalAmount,
                          r.paidAmount,
                          Math.max(0, (Number(r.totalAmount) || 0) - (Number(r.paidAmount) || 0)),
                        ])
                      );
                    } else if (activeReport === 'pnl_report') {
                      const pnlCsvRows: Array<(string | number)[]> = [
                        ['INCOME / REVENUE', '', ''],
                        ['Confirmed Sales Revenue', `${pnlReportData.orderCount} Orders`, pnlReportData.grossSales],
                        ['Less: Sale Returns / Credit Notes', '', -pnlReportData.saleReturns],
                        ['Net Sales Revenue', '', pnlReportData.netRevenue],
                        ['DIRECT COSTS', '', ''],
                        ['Material Purchases', `${pnlReportData.purchaseCount} Bills`, -pnlReportData.totalPurchases],
                        ['GROSS PROFIT', '', pnlReportData.grossProfit],
                        ['OPERATING EXPENSES', '', ''],
                        ...pnlReportData.expenseByCategory.map((c) => [
                          c.category,
                          `${c.count} Entries`,
                          -c.amount,
                        ]),
                        ...(pnlReportData.otherPaymentOut > 0
                          ? [['Other Payment-Out', '', -pnlReportData.otherPaymentOut]]
                          : []),
                        ['Total Operating Expenses', '', -pnlReportData.totalOperatingOutflow],
                        ['NET PROFIT / (LOSS)', `${pnlReportData.netMarginPct.toFixed(1)}% Margin`, pnlReportData.netProfit],
                      ];
                      exportCsv(`Profit_And_Loss_${reportPeriod}.csv`, ['Particulars', 'Details', 'Amount (INR)'], pnlCsvRows);
                    } else {
                      exportCsv(
                        `${activeReport}.csv`,
                        ['Date', 'Type', 'Ref', 'Party', 'Amount', 'Balance', 'Status'],
                        allTransactions.map((t) => [
                          t.date,
                          t.type,
                          t.refNo,
                          t.party,
                          t.amount,
                          t.balance,
                          t.status,
                        ])
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-visible shadow-xs">
                {activeReport === 'daybook' ? (
                  <div>
                    {/* Vyapar-style Daybook Filter Bar */}
                    <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden text-xs">
                          <span className="px-2.5 py-1.5 bg-slate-200 text-slate-700 font-bold">Date</span>
                          <input
                            type="date"
                            value={daybookDate}
                            onChange={(e) => setDaybookDate(e.target.value)}
                            className="px-2.5 py-1.5 text-slate-900 font-mono font-semibold focus:outline-none"
                          />
                        </div>

                        <select
                          value={daybookFirmFilter}
                          onChange={(e) => setDaybookFirmFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-500"
                        >
                          <option value="ALL">ALL FIRMS</option>
                          {erpState.firms.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>

                        <div className="relative">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={daybookSearch}
                            onChange={(e) => setDaybookSearch(e.target.value)}
                            placeholder="Search Daybook..."
                            className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            exportCsv(
                              `Daybook_${daybookDate || 'All'}.csv`,
                              ['Date', 'Name', 'Type', 'Payment Type', 'Total', 'Money In', 'Money Out'],
                              daybookRows.map((r) => [
                                r.date,
                                r.name,
                                r.type,
                                r.paymentType,
                                r.total,
                                r.moneyIn ?? '',
                                r.moneyOut ?? '',
                              ])
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel Report
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                        >
                          <Printer className="h-3.5 w-3.5 text-slate-600" /> Print
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                          <tr>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Type</th>
                            <th className="px-4 py-3">Payment Type</th>
                            <th className="px-4 py-3 text-right">Total</th>
                            <th className="px-4 py-3 text-right">Money In</th>
                            <th className="px-4 py-3 text-right">Money Out</th>
                            <th className="px-4 py-3 text-center">Print / Share</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {daybookRows.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                                No Bank Transactions, Cash Adjustments, or Expenses on {daybookDate}.
                              </td>
                            </tr>
                          ) : (
                            daybookRows.map((row, idx) => (
                              <tr
                                key={row.id}
                                className={idx === 0 ? 'bg-[#dbeafe]/55 hover:bg-blue-50' : 'hover:bg-slate-50'}
                              >
                                <td className="px-4 py-3 font-bold text-slate-900">{row.name}</td>
                                <td className="px-4 py-3 font-semibold text-slate-800">{row.type}</td>
                                <td className="px-4 py-3 text-slate-600">{row.paymentType || ''}</td>
                                <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                  ₹ {fmtINR(row.total)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700">
                                  {row.moneyIn !== null ? `₹ ${fmtINR(row.moneyIn)}` : ''}
                                </td>
                                <td className="px-4 py-3 text-right font-mono font-bold text-rose-600">
                                  {row.moneyOut !== null ? `₹ ${fmtINR(row.moneyOut)}` : ''}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center justify-center gap-2 text-slate-500">
                                    <button
                                      type="button"
                                      onClick={() => window.print()}
                                      title="Print Entry"
                                      className="p-1 hover:text-blue-600 rounded"
                                    >
                                      <Printer className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const text = `Daybook (${row.date})\n${row.name} | ${row.type}\nTotal: ₹${fmtINR(row.total)}`;
                                        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                                      }}
                                      title="Share via WhatsApp"
                                      className="p-1 hover:text-emerald-600 rounded"
                                    >
                                      <Share2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        {daybookRows.length > 0 && (
                          <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-xs">
                            <tr>
                              <td colSpan={4} className="px-4 py-2.5 text-right text-slate-700">
                                DAYBOOK TOTAL ({daybookRows.length} entries)
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                                ₹ {fmtINR(daybookRows.reduce((s, r) => s + (r.moneyIn || 0), 0))}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-rose-600">
                                ₹ {fmtINR(daybookRows.reduce((s, r) => s + (r.moneyOut || 0), 0))}
                              </td>
                              <td />
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                ) : activeReport === 'bank_report' ? (
                  <div>
                    {/* Bank Report Filter Bar */}
                    <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={reportBankId}
                          onChange={(e) => setReportBankId(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-500"
                        >
                          <option value="ALL">All Bank Accounts ({firmBanks.length})</option>
                          {firmBanks.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}{b.accountNo ? ` ••••${b.accountNo.slice(-4)}` : ''}
                            </option>
                          ))}
                        </select>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                          {(
                            [
                              ['all', 'All Time'],
                              ['this_month', 'This Month'],
                              ['this_year', 'This Year'],
                              ['custom', 'Custom'],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setReportPeriod(key)}
                              className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                                reportPeriod === key
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        {reportPeriod === 'custom' && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <input
                              type="date"
                              value={reportFrom}
                              onChange={(e) => setReportFrom(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={reportTo}
                              onChange={(e) => setReportTo(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        {bankReportData.rows.length} Bank Transactions
                      </span>
                    </div>

                    {/* Bank KPI Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 border-b border-slate-100 bg-white">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <div className="text-[11px] font-bold text-slate-500 uppercase">Opening Bank Balance</div>
                        <div className="text-lg font-black font-mono text-slate-800 mt-0.5">
                          ₹ {fmtINR(bankReportData.openingBalance)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                        <div className="text-[11px] font-bold text-emerald-700 uppercase">Total Credits (In)</div>
                        <div className="text-lg font-black font-mono text-emerald-700 mt-0.5">
                          + ₹ {fmtINR(bankReportData.totalCredits)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                        <div className="text-[11px] font-bold text-rose-700 uppercase">Total Debits (Out)</div>
                        <div className="text-lg font-black font-mono text-rose-600 mt-0.5">
                          - ₹ {fmtINR(bankReportData.totalDebits)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-3">
                        <div className="text-[11px] font-bold text-cyan-800 uppercase">Closing Bank Balance</div>
                        <div className="text-lg font-black font-mono text-cyan-800 mt-0.5">
                          ₹ {fmtINR(bankReportData.closingBalance)}
                        </div>
                      </div>
                    </div>

                    {/* Bank Ledger Table */}
                    <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5">Bank Account</th>
                            <th className="px-4 py-2.5">Type</th>
                            <th className="px-4 py-2.5">Particulars</th>
                            <th className="px-4 py-2.5 text-right text-emerald-700">Credit / In (₹)</th>
                            <th className="px-4 py-2.5 text-right text-rose-600">Debit / Out (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {bankReportData.rows.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                                No bank transactions found for the selected period.
                              </td>
                            </tr>
                          ) : (
                            bankReportData.rows.map((row) => (
                              <tr key={row.id} className="hover:bg-slate-50/80">
                                <td className="px-4 py-2.5 font-mono text-slate-600">{row.date}</td>
                                <td className="px-4 py-2.5 font-bold text-slate-800">{row.bankName}</td>
                                <td className="px-4 py-2.5">
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">
                                    {row.type}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-slate-700">{row.particulars}</td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                                  {row.credit > 0 ? `₹ ${fmtINR(row.credit)}` : '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">
                                  {row.debit > 0 ? `₹ ${fmtINR(row.debit)}` : '—'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        {bankReportData.rows.length > 0 && (
                          <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-xs">
                            <tr>
                              <td colSpan={4} className="px-4 py-2.5 text-right text-slate-700">
                                TOTAL ({bankReportData.rows.length} entries)
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                                ₹ {fmtINR(bankReportData.totalCredits)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-rose-600">
                                ₹ {fmtINR(bankReportData.totalDebits)}
                              </td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                ) : activeReport === 'cash_report' ? (
                  <div>
                    {/* Cash Report Filter Bar */}
                    <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                          {(
                            [
                              ['all', 'All Time'],
                              ['this_month', 'This Month'],
                              ['this_year', 'This Year'],
                              ['custom', 'Custom'],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setReportPeriod(key)}
                              className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                                reportPeriod === key
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        {reportPeriod === 'custom' && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <input
                              type="date"
                              value={reportFrom}
                              onChange={(e) => setReportFrom(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={reportTo}
                              onChange={(e) => setReportTo(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        {cashReportData.rows.length} Cash Entries
                      </span>
                    </div>

                    {/* Cash KPI Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 border-b border-slate-100 bg-white">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <div className="text-[11px] font-bold text-slate-500 uppercase">Opening Cash</div>
                        <div className="text-lg font-black font-mono text-slate-800 mt-0.5">
                          ₹ {fmtINR(cashReportData.openingCash)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                        <div className="text-[11px] font-bold text-emerald-700 uppercase">Total Cash In</div>
                        <div className="text-lg font-black font-mono text-emerald-700 mt-0.5">
                          + ₹ {fmtINR(cashReportData.totalIn)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                        <div className="text-[11px] font-bold text-rose-700 uppercase">Total Cash Out</div>
                        <div className="text-lg font-black font-mono text-rose-600 mt-0.5">
                          - ₹ {fmtINR(cashReportData.totalOut)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
                        <div className="text-[11px] font-bold text-teal-800 uppercase">Closing Cash In Hand</div>
                        <div className="text-lg font-black font-mono text-teal-800 mt-0.5">
                          ₹ {fmtINR(cashReportData.closingCash)}
                        </div>
                      </div>
                    </div>

                    {/* Cash Ledger Table */}
                    <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5">Type</th>
                            <th className="px-4 py-2.5">Particulars</th>
                            <th className="px-4 py-2.5 text-right text-emerald-700">Cash In (₹)</th>
                            <th className="px-4 py-2.5 text-right text-rose-600">Cash Out (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {cashReportData.rows.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                                No cash transactions found for the selected period.
                              </td>
                            </tr>
                          ) : (
                            cashReportData.rows.map((row) => (
                              <tr key={row.id} className="hover:bg-slate-50/80">
                                <td className="px-4 py-2.5 font-mono text-slate-600">{row.date}</td>
                                <td className="px-4 py-2.5">
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                                    {row.type}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 font-semibold text-slate-800">{row.particulars}</td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                                  {row.cashIn > 0 ? `₹ ${fmtINR(row.cashIn)}` : '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">
                                  {row.cashOut > 0 ? `₹ ${fmtINR(row.cashOut)}` : '—'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        {cashReportData.rows.length > 0 && (
                          <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-xs">
                            <tr>
                              <td colSpan={3} className="px-4 py-2.5 text-right text-slate-700">
                                TOTAL ({cashReportData.rows.length} entries)
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                                ₹ {fmtINR(cashReportData.totalIn)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-rose-600">
                                ₹ {fmtINR(cashReportData.totalOut)}
                              </td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                ) : activeReport === 'expenses_report' ? (
                  <div>
                    {/* Expenses Report Filter Bar */}
                    <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={reportExpenseCat}
                          onChange={(e) => setReportExpenseCat(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-500"
                        >
                          <option value="ALL">All Categories ({expensesReportData.categories.length})</option>
                          {expensesReportData.categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                          {(
                            [
                              ['all', 'All Time'],
                              ['this_month', 'This Month'],
                              ['this_year', 'This Year'],
                              ['custom', 'Custom'],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setReportPeriod(key)}
                              className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                                reportPeriod === key
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        {reportPeriod === 'custom' && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <input
                              type="date"
                              value={reportFrom}
                              onChange={(e) => setReportFrom(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={reportTo}
                              onChange={(e) => setReportTo(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        {expensesReportData.rows.length} Expense Entries
                      </span>
                    </div>

                    {/* Expenses KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 border-b border-slate-100 bg-white">
                      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                        <div className="text-[11px] font-bold text-rose-700 uppercase">Total Expenses</div>
                        <div className="text-lg font-black font-mono text-rose-700 mt-0.5">
                          ₹ {fmtINR(expensesReportData.totalAmount)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                        <div className="text-[11px] font-bold text-emerald-700 uppercase">Paid Amount</div>
                        <div className="text-lg font-black font-mono text-emerald-700 mt-0.5">
                          ₹ {fmtINR(expensesReportData.paidAmount)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                        <div className="text-[11px] font-bold text-amber-800 uppercase">Pending Payable</div>
                        <div className="text-lg font-black font-mono text-amber-800 mt-0.5">
                          ₹ {fmtINR(expensesReportData.pendingAmount)}
                        </div>
                      </div>
                    </div>

                    {/* Category Breakdown Pills */}
                    {expensesReportData.categoryTotals.length > 0 && (
                      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/40 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setReportExpenseCat('ALL')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            reportExpenseCat === 'ALL'
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          All Categories
                        </button>
                        {expensesReportData.categoryTotals.map((cat) => (
                          <button
                            key={cat.category}
                            type="button"
                            onClick={() => setReportExpenseCat(cat.category)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              reportExpenseCat === cat.category
                                ? 'bg-rose-600 text-white border-rose-600'
                                : cat.category === 'SALES STAFF REWARD'
                                ? 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {cat.category} ({cat.count}) · ₹{fmtINR(cat.total)}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Expenses Table */}
                    <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5">Category</th>
                            <th className="px-4 py-2.5">Party / Staff</th>
                            <th className="px-4 py-2.5">Ref / Bill No</th>
                            <th className="px-4 py-2.5">Payment Mode</th>
                            <th className="px-4 py-2.5 text-right">Total (₹)</th>
                            <th className="px-4 py-2.5 text-right">Paid (₹)</th>
                            <th className="px-4 py-2.5 text-right">Pending (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {expensesReportData.rows.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                                No expenses recorded for the selected filters.
                              </td>
                            </tr>
                          ) : (
                            expensesReportData.rows.map((exp) => {
                              const pend = Math.max(0, (Number(exp.totalAmount) || 0) - (Number(exp.paidAmount) || 0));
                              const isReward = exp.category === 'SALES STAFF REWARD';
                              return (
                                <tr key={exp.id} className="hover:bg-slate-50/80">
                                  <td className="px-4 py-2.5 font-mono text-slate-600">{exp.date}</td>
                                  <td className="px-4 py-2.5">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                        isReward
                                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                                          : 'bg-rose-50 text-rose-700 border-rose-200'
                                      }`}
                                    >
                                      {exp.category || 'Uncategorized'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 font-semibold text-slate-800">
                                    {exp.partyName || '—'}
                                    {exp.notes && (
                                      <div className="text-[10px] font-normal text-slate-500 truncate max-w-[220px]">
                                        {exp.notes}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 font-mono text-slate-600">{exp.billNo || '—'}</td>
                                  <td className="px-4 py-2.5 text-slate-600">{exp.paymentMode || 'Cash'}</td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                                    ₹ {fmtINR(exp.totalAmount)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                                    ₹ {fmtINR(exp.paidAmount)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-700">
                                    {pend > 0 ? `₹ ${fmtINR(pend)}` : 'Paid'}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                        {expensesReportData.rows.length > 0 && (
                          <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-xs">
                            <tr>
                              <td colSpan={5} className="px-4 py-2.5 text-right text-slate-700">
                                TOTAL EXPENSES ({expensesReportData.rows.length} entries)
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-rose-700">
                                ₹ {fmtINR(expensesReportData.totalAmount)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                                ₹ {fmtINR(expensesReportData.paidAmount)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-amber-700">
                                ₹ {fmtINR(expensesReportData.pendingAmount)}
                              </td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                ) : activeReport === 'pnl_report' ? (
                  <div>
                    {/* P&L Filter Bar */}
                    <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-700">Profit &amp; Loss Statement</span>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                          {(
                            [
                              ['all', 'All Time'],
                              ['this_month', 'This Month'],
                              ['this_year', 'This Year'],
                              ['custom', 'Custom'],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setReportPeriod(key)}
                              className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                                reportPeriod === key
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        {reportPeriod === 'custom' && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <input
                              type="date"
                              value={reportFrom}
                              onChange={(e) => setReportFrom(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                            <span className="text-slate-400">to</span>
                            <input
                              type="date"
                              value={reportTo}
                              onChange={(e) => setReportTo(e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-mono"
                            />
                          </div>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                          pnlReportData.netProfit >= 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        Net Margin: {pnlReportData.netMarginPct.toFixed(1)}%
                      </span>
                    </div>

                    {/* P&L KPI Summary */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 border-b border-slate-100 bg-white">
                      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                        <div className="text-[11px] font-bold text-blue-700 uppercase">Net Sales Revenue</div>
                        <div className="text-lg font-black font-mono text-blue-800 mt-0.5">
                          ₹ {fmtINR(pnlReportData.netRevenue)}
                        </div>
                        <div className="text-[10px] text-blue-600 mt-0.5">
                          {pnlReportData.orderCount} confirmed orders
                        </div>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                        <div className="text-[11px] font-bold text-amber-800 uppercase">Direct Purchases</div>
                        <div className="text-lg font-black font-mono text-amber-800 mt-0.5">
                          ₹ {fmtINR(pnlReportData.totalPurchases)}
                        </div>
                        <div className="text-[10px] text-amber-700 mt-0.5">
                          {pnlReportData.purchaseCount} purchase bills
                        </div>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                        <div className="text-[11px] font-bold text-rose-700 uppercase">Operating Expenses</div>
                        <div className="text-lg font-black font-mono text-rose-700 mt-0.5">
                          ₹ {fmtINR(pnlReportData.totalOperatingOutflow)}
                        </div>
                        <div className="text-[10px] text-rose-600 mt-0.5">
                          Includes Sales Staff Rewards
                        </div>
                      </div>
                      <div
                        className={`rounded-xl border p-3 ${
                          pnlReportData.netProfit >= 0
                            ? 'border-emerald-300 bg-emerald-50/80'
                            : 'border-rose-300 bg-rose-50/80'
                        }`}
                      >
                        <div
                          className={`text-[11px] font-bold uppercase ${
                            pnlReportData.netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'
                          }`}
                        >
                          {pnlReportData.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
                        </div>
                        <div
                          className={`text-lg font-black font-mono mt-0.5 ${
                            pnlReportData.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {pnlReportData.netProfit < 0 ? '- ' : ''}₹ {fmtINR(Math.abs(pnlReportData.netProfit))}
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            pnlReportData.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          Gross Profit: ₹{fmtINR(pnlReportData.grossProfit)}
                        </div>
                      </div>
                    </div>

                    {/* Structured P&L Statement Table */}
                    <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="px-5 py-2.5">Particulars</th>
                            <th className="px-5 py-2.5">Details</th>
                            <th className="px-5 py-2.5 text-right">Amount (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          <tr className="bg-blue-50/40">
                            <td colSpan={3} className="px-5 py-2 font-extrabold text-blue-800 uppercase tracking-wide text-[11px]">
                              A. Income / Revenue
                            </td>
                          </tr>
                          <tr>
                            <td className="px-5 py-2.5 font-semibold text-slate-800">Confirmed Sales (Sale Orders)</td>
                            <td className="px-5 py-2.5 text-slate-500">{pnlReportData.orderCount} Orders</td>
                            <td className="px-5 py-2.5 text-right font-mono font-bold text-slate-900">
                              ₹ {fmtINR(pnlReportData.grossSales)}
                            </td>
                          </tr>
                          {pnlReportData.saleReturns > 0 && (
                            <tr>
                              <td className="px-5 py-2.5 text-slate-700">Less: Sale Returns / Credit Notes</td>
                              <td className="px-5 py-2.5 text-slate-500">Deduction</td>
                              <td className="px-5 py-2.5 text-right font-mono text-rose-600">
                                - ₹ {fmtINR(pnlReportData.saleReturns)}
                              </td>
                            </tr>
                          )}
                          <tr className="bg-slate-50/70 font-bold">
                            <td className="px-5 py-2.5 text-slate-900">Net Sales Revenue</td>
                            <td className="px-5 py-2.5" />
                            <td className="px-5 py-2.5 text-right font-mono text-blue-700">
                              ₹ {fmtINR(pnlReportData.netRevenue)}
                            </td>
                          </tr>

                          <tr className="bg-amber-50/40">
                            <td colSpan={3} className="px-5 py-2 font-extrabold text-amber-800 uppercase tracking-wide text-[11px]">
                              B. Direct Costs (Purchase / Base Cost)
                            </td>
                          </tr>
                          {pnlReportData.autoOrderPurchasesCount > 0 && (
                            <tr>
                              <td className="px-5 py-2.5 font-semibold text-slate-800">
                                Converted Order Base Price (Purchase Bills)
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                                  Auto Paid
                                </span>
                              </td>
                              <td className="px-5 py-2.5 text-slate-500">{pnlReportData.autoOrderPurchasesCount} Orders</td>
                              <td className="px-5 py-2.5 text-right font-mono text-rose-600">
                                - ₹ {fmtINR(pnlReportData.autoOrderPurchasesTotal)}
                              </td>
                            </tr>
                          )}
                          {(pnlReportData.manualPurchasesCount > 0 || pnlReportData.autoOrderPurchasesCount === 0) && (
                            <tr>
                              <td className="px-5 py-2.5 font-semibold text-slate-800">Material &amp; Stock Purchases</td>
                              <td className="px-5 py-2.5 text-slate-500">{pnlReportData.manualPurchasesCount} Bills</td>
                              <td className="px-5 py-2.5 text-right font-mono text-rose-600">
                                - ₹ {fmtINR(pnlReportData.manualPurchasesTotal)}
                              </td>
                            </tr>
                          )}
                          <tr className="bg-slate-50/70 font-bold">
                            <td className="px-5 py-2.5 text-slate-900">Total Direct Purchases</td>
                            <td className="px-5 py-2.5 text-slate-500">{pnlReportData.purchaseCount} Bills</td>
                            <td className="px-5 py-2.5 text-right font-mono text-rose-700">
                              - ₹ {fmtINR(pnlReportData.totalPurchases)}
                            </td>
                          </tr>
                          <tr className="bg-slate-50 font-extrabold border-t border-slate-200">
                            <td className="px-5 py-2.5 text-slate-900">Gross Profit (A − B)</td>
                            <td className="px-5 py-2.5" />
                            <td
                              className={`px-5 py-2.5 text-right font-mono ${
                                pnlReportData.grossProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {pnlReportData.grossProfit < 0 ? '- ' : ''}₹ {fmtINR(Math.abs(pnlReportData.grossProfit))}
                            </td>
                          </tr>

                          <tr className="bg-rose-50/40">
                            <td colSpan={3} className="px-5 py-2 font-extrabold text-rose-800 uppercase tracking-wide text-[11px]">
                              C. Indirect / Operating Expenses
                            </td>
                          </tr>
                          {pnlReportData.expenseByCategory.length === 0 && pnlReportData.otherPaymentOut === 0 ? (
                            <tr>
                              <td colSpan={3} className="px-5 py-3 text-slate-400 italic">
                                No operating expenses recorded in this period.
                              </td>
                            </tr>
                          ) : (
                            <>
                              {pnlReportData.expenseByCategory.map((cat) => (
                                <tr key={cat.category} className="hover:bg-slate-50/70">
                                  <td className="px-5 py-2.5 font-semibold text-slate-800">
                                    {cat.category}
                                    {cat.category === 'SALES STAFF REWARD' && (
                                      <span className="ml-2 px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold">
                                        Approved Claims
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-5 py-2.5 text-slate-500">{cat.count} Entries</td>
                                  <td className="px-5 py-2.5 text-right font-mono text-rose-600">
                                    - ₹ {fmtINR(cat.amount)}
                                  </td>
                                </tr>
                              ))}
                              {pnlReportData.otherPaymentOut > 0 && (
                                <tr>
                                  <td className="px-5 py-2.5 font-semibold text-slate-800">Other Payment-Out</td>
                                  <td className="px-5 py-2.5 text-slate-500">Direct Payouts</td>
                                  <td className="px-5 py-2.5 text-right font-mono text-rose-600">
                                    - ₹ {fmtINR(pnlReportData.otherPaymentOut)}
                                  </td>
                                </tr>
                              )}
                            </>
                          )}
                          <tr className="bg-slate-50/70 font-bold">
                            <td className="px-5 py-2.5 text-slate-900">Total Operating Expenses</td>
                            <td className="px-5 py-2.5" />
                            <td className="px-5 py-2.5 text-right font-mono text-rose-700">
                              - ₹ {fmtINR(pnlReportData.totalOperatingOutflow)}
                            </td>
                          </tr>
                        </tbody>
                        <tfoot>
                          <tr
                            className={`border-t-2 font-black text-sm ${
                              pnlReportData.netProfit >= 0
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                : 'bg-rose-50 border-rose-300 text-rose-900'
                            }`}
                          >
                            <td className="px-5 py-3.5">
                              {pnlReportData.netProfit >= 0 ? 'NET PROFIT (Gross Profit − Expenses)' : 'NET LOSS (Gross Profit − Expenses)'}
                            </td>
                            <td className="px-5 py-3.5 text-xs font-bold">
                              Net Margin: {pnlReportData.netMarginPct.toFixed(1)}%
                            </td>
                            <td className="px-5 py-3.5 text-right font-mono">
                              {pnlReportData.netProfit < 0 ? '- ' : ''}₹ {fmtINR(Math.abs(pnlReportData.netProfit))}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                ) : (
                <>
                {activeReport === 'party_statement' && (
                  <div className="p-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
                    <span className="text-xs font-bold text-slate-600">Filter Party:</span>
                    <select
                      value={selectedPartyName}
                      onChange={(e) => setSelectedPartyName(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="">All Parties</option>
                      {mergedParties.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeReport === 'advance_verification_report' ? (() => {
                  const advOrders = allFirmSaleOrders.filter(
                    (o) => Number(o.advancePaid) > 0 || o.advanceVerificationStatus === 'rejected'
                  );
                  const pendingAmt = advOrders
                    .filter((o) => o.advanceVerificationStatus === 'pending')
                    .reduce((s, o) => s + (Number(o.advancePaid) || 0), 0);
                  const verifiedAmt = advOrders
                    .filter((o) => (o.advanceVerificationStatus || 'verified') === 'verified')
                    .reduce((s, o) => s + (Number(o.advancePaid) || 0), 0);
                  return (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 pb-0">
                        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                          <div className="text-[11px] font-bold text-amber-800">Pending Verification</div>
                          <div className="text-lg font-black font-mono text-amber-900">
                            ₹{fmtINR(pendingAmt)}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                          <div className="text-[11px] font-bold text-emerald-800">Verified Advance</div>
                          <div className="text-lg font-black font-mono text-emerald-900">
                            ₹{fmtINR(verifiedAmt)}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                          <div className="text-[11px] font-bold text-rose-800">Rejected Count</div>
                          <div className="text-lg font-black font-mono text-rose-900">
                            {advOrders.filter((o) => o.advanceVerificationStatus === 'rejected').length}
                          </div>
                        </div>
                      </div>
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5">Order No</th>
                            <th className="px-4 py-2.5">Client</th>
                            <th className="px-4 py-2.5">Payment Stages (Advance → Delivery)</th>
                            <th className="px-4 py-2.5 text-right">Order Total (₹)</th>
                            <th className="px-4 py-2.5 text-right">Total Paid (₹)</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5">Entered / Verified By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {advOrders.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                                No advance payment records found.
                              </td>
                            </tr>
                          ) : (
                            advOrders.map((o) => {
                              const st = o.advanceVerificationStatus || 'verified';
                              const stages =
                                o.paymentHistory && o.paymentHistory.length > 0
                                  ? o.paymentHistory
                                  : [
                                      {
                                        id: 'init',
                                        stage: 'Advance' as const,
                                        amount: Number(o.advancePaid),
                                        date: o.orderDate,
                                        paymentType: o.paymentType || 'Cash',
                                        enteredBy: o.advanceReportedBy || o.owner_name || 'Staff',
                                        verificationStatus: st,
                                        verifiedBy: o.advanceVerifiedBy,
                                      },
                                    ];
                              return (
                                <tr key={o.id} className="hover:bg-slate-50">
                                  <td className="px-4 py-2.5 font-mono">{o.orderDate}</td>
                                  <td className="px-4 py-2.5 font-mono font-bold">{o.orderNo}</td>
                                  <td className="px-4 py-2.5 font-semibold">{o.client}</td>
                                  <td className="px-4 py-2.5 space-y-1">
                                    {stages.map((p) => (
                                      <div key={p.id} className="text-[11px] text-slate-700">
                                        <strong>{p.stage}</strong>: ₹{fmtINR(p.amount)} ({p.date} · {p.paymentType})
                                      </div>
                                    ))}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono">₹{fmtINR(o.grandTotal)}</td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                                    ₹{fmtINR(o.advancePaid)}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                        st === 'pending'
                                          ? 'bg-amber-100 text-amber-800'
                                          : st === 'rejected'
                                            ? 'bg-rose-100 text-rose-700'
                                            : 'bg-emerald-100 text-emerald-700'
                                      }`}
                                    >
                                      {st}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 text-[11px] text-slate-600">
                                    <div>In: {o.advanceReportedBy || o.owner_name || '-'}</div>
                                    <div>Ver: {o.advanceVerifiedBy || '-'}</div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })() : activeReport === 'delivery_report' ? (
                  <div className="p-4 bg-[#f4f6fb]">
                    <SmartDeliveryReportDashboard
                      orders={firmSaleOrders}
                      staffNames={(erpState.users || []).map((u) => u.name).filter(Boolean)}
                      onOpenFullDashboard={onOpenSmartDelivery}
                    />
                  </div>
                ) : (
                <>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Ref / Code</th>
                      <th className="px-4 py-2.5">Party / Item</th>
                      <th className="px-4 py-2.5 text-right">Amount (₹)</th>
                      <th className="px-4 py-2.5 text-right">Balance (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeReport === 'stock_report' ? (
                      <>
                        {savedCustomProducts.map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-2 font-mono">{p.updatedAt.slice(0, 10)}</td>
                            <td className="px-4 py-2">Saved Custom</td>
                            <td className="px-4 py-2 font-mono">{p.frameSize}</td>
                            <td className="px-4 py-2 font-bold">{p.productName}</td>
                            <td className="px-4 py-2 text-right font-mono">₹{fmtINR(p.savedFinalPrice)}</td>
                            <td className="px-4 py-2 text-right font-mono text-emerald-600">In Catalog</td>
                          </tr>
                        ))}
                        {W02W_CATALOG.slice(0, 15).map((item, idx) => (
                          <tr key={`stk-${idx}`}>
                            <td className="px-4 py-2 font-mono">ST-PL</td>
                            <td className="px-4 py-2">Standard</td>
                            <td className="px-4 py-2 font-mono font-bold">{item.code}</td>
                            <td className="px-4 py-2">
                              {item.fullName} ({item.width}×{item.height} cm)
                            </td>
                            <td className="px-4 py-2 text-right font-mono">₹{fmtINR(item.price)}</td>
                            <td className="px-4 py-2 text-right font-mono text-emerald-600">Ready</td>
                          </tr>
                        ))}
                      </>
                    ) : (
                      allTransactions
                        .filter((tx) => {
                          if (activeReport === 'sale_report') return tx.type === 'Sale Order';
                          if (activeReport === 'total_receivable')
                            return tx.type === 'Sale Order' && tx.balance > 0;
                          if (activeReport === 'estimation_report') return tx.type === 'Estimation';
                          if (activeReport === 'daybook')
                            return tx.date === new Date().toISOString().slice(0, 10);
                          if (activeReport === 'party_statement' && selectedPartyName)
                            return tx.party.toLowerCase() === selectedPartyName.toLowerCase();
                          if (activeReport === 'dealer_statement') {
                            if (tx.type !== 'Sale Order') return false;
                            const dealerNames = new Set(
                              mergedParties
                                .filter((p) => p.type === 'dealer' || p.type === 'wholesale')
                                .map((p) => p.name.trim().toLowerCase())
                            );
                            if (selectedPartyName) {
                              return tx.party.trim().toLowerCase() === selectedPartyName.trim().toLowerCase();
                            }
                            return dealerNames.has(tx.party.trim().toLowerCase());
                          }
                          if (activeReport === 'dealer_outstanding') {
                            if (tx.type !== 'Sale Order') return false;
                            const dealerNames = new Set(
                              mergedParties
                                .filter((p) => p.type === 'dealer' || p.type === 'wholesale')
                                .map((p) => p.name.trim().toLowerCase())
                            );
                            return dealerNames.has(tx.party.trim().toLowerCase()) && tx.balance > 0;
                          }
                          if (activeReport === 'dealer_transactions') {
                            if (tx.type !== 'Sale Order') return false;
                            const dealerNames = new Set(
                              mergedParties
                                .filter((p) => p.type === 'dealer' || p.type === 'wholesale')
                                .map((p) => p.name.trim().toLowerCase())
                            );
                            return dealerNames.has(tx.party.trim().toLowerCase());
                          }
                          return true;
                        })
                        .map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono">{tx.date}</td>
                            <td className="px-4 py-2.5 font-semibold">{tx.type}</td>
                            <td className="px-4 py-2.5 font-mono font-bold">{tx.refNo}</td>
                            <td className="px-4 py-2.5">{tx.party}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold">₹{fmtINR(tx.amount)}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-rose-600">
                              ₹{fmtINR(tx.balance)}
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
                </>
                )}
                </>
                )}
              </div>
            </div>
          )}

          {/* ---------------- 9. SYNC, SHARE & BACKUP ---------------- */}
          {section === 'backup' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">Manual Backup & Download</h3>
                  <p className="text-xs text-slate-600 m-0">
                    Saves a local restore snapshot AND downloads a complete `.json` backup of all ERP settings,
                    firms, parties, purchases, estimations, and sale orders.
                  </p>
                  <button
                    type="button"
                    onClick={handleManualBackup}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Download className="h-4 w-4" /> Create & Download Backup
                  </button>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">Restore Backup from File</h3>
                  <p className="text-xs text-slate-600 m-0">
                    Restore your ERP configuration, firms, parties, and ledger from a previously exported JSON
                    backup file.
                  </p>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer">
                    <Upload className="h-4 w-4" /> Select Backup JSON File
                    <input type="file" accept=".json" onChange={handleRestoreFromFile} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="text-xs font-extrabold text-slate-900">
                  Local Restore Snapshots ({backupSnapshots.length})
                </div>
                {backupSnapshots.length === 0 ? (
                  <div className="text-xs text-slate-400 py-4 text-center">
                    No snapshots yet. Click "Create & Download Backup" above.
                  </div>
                ) : (
                  backupSnapshots.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {b.label} — {b.firmName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(b.createdAt).toLocaleString()} • By {b.createdBy} • {b.counts.estimations}{' '}
                          Quotes, {b.counts.saleOrders} Orders
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRestoreSnapshot(b.id)}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold"
                      >
                        Restore
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ---------------- 10. OTHER PRODUCTS ---------------- */}
          {section === 'other_products' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  title: 'Standard Catalog Mode',
                  desc: 'W1–W10, KW, FW, Door Frames with Rule 11 & SS304/Rod options',
                  icon: Sliders,
                  onClick: () => onNavigateAppMode('standard'),
                },
                {
                  title: 'ST-A Custom 13-Step Engine',
                  desc: 'Exact custom size fabrication calculator with KG & X-value rates',
                  icon: Scale,
                  onClick: () => onNavigateAppMode('custom'),
                },
                {
                  title: 'ST-PL Master Price List',
                  desc: 'Complete printable reference price table for all standard models',
                  icon: BookOpen,
                  onClick: onOpenStPlModal,
                },
                {
                  title: 'Fixed Price Master Admin',
                  desc: 'Edit C-value, shutter, grill, hardware & door section rates',
                  icon: Settings,
                  onClick: onOpenPriceMasterSettings,
                },
                {
                  title: 'Ask Gemini AI Math',
                  desc: 'Step-by-step fabrication & math assistant',
                  icon: Sparkles,
                  onClick: onOpenAskAi,
                },
                {
                  title: 'ChatGPT Quotation Plugin',
                  desc: 'AI-powered quotation review & formatting',
                  icon: Bot,
                  onClick: onOpenChatGpt,
                },
              ].map((prod) => {
                const Icon = prod.icon;
                return (
                  <button
                    key={prod.title}
                    type="button"
                    onClick={prod.onClick}
                    className="bg-white rounded-xl border border-slate-200 p-5 text-left hover:border-blue-400 hover:shadow-md transition-all space-y-2"
                  >
                    <Icon className="h-6 w-6 text-blue-600" />
                    <div className="text-sm font-extrabold text-slate-900">{prod.title}</div>
                    <div className="text-xs text-slate-500">{prod.desc}</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* ---------------- 10B. COMPLAINT REGISTER ---------------- */}
          {section === 'complaint_register' && (
            <div className="space-y-4">
              {(() => {
                const firmComplaints = (erpState.complaints || []).filter(
                  (c) =>
                    c.firmId === erpState.activeFirmId &&
                    canUserAccessRecord(activeUser, c.owner_id) &&
                    (!effectiveOwnerFilter || c.owner_id === effectiveOwnerFilter)
                );
                const openCnt = firmComplaints.filter((c) => c.status === 'Open').length;
                const progCnt = firmComplaints.filter((c) => c.status === 'In Progress').length;
                const resolvedCnt = firmComplaints.filter(
                  (c) => c.status === 'Resolved' || c.status === 'Closed'
                ).length;

                const q = complaintSearch.trim().toLowerCase();
                const visibleComplaints = firmComplaints.filter((c) => {
                  if (complaintFilterStatus !== 'ALL' && c.status !== complaintFilterStatus) return false;
                  if (complaintFilterCategory !== 'ALL') {
                    const hasCat =
                      c.defectCategory === complaintFilterCategory ||
                      (c.defectItems || []).some((di) => di.category === complaintFilterCategory);
                    if (!hasCat) return false;
                  }
                  if (q) {
                    const itemsText = (c.defectItems || [])
                      .map((di) => `${di.category} ${di.issue}`)
                      .join(' ');
                    const hay = `${c.complaintNo} ${c.sourceOrderNo || ''} ${c.partyName} ${c.phone} ${c.place || ''} ${c.defectCategory} ${c.defectIssue} ${itemsText} ${c.notes}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                  }
                  return true;
                });

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-extrabold text-slate-900 m-0">
                          Complaint Register
                        </h2>
                        <p className="text-xs text-slate-500 m-0">
                          Delivered &amp; Sale Order defect tracking (Manufacturing, Material, Hardware &amp; Finishing)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openComplaintModalForOrder()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs"
                      >
                        <Plus className="h-4 w-4" /> Register Complaint
                      </button>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-slate-500 uppercase">Total Complaints</div>
                        <div className="text-xl font-black text-slate-900 mt-0.5">{firmComplaints.length}</div>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-rose-700 uppercase">Open</div>
                        <div className="text-xl font-black text-rose-700 mt-0.5">{openCnt}</div>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-amber-800 uppercase">In Progress</div>
                        <div className="text-xl font-black text-amber-700 mt-0.5">{progCnt}</div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 shadow-xs">
                        <div className="text-[11px] font-bold text-emerald-700 uppercase">Resolved / Closed</div>
                        <div className="text-xl font-black text-emerald-700 mt-0.5">{resolvedCnt}</div>
                      </div>
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2.5 shadow-xs text-xs">
                      <div className="relative flex-1 min-w-[220px]">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={complaintSearch}
                          onChange={(e) => setComplaintSearch(e.target.value)}
                          placeholder="Search Complaint No., Order No., Client, Phone, or Issue..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <select
                        value={complaintFilterCategory}
                        onChange={(e) => setComplaintFilterCategory(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
                      >
                        <option value="ALL">All Defect Categories</option>
                        {COMPLAINT_DEFECT_CATEGORIES.map((cat) => (
                          <option key={cat.category} value={cat.category}>
                            {cat.category}
                          </option>
                        ))}
                      </select>
                      <select
                        value={complaintFilterStatus}
                        onChange={(e) =>
                          setComplaintFilterStatus(e.target.value as 'ALL' | ErpComplaint['status'])
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>

                    {/* Table */}
                    <div className="bg-white rounded-xl border border-slate-200 overflow-visible shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                            <tr>
                              <th className="px-4 py-3">Date / ID</th>
                              <th className="px-4 py-3">Order &amp; Client</th>
                              <th className="px-4 py-3">Defect Category &amp; Issue</th>
                              <th className="px-4 py-3">Affected Items</th>
                              <th className="px-4 py-3">Priority</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {visibleComplaints.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                                  No complaints found. Click &ldquo;Register Complaint&rdquo; or use the Complaint button on any Sale Order.
                                </td>
                              </tr>
                            ) : (
                              visibleComplaints.map((c) => {
                                const linkedOrd = c.sourceOrderId
                                  ? firmSaleOrders.find((o) => o.id === c.sourceOrderId)
                                  : undefined;
                                return (
                                  <tr key={c.id} className="hover:bg-slate-50/80 align-top">
                                    <td className="px-4 py-3">
                                      <div className="font-mono font-bold text-slate-900">{c.complaintNo}</div>
                                      <div className="text-[10px] font-mono text-slate-500">{c.date}</div>
                                      <div className="text-[10px] text-slate-400 mt-0.5">By: {c.owner_name}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                        <span>{c.partyName}</span>
                                        {c.sourceOrderNo && (
                                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-mono font-bold">
                                            {c.sourceOrderNo}
                                          </span>
                                        )}
                                      </div>
                                      {c.phone && <div className="text-[10px] text-slate-500">{c.phone}</div>}
                                      {c.place && (
                                        <div className="text-[10px] text-slate-600 font-semibold">
                                          Place: {c.place}
                                        </div>
                                      )}
                                      {c.notes && <div className="text-[10px] text-slate-500 mt-0.5">{c.notes}</div>}
                                      {c.images && c.images.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                          {c.images.map((src, imgIdx) => (
                                            <a
                                              key={imgIdx}
                                              href={src}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="block border border-slate-200 rounded overflow-hidden hover:opacity-85"
                                              title={`View Defect Photo ${imgIdx + 1}`}
                                            >
                                              <img
                                                src={src}
                                                alt={`Defect ${imgIdx + 1}`}
                                                className="h-9 w-9 object-cover"
                                              />
                                            </a>
                                          ))}
                                        </div>
                                      )}
                                    </td>
                                    <td className="px-4 py-3">
                                      <div className="space-y-1">
                                        {(c.defectItems && c.defectItems.length > 0
                                          ? c.defectItems
                                          : [{ category: c.defectCategory, issue: c.defectIssue }]
                                        ).map((di, dIdx) => (
                                          <div key={dIdx} className="flex flex-wrap items-center gap-1">
                                            <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                              {di.category}
                                            </span>
                                            <span className="font-bold text-slate-800 text-[11px]">
                                              {di.issue}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                      {c.resolutionAction && (
                                        <div className="text-[10px] text-slate-500 mt-0.5">
                                          Action: {c.resolutionAction}
                                        </div>
                                      )}
                                    </td>
                                    <td className="px-4 py-3">
                                      {c.affectedItems && c.affectedItems.length > 0 ? (
                                        <div className="space-y-0.5">
                                          {c.affectedItems.map((ai, i) => (
                                            <div key={i} className="text-[11px] text-slate-700">
                                              <span className="font-semibold">{ai.itemName.split('(')[0].trim()}</span>{' '}
                                              <span className="font-mono text-rose-700 font-bold">
                                                × {ai.affectedQty}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-[10px] text-slate-400">—</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3">
                                      <span
                                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                          c.priority === 'Critical' || c.priority === 'High'
                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                            : c.priority === 'Medium'
                                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                                              : 'bg-slate-100 text-slate-600 border-slate-200'
                                        }`}
                                      >
                                        {c.priority}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3">
                                      <select
                                        value={c.status}
                                        disabled={activeUser.role === 'Owner'}
                                        onChange={(e) =>
                                          handleUpdateComplaintStatus(
                                            c.id,
                                            e.target.value as ErpComplaint['status']
                                          )
                                        }
                                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${
                                          c.status === 'Open'
                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                            : c.status === 'In Progress'
                                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        }`}
                                      >
                                        <option value="Open">Open</option>
                                        <option value="In Progress">In Progress</option>
                                        <option value="Resolved">Resolved</option>
                                        <option value="Closed">Closed</option>
                                      </select>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      <div className="inline-flex items-center gap-1.5 relative">
                                        {linkedOrd && !getOrderReturnSummary(linkedOrd).isFullyReturned && (
                                          <button
                                            type="button"
                                            onClick={() => openReturnModalForOrder(linkedOrd)}
                                            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold"
                                            title="Convert to Sale Return / Credit Note"
                                          >
                                            Sale Return
                                          </button>
                                        )}
                                        {activeUser.permissions.canDeleteRecords && (
                                          <div className="relative">
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenComplaintActionId((cur) =>
                                                  cur === c.id ? null : c.id
                                                );
                                              }}
                                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                              title="More actions"
                                            >
                                              <MoreVertical className="h-4 w-4" />
                                            </button>
                                            {openComplaintActionId === c.id && (
                                              <div
                                                onClick={(e) => e.stopPropagation()}
                                                className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-40 text-left"
                                              >
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setOpenComplaintActionId(null);
                                                    handleDeleteComplaint(c.id);
                                                  }}
                                                  className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                                                >
                                                  <Trash2 className="h-3.5 w-3.5" />
                                                  Delete
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* ---------------- 11. UTILITIES ---------------- */}
          {section === 'utilities' && (
            <div className="space-y-4">
              <div className="bg-rose-50 rounded-xl border border-rose-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-rose-900 m-0">
                    Full Reset Business Data (Start Fresh at ₹0.00)
                  </h3>
                  <p className="text-xs text-rose-800 mt-1 mb-0">
                    Clears all saved Estimations, Sale Orders, Purchases, Parties & Cash balances to ₹0.00.
                    Your ST-A / ST-PL pricing rates, Saved Custom Products, Company Logo, and Print Settings stay safe.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFullResetConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Full Reset Data
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 m-0">
                  Steel Window Measurement Converter
                </h3>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Centimeters (cm)</label>
                  <NumericInput
                    type="number"
                    value={utilCm}
                    onChange={(e) => setUtilCm(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-bold">INCHES</div>
                    <div className="text-sm font-mono font-black text-slate-900">
                      {((Number(utilCm) || 0) / 2.54).toFixed(2)}"
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-bold">FEET</div>
                    <div className="text-sm font-mono font-black text-slate-900">
                      {((Number(utilCm) || 0) / 30.48).toFixed(2)} ft
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-bold">METERS</div>
                    <div className="text-sm font-mono font-black text-slate-900">
                      {((Number(utilCm) || 0) / 100).toFixed(2)} m
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 m-0">Quick GST Calculator</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Base Amount (₹)</label>
                    <NumericInput
                      type="number"
                      value={utilGstBase}
                      onChange={(e) => setUtilGstBase(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">GST Rate (%)</label>
                    <select
                      value={utilGstRate}
                      onChange={(e) => setUtilGstRate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18% (Steel Doors/Windows)</option>
                      <option value="28">28%</option>
                    </select>
                  </div>
                </div>
                {(() => {
                  const base = Number(utilGstBase) || 0;
                  const rate = Number(utilGstRate) || 0;
                  const tax = (base * rate) / 100;
                  return (
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span>CGST ({rate / 2}%):</span>
                        <strong>₹{fmtINR(tax / 2)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST ({rate / 2}%):</span>
                        <strong>₹{fmtINR(tax / 2)}</strong>
                      </div>
                      <div className="flex justify-between text-blue-900 font-black border-t border-blue-200 pt-1">
                        <span>Total with GST:</span>
                        <span>₹{fmtINR(base + tax)}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
            </div>
          )}

          {/* ---------------- 12. PLANS & PRICING ---------------- */}
          {section === 'plans' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    Active License
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-1 mb-0">
                    National Steel Doors & Windows — Enterprise ERP Edition
                  </h2>
                </div>
                <Crown className="h-8 w-8 text-amber-500" />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Valid Until</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">{license.expiryDateStr}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Days Remaining</div>
                  <div className="font-mono font-bold text-emerald-700 mt-0.5">
                    {license.daysRemaining} day(s)
                  </div>
                </div>
              </div>
              <ul className="text-xs text-slate-600 space-y-1.5 pl-4 m-0 list-disc">
                <li>Unlimited Estimations (NMF01 / NMF02 + 22 Themes) & Sale Orders</li>
                <li>ST-A 13-Step Custom Fabrication & ST-PL Standard Catalog</li>
                <li>Multi-Firm Management, Role Permissions, Audit Trail & Backup</li>
                <li>WhatsApp Cloud API Direct PDF Delivery</li>
              </ul>
            </div>
          )}
        </main>
      </div>

      {/* ==================== FULL RESET CONFIRMATION MODAL ==================== */}
      {showFullResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">Confirm Full Data Reset</h3>
                  <p className="text-[11px] text-slate-500 m-0">Start fresh with ₹0.00 across all dashboard cards</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFullResetConfirm(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                <div className="font-extrabold mb-1">Will be wiped to ₹0.00:</div>
                <ul className="list-disc pl-4 m-0 space-y-0.5 text-[11px]">
                  <li>All Saved Estimations ({savedEstimations.length}) & Sale Orders ({savedSaleOrders.length})</li>
                  <li>All Proforma Invoices, Payment-In, Credit Notes & Purchases</li>
                  <li>All Parties & Cash / Bank Opening Balances</li>
                </ul>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <div className="font-extrabold mb-1">Will be KEPT SAFE:</div>
                <ul className="list-disc pl-4 m-0 space-y-0.5 text-[11px]">
                  <li>ST-A / ST-PL Pricing Rates & Saved Custom Products</li>
                  <li>Company Profile, Logo & Print Company Info / Header</li>
                  <li>22+ PDF Themes, Terms Presets & WhatsApp API Config</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowFullResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFullReset}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow"
              >
                Yes, Reset All Data to ₹0.00
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ADD PROFORMA / PAYMENT-IN / CREDIT NOTE MODAL ==================== */}
      {showSaleEntryModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSaleEntry}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                {showSaleEntryModal === 'proforma_invoice'
                  ? 'New Proforma Invoice'
                  : showSaleEntryModal === 'payment_in'
                    ? 'Record Payment-In'
                    : showSaleEntryModal === 'payment_out'
                      ? 'Record Payment-Out'
                      : 'New Sale Return / Credit Note'}
              </h3>
              <button
                type="button"
                onClick={() => setShowSaleEntryModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {showSaleEntryModal === 'sale_return' && (
                <div className="col-span-2 bg-rose-50/70 border border-rose-200 rounded-xl p-3 space-y-2.5">
                  <div>
                    <label className="block font-bold text-rose-900 mb-1">
                      Select Sale Order (to Return Items)
                    </label>
                    <div className="relative mb-1.5">
                      <Search className="h-3.5 w-3.5 text-rose-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={returnOrderSearch}
                        onChange={(e) => setReturnOrderSearch(e.target.value)}
                        placeholder="Search Sale Order No., Client, or Phone..."
                        className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-rose-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-400"
                      />
                      {returnOrderSearch && (
                        <button
                          type="button"
                          onClick={() => setReturnOrderSearch('')}
                          title="Clear search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {(() => {
                      const q = returnOrderSearch.trim().toLowerCase();
                      const filteredReturnOrders = q
                        ? firmSaleOrders.filter(
                            (o) =>
                              o.id === returnOrderId ||
                              (o.orderNo || '').toLowerCase().includes(q) ||
                              (o.client || '').toLowerCase().includes(q) ||
                              (o.phone || '').toLowerCase().includes(q)
                          )
                        : firmSaleOrders;
                      return (
                        <select
                          value={returnOrderId}
                          onChange={(e) => {
                            const oid = e.target.value;
                            const ord = firmSaleOrders.find((o) => o.id === oid);
                            if (ord) {
                              const summary = getOrderReturnSummary(ord);
                              if (summary.isFullyReturned) {
                                showToast(`All items in ${ord.orderNo} are already returned.`);
                                return;
                              }
                              const nextMap: Record<number, number> = {};
                              let totalRet = 0;
                              const parts: string[] = [];
                              (ord.items || []).forEach((it, idx) => {
                                const rem = summary.remainingByIdx[idx] ?? (Number(it.qty) || 0);
                                const unitPrice = getOrderItemUnitPrice(it);
                                if (rem > 0) {
                                  nextMap[idx] = rem;
                                  totalRet += rem * unitPrice;
                                  parts.push(`${it.name} × ${rem} qty`);
                                }
                              });
                              setReturnOrderId(oid);
                              setReturnQtyMap(nextMap);
                              setSaleEntryForm((prev) => ({
                                ...prev,
                                partyName: ord.client || 'Walk-in Client',
                                phone: ord.phone || '',
                                refNo: `CN-${ord.orderNo || 'SO'}`,
                                amount: totalRet > 0 ? String(Number(totalRet.toFixed(2))) : String(Number(ord.grandTotal) || ''),
                                notes:
                                  parts.length > 0
                                    ? `Return from ${ord.orderNo}: ${parts.join(', ')}`
                                    : `Return against ${ord.orderNo}`,
                              }));
                            } else {
                              setReturnOrderId('');
                              setReturnQtyMap({});
                            }
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-rose-300 bg-white font-semibold text-slate-800"
                        >
                          <option value="">
                            {q
                              ? `-- Select Sale Order (${filteredReturnOrders.length} found) --`
                              : '-- Select Sale Order (Optional) --'}
                          </option>
                          {filteredReturnOrders.map((o) => {
                            const sum = getOrderReturnSummary(o);
                            return (
                              <option key={o.id} value={o.id} disabled={sum.isFullyReturned}>
                                {o.orderNo} · {o.client}{o.phone ? ` (${o.phone})` : ''} (₹{fmtINR(o.grandTotal)})
                                {sum.isFullyReturned ? ' — Already Returned' : ''}
                              </option>
                            );
                          })}
                        </select>
                      );
                    })()}
                  </div>

                  {(() => {
                    const selectedOrd = firmSaleOrders.find((o) => o.id === returnOrderId);
                    if (!selectedOrd || !(selectedOrd.items || []).length) return null;
                    return (
                      <div className="bg-white rounded-lg border border-rose-200 overflow-hidden">
                        <table className="w-full text-[11px]">
                          <thead className="bg-rose-50 text-rose-900 font-bold">
                            <tr>
                              <th className="px-2.5 py-1.5 text-left">Item</th>
                              <th className="px-2 py-1.5 text-right">Sold</th>
                              <th className="px-2 py-1.5 text-right">Rate (₹)</th>
                              <th className="px-2 py-1.5 text-right">Return Qty</th>
                              <th className="px-2.5 py-1.5 text-right">Return (₹)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(selectedOrd.items || []).map((it, idx) => {
                              const sold = Number(it.qty) || 0;
                              const selSummary = getOrderReturnSummary(selectedOrd);
                              const maxRem = selSummary.remainingByIdx[idx] ?? sold;
                              const alreadyRet = Math.max(0, sold - maxRem);
                              const unitPrice = getOrderItemUnitPrice(it);
                              const rQty = Math.min(maxRem, Math.max(0, Number(returnQtyMap[idx]) || 0));
                              const rAmt = rQty * unitPrice;
                              return (
                                <tr key={idx}>
                                  <td className="px-2.5 py-1.5 font-semibold text-slate-800">
                                    <div>{it.name}</div>
                                    {alreadyRet > 0 && (
                                      <div className="text-[10px] font-bold text-rose-600">
                                        Returned: {alreadyRet} · Remaining: {maxRem}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-2 py-1.5 text-right font-mono">{sold}</td>
                                  <td className="px-2 py-1.5 text-right font-mono">
                                    ₹{fmtINR(unitPrice)}
                                  </td>
                                  <td className="px-2 py-1.5 text-right">
                                    {maxRem <= 0 ? (
                                      <span className="inline-block px-2 py-1 rounded bg-slate-100 text-slate-500 text-[10px] font-bold">
                                        Returned
                                      </span>
                                    ) : (
                                      <NumericInput
                                        type="number"
                                        min={0}
                                        max={maxRem}
                                        value={rQty || ''}
                                        placeholder="0"
                                        onChange={(e) => {
                                          const val = Math.min(
                                            maxRem,
                                            Math.max(0, parseFloat(e.target.value) || 0)
                                          );
                                          const nextMap = { ...returnQtyMap, [idx]: val };
                                          setReturnQtyMap(nextMap);
                                          let totalRet = 0;
                                          const parts: string[] = [];
                                          (selectedOrd.items || []).forEach((rowIt, rIdx) => {
                                            const rowMax = selSummary.remainingByIdx[rIdx] ?? (Number(rowIt.qty) || 0);
                                            const q = Math.min(
                                              rowMax,
                                              Math.max(0, Number(nextMap[rIdx]) || 0)
                                            );
                                          if (q > 0) {
                                            totalRet += q * getOrderItemUnitPrice(rowIt);
                                            parts.push(`${rowIt.name} × ${q} qty`);
                                          }
                                        });
                                        setSaleEntryForm((prev) => ({
                                          ...prev,
                                          amount: totalRet > 0 ? String(Number(totalRet.toFixed(2))) : '',
                                          notes:
                                            parts.length > 0
                                              ? `Return from ${selectedOrd.orderNo}: ${parts.join(', ')}`
                                              : `Return against ${selectedOrd.orderNo}`,
                                        }));
                                      }}
                                      className="w-16 px-1.5 py-1 rounded border border-slate-300 text-right font-mono font-bold text-rose-700"
                                      />
                                    )}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-mono font-bold text-rose-700">
                                    ₹{fmtINR(rAmt)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Client / Party Name *</label>
                <input
                  type="text"
                  required
                  value={saleEntryForm.partyName}
                  onChange={(e) => setSaleEntryForm({ ...saleEntryForm, partyName: e.target.value })}
                  placeholder="Client Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={saleEntryForm.date}
                  onChange={(e) => setSaleEntryForm({ ...saleEntryForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount (₹) *</label>
                <NumericInput
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={saleEntryForm.amount}
                  onChange={(e) => setSaleEntryForm({ ...saleEntryForm, amount: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={saleEntryForm.paymentMode}
                  onChange={(e) => setSaleEntryForm({ ...saleEntryForm, paymentMode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option>Cash</option>
                  <option>UPI / GPay</option>
                  <option>Bank Transfer</option>
                  <option>Cheque</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Notes / Reference</label>
                <input
                  type="text"
                  value={saleEntryForm.notes}
                  onChange={(e) => setSaleEntryForm({ ...saleEntryForm, notes: e.target.value })}
                  placeholder="Optional note or invoice reference"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowSaleEntryModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Save Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== REGISTER COMPLAINT MODAL ==================== */}
      {showComplaintModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveComplaint}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 m-0">
                  Register Product Complaint
                </h3>
                <p className="text-[11px] text-slate-500 m-0">
                  Connect delivered / confirmed Sale Order &amp; record defect details
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowComplaintModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2 bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2.5">
                <div>
                  <label className="block font-bold text-amber-900 mb-1">
                    Select Delivered / Sale Order
                  </label>
                  <div className="relative mb-1.5">
                    <Search className="h-3.5 w-3.5 text-amber-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={complaintOrderSearch}
                      onChange={(e) => setComplaintOrderSearch(e.target.value)}
                      placeholder="Search Sale Order No., Client, or Phone..."
                      className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-amber-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                    />
                    {complaintOrderSearch && (
                      <button
                        type="button"
                        onClick={() => setComplaintOrderSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {(() => {
                    const q = complaintOrderSearch.trim().toLowerCase();
                    const filteredOrders = q
                      ? firmSaleOrders.filter(
                          (o) =>
                            o.id === complaintOrderId ||
                            (o.orderNo || '').toLowerCase().includes(q) ||
                            (o.client || '').toLowerCase().includes(q) ||
                            (o.phone || '').toLowerCase().includes(q)
                        )
                      : firmSaleOrders;
                    return (
                      <select
                        value={complaintOrderId}
                        onChange={(e) => {
                          const oid = e.target.value;
                          const ord = firmSaleOrders.find((o) => o.id === oid);
                          if (ord) {
                            const nextMap: Record<number, number> = {};
                            const parts: string[] = [];
                            (ord.items || []).forEach((it, idx) => {
                              const sold = Number(it.qty) || 0;
                              if (sold > 0) {
                                nextMap[idx] = 1;
                                parts.push(`${it.name} × 1 qty`);
                              }
                            });
                            setComplaintOrderId(oid);
                            setComplaintQtyMap(nextMap);
                            setComplaintForm((prev) => ({
                              ...prev,
                              partyName: ord.client || 'Walk-in Client',
                              phone: ord.phone || '',
                              place:
                                (ord as unknown as { place?: string; sitePlace?: string; address?: string }).place ||
                                (ord as unknown as { sitePlace?: string }).sitePlace ||
                                (ord as unknown as { address?: string }).address ||
                                prev.place,
                              notes:
                                parts.length > 0
                                  ? `Complaint on ${ord.orderNo}: ${parts.join(', ')}`
                                  : `Complaint on ${ord.orderNo}`,
                            }));
                          } else {
                            setComplaintOrderId('');
                            setComplaintQtyMap({});
                          }
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white font-semibold text-slate-800"
                      >
                        <option value="">
                          {q
                            ? `-- Select Sale Order (${filteredOrders.length} found) --`
                            : '-- Select Sale Order (Optional) --'}
                        </option>
                        {filteredOrders.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.orderNo} · {o.client}
                            {o.phone ? ` (${o.phone})` : ''} (₹{fmtINR(o.grandTotal)})
                          </option>
                        ))}
                      </select>
                    );
                  })()}
                </div>

                {(() => {
                  const selectedOrd = firmSaleOrders.find((o) => o.id === complaintOrderId);
                  if (!selectedOrd || !(selectedOrd.items || []).length) return null;
                  return (
                    <div className="bg-white rounded-lg border border-amber-200 overflow-hidden">
                      <table className="w-full text-[11px]">
                        <thead className="bg-amber-50 text-amber-900 font-bold">
                          <tr>
                            <th className="px-2.5 py-1.5 text-left">Item</th>
                            <th className="px-2 py-1.5 text-right">Sold Qty</th>
                            <th className="px-2.5 py-1.5 text-right">Affected Qty</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(selectedOrd.items || []).map((it, idx) => {
                            const sold = Number(it.qty) || 0;
                            const affQty = Math.min(sold, Math.max(0, Number(complaintQtyMap[idx]) || 0));
                            return (
                              <tr key={idx}>
                                <td className="px-2.5 py-1.5 font-semibold text-slate-800">
                                  {it.name}
                                </td>
                                <td className="px-2 py-1.5 text-right font-mono">{sold}</td>
                                <td className="px-2.5 py-1.5 text-right">
                                  <NumericInput
                                    type="number"
                                    min={0}
                                    max={sold}
                                    value={affQty || ''}
                                    placeholder="0"
                                    onChange={(e) => {
                                      const val = Math.min(sold, Math.max(0, parseFloat(e.target.value) || 0));
                                      setComplaintQtyMap((prev) => ({ ...prev, [idx]: val }));
                                    }}
                                    className="w-16 px-1.5 py-1 rounded border border-slate-300 text-right font-mono font-bold text-amber-800"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Defect Category *</label>
                <select
                  value={complaintForm.defectCategory}
                  onChange={(e) => {
                    const cat = e.target.value;
                    const found = COMPLAINT_DEFECT_CATEGORIES.find((x) => x.category === cat);
                    setComplaintForm((prev) => ({
                      ...prev,
                      defectCategory: cat,
                      defectIssue: found?.issues[0] || '',
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                >
                  {COMPLAINT_DEFECT_CATEGORIES.map((cat) => (
                    <option key={cat.category} value={cat.category}>
                      {cat.category}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Specific Issue *</label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={complaintForm.defectIssue}
                    onChange={(e) =>
                      setComplaintForm((prev) => ({ ...prev, defectIssue: e.target.value }))
                    }
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    {(
                      COMPLAINT_DEFECT_CATEGORIES.find(
                        (x) => x.category === complaintForm.defectCategory
                      )?.issues || []
                    ).map((iss) => (
                      <option key={iss} value={iss}>
                        {iss}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const cat = complaintForm.defectCategory;
                      const iss = complaintForm.defectIssue;
                      if (!cat || !iss) return;
                      setComplaintIssues((prev) =>
                        prev.some((x) => x.category === cat && x.issue === iss)
                          ? prev
                          : [...prev, { category: cat, issue: iss }]
                      );
                    }}
                    className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0"
                    title="Add this issue to complaint"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Multiple Issues Quick Toggle & Selected List */}
              <div className="col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase text-slate-500 mr-1">
                    Quick Add ({complaintForm.defectCategory}):
                  </span>
                  {(
                    COMPLAINT_DEFECT_CATEGORIES.find(
                      (x) => x.category === complaintForm.defectCategory
                    )?.issues || []
                  ).map((iss) => {
                    const active = complaintIssues.some(
                      (x) => x.category === complaintForm.defectCategory && x.issue === iss
                    );
                    return (
                      <button
                        key={iss}
                        type="button"
                        onClick={() => {
                          const cat = complaintForm.defectCategory;
                          setComplaintIssues((prev) =>
                            active
                              ? prev.filter((x) => !(x.category === cat && x.issue === iss))
                              : [...prev, { category: cat, issue: iss }]
                          );
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                          active
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-amber-400'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {iss}
                      </button>
                    );
                  })}
                </div>
                {complaintIssues.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-extrabold text-slate-700">
                      Added Issues ({complaintIssues.length}):
                    </span>
                    {complaintIssues.map((di, idx) => (
                      <span
                        key={`${di.category}-${di.issue}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold"
                      >
                        <span>
                          {di.category}: {di.issue}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setComplaintIssues((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-amber-700 hover:text-rose-700"
                          title="Remove issue"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Client / Party Name *</label>
                <input
                  type="text"
                  required
                  value={complaintForm.partyName}
                  onChange={(e) =>
                    setComplaintForm((prev) => ({ ...prev, partyName: e.target.value }))
                  }
                  placeholder="Client name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={complaintForm.phone}
                  onChange={(e) => setComplaintForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="Phone number"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Place / Site Location</label>
                <input
                  type="text"
                  value={complaintForm.place}
                  onChange={(e) => setComplaintForm((prev) => ({ ...prev, place: e.target.value }))}
                  placeholder="Enter site / delivery place (e.g. Calicut, Malappuram...)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Priority</label>
                <select
                  value={complaintForm.priority}
                  onChange={(e) =>
                    setComplaintForm((prev) => ({
                      ...prev,
                      priority: e.target.value as ErpComplaint['priority'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Resolution Action</label>
                <select
                  value={complaintForm.resolutionAction}
                  onChange={(e) =>
                    setComplaintForm((prev) => ({ ...prev, resolutionAction: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Pending Inspection">Pending Inspection</option>
                  <option value="Site Repair / Service">Site Repair / Service</option>
                  <option value="Replacement">Replacement</option>
                  <option value="Credit Note / Sale Return">Credit Note / Sale Return</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Complaint Details / Notes</label>
                <input
                  type="text"
                  value={complaintForm.notes}
                  onChange={(e) => setComplaintForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Describe defect details, site location, or remarks..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Attach Defect Photos / Images
                </label>
                <div className="border border-dashed border-slate-300 rounded-xl p-3 bg-slate-50/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        void handleUploadComplaintImages(e.target.files);
                        e.target.value = '';
                      }}
                      className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-100 file:text-amber-800 hover:file:bg-amber-200 cursor-pointer"
                    />
                    <span className="text-[10px] text-slate-400">
                      Up to 8 photos (attached in Complaint &amp; Damage Report PDF)
                    </span>
                  </div>
                  {complaintImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {complaintImages.map((src, idx) => (
                        <div
                          key={idx}
                          className="relative group border border-slate-300 rounded-lg overflow-hidden bg-white"
                        >
                          <img
                            src={src}
                            alt={`Attachment ${idx + 1}`}
                            className="h-16 w-16 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setComplaintImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600"
                            title="Remove photo"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowComplaintModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs"
              >
                Save Complaint
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADD PURCHASE / EXPENSE MODAL ==================== */}
      {showPurchaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePurchase}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold text-slate-900 m-0">Add Purchase / Expense</h3>
              <button
                type="button"
                onClick={() => setShowPurchaseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Entry Type</label>
                <select
                  value={purchaseForm.type}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      type: e.target.value as 'purchase' | 'expense' | 'purchase_return',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="purchase">Purchase (Supplier Bill)</option>
                  <option value="purchase_return">Purchase Return / Debit Note</option>
                  <option value="expense">Factory / Office Expense</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={purchaseForm.date}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Supplier / Party Name</label>
                <input
                  type="text"
                  required
                  value={purchaseForm.partyName}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, partyName: e.target.value })}
                  placeholder="e.g. Tata GI Sheet Distributors"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={purchaseForm.category}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option>Raw Material (Tata GI Sheets)</option>
                  <option>SS Hinges & Hardware</option>
                  <option>Welding & Painting Consumables</option>
                  <option>Transport & Delivery</option>
                  <option>Staff Wages & Labour</option>
                  <option>Electricity & Rent</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Total Amount (₹)</label>
                <NumericInput
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={purchaseForm.totalAmount}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, totalAmount: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Paid Amount (₹)</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={
                        Number(purchaseForm.totalAmount) > 0 &&
                        (purchaseForm.paidAmount.trim() === '' ||
                          Number(purchaseForm.paidAmount) >= Number(purchaseForm.totalAmount))
                      }
                      onChange={(e) =>
                        setPurchaseForm({
                          ...purchaseForm,
                          paidAmount: e.target.checked ? purchaseForm.totalAmount : '0',
                        })
                      }
                      className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                    />
                    <span>Paid</span>
                  </label>
                </div>
                <NumericInput
                  type="number"
                  min="0"
                  step="any"
                  value={purchaseForm.paidAmount}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, paidAmount: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPurchaseModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADD PARTY MODAL ==================== */}
      {showPartyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveParty}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                {editingPartyId ? 'Edit Party' : 'Add New Party'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowPartyModal(false);
                  setEditingPartyId(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Party Name *</label>
                <input
                  type="text"
                  required
                  value={partyForm.name}
                  onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })}
                  placeholder="Client or Supplier Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Party Type</label>
                <select
                  value={partyForm.type}
                  onChange={(e) =>
                    setPartyForm({
                      ...partyForm,
                      type: e.target.value as 'customer' | 'supplier' | 'dealer' | 'wholesale',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="customer">Customer</option>
                  <option value="dealer">Dealer</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="supplier">Supplier</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={partyForm.phone}
                  onChange={(e) => setPartyForm({ ...partyForm, phone: e.target.value })}
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  value={partyForm.gstin}
                  onChange={(e) => setPartyForm({ ...partyForm, gstin: e.target.value })}
                  placeholder="32AAAAA0000A1Z5"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Address / Site</label>
                <input
                  type="text"
                  value={partyForm.address}
                  onChange={(e) => setPartyForm({ ...partyForm, address: e.target.value })}
                  placeholder="City / Location"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Opening Balance (₹)</label>
                <NumericInput
                  type="number"
                  value={partyForm.openingBalance}
                  onChange={(e) => setPartyForm({ ...partyForm, openingBalance: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Credit Limit (₹)</label>
                <NumericInput
                  type="number"
                  value={partyForm.creditLimit}
                  onChange={(e) => setPartyForm({ ...partyForm, creditLimit: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPartyModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Save Party
              </button>
            </div>
          </form>
        </div>
      )}
      {/* ==================== SWITCH USER PIN MODAL ==================== */}
      {switchAuthUserId && (
        <ErpLoginScreen
          mode="modal"
          erpState={erpState}
          initialUserId={switchAuthUserId}
          onAuthenticated={(nextState, user) => {
            onChangeErpState(nextState);
            setSwitchAuthUserId(null);
            showToast(`Signed in as ${user.name} (${user.role})`);
          }}
          onCancel={() => setSwitchAuthUserId(null)}
        />
      )}
    </div>
  );
};

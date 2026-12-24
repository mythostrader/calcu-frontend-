import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Users,
  FileText,
  TrendingUp,
  Wallet,
  BarChart3,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  ArrowLeft,
  Sliders,
  X,
  FileSpreadsheet,
  Lock,
  UserPlus,
  Shield,
  Eye,
  EyeOff,
  Sun,
  Sunset,
  Moon,
  Clock,
  MoreVertical,
} from 'lucide-react';
import { getDailyTimeGreeting } from '../lib/greetingUtils';
import {
  DEFAULT_FREELANCER_PERMISSIONS,
  authenticateFreelancer,
  getFreelancerMetrics,
  loadFreelancerStore,
  saveFreelancerStore,
  type FreelancerAccount,
  type FreelancerCustomer,
  type FreelancerEstimation,
  type FreelancerLineItem,
  type FreelancerPermissions,
  type FreelancerSale,
  type FreelancerStoreState,
} from '../lib/freelancerStore';
import { ConfigurationForm } from './ConfigurationForm';
import {
  Nmf01EstimationTab,
  createDefaultNmf01Draft,
  mergeOrAppendNmf01Row,
  quotationItemToNmf01Row,
  type Nmf01Draft,
} from './Nmf01EstimationTab';
import {
  SaleOrderTab,
  createDefaultSaleOrderDraft,
  createEmptySaleOrderRow,
  type SaleOrderDraft,
} from './SaleOrderTab';
import {
  TaxInvoiceTab,
  createDefaultTaxInvoiceDraft,
  createEmptyTaxInvoiceItem,
  type TaxInvoiceDraft,
} from './TaxInvoiceTab';
import {
  DEFAULT_ROLE_PERMISSIONS,
  loadErpState,
  saveErpState,
  syncCrmLeadStatusOnAdvanceVerified,
  syncCrmLeadStatusOnEstimation,
  type ErpState,
  type ErpUser,
} from '../lib/erpStore';
import { CrmModule } from './CrmModule';
import nationalLogoUrl from '../assets/national-logo.png';
import { NumericInput } from './NumericInput';

interface FreelancerMonitoringModuleProps {
  mode: 'admin' | 'portal';
  activeAdminName?: string;
  isAdmin?: boolean;
  activeUserId?: string;
  erpUsers?: Array<{ id: string; name: string; role: string }>;
  erpState?: ErpState;
  onChangeErpState?: (next: ErpState) => void;
  onExitPortal?: () => void;
}

type FreelancerTab =
  | 'overview'
  | 'accounts'
  | 'customers'
  | 'crm'
  | 'estimations'
  | 'sales'
  | 'commissions'
  | 'receivables'
  | 'reports';

const fmtINR = (n: number) =>
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const FreelancerMonitoringModule: React.FC<FreelancerMonitoringModuleProps> = ({
  mode,
  activeAdminName = 'Admin',
  isAdmin = true,
  activeUserId = '',
  erpUsers = [],
  erpState: propErpState,
  onChangeErpState: propOnChangeErpState,
  onExitPortal,
}) => {
  const [localErpState, setLocalErpState] = useState<ErpState>(() => loadErpState());
  const effectiveErpState = propErpState || localErpState;
  const handleErpStateChange = (next: ErpState) => {
    if (propOnChangeErpState) {
      propOnChangeErpState(next);
    } else {
      saveErpState(next);
      setLocalErpState(next);
    }
  };
  const [store, setStore] = useState<FreelancerStoreState>(() => loadFreelancerStore());
  const [loggedInFreelancer, setLoggedInFreelancer] = useState<FreelancerAccount | null>(null);

  // Portal login form
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [portalNow, setPortalNow] = useState<Date>(() => new Date());

  React.useEffect(() => {
    if (mode !== 'portal' || loggedInFreelancer) return;
    const t = window.setInterval(() => setPortalNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, [mode, loggedInFreelancer]);

  // Navigation & filters
  const [activeTab, setActiveTab] = useState<FreelancerTab>('overview');
  const [selectedFreelancerId, setSelectedFreelancerId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [quoteAddedToast, setQuoteAddedToast] = useState<{
    heading: string;
    title: string;
    details: string;
    totalRows: number;
    nonce: number;
  } | null>(null);

  const showQuoteAddedToast = (
    heading: string,
    title: string,
    details: string,
    totalRows: number
  ) => {
    const nonce = Date.now();
    setQuoteAddedToast({ heading, title, details, totalRows, nonce });
    window.setTimeout(() => {
      setQuoteAddedToast((cur) => (cur && cur.nonce === nonce ? null : cur));
    }, 5500);
  };

  // Account modal (Admin only)
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<Record<string, boolean>>({});
  const [accountForm, setAccountForm] = useState<{
    name: string;
    username: string;
    password: string;
    phone: string;
    location: string;
    roleLabel: 'Freelancer' | 'Senior Freelancer' | 'Partner';
    permissions: FreelancerPermissions;
    notes: string;
  }>({
    name: '',
    username: '',
    password: '',
    phone: '',
    location: '',
    roleLabel: 'Freelancer',
    permissions: { ...DEFAULT_FREELANCER_PERMISSIONS },
    notes: '',
  });

  // Customer modal
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    location: '',
    notes: '',
  });

  // Estimation modal / full NMF01 estimation sheet
  const [showEstModal, setShowEstModal] = useState(false);
  const [showFullEstSheet, setShowFullEstSheet] = useState(false);
  const [estWindowSubTab, setEstWindowSubTab] = useState<'sheet' | 'calculator'>('sheet');
  const [editingFlEstId, setEditingFlEstId] = useState<string | null>(null);
  const [openEstMenuId, setOpenEstMenuId] = useState<string | null>(null);
  const [flNmfDraft, setFlNmfDraft] = useState<Nmf01Draft>(() => ({
    ...createDefaultNmf01Draft(),
    estNo: 'FL-EST-01',
  }));
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [activeBillSheet, setActiveBillSheet] = useState<
    | null
    | { kind: 'sale_order'; draft: SaleOrderDraft; sourceSaleId?: string }
    | { kind: 'tax_invoice'; draft: TaxInvoiceDraft }
  >(null);
  const [billDocId, setBillDocId] = useState<string | null>(null);
  const [estForm, setEstForm] = useState<{
    customerName: string;
    phone: string;
    location: string;
    date: string;
    items: FreelancerLineItem[];
  }>({
    customerName: '',
    phone: '',
    location: '',
    date: new Date().toISOString().slice(0, 10),
    items: [],
  });

  // Commission payout modal (Admin only)
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    freelancerId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    paymentMode: 'Bank Transfer',
    reference: '',
    notes: '',
  });

  // Reports state
  const [reportType, setReportType] = useState<'sales' | 'estimations' | 'commissions' | 'receivables'>('sales');
  const [reportSection, setReportSection] = useState<'dashboard' | 'center'>('dashboard');
  const [reportDateRange, setReportDateRange] = useState<'all' | 'today' | 'week' | 'month'>('month');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const commitStore = (next: FreelancerStoreState) => {
    saveFreelancerStore(next);
    setStore(next);
    window.dispatchEvent(new CustomEvent('nsdw-freelancer-store-updated'));
  };

  const isPortal = mode === 'portal';
  const canVerifyAndBill =
    !isPortal &&
    (isAdmin || (store.authorizedVerifierUserIds || []).includes(activeUserId));
  const currentFreelancerId = isPortal
    ? loggedInFreelancer?.id || ''
    : selectedFreelancerId === 'ALL'
      ? undefined
      : selectedFreelancerId;

  const metrics = useMemo(
    () => getFreelancerMetrics(store, currentFreelancerId),
    [store, currentFreelancerId]
  );

  const scopedCustomers = useMemo(() => {
    const base = currentFreelancerId
      ? store.customers.filter((c) => c.freelancerId === currentFreelancerId)
      : store.customers;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) =>
      `${c.name} ${c.phone} ${c.location}`.toLowerCase().includes(q)
    );
  }, [store.customers, currentFreelancerId, searchQuery]);

  const scopedEstimations = useMemo(() => {
    const base = currentFreelancerId
      ? store.estimations.filter((e) => e.freelancerId === currentFreelancerId)
      : store.estimations;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((e) =>
      `${e.estNo} ${e.customerName} ${e.phone} ${e.location}`.toLowerCase().includes(q)
    );
  }, [store.estimations, currentFreelancerId, searchQuery]);

  const scopedSales = useMemo(() => {
    const base = currentFreelancerId
      ? store.sales.filter((s) => s.freelancerId === currentFreelancerId)
      : store.sales;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((s) =>
      `${s.orderNo} ${s.customerName} ${s.phone} ${s.location}`.toLowerCase().includes(q)
    );
  }, [store.sales, currentFreelancerId, searchQuery]);

  const scopedCommissions = useMemo(() => {
    const base = currentFreelancerId
      ? store.commissions.filter((c) => c.freelancerId === currentFreelancerId)
      : store.commissions;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) =>
      `${c.reference} ${c.paymentMode} ${c.notes || ''}`.toLowerCase().includes(q)
    );
  }, [store.commissions, currentFreelancerId, searchQuery]);

  const freelancerNameById = (id: string) =>
    store.accounts.find((a) => a.id === id)?.name || 'Freelancer';

  // ==================== PORTAL LOGIN SCREEN (SAME LOGIN CANVAS + LOGO) ====================
  if (isPortal && !loggedInFreelancer) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-[#0f172a] via-[#182135] to-[#1e293b] flex items-center justify-center p-4">
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200/20 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left Branding Panel */}
          <div className="md:col-span-6 bg-[#141c2e] text-white p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-lg shrink-0">
                  <img
                    src={nationalLogoUrl}
                    alt="National Steel Doors & Windows"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold tracking-tight truncate">
                    National Steel Doors &amp; Windows
                  </div>
                  <div className="text-[11px] text-blue-400 font-bold">
                    Freelancer Portal Login (Separate System)
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs text-slate-300 leading-relaxed">
                <div className="font-extrabold text-white flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-blue-400" />
                  Independent Freelancer Access
                </div>
                <p className="m-0 text-[11px] text-slate-400">
                  Manage your own customers, estimations, sales, full margin earnings, and commission wallet — completely isolated from Staff &amp; Company records.
                </p>
              </div>

              {onExitPortal && (
                <button
                  type="button"
                  onClick={onExitPortal}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Main ERP Login</span>
                </button>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-white/10 text-[10px] text-slate-400 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-blue-400 shrink-0" />
              <span>Freelancer accounts are managed in ERP Settings → Freelancer Users.</span>
            </div>
          </div>

          {/* Right Sign-In Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLoginError(null);
              const res = authenticateFreelancer(loginUsername, loginPassword);
              if (!res.ok) {
                setLoginError(res.error);
                return;
              }
              setLoggedInFreelancer(res.account);
              setActiveTab('overview');
            }}
            className="md:col-span-6 p-7 flex flex-col justify-between bg-white"
          >
            <div className="space-y-4">
              {(() => {
                const gInfo = getDailyTimeGreeting(portalNow);
                const GIcon =
                  gInfo.period === 'morning'
                    ? Sun
                    : gInfo.period === 'afternoon'
                      ? Sunset
                      : Moon;
                const fmtDate = portalNow.toLocaleDateString([], {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
                const fmtTime = portalNow.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });
                return (
                  <div className="p-2.5 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-sky-50 border border-blue-200/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GIcon
                        className={`h-4 w-4 shrink-0 ${
                          gInfo.period === 'morning'
                            ? 'text-amber-500'
                            : gInfo.period === 'afternoon'
                              ? 'text-orange-500'
                              : 'text-indigo-600'
                        }`}
                      />
                      <span className="text-xs font-extrabold text-slate-900">
                        {gInfo.greeting}, Sir!
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-mono font-semibold text-slate-600">
                      <Clock className="h-3 w-3 text-blue-600 shrink-0" />
                      <span>
                        {fmtDate} • {fmtTime}
                      </span>
                    </div>
                  </div>
                );
              })()}
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                  <Lock className="h-3 w-3" /> Secure Freelancer Access
                </span>
                <h1 className="text-xl font-extrabold text-slate-900 mt-2 mb-1">
                  Sign in to continue
                </h1>
                <p className="text-xs text-slate-500 m-0">
                  Enter your individual Freelancer Username and Password.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Username *
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={loginUsername}
                  onChange={(e) => {
                    setLoginUsername(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="Enter freelancer username"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In to Freelancer Portal</span>
              </button>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 text-[11px] text-slate-400 text-center">
              Isolated Freelancer System · Separate from Staff &amp; Company ERP
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ==================== HANDLERS ====================
  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.name.trim() || !accountForm.username.trim() || !accountForm.password.trim()) {
      showToast('Enter Name, Username, and Password.');
      return;
    }
    const existing = editingAccountId
      ? store.accounts.find((a) => a.id === editingAccountId)
      : undefined;
    const dupUser = store.accounts.find(
      (a) =>
        a.id !== editingAccountId &&
        a.username.trim().toLowerCase() === accountForm.username.trim().toLowerCase()
    );
    if (dupUser) {
      showToast('Username already exists.');
      return;
    }
    const nextAcc: FreelancerAccount = {
      id: existing ? existing.id : `fl-${Date.now()}`,
      name: accountForm.name.trim(),
      username: accountForm.username.trim(),
      password: accountForm.password,
      phone: accountForm.phone.trim(),
      location: accountForm.location.trim(),
      roleLabel: accountForm.roleLabel,
      permissions: { ...accountForm.permissions },
      notes: accountForm.notes.trim(),
      active: existing ? existing.active : true,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
    commitStore({
      ...store,
      accounts: existing
        ? store.accounts.map((a) => (a.id === existing.id ? nextAcc : a))
        : [nextAcc, ...store.accounts],
    });
    setShowAccountModal(false);
    setEditingAccountId(null);
    setAccountForm({
      name: '',
      username: '',
      password: '',
      phone: '',
      location: '',
      roleLabel: 'Freelancer',
      permissions: { ...DEFAULT_FREELANCER_PERMISSIONS },
      notes: '',
    });
    showToast(existing ? `Updated freelancer ${nextAcc.name}` : `Added freelancer ${nextAcc.name}`);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const targetFlId = isPortal
      ? loggedInFreelancer?.id || ''
      : selectedFreelancerId !== 'ALL'
        ? selectedFreelancerId
        : store.accounts[0]?.id || '';
    if (!targetFlId) {
      showToast('Create/select a Freelancer account first.');
      return;
    }
    if (!customerForm.name.trim()) {
      showToast('Enter customer name.');
      return;
    }
    const existing = editingCustomerId
      ? store.customers.find((c) => c.id === editingCustomerId)
      : undefined;
    const nextCust: FreelancerCustomer = {
      id: existing ? existing.id : `flc-${Date.now()}`,
      freelancerId: existing ? existing.freelancerId : targetFlId,
      name: customerForm.name.trim(),
      phone: customerForm.phone.trim(),
      location: customerForm.location.trim(),
      notes: customerForm.notes.trim(),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
    commitStore({
      ...store,
      customers: existing
        ? store.customers.map((c) => (c.id === existing.id ? nextCust : c))
        : [nextCust, ...store.customers],
    });
    setShowCustomerModal(false);
    setEditingCustomerId(null);
    setCustomerForm({ name: '', phone: '', location: '', notes: '' });
    showToast(existing ? 'Customer updated.' : 'Freelancer customer added.');
  };

  const handleSaveEstimation = (e: React.FormEvent) => {
    e.preventDefault();
    const targetFlId = isPortal
      ? loggedInFreelancer?.id || ''
      : selectedFreelancerId !== 'ALL'
        ? selectedFreelancerId
        : store.accounts[0]?.id || '';
    if (!targetFlId) {
      showToast('Create/select a Freelancer account first.');
      return;
    }
    if (!estForm.customerName.trim() || estForm.items.length === 0) {
      showToast('Enter customer name and add at least one item.');
      return;
    }
    const totalBaseCost = estForm.items.reduce(
      (s, it) => s + (Number(it.basePrice) || 0) * (Number(it.qty) || 1),
      0
    );
    const totalSellAmount = estForm.items.reduce(
      (s, it) => s + (Number(it.sellPrice) || 0) * (Number(it.qty) || 1),
      0
    );
    const fullMarginEarnings = Number((totalSellAmount - totalBaseCost).toFixed(2));
    const estNo = `FL-EST-${String(store.estimations.length + 1).padStart(2, '0')}`;
    const newEst: FreelancerEstimation = {
      id: `fle-${Date.now()}`,
      freelancerId: targetFlId,
      estNo,
      customerName: estForm.customerName.trim(),
      phone: estForm.phone.trim(),
      location: estForm.location.trim(),
      date: estForm.date,
      items: estForm.items,
      totalBaseCost: Number(totalBaseCost.toFixed(2)),
      totalSellAmount: Number(totalSellAmount.toFixed(2)),
      fullMarginEarnings,
      status: 'Sent',
      createdAt: new Date().toISOString(),
    };
    commitStore({
      ...store,
      estimations: [newEst, ...store.estimations],
    });
    const crmUpdated = syncCrmLeadStatusOnEstimation(newEst.phone, newEst.estNo);
    setShowEstModal(false);
    setEstForm({
      customerName: '',
      phone: '',
      location: '',
      date: new Date().toISOString().slice(0, 10),
      items: [],
    });
    showToast(
      crmUpdated > 0
        ? `Saved Freelancer Estimation ${estNo} · CRM updated: New → Quote Sended`
        : `Saved Freelancer Estimation ${estNo} (Full Margin: ₹${fmtINR(fullMarginEarnings)})`
    );
  };

  const handleConvertEstimationToSale = (est: FreelancerEstimation) => {
    const canFreelancerConvert =
      isPortal && (loggedInFreelancer?.permissions?.canConvertSales ?? true);
    if (!canVerifyAndBill && !canFreelancerConvert) {
      showToast('You do not have permission to convert estimations to sales.');
      return;
    }
    if (est.status === 'Converted') return;
    const nowIso = new Date().toISOString();
    const orderNo = `FL-SO-${String(store.sales.length + 1).padStart(2, '0')}`;
    const isAutoVerified = canVerifyAndBill;
    const newSale: FreelancerSale = {
      id: `fls-${Date.now()}`,
      freelancerId: est.freelancerId,
      orderNo,
      sourceEstId: est.id,
      customerName: est.customerName,
      phone: est.phone,
      location: est.location,
      date: nowIso.slice(0, 10),
      items: est.items,
      totalBaseCost: est.totalBaseCost,
      totalSellAmount: est.totalSellAmount,
      fullMarginEarnings: est.fullMarginEarnings,
      receivedFromCustomer: 0,
      paymentMode: 'Cash',
      verifiedStatus: isAutoVerified ? 'verified' : 'pending',
      verifiedBy: isAutoVerified ? activeAdminName : undefined,
      verifiedAt: isAutoVerified ? nowIso : undefined,
      createdAt: nowIso,
    };
    commitStore({
      ...store,
      estimations: store.estimations.map((x) =>
        x.id === est.id
          ? {
              ...x,
              status: 'Converted',
              verifiedStatus: isAutoVerified ? 'verified' : 'pending',
              verifiedBy: isAutoVerified ? activeAdminName : undefined,
              verifiedAt: isAutoVerified ? nowIso : undefined,
            }
          : x
      ),
      sales: [newSale, ...store.sales],
    });
    if (isAutoVerified) {
      syncCrmLeadStatusOnAdvanceVerified(est.phone, orderNo);
    }
    showToast(
      isAutoVerified
        ? `Verified & Converted ${est.estNo} → ${orderNo}`
        : `Converted ${est.estNo} → ${orderNo} (Pending Admin Verification)`
    );
  };

  const handleReconvertEstimationToSale = (est: FreelancerEstimation) => {
    const canFreelancerConvert =
      isPortal && (loggedInFreelancer?.permissions?.canConvertSales ?? true);
    if (!canVerifyAndBill && !canFreelancerConvert) {
      showToast('You do not have permission to reconvert estimations.');
      return;
    }
    if (est.status !== 'Converted') return;
    if (!canVerifyAndBill && est.verifiedStatus === 'verified') {
      showToast('Already verified by Admin — cannot reconvert.');
      return;
    }
    commitStore({
      ...store,
      estimations: store.estimations.map((x) =>
        x.id === est.id
          ? {
              ...x,
              status: 'Sent',
              verifiedStatus: undefined,
              verifiedBy: undefined,
              verifiedAt: undefined,
            }
          : x
      ),
      sales: store.sales.filter((s) => s.sourceEstId !== est.id),
    });
    showToast(`Reconverted ${est.estNo} back to Estimation — ready to Convert to Sale again.`);
  };

  const handleDeleteEstimation = (est: FreelancerEstimation) => {
    if (!canVerifyAndBill && est.verifiedStatus === 'verified') {
      showToast('Already verified by Admin — cannot delete.');
      return;
    }
    commitStore({
      ...store,
      estimations: store.estimations.filter((x) => x.id !== est.id),
      sales: store.sales.filter((s) => s.sourceEstId !== est.id),
    });
    showToast(`Deleted ${est.estNo}.`);
  };

  const handleVerifySale = (sale: FreelancerSale) => {
    if (!canVerifyAndBill) return;
    const nowIso = new Date().toISOString();
    commitStore({
      ...store,
      sales: store.sales.map((x) =>
        x.id === sale.id
          ? { ...x, verifiedStatus: 'verified', verifiedBy: activeAdminName, verifiedAt: nowIso }
          : x
      ),
      estimations: sale.sourceEstId
        ? store.estimations.map((e) =>
            e.id === sale.sourceEstId
              ? { ...e, verifiedStatus: 'verified', verifiedBy: activeAdminName, verifiedAt: nowIso }
              : e
          )
        : store.estimations,
    });
    syncCrmLeadStatusOnAdvanceVerified(sale.phone, sale.orderNo);
    showToast(`Verified ${sale.orderNo} — ₹${fmtINR(sale.fullMarginEarnings)} credited to Commission Wallet!`);
  };

  const handleVerifyEstimation = (est: FreelancerEstimation) => {
    if (!canVerifyAndBill) return;
    const nowIso = new Date().toISOString();
    commitStore({
      ...store,
      estimations: store.estimations.map((x) =>
        x.id === est.id
          ? { ...x, verifiedStatus: 'verified', verifiedBy: activeAdminName, verifiedAt: nowIso }
          : x
      ),
    });
    showToast(`Verified ${est.estNo} by ${activeAdminName}.`);
  };

  const printFreelancerBill = (
    kind: 'sale_order' | 'tax_invoice',
    rec: {
      sourceSaleId?: string;
      docNo: string;
      date: string;
      customerName: string;
      phone: string;
      location: string;
      items: FreelancerLineItem[];
      totalSellAmount: number;
      receivedFromCustomer?: number;
      verifiedBy?: string;
    },
    allowFreelancerItemEdit = false
  ) => {
    if (!canVerifyAndBill && !(isPortal && allowFreelancerItemEdit && kind === 'sale_order')) {
      showToast('Only Admin or Admin-suggested users can issue Sale Order Bills & Tax Invoices.');
      return;
    }
    setBillDocId(null);
    if (kind === 'sale_order') {
      const base = createDefaultSaleOrderDraft();
      const orderNo = rec.docNo.replace('FL-EST-', 'FL-SO-');
      const mappedItems =
        rec.items && rec.items.length > 0
          ? rec.items.map((it) =>
              createEmptySaleOrderRow({
                name: it.name,
                width: Number(it.width) || 0,
                height: Number(it.height) || 0,
                widthHeightText: it.width && it.height ? `${it.width}×${it.height} cm` : '',
                qty: Number(it.qty) || 1,
                unit: 'NOS',
                price: Number(it.sellPrice) || 0,
                basePrice: Number(it.basePrice) || 0,
              })
            )
          : base.items;
      setActiveBillSheet({
        kind: 'sale_order',
        sourceSaleId: rec.sourceSaleId,
        draft: {
          ...base,
          orderNo,
          client: rec.customerName,
          phone: rec.phone,
          location: rec.location,
          orderDate: rec.date || base.orderDate,
          advancePaid: rec.receivedFromCustomer ?? 0,
          paymentPaid: (rec.receivedFromCustomer ?? 0) > 0,
          items: mappedItems,
        },
      });
    } else {
      const base = createDefaultTaxInvoiceDraft(effectiveErpState.taxInvoices || []);
      const invoiceNo = rec.docNo.replace('FL-EST-', 'FL-INV-').replace('FL-SO-', 'FL-INV-');
      const mappedItems =
        rec.items && rec.items.length > 0
          ? rec.items.map((it) =>
              createEmptyTaxInvoiceItem({
                name: it.name,
                width: Number(it.width) || 0,
                height: Number(it.height) || 0,
                widthHeightText: it.width && it.height ? `${it.width} × ${it.height}` : '',
                qty: Number(it.qty) || 1,
                unit: 'Nos',
                price: Number(it.sellPrice) || 0,
              })
            )
          : base.items;
      setActiveBillSheet({
        kind: 'tax_invoice',
        draft: {
          ...base,
          invoiceNo,
          client: rec.customerName,
          phone: rec.phone,
          location: rec.location,
          invoiceDate: rec.date || base.invoiceDate,
          items: mappedItems,
        },
      });
    }
  };

  const handleRecordPayout = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(payoutForm.amount) || 0);
    if (!payoutForm.freelancerId || amt <= 0) {
      showToast('Select a freelancer and enter amount > 0.');
      return;
    }
    const flMetrics = getFreelancerMetrics(store, payoutForm.freelancerId);
    if (amt > flMetrics.pendingCommission + 0.01) {
      showToast(
        `Cannot pay ₹${fmtINR(amt)} — max available margin balance is ₹${fmtINR(flMetrics.pendingCommission)}.`
      );
      return;
    }
    commitStore({
      ...store,
      commissions: [
        {
          id: `flp-${Date.now()}`,
          freelancerId: payoutForm.freelancerId,
          amount: amt,
          date: payoutForm.date,
          paymentMode: payoutForm.paymentMode,
          reference: payoutForm.reference.trim(),
          notes: payoutForm.notes.trim(),
          paidByAdmin: activeAdminName,
          createdAt: new Date().toISOString(),
        },
        ...store.commissions,
      ],
    });
    setShowPayoutModal(false);
    setPayoutForm({
      freelancerId: '',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      paymentMode: 'Bank Transfer',
      reference: '',
      notes: '',
    });
    showToast(`Commission payout ₹${fmtINR(amt)} recorded.`);
  };

  const exportReportCsv = () => {
    const receivableSales = scopedSales.filter(
      (s) => Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0)) > 0
    );
    const rows =
      reportType === 'sales'
        ? scopedSales.map((s) => [
            s.date,
            s.orderNo,
            freelancerNameById(s.freelancerId),
            s.customerName,
            s.totalBaseCost.toFixed(2),
            s.totalSellAmount.toFixed(2),
            s.fullMarginEarnings.toFixed(2),
          ])
        : reportType === 'estimations'
          ? scopedEstimations.map((e) => [
              e.date,
              e.estNo,
              freelancerNameById(e.freelancerId),
              e.customerName,
              e.totalBaseCost.toFixed(2),
              e.totalSellAmount.toFixed(2),
              e.fullMarginEarnings.toFixed(2),
              e.status,
            ])
          : reportType === 'receivables'
            ? receivableSales.map((s) => [
                s.date,
                s.orderNo,
                freelancerNameById(s.freelancerId),
                s.customerName,
                s.totalBaseCost.toFixed(2),
                s.receivedFromCustomer.toFixed(2),
                Math.max(0, s.totalBaseCost - s.receivedFromCustomer).toFixed(2),
                s.verifiedStatus === 'verified' ? 'Verified' : 'Pending',
              ])
            : scopedCommissions.map((c) => [
                c.date,
                freelancerNameById(c.freelancerId),
                c.paymentMode,
                c.reference || '-',
                c.amount.toFixed(2),
                c.paidByAdmin,
              ]);
    const headers =
      reportType === 'sales'
        ? ['Date', 'Order No', 'Freelancer', 'Customer', 'Base Cost', 'Sale Amount', 'Full Margin']
        : reportType === 'estimations'
          ? ['Date', 'Est No', 'Freelancer', 'Customer', 'Base Cost', 'Est Amount', 'Full Margin', 'Status']
          : reportType === 'receivables'
            ? ['Date', 'Order No', 'Freelancer', 'Customer', 'Base Cost (Company Amt)', 'Received', 'Balance Due', 'Status']
            : ['Date', 'Freelancer', 'Mode', 'Reference', 'Commission Paid', 'Paid By'];
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Freelancer_${reportType}_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const printReportPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;
    const receivableSales = scopedSales.filter(
      (s) => Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0)) > 0
    );
    const title =
      reportType === 'sales'
        ? 'Freelancer Sales & Full Margin Report'
        : reportType === 'estimations'
          ? 'Freelancer Estimations Report'
          : reportType === 'receivables'
            ? 'Freelancer Total Receivable Report'
            : 'Freelancer Commission Accounting Report';
    const bodyRows =
      reportType === 'sales'
        ? scopedSales
            .map(
              (s) =>
                `<tr><td>${s.date}</td><td><strong>${s.orderNo}</strong></td><td>${freelancerNameById(s.freelancerId)}</td><td>${s.customerName}</td><td style="text-align:right">₹${fmtINR(s.totalBaseCost)}</td><td style="text-align:right">₹${fmtINR(s.totalSellAmount)}</td><td style="text-align:right;font-weight:bold;color:#059669">₹${fmtINR(s.fullMarginEarnings)}</td></tr>`
            )
            .join('')
        : reportType === 'estimations'
          ? scopedEstimations
              .map(
                (e) =>
                  `<tr><td>${e.date}</td><td><strong>${e.estNo}</strong></td><td>${freelancerNameById(e.freelancerId)}</td><td>${e.customerName}</td><td style="text-align:right">₹${fmtINR(e.totalBaseCost)}</td><td style="text-align:right">₹${fmtINR(e.totalSellAmount)}</td><td style="text-align:right;font-weight:bold">₹${fmtINR(e.fullMarginEarnings)} (${e.status})</td></tr>`
              )
              .join('')
          : reportType === 'receivables'
            ? receivableSales
                .map(
                  (s) =>
                    `<tr><td>${s.date}</td><td><strong>${s.orderNo}</strong></td><td>${freelancerNameById(s.freelancerId)}</td><td>${s.customerName}</td><td style="text-align:right">₹${fmtINR(s.totalBaseCost)}</td><td style="text-align:right">₹${fmtINR(s.receivedFromCustomer)}</td><td style="text-align:right;font-weight:bold;color:#b45309">₹${fmtINR(Math.max(0, s.totalBaseCost - s.receivedFromCustomer))}</td></tr>`
                )
                .join('')
            : scopedCommissions
                .map(
                  (c) =>
                    `<tr><td>${c.date}</td><td><strong>${freelancerNameById(c.freelancerId)}</strong></td><td>${c.paymentMode}</td><td>${c.reference || '-'}</td><td style="text-align:right;font-weight:bold">₹${fmtINR(c.amount)}</td><td>${c.paidByAdmin}</td></tr>`
                )
                .join('');
    win.document.write(`<!doctype html><html><head><title>${title}</title><style>body{font-family:-apple-system,sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}th{background:#1e3a5f;color:#fff;padding:8px;text-align:left}td{border-bottom:1px solid #e2e8f0;padding:7px 8px}</style></head><body><h2 style="color:#1e3a5f;margin:0">${title}</h2><p style="font-size:12px;color:#64748b">Isolated Freelancer Module · Generated ${new Date().toLocaleDateString('en-GB')}</p><table><tbody>${bodyRows}</tbody></table><script>window.onload=function(){window.print()}</script></body></html>`);
    win.document.close();
  };

  const tabs: Array<{ id: FreelancerTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: isPortal ? 'My Dashboard' : 'Overview', icon: BarChart3 },
    { id: 'crm', label: isPortal ? 'My CRM' : 'CRM', icon: UserPlus },
    { id: 'estimations', label: isPortal ? 'My Estimations' : 'Estimations', icon: FileText },
    { id: 'sales', label: isPortal ? 'My Sales' : 'Sales', icon: TrendingUp },
    { id: 'commissions', label: isPortal ? 'My Commission Wallet' : 'Commission Wallet', icon: Wallet },
    { id: 'receivables', label: 'Total Receivable', icon: Wallet },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  ];

  if (activeBillSheet) {
    return (
      <div className="space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
            <FileText className="h-4 w-4 text-blue-600" />
            <span>
              {activeBillSheet.kind === 'sale_order'
                ? `Freelancer Sale Order Bill (${activeBillSheet.draft.orderNo})`
                : `Freelancer Tax Invoice (${activeBillSheet.draft.invoiceNo})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveBillSheet(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Freelancer Monitoring
          </button>
        </div>
        {activeBillSheet.kind === 'sale_order' ? (
          <SaleOrderTab
            draft={activeBillSheet.draft}
            onChangeDraft={(updater) =>
              setActiveBillSheet((prev) => {
                if (!prev || prev.kind !== 'sale_order') return prev;
                const nextDraft = typeof updater === 'function' ? updater(prev.draft) : updater;
                return { kind: 'sale_order', sourceSaleId: prev.sourceSaleId, draft: nextDraft };
              })
            }
            activeSaleOrderId={billDocId}
            onChangeActiveSaleOrderId={setBillDocId}
            onPrint={() => window.print()}
            lockAdvancePaid={!canVerifyAndBill}
            lockCustomerDetails={!canVerifyAndBill}
            onCustomSaveSaleOrder={({ draft: savedDraft, totals }) => {
              const targetId = activeBillSheet.sourceSaleId;
              if (!targetId) {
                setActiveBillSheet(null);
                return;
              }
              const mappedItems: FreelancerLineItem[] = (savedDraft.items || [])
                .filter((it) => it.name.trim() || (Number(it.price) || 0) > 0)
                .map((it) => {
                  const sell = Number(it.price) || 0;
                  const base =
                    it.basePrice !== undefined && Number(it.basePrice) > 0
                      ? Number(it.basePrice)
                      : it.marginAmount !== undefined && Number(it.marginAmount) > 0
                        ? Math.max(0, sell - Number(it.marginAmount))
                        : it.marginPct !== undefined && Number(it.marginPct) > 0
                          ? sell * ((100 - Math.min(99.99, Number(it.marginPct))) / 100)
                          : sell;
                  return {
                    id: it.id,
                    name: it.name,
                    width: Number(it.width) || 0,
                    height: Number(it.height) || 0,
                    qty: Number(it.qty) || 1,
                    basePrice: Number(base.toFixed(2)),
                    sellPrice: Number(sell.toFixed(2)),
                  };
                });
              const totalBaseCost = Number(
                mappedItems.reduce((sum, it) => sum + it.basePrice * it.qty, 0).toFixed(2)
              );
              const totalSellAmount = Number(totals.grandTotal.toFixed(2));
              const fullMarginEarnings = Number((totalSellAmount - totalBaseCost).toFixed(2));
              commitStore({
                ...store,
                sales: store.sales.map((sale) =>
                  sale.id === targetId
                    ? {
                        ...sale,
                        ...(canVerifyAndBill
                          ? {
                              customerName: savedDraft.client,
                              phone: savedDraft.phone,
                              location: savedDraft.location,
                              receivedFromCustomer: Number(savedDraft.advancePaid) || 0,
                            }
                          : {}),
                        items: mappedItems,
                        totalBaseCost,
                        totalSellAmount,
                        fullMarginEarnings,
                      }
                    : sale
                ),
              });
              setActiveBillSheet(null);
              showToast(
                canVerifyAndBill
                  ? `Updated ${savedDraft.orderNo}.`
                  : `Updated items in ${savedDraft.orderNo} (Name & Advance locked).`
              );
            }}
          />
        ) : (
          <TaxInvoiceTab
            draft={activeBillSheet.draft}
            onChangeDraft={(updater) =>
              setActiveBillSheet((prev) => {
                if (!prev || prev.kind !== 'tax_invoice') return prev;
                const nextDraft = typeof updater === 'function' ? updater(prev.draft) : updater;
                return { kind: 'tax_invoice', draft: nextDraft };
              })
            }
            activeInvoiceId={billDocId}
            onChangeActiveInvoiceId={setBillDocId}
            erpState={effectiveErpState}
            onChangeErpState={handleErpStateChange}
            onPrint={() => window.print()}
            onClose={() => setActiveBillSheet(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className={isPortal ? 'min-h-screen bg-[#f5f7fa] text-slate-900 p-4 sm:p-6 space-y-5' : 'space-y-5 text-slate-900'}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl">
          {toast}
        </div>
      )}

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
              <h4 className="text-xs sm:text-sm font-extrabold text-emerald-300 tracking-tight m-0">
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
            <p className="text-xs font-semibold text-white truncate mt-0.5 mb-0">
              {quoteAddedToast.title}
            </p>
            <p className="text-[11px] font-mono text-slate-300 mt-0.5 mb-0">
              {quoteAddedToast.details}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-700/60 text-emerald-300">
                Estimation: {quoteAddedToast.totalRows} {quoteAddedToast.totalRows === 1 ? 'Row' : 'Rows'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuoteAddedToast(null);
                  setActiveTab('estimations');
                  setShowFullEstSheet(true);
                  setEstWindowSubTab('sheet');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer"
              >
                View Estimation →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <img
            src={nationalLogoUrl}
            alt="National Steel Doors & Windows"
            className="h-12 w-12 rounded-xl object-contain bg-white border border-slate-200 p-1 shadow-xs"
          />
          <div>
            <div className="text-[11px] font-black tracking-wide text-[#0b2343] uppercase">
              National Steel Doors &amp; Windows
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="text-base font-extrabold text-slate-900 m-0">
                {isPortal
                  ? `Freelancer Portal — ${loggedInFreelancer?.name}`
                  : 'Freelancer Monitoring (Isolated from Staff)'}
              </h2>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isPortal && (
            <select
              value={selectedFreelancerId}
              onChange={(e) => setSelectedFreelancerId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
            >
              <option value="ALL">All Freelancers ({store.accounts.length})</option>
              {store.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.username})
                </option>
              ))}
            </select>
          )}
          {isPortal && (
            <button
              type="button"
              onClick={() => setLoggedInFreelancer(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          )}
          {isPortal && onExitPortal && (
            <button
              type="button"
              onClick={onExitPortal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Main Login
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active ? 'bg-[#0b2343] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search freelancer records..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500">Customers &amp; Quotes</div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {metrics.customerCount} / {metrics.estimationCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Isolated freelancer records</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500">Freelancer Sales</div>
              <div className="text-xl font-black font-mono text-blue-700 mt-1">
                ₹{fmtINR(metrics.totalSalesAmount)}
              </div>
              <div className="text-[11px] text-blue-600 mt-0.5">{metrics.salesCount} converted orders</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500">Factory Base Cost</div>
              <div className="text-xl font-black font-mono text-slate-700 mt-1">
                ₹{fmtINR(metrics.totalBaseCost)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Payable to company</div>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-emerald-700">Full Margin Earnings</div>
              <div className="text-xl font-black font-mono text-emerald-700 mt-1">
                ₹{fmtINR(metrics.totalFullMargin)}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">100% of Sell − Base</div>
            </div>
          </div>

          {isPortal && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">
                    Quick Estimation &amp; Customer Actions
                  </h3>
                  <p className="text-xs text-slate-500 m-0 mt-0.5">
                    Create estimations directly using the Standard Catalog Calculator or manual rows — 100% of Sell − Base margin is tracked for you.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(loggedInFreelancer?.permissions?.canCreateEstimations ?? true) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFlEstId(null);
                          setFlNmfDraft({
                            ...createDefaultNmf01Draft(),
                            estNo: `FL-EST-${String(store.estimations.length + 1).padStart(2, '0')}`,
                            sales: loggedInFreelancer?.name || '',
                          });
                          setActiveTab('estimations');
                          setShowFullEstSheet(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Create Estimation
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCalcModal(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f172a] hover:bg-slate-800 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                      >
                        <Sliders className="h-3.5 w-3.5 text-cyan-400" /> Standard Catalog Calculator
                      </button>
                    </>
                  )}
                  {(loggedInFreelancer?.permissions?.canManageCustomers ?? true) && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCustomerId(null);
                        setCustomerForm({ name: '', phone: '', location: '', notes: '' });
                        setShowCustomerModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5 text-blue-600" /> + Add Customer
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {!isPortal && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 m-0">
                  Freelancer Performance &amp; Commission Summary
                </h3>
              </div>
              {store.accounts.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No freelancer accounts yet. Create them in Settings → Freelancer Users.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="px-3 py-2.5">Freelancer</th>
                        <th className="px-3 py-2.5 text-right">Customers</th>
                        <th className="px-3 py-2.5 text-right">Estimations</th>
                        <th className="px-3 py-2.5 text-right">Sales (₹)</th>
                        <th className="px-3 py-2.5 text-right">Full Margin (₹)</th>
                        <th className="px-3 py-2.5 text-right">Paid (₹)</th>
                        <th className="px-3 py-2.5 text-right">Pending (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {store.accounts.map((acc) => {
                        const m = getFreelancerMetrics(store, acc.id);
                        return (
                          <tr key={acc.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5 font-bold text-slate-900">
                              {acc.name}{' '}
                              <span className="text-[10px] font-normal text-slate-400">
                                ({acc.username})
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">{m.customerCount}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{m.estimationCount}</td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold">
                              ₹{fmtINR(m.totalSalesAmount)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                              ₹{fmtINR(m.totalFullMargin)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                              ₹{fmtINR(m.totalCommissionPaid)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-amber-700">
                              ₹{fmtINR(m.pendingCommission)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* USER MANAGEMENT TAB (ADMIN ONLY) */}
      {activeTab === 'accounts' && !isPortal && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                Freelancer User Management
              </h3>
              <p className="text-xs text-slate-500 m-0">
                Create &amp; manage independent Freelancer logins, roles, passwords, and permissions (never mixed with Staff)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingAccountId(null);
                setAccountForm({
                  name: '',
                  username: '',
                  password: '',
                  phone: '',
                  location: '',
                  roleLabel: 'Freelancer',
                  permissions: { ...DEFAULT_FREELANCER_PERMISSIONS },
                  notes: '',
                });
                setShowAccountModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Freelancer User
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-3 py-2.5">Name &amp; Role</th>
                  <th className="px-3 py-2.5">Username</th>
                  <th className="px-3 py-2.5">Password</th>
                  <th className="px-3 py-2.5">Phone / Location</th>
                  <th className="px-3 py-2.5">Permissions</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {store.accounts.map((a) => {
                  const perms = a.permissions || DEFAULT_FREELANCER_PERMISSIONS;
                  const revealed = Boolean(revealedPasswordIds[a.id]);
                  return (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">{a.name}</div>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                        {a.roleLabel || 'Freelancer'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-700">{a.username}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-700">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{revealed ? a.password : '••••••'}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedPasswordIds((prev) => ({ ...prev, [a.id]: !prev[a.id] }))
                          }
                          className="p-1 rounded hover:bg-slate-100 text-slate-500"
                          title={revealed ? 'Hide password' : 'Show password'}
                        >
                          {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {[a.phone, a.location].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {perms.canManageCustomers && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            Customers
                          </span>
                        )}
                        {perms.canCreateEstimations && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                            Estimations
                          </span>
                        )}
                        {perms.canConvertSales && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                            Sales
                          </span>
                        )}
                        {perms.canExportReports && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold">
                            Reports
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          commitStore({
                            ...store,
                            accounts: store.accounts.map((x) =>
                              x.id === a.id ? { ...x, active: !x.active } : x
                            ),
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          a.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {a.active ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                        {a.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAccountId(a.id);
                          setAccountForm({
                            name: a.name,
                            username: a.username,
                            password: a.password,
                            phone: a.phone,
                            location: a.location,
                            roleLabel: a.roleLabel || 'Freelancer',
                            permissions: { ...(a.permissions || DEFAULT_FREELANCER_PERMISSIONS) },
                            notes: a.notes || '',
                          });
                          setShowAccountModal(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-blue-600"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Delete freelancer "${a.name}"?`)) return;
                          commitStore({
                            ...store,
                            accounts: store.accounts.filter((x) => x.id !== a.id),
                          });
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                  );
                })}
                {store.accounts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No freelancer users created yet. Click &ldquo;+ Add Freelancer User&rdquo; to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              {isPortal ? 'My Customers' : 'Freelancer Customers'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingCustomerId(null);
                setCustomerForm({ name: '', phone: '', location: '', notes: '' });
                setShowCustomerModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Customer
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-3 py-2.5">Customer Name</th>
                  {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                  <th className="px-3 py-2.5">Phone</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-bold text-slate-900">{c.name}</td>
                    {!isPortal && (
                      <td className="px-3 py-2.5 text-slate-600">{freelancerNameById(c.freelancerId)}</td>
                    )}
                    <td className="px-3 py-2.5 font-mono">{c.phone || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-600">{c.location || '—'}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Delete customer "${c.name}"?`)) return;
                          commitStore({
                            ...store,
                            customers: store.customers.filter((x) => x.id !== c.id),
                          });
                        }}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {scopedCustomers.length === 0 && (
                  <tr>
                    <td colSpan={isPortal ? 4 : 5} className="px-4 py-8 text-center text-slate-400">
                      No freelancer customers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ESTIMATIONS TAB */}
      {activeTab === 'estimations' && (
        showFullEstSheet ? (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <FileText className="h-4 w-4 text-blue-600" />
                <span>
                  {editingFlEstId ? `Editing Freelancer Estimation (${flNmfDraft.estNo})` : `New Freelancer Estimation (${flNmfDraft.estNo})`}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  Saved to Freelancer Portal Only
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setEstWindowSubTab('sheet')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      estWindowSubTab === 'sheet'
                        ? 'bg-[#0b2343] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Estimation Sheet (
                    {flNmfDraft.items.filter((r) => r.name.trim() || r.price > 0).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEstWindowSubTab('calculator')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      estWindowSubTab === 'calculator'
                        ? 'bg-[#0b2343] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                    Standard Catalog Calculator
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowFullEstSheet(false);
                    setEstWindowSubTab('sheet');
                    setEditingFlEstId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Estimations List
                </button>
              </div>
            </div>

            {estWindowSubTab === 'calculator' ? (
              <div className="bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 p-4 shadow-xl">
                <ConfigurationForm
                  onAddItem={(newItemData) => {
                    const row = quotationItemToNmf01Row({
                      ...newItemData,
                      id: `fl_calc_${Date.now()}`,
                    });
                    const preview = mergeOrAppendNmf01Row(flNmfDraft.items, row);
                    const nextRowCount = preview.items.filter((r) => r.name.trim() || r.price > 0).length;
                    setFlNmfDraft((prev) => {
                      const { items: nextItems } = mergeOrAppendNmf01Row(prev.items, row);
                      return {
                        ...prev,
                        items: nextItems,
                      };
                    });
                    showQuoteAddedToast(
                      preview.merged
                        ? `Quantity Increased (Qty: ${preview.newQty})`
                        : 'Item Added to Estimation',
                      newItemData.title,
                      `${newItemData.width}×${newItemData.height} cm • Qty ${preview.newQty} • ₹${newItemData.unitPrice.toLocaleString('en-IN')}`,
                      nextRowCount
                    );
                  }}
                  editingItem={null}
                  onCancelEdit={() => setEstWindowSubTab('sheet')}
                />
              </div>
            ) : (
            <Nmf01EstimationTab
              draft={flNmfDraft}
              onChangeDraft={setFlNmfDraft}
              onPrint={() => window.print()}
              activeSavedEstimationId={editingFlEstId}
              onChangeActiveSavedEstimationId={setEditingFlEstId}
              onOpenSavedEstimationsTab={() => {
                setShowFullEstSheet(false);
                setEditingFlEstId(null);
              }}
              onCustomSaveEstimation={({ id, draft: savedDraft, totals }) => {
                const targetFlId = isPortal
                  ? loggedInFreelancer?.id || ''
                  : selectedFreelancerId !== 'ALL'
                    ? selectedFreelancerId
                    : store.accounts[0]?.id || '';
                const existing = id
                  ? store.estimations.find((x) => x.id === id)
                  : undefined;
                const mappedItems: FreelancerLineItem[] = (savedDraft.items || []).map((it) => {
                  const sell = Number(it.price) || 0;
                  const base =
                    it.basePrice !== undefined && Number(it.basePrice) > 0
                      ? Number(it.basePrice)
                      : it.marginAmount !== undefined && Number(it.marginAmount) > 0
                        ? Math.max(0, sell - Number(it.marginAmount))
                        : it.marginPct !== undefined && Number(it.marginPct) > 0
                          ? sell * ((100 - Math.min(99.99, Number(it.marginPct))) / 100)
                          : sell;
                  return {
                    id: it.id,
                    name: it.name,
                    width: Number(it.width) || 0,
                    height: Number(it.height) || 0,
                    qty: Number(it.qty) || 1,
                    basePrice: Number(base.toFixed(2)),
                    sellPrice: Number(sell.toFixed(2)),
                  };
                });
                const totalBaseCost = Number(
                  mappedItems.reduce((s, it) => s + it.basePrice * it.qty, 0).toFixed(2)
                );
                const totalSellAmount = Number(totals.grandTotal.toFixed(2));
                const fullMarginEarnings = Number((totalSellAmount - totalBaseCost).toFixed(2));
                const nextEst: FreelancerEstimation = {
                  id: existing ? existing.id : `fle-${Date.now()}`,
                  freelancerId: existing ? existing.freelancerId : targetFlId,
                  estNo: savedDraft.estNo,
                  customerName: savedDraft.client,
                  phone: savedDraft.phone,
                  location: savedDraft.location,
                  date: savedDraft.date,
                  items: mappedItems,
                  totalBaseCost,
                  totalSellAmount,
                  fullMarginEarnings,
                  status: existing ? existing.status : 'Sent',
                  verifiedStatus: existing ? existing.verifiedStatus : undefined,
                  verifiedBy: existing ? existing.verifiedBy : undefined,
                  verifiedAt: existing ? existing.verifiedAt : undefined,
                  nmfDraft: savedDraft as unknown as Record<string, unknown>,
                  createdAt: existing ? existing.createdAt : new Date().toISOString(),
                };
                const nextList = existing
                  ? store.estimations.map((x) => (x.id === existing.id ? nextEst : x))
                  : [nextEst, ...store.estimations];
                commitStore({ ...store, estimations: nextList });
                const crmUpdated = syncCrmLeadStatusOnEstimation(nextEst.phone, nextEst.estNo);
                setShowFullEstSheet(false);
                setEditingFlEstId(null);
                showToast(
                  crmUpdated > 0
                    ? `Saved ${nextEst.estNo} (Margin: ₹${fmtINR(fullMarginEarnings)}) · CRM updated: New → Quote Sended`
                    : `Saved ${nextEst.estNo} (Margin: ₹${fmtINR(fullMarginEarnings)})`
                );
                return {
                  nextEstNo: `FL-EST-${String(nextList.length + 1).padStart(2, '0')}`,
                };
              }}
            />
            )}
          </div>
        ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              {isPortal ? 'My Estimations' : 'Freelancer Estimations'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingFlEstId(null);
                setFlNmfDraft({
                  ...createDefaultNmf01Draft(),
                  estNo: `FL-EST-${String(store.estimations.length + 1).padStart(2, '0')}`,
                  sales: loggedInFreelancer?.name || '',
                });
                setShowFullEstSheet(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Freelancer Estimation
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Est No</th>
                  {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5 text-right">Base Cost</th>
                  <th className="px-3 py-2.5 text-right">Sell Total</th>
                  <th className="px-3 py-2.5 text-right">Full Margin</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedEstimations.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono text-slate-600">{e.date}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-900">{e.estNo}</td>
                    {!isPortal && (
                      <td className="px-3 py-2.5 text-slate-600">{freelancerNameById(e.freelancerId)}</td>
                    )}
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{e.customerName}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-800">₹{fmtINR(e.totalBaseCost)}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">₹{fmtINR(e.totalSellAmount)}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                      ₹{fmtINR(e.fullMarginEarnings)}
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      {canVerifyAndBill ? (
                        <>
                          {e.verifiedStatus !== 'verified' && e.status !== 'Converted' && (
                            <button
                              type="button"
                              onClick={() => handleVerifyEstimation(e)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              ✓ Verify
                            </button>
                          )}
                          {e.status === 'Converted' ? (
                            <>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                ✓ Verified &amp; Ready
                              </span>
                              <button
                                type="button"
                                onClick={() => handleReconvertEstimationToSale(e)}
                                className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer"
                              >
                                Reconvert Sale
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleConvertEstimationToSale(e)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Verify &amp; Sale Order
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              printFreelancerBill('sale_order', {
                                docNo: e.estNo,
                                date: e.date,
                                customerName: e.customerName,
                                phone: e.phone,
                                location: e.location,
                                items: e.items,
                                totalSellAmount: e.totalSellAmount,
                                verifiedBy: e.verifiedBy,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer"
                          >
                            Sale Order Bill
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              printFreelancerBill('tax_invoice', {
                                docNo: e.estNo,
                                date: e.date,
                                customerName: e.customerName,
                                phone: e.phone,
                                location: e.location,
                                items: e.items,
                                totalSellAmount: e.totalSellAmount,
                                verifiedBy: e.verifiedBy,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                          >
                            Tax Invoice
                          </button>
                        </>
                      ) : e.status === 'Converted' ? (
                        e.verifiedStatus === 'verified' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            ✓ Verified by Admin
                          </span>
                        ) : (
                          <>
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold">
                              ⏳ Pending Admin Verification
                            </span>
                            {(loggedInFreelancer?.permissions?.canConvertSales ?? true) && (
                              <button
                                type="button"
                                onClick={() => handleReconvertEstimationToSale(e)}
                                className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer"
                              >
                                Reconvert Sale
                              </button>
                            )}
                          </>
                        )
                      ) : (loggedInFreelancer?.permissions?.canConvertSales ?? true) ? (
                        <button
                          type="button"
                          onClick={() => handleConvertEstimationToSale(e)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Convert to Sale
                        </button>
                      ) : null}
                      <div className="relative inline-block text-left align-middle">
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setOpenEstMenuId((cur) => (cur === e.id ? null : e.id));
                          }}
                          title="More actions"
                          aria-label="More actions"
                          className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {openEstMenuId === e.id && (
                          <div
                            onClick={(ev) => ev.stopPropagation()}
                            className="absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-40 text-left"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenEstMenuId(null);
                                const baseDraft = e.nmfDraft
                                  ? (e.nmfDraft as unknown as Nmf01Draft)
                                  : {
                                      ...createDefaultNmf01Draft(),
                                      estNo: e.estNo,
                                      client: e.customerName,
                                      phone: e.phone,
                                      location: e.location,
                                      date: e.date,
                                    };
                                setEditingFlEstId(e.id);
                                setFlNmfDraft(baseDraft);
                                setShowFullEstSheet(true);
                              }}
                              className="w-full px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Open / Edit
                            </button>
                            {(canVerifyAndBill || e.verifiedStatus !== 'verified') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenEstMenuId(null);
                                  handleDeleteEstimation(e);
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
                    </td>
                  </tr>
                ))}
                {scopedEstimations.length === 0 && (
                  <tr>
                    <td colSpan={isPortal ? 7 : 8} className="px-4 py-8 text-center text-slate-400">
                      No freelancer estimations yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )
      )}

      {/* SALES TAB */}
      {activeTab === 'sales' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 m-0">
            {isPortal ? 'My Sales & Full Margin Earnings' : 'Freelancer Sales'}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Order No</th>
                  {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5 text-right">Base Cost</th>
                  <th className="px-3 py-2.5 text-right">Sale Total</th>
                  <th className="px-3 py-2.5 text-right">Full Margin</th>
                  <th className="px-3 py-2.5">Status</th>
                  {(canVerifyAndBill || isPortal) && (
                    <th className="px-3 py-2.5 text-right">
                      {isPortal ? 'Edit Items' : 'Bill & Tax Invoice'}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono text-slate-600">{s.date}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-900">{s.orderNo}</td>
                    {!isPortal && (
                      <td className="px-3 py-2.5 text-slate-600">{freelancerNameById(s.freelancerId)}</td>
                    )}
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{s.customerName}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-800">₹{fmtINR(s.totalBaseCost)}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">₹{fmtINR(s.totalSellAmount)}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                      ₹{fmtINR(s.fullMarginEarnings)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.verifiedStatus === 'pending'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {s.verifiedStatus === 'pending' ? '⏳ Pending Verification' : '✓ Verified'}
                      </span>
                    </td>
                    {(canVerifyAndBill || isPortal) && (
                      <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        {canVerifyAndBill && s.verifiedStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleVerifySale(s)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            ✓ Verify
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            printFreelancerBill(
                              'sale_order',
                              {
                                sourceSaleId: s.id,
                                docNo: s.orderNo,
                                date: s.date,
                                customerName: s.customerName,
                                phone: s.phone,
                                location: s.location,
                                items: s.items,
                                totalSellAmount: s.totalSellAmount,
                                receivedFromCustomer: s.receivedFromCustomer,
                                verifiedBy: s.verifiedBy,
                              },
                              isPortal
                            )
                          }
                          className="px-2.5 py-1 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-[11px] font-bold cursor-pointer"
                        >
                          {isPortal ? 'Edit Items' : 'Sale Order Bill'}
                        </button>
                        {canVerifyAndBill && (
                          <button
                            type="button"
                            onClick={() =>
                              printFreelancerBill('tax_invoice', {
                                docNo: s.orderNo,
                                date: s.date,
                                customerName: s.customerName,
                                phone: s.phone,
                                location: s.location,
                                items: s.items,
                                totalSellAmount: s.totalSellAmount,
                                verifiedBy: s.verifiedBy,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                          >
                            Tax Invoice
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {scopedSales.length === 0 && (
                  <tr>
                    <td colSpan={(isPortal ? 6 : 7) + (canVerifyAndBill || isPortal ? 1 : 0)} className="px-4 py-8 text-center text-slate-400">
                      No freelancer sales yet. Convert an estimation to record a sale.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COMMISSIONS WALLET TAB */}
      {activeTab === 'commissions' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-emerald-700">Total Commission Credited (Wallet)</div>
              <div className="text-xl font-black font-mono text-emerald-700 mt-1">
                ₹{fmtINR(metrics.totalFullMargin)}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                Auto-credited from {scopedSales.length} verified sale order(s)
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500">Total Paid / Settled</div>
              <div className="text-xl font-black font-mono text-slate-800 mt-1">
                ₹{fmtINR(metrics.totalCommissionPaid)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {scopedCommissions.length} payout(s) recorded
              </div>
            </div>
          </div>

          {/* Automatic Commission Credits from Verified Sale Orders */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                Commission Wallet Credits (Auto-Credited on Sale Order Verification)
              </h3>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Every verified Sale Order automatically credits its Full Margin (Sell − Base) into the Freelancer&apos;s wallet.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Order No</th>
                    {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5 text-right">Sale Total (₹)</th>
                    <th className="px-3 py-2.5 text-right">Commission Credited (₹)</th>
                    <th className="px-3 py-2.5">Verified By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scopedSales.filter((s) => s.verifiedStatus !== 'pending').map((s) => (
                    <tr key={`w-${s.id}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono text-slate-600">{s.date}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-900">{s.orderNo}</td>
                      {!isPortal && (
                        <td className="px-3 py-2.5 font-semibold text-slate-700">
                          {freelancerNameById(s.freelancerId)}
                        </td>
                      )}
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{s.customerName}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-900">₹{fmtINR(s.totalSellAmount)}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                        +₹{fmtINR(s.fullMarginEarnings)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          ✓ {s.verifiedBy || 'Admin'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {scopedSales.filter((s) => s.verifiedStatus !== 'pending').length === 0 && (
                    <tr>
                      <td colSpan={isPortal ? 6 : 7} className="px-4 py-6 text-center text-slate-400">
                        No verified Sale Orders yet. Once verified, commission credits appear here automatically.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CRM TAB (Isolated per Freelancer — never exposes staff details) */}
      {activeTab === 'crm' && (() => {
        const crmActiveUser: ErpUser = isPortal && loggedInFreelancer
          ? {
              id: loggedInFreelancer.id,
              name: loggedInFreelancer.name,
              username: loggedInFreelancer.username,
              pin: '',
              email: loggedInFreelancer.email || `${loggedInFreelancer.username}@freelancer.local`,
              phone: loggedInFreelancer.phone || '',
              role: 'Sales',
              active: true,
              permissions: { ...DEFAULT_ROLE_PERMISSIONS.Sales },
            }
          : {
              id: activeUserId || 'user-admin-1',
              name: activeAdminName,
              username: 'admin',
              pin: '',
              email: '',
              phone: '',
              role: 'Admin',
              active: true,
              permissions: { ...DEFAULT_ROLE_PERMISSIONS.Admin },
            };
        const crmAllowedUsers: ErpUser[] = isPortal && loggedInFreelancer
          ? [crmActiveUser]
          : store.accounts.map((a) => ({
              id: a.id,
              name: a.name,
              username: a.username,
              pin: '',
              email: a.email || `${a.username}@freelancer.local`,
              phone: a.phone || '',
              role: 'Sales',
              active: a.active,
              permissions: { ...DEFAULT_ROLE_PERMISSIONS.Sales },
            }));
        return (
          <div className="fixed inset-0 z-50 bg-[#f3f6fc] overflow-y-auto">
            <CrmModule
              activeUser={crmActiveUser}
              allUsers={crmAllowedUsers}
              savedEstimations={[]}
              onClose={() => setActiveTab('overview')}
              onOpenEstimationByPhone={(phone, clientName) => {
                setEditingFlEstId(null);
                setFlNmfDraft({
                  ...createDefaultNmf01Draft(),
                  estNo: `FL-EST-${String(store.estimations.length + 1).padStart(2, '0')}`,
                  client: clientName || '',
                  phone: phone || '',
                  sales: loggedInFreelancer?.name || '',
                });
                setShowFullEstSheet(true);
                setActiveTab('estimations');
              }}
            />
          </div>
        );
      })()}

      {/* TOTAL RECEIVABLE TAB */}
      {activeTab === 'receivables' && (() => {
        const openReceivables = scopedSales.filter(
          (s) => Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0)) > 0
        );
        const totalReceivableAmt = openReceivables.reduce(
          (sum, s) => sum + Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0)),
          0
        );
        return (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 m-0">Total Receivable (Company Base Cost)</h3>
                <p className="text-xs text-slate-500 m-0 mt-0.5">
                  Based on Base Cost payable to company — amounts above Base Cost are freelancer margin ({openReceivables.length} open)
                </p>
              </div>
              <div className="px-4 py-2 rounded-xl border border-amber-200 bg-amber-50 text-right">
                <div className="text-[10px] font-bold text-amber-800 uppercase">Total Receivable Due</div>
                <div className="text-lg font-black font-mono text-amber-900">₹{fmtINR(totalReceivableAmt)}</div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Order No</th>
                    {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5 text-right">Base Cost (Company Amt)</th>
                    <th className="px-3 py-2.5 text-right">Received</th>
                    <th className="px-3 py-2.5 text-right">Balance Due</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {openReceivables.map((s) => {
                    const due = Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0));
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono text-slate-600">{s.date}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{s.orderNo}</td>
                        {!isPortal && <td className="px-3 py-2.5 text-slate-600">{freelancerNameById(s.freelancerId)}</td>}
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{s.customerName}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">₹{fmtINR(s.totalBaseCost)}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-emerald-700">₹{fmtINR(s.receivedFromCustomer)}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-amber-700">₹{fmtINR(due)}</td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.verifiedStatus === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                            {s.verifiedStatus === 'verified' ? 'Verified' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {openReceivables.length === 0 && (
                    <tr>
                      <td colSpan={isPortal ? 7 : 8} className="px-4 py-8 text-center text-slate-400">
                        No open receivables — all sale orders are fully settled.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* REPORTS TAB (Same 2-section pattern as Main ERP Reports) */}
      {activeTab === 'reports' && (() => {
        const nowDate = new Date();
        const todayStr = nowDate.toISOString().slice(0, 10);
        const weekAgo = new Date(nowDate);
        weekAgo.setDate(nowDate.getDate() - 7);
        const weekAgoStr = weekAgo.toISOString().slice(0, 10);
        const monthPrefix = todayStr.slice(0, 7);

        const matchesDate = (d: string) => {
          if (reportDateRange === 'all') return true;
          if (reportDateRange === 'today') return d === todayStr;
          if (reportDateRange === 'week') return d >= weekAgoStr;
          if (reportDateRange === 'month') return (d || '').startsWith(monthPrefix);
          return true;
        };

        const rSales = scopedSales.filter((s) => matchesDate(s.date));
        const rEsts = scopedEstimations.filter((e) => matchesDate(e.date));
        const rComms = scopedCommissions.filter((c) => matchesDate(c.date));

        const rTotalSales = rSales.reduce((s, x) => s + (Number(x.totalSellAmount) || 0), 0);
        const rTotalBase = rSales.reduce((s, x) => s + (Number(x.totalBaseCost) || 0), 0);
        const rTotalMargin = rSales.reduce((s, x) => s + (Number(x.fullMarginEarnings) || 0), 0);
        const rTotalCommPaid = rComms.reduce((s, x) => s + (Number(x.amount) || 0), 0);
        const rPendingComm = Math.max(0, rTotalMargin - rTotalCommPaid);
        const rReceivableSales = rSales.filter(
          (s) => Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0)) > 0
        );
        const rTotalReceivable = rReceivableSales.reduce(
          (sum, s) => sum + Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0)),
          0
        );
        const rVerifiedSalesCount = rSales.filter((s) => s.verifiedStatus === 'verified').length;
        const rPendingSalesCount = rSales.filter((s) => s.verifiedStatus !== 'verified').length;
        const rConvertedEstCount = rEsts.filter((e) => e.status === 'Converted').length;

        const dateLabel =
          reportDateRange === 'today'
            ? 'Today'
            : reportDateRange === 'week'
              ? 'Last 7 Days'
              : reportDateRange === 'month'
                ? 'This Month'
                : 'All Time';

        const exportComparisonCsv = () => {
          const rows = (isPortal && loggedInFreelancer ? [loggedInFreelancer] : store.accounts).map((acc) => {
            const aSales = rSales.filter((s) => s.freelancerId === acc.id);
            const aEsts = rEsts.filter((e) => e.freelancerId === acc.id);
            const aComms = rComms.filter((c) => c.freelancerId === acc.id);
            const sAmt = aSales.reduce((sum, x) => sum + (Number(x.totalSellAmount) || 0), 0);
            const bAmt = aSales.reduce((sum, x) => sum + (Number(x.totalBaseCost) || 0), 0);
            const mAmt = aSales.reduce((sum, x) => sum + (Number(x.fullMarginEarnings) || 0), 0);
            const pAmt = aComms.reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
            return [
              acc.name,
              aEsts.length,
              aSales.length,
              sAmt.toFixed(2),
              bAmt.toFixed(2),
              mAmt.toFixed(2),
              pAmt.toFixed(2),
              Math.max(0, mAmt - pAmt).toFixed(2),
            ];
          });
          const header = ['Freelancer', 'Estimations', 'Sales Orders', 'Total Sales', 'Base Cost', 'Full Margin', 'Paid Commission', 'Pending Commission'];
          const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Freelancer_Comparison_${dateLabel.replace(/\s+/g, '_')}_${todayStr}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        };

        return (
          <div className="space-y-4">
            {/* Top Pattern Bar: 1. Report Dashboard | 2. Report Center + Date Filter + Live Data */}
            <div className="bg-white rounded-2xl border border-slate-200 p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReportSection('dashboard')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    reportSection === 'dashboard'
                      ? 'bg-[#0b2343] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  1. Report Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setReportSection('center')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    reportSection === 'center'
                      ? 'bg-[#0b2343] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  2. Report Center
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={reportDateRange}
                  onChange={(e) => setReportDateRange(e.target.value as 'all' | 'today' | 'week' | 'month')}
                  className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <option value="month">This Month</option>
                  <option value="week">Last 7 Days</option>
                  <option value="today">Today</option>
                  <option value="all">All Time</option>
                </select>
                <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  Live Data
                </span>
              </div>
            </div>

            {reportSection === 'dashboard' ? (
              <div className="space-y-4">
                {/* Overall Performance & Comparison Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 m-0">
                        Overall Freelancer Performance &amp; Comparison
                      </h3>
                      <p className="text-xs text-slate-500 m-0 mt-0.5">
                        Sales revenue vs Factory Base Cost vs Full Margin Earnings &amp; Commission ({dateLabel})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!isPortal && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                          <span className="font-bold text-slate-500">Freelancer View:</span>
                          <select
                            value={selectedFreelancerId}
                            onChange={(e) => setSelectedFreelancerId(e.target.value)}
                            className="bg-transparent font-extrabold text-slate-900 outline-none cursor-pointer"
                          >
                            <option value="ALL">All Freelancers ({store.accounts.length})</option>
                            {store.accounts.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={exportComparisonCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Export Comparison CSV
                      </button>
                    </div>
                  </div>

                  {/* 6 Pastel KPI Cards matching Main Admin Panel */}
                  <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                      <div className="text-[11px] font-bold text-indigo-700">Total Sales Revenue</div>
                      <div className="text-xl font-black font-mono text-indigo-900 mt-1">
                        ₹{fmtINR(rTotalSales)}
                      </div>
                      <div className="text-[11px] text-indigo-600 mt-0.5">{rSales.length} sale orders</div>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <div className="text-[11px] font-bold text-emerald-700">Full Margin Earnings</div>
                      <div className="text-xl font-black font-mono text-emerald-900 mt-1">
                        ₹{fmtINR(rTotalMargin)}
                      </div>
                      <div className="text-[11px] text-emerald-600 mt-0.5">100% of Sell − Base</div>
                    </div>
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                      <div className="text-[11px] font-bold text-amber-800">Total Receivable (Due)</div>
                      <div className="text-xl font-black font-mono text-amber-900 mt-1">
                        ₹{fmtINR(rTotalReceivable)}
                      </div>
                      <div className="text-[11px] text-amber-700 mt-0.5">{rReceivableSales.length} open orders</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="text-[11px] font-bold text-slate-600">Factory Base Cost</div>
                      <div className="text-xl font-black font-mono text-slate-900 mt-1">
                        ₹{fmtINR(rTotalBase)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Payable to company</div>
                    </div>
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
                      <div className="text-[11px] font-bold text-rose-700">Commission Paid</div>
                      <div className="text-xl font-black font-mono text-rose-900 mt-1">
                        ₹{fmtINR(rTotalCommPaid)}
                      </div>
                      <div className="text-[11px] text-rose-600 mt-0.5">{rComms.length} payout entries</div>
                    </div>
                    <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                      <div className="text-[11px] font-bold text-teal-700">Pending Commission</div>
                      <div className="text-xl font-black font-mono text-teal-900 mt-1">
                        ₹{fmtINR(rPendingComm)}
                      </div>
                      <div className="text-[11px] text-teal-600 mt-0.5">Wallet balance</div>
                    </div>
                  </div>
                </div>

                {/* Bottom 2-Card Comparison Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                    <h4 className="text-sm font-extrabold text-slate-900 m-0">
                      {isPortal ? 'My Sales & Margin Breakdown' : 'Freelancer-wise Comparison'}
                    </h4>
                    <div className="space-y-2.5 text-xs">
                      {(isPortal && loggedInFreelancer ? [loggedInFreelancer] : store.accounts).map((acc) => {
                        const aSales = rSales.filter((s) => s.freelancerId === acc.id);
                        const sAmt = aSales.reduce((sum, x) => sum + (Number(x.totalSellAmount) || 0), 0);
                        const mAmt = aSales.reduce((sum, x) => sum + (Number(x.fullMarginEarnings) || 0), 0);
                        const pct = rTotalSales > 0 ? Math.min(100, Math.round((sAmt / rTotalSales) * 100)) : 0;
                        return (
                          <div key={acc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between font-bold">
                              <span className="text-slate-800">{acc.name} ({aSales.length} sales)</span>
                              <span className="font-mono text-slate-900">
                                ₹{fmtINR(sAmt)} <span className="text-emerald-700">(+₹{fmtINR(mAmt)})</span>
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div className="h-full bg-[#0b2343] rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                    <h4 className="text-sm font-extrabold text-slate-900 m-0">
                      Estimation → Sale Verification Pipeline ({dateLabel})
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="font-bold text-slate-500">Total Estimations</div>
                        <div className="text-xl font-black text-slate-900 mt-1">{rEsts.length}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                        <div className="font-bold text-blue-700">Converted to Sale</div>
                        <div className="text-xl font-black text-blue-900 mt-1">{rConvertedEstCount}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                        <div className="font-bold text-amber-800">Pending Verification</div>
                        <div className="text-xl font-black text-amber-900 mt-1">{rPendingSalesCount}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                        <div className="font-bold text-emerald-700">Verified Orders</div>
                        <div className="text-xl font-black text-emerald-900 mt-1">{rVerifiedSalesCount}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* 2. REPORT CENTER */
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1e3a5f] pb-3">
                  <div className="flex items-center gap-3">
                    <img src={nationalLogoUrl} alt="Logo" className="h-10 w-auto object-contain" />
                    <div>
                      <h3 className="text-base font-black text-[#1e3a5f] m-0 uppercase">
                        Separate Freelancer Reports
                      </h3>
                      <p className="text-[11px] text-slate-500 m-0">
                        {dateLabel} · Isolated from Staff Monitoring &amp; Company Staff Reports
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['sales', 'estimations', 'commissions', 'receivables'] as const).map((rt) => (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => setReportType(rt)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border capitalize cursor-pointer ${
                          reportType === rt
                            ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {rt === 'receivables' ? 'Total Receivable' : `${rt} Report`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={printReportPdf}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={exportReportCsv}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      {reportType === 'sales' ? (
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Order No</th>
                          {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                          <th className="px-3 py-2.5">Customer</th>
                          <th className="px-3 py-2.5 text-right">Base Cost</th>
                          <th className="px-3 py-2.5 text-right">Sell Total</th>
                          <th className="px-3 py-2.5 text-right">Full Margin</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      ) : reportType === 'estimations' ? (
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Est No</th>
                          {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                          <th className="px-3 py-2.5">Customer</th>
                          <th className="px-3 py-2.5 text-right">Base Cost</th>
                          <th className="px-3 py-2.5 text-right">Sell Total</th>
                          <th className="px-3 py-2.5 text-right">Full Margin</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      ) : reportType === 'receivables' ? (
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Order No</th>
                          {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                          <th className="px-3 py-2.5">Customer</th>
                          <th className="px-3 py-2.5 text-right">Base Cost (Company Amt)</th>
                          <th className="px-3 py-2.5 text-right">Received</th>
                          <th className="px-3 py-2.5 text-right">Balance Due</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      ) : (
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          {!isPortal && <th className="px-3 py-2.5">Freelancer</th>}
                          <th className="px-3 py-2.5">Mode</th>
                          <th className="px-3 py-2.5">Reference</th>
                          <th className="px-3 py-2.5 text-right">Amount Paid</th>
                          <th className="px-3 py-2.5">Paid By</th>
                        </tr>
                      )}
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportType === 'sales' &&
                        rSales.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono text-slate-600">{s.date}</td>
                            <td className="px-3 py-2 font-bold text-slate-900">{s.orderNo}</td>
                            {!isPortal && <td className="px-3 py-2 text-slate-600">{freelancerNameById(s.freelancerId)}</td>}
                            <td className="px-3 py-2 font-semibold text-slate-900">{s.customerName}</td>
                            <td className="px-3 py-2 text-right font-mono">₹{fmtINR(s.totalBaseCost)}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold">₹{fmtINR(s.totalSellAmount)}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-emerald-700">₹{fmtINR(s.fullMarginEarnings)}</td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.verifiedStatus === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                                {s.verifiedStatus === 'verified' ? 'Verified' : 'Pending'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      {reportType === 'estimations' &&
                        rEsts.map((e) => (
                          <tr key={e.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono text-slate-600">{e.date}</td>
                            <td className="px-3 py-2 font-bold text-slate-900">{e.estNo}</td>
                            {!isPortal && <td className="px-3 py-2 text-slate-600">{freelancerNameById(e.freelancerId)}</td>}
                            <td className="px-3 py-2 font-semibold text-slate-900">{e.customerName}</td>
                            <td className="px-3 py-2 text-right font-mono">₹{fmtINR(e.totalBaseCost)}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold">₹{fmtINR(e.totalSellAmount)}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-emerald-700">₹{fmtINR(e.fullMarginEarnings)}</td>
                            <td className="px-3 py-2 font-semibold text-slate-700">{e.status}</td>
                          </tr>
                        ))}
                      {reportType === 'commissions' &&
                        rComms.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono text-slate-600">{c.date}</td>
                            {!isPortal && <td className="px-3 py-2 text-slate-600">{freelancerNameById(c.freelancerId)}</td>}
                            <td className="px-3 py-2 font-semibold">{c.paymentMode}</td>
                            <td className="px-3 py-2 text-slate-600">{c.reference || '—'}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-emerald-700">₹{fmtINR(c.amount)}</td>
                            <td className="px-3 py-2 text-slate-600">{c.paidByAdmin}</td>
                          </tr>
                        ))}
                      {reportType === 'receivables' &&
                        rReceivableSales.map((s) => {
                          const due = Math.max(0, (Number(s.totalBaseCost) || 0) - (Number(s.receivedFromCustomer) || 0));
                          return (
                            <tr key={s.id} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-mono text-slate-600">{s.date}</td>
                              <td className="px-3 py-2 font-bold text-slate-900">{s.orderNo}</td>
                              {!isPortal && <td className="px-3 py-2 text-slate-600">{freelancerNameById(s.freelancerId)}</td>}
                              <td className="px-3 py-2 font-semibold text-slate-900">{s.customerName}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold">₹{fmtINR(s.totalBaseCost)}</td>
                              <td className="px-3 py-2 text-right font-mono text-emerald-700">₹{fmtINR(s.receivedFromCustomer)}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-amber-700">₹{fmtINR(due)}</td>
                              <td className="px-3 py-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.verifiedStatus === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                                  {s.verifiedStatus === 'verified' ? 'Verified' : 'Pending'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      {((reportType === 'sales' && rSales.length === 0) ||
                        (reportType === 'estimations' && rEsts.length === 0) ||
                        (reportType === 'commissions' && rComms.length === 0) ||
                        (reportType === 'receivables' && rReceivableSales.length === 0)) && (
                        <tr>
                          <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                            No records found for {dateLabel}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ACCOUNT MODAL */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAccount}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">
                {editingAccountId ? 'Edit Freelancer Account' : 'New Freelancer Account'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Full Name *</label>
                <input
                  required
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Username *</label>
                <input
                  required
                  value={accountForm.username}
                  onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Password *</label>
                <input
                  required
                  type="text"
                  value={accountForm.password}
                  onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Phone</label>
                <input
                  value={accountForm.phone}
                  onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Role / Tier</label>
                <select
                  value={accountForm.roleLabel}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      roleLabel: e.target.value as 'Freelancer' | 'Senior Freelancer' | 'Partner',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Freelancer">Freelancer</option>
                  <option value="Senior Freelancer">Senior Freelancer</option>
                  <option value="Partner">Partner</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Location</label>
                <input
                  value={accountForm.location}
                  onChange={(e) => setAccountForm({ ...accountForm, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-1.5 font-extrabold text-slate-700">
                  <Shield className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Freelancer Portal Permissions</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'canManageCustomers', label: 'Manage Own Customers' },
                      { key: 'canCreateEstimations', label: 'Create Estimations' },
                      { key: 'canConvertSales', label: 'Convert Est. → Sales' },
                      { key: 'canExportReports', label: 'Export Own Reports' },
                    ] as const
                  ).map((p) => (
                    <label key={p.key} className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-semibold">
                      <input
                        type="checkbox"
                        checked={accountForm.permissions[p.key]}
                        onChange={(e) =>
                          setAccountForm({
                            ...accountForm,
                            permissions: {
                              ...accountForm.permissions,
                              [p.key]: e.target.checked,
                            },
                          })
                        }
                        className="accent-emerald-600"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="px-4 py-2 rounded-full bg-slate-100 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-emerald-600 text-white font-extrabold"
              >
                Save Freelancer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CUSTOMER MODAL */}
      {showCustomerModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCustomer}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">Add Freelancer Customer</h3>
              <button type="button" onClick={() => setShowCustomerModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Customer Name *</label>
                <input
                  required
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Phone</label>
                <input
                  value={customerForm.phone}
                  onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Location</label>
                <input
                  value={customerForm.location}
                  onChange={(e) => setCustomerForm({ ...customerForm, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomerModal(false)}
                className="px-4 py-2 rounded-full bg-slate-100 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-blue-600 text-white font-extrabold">
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ESTIMATION MODAL */}
      {showEstModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEstimation}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">New Freelancer Estimation</h3>
              <button type="button" onClick={() => setShowEstModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Customer *</label>
                <input
                  required
                  value={estForm.customerName}
                  onChange={(e) => setEstForm({ ...estForm, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Phone</label>
                <input
                  value={estForm.phone}
                  onChange={(e) => setEstForm({ ...estForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Location</label>
                <input
                  value={estForm.location}
                  onChange={(e) => setEstForm({ ...estForm, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={estForm.date}
                  onChange={(e) => setEstForm({ ...estForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCalcModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f172a] text-white font-bold cursor-pointer"
              >
                <Sliders className="h-3.5 w-3.5 text-cyan-400" /> + Add from Standard Catalog
              </button>
              <button
                type="button"
                onClick={() =>
                  setEstForm({
                    ...estForm,
                    items: [
                      ...estForm.items,
                      {
                        id: `fli-${Date.now()}`,
                        name: '',
                        width: 0,
                        height: 0,
                        qty: 1,
                        basePrice: 0,
                        sellPrice: 0,
                      },
                    ],
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 font-bold cursor-pointer"
              >
                + Manual Row
              </button>
            </div>

            {estForm.items.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="px-2.5 py-2">Item</th>
                      <th className="px-2.5 py-2 text-center">Qty</th>
                      <th className="px-2.5 py-2 text-right">Base Cost (₹)</th>
                      <th className="px-2.5 py-2 text-right">Sell Price (₹)</th>
                      <th className="px-2.5 py-2 text-right">Margin (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {estForm.items.map((it) => (
                      <tr key={it.id}>
                        <td className="px-2.5 py-1.5">
                          <input
                            value={it.name}
                            onChange={(e) =>
                              setEstForm({
                                ...estForm,
                                items: estForm.items.map((x) =>
                                  x.id === it.id ? { ...x, name: e.target.value } : x
                                ),
                              })
                            }
                            placeholder="Item name"
                            className="w-full px-2 py-1 border border-slate-200 rounded"
                          />
                        </td>
                        <td className="px-2.5 py-1.5 text-center w-16">
                          <NumericInput
                            type="number"
                            min={1}
                            value={it.qty}
                            onChange={(e) =>
                              setEstForm({
                                ...estForm,
                                items: estForm.items.map((x) =>
                                  x.id === it.id ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x
                                ),
                              })
                            }
                            className="w-14 px-1 py-1 border border-slate-200 rounded text-center font-mono"
                          />
                        </td>
                        <td className="px-2.5 py-1.5 text-right w-28">
                          <NumericInput
                            type="number"
                            step="any"
                            value={it.basePrice || ''}
                            onChange={(e) =>
                              setEstForm({
                                ...estForm,
                                items: estForm.items.map((x) =>
                                  x.id === it.id ? { ...x, basePrice: Number(e.target.value) || 0 } : x
                                ),
                              })
                            }
                            className="w-24 px-2 py-1 border border-slate-200 rounded text-right font-mono"
                          />
                        </td>
                        <td className="px-2.5 py-1.5 text-right w-28">
                          <NumericInput
                            type="number"
                            step="any"
                            value={it.sellPrice || ''}
                            onChange={(e) =>
                              setEstForm({
                                ...estForm,
                                items: estForm.items.map((x) =>
                                  x.id === it.id ? { ...x, sellPrice: Number(e.target.value) || 0 } : x
                                ),
                              })
                            }
                            className="w-24 px-2 py-1 border border-slate-200 rounded text-right font-mono"
                          />
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-mono font-bold text-emerald-700">
                          ₹{fmtINR(((Number(it.sellPrice) || 0) - (Number(it.basePrice) || 0)) * (Number(it.qty) || 1))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEstModal(false)}
                className="px-4 py-2 rounded-full bg-slate-100 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-blue-600 text-white font-extrabold">
                Save Estimation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CALCULATOR MODAL FOR FREELANCER ESTIMATION */}
      {showCalcModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3">
          <div className="bg-slate-950 text-slate-100 rounded-2xl border border-slate-700 max-w-7xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900">
              <span className="text-sm font-extrabold text-white">
                Standard Catalog Calculator — Add to Freelancer Estimation
              </span>
              <button type="button" onClick={() => setShowCalcModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <ConfigurationForm
                onAddItem={(newItemData) => {
                  const row = quotationItemToNmf01Row({
                    ...newItemData,
                    id: `fl_calc_${Date.now()}`,
                  });
                  const preview = mergeOrAppendNmf01Row(flNmfDraft.items, row);
                  const nextRowCount = preview.items.filter((r) => r.name.trim() || r.price > 0).length;
                  setFlNmfDraft((prev) => {
                    const { items: nextItems } = mergeOrAppendNmf01Row(prev.items, row);
                    return {
                      ...prev,
                      estNo: prev.estNo || `FL-EST-${String(store.estimations.length + 1).padStart(2, '0')}`,
                      sales: prev.sales || loggedInFreelancer?.name || '',
                      items: nextItems,
                    };
                  });
                  setShowCalcModal(false);
                  setActiveTab('estimations');
                  setShowFullEstSheet(true);
                  setEstWindowSubTab('calculator');
                  showQuoteAddedToast(
                    preview.merged
                      ? `Quantity Increased (Qty: ${preview.newQty})`
                      : 'Item Added to Estimation',
                    newItemData.title,
                    `${newItemData.width}×${newItemData.height} cm • Qty ${preview.newQty} • ₹${newItemData.unitPrice.toLocaleString('en-IN')}`,
                    nextRowCount
                  );
                }}
                editingItem={null}
                onCancelEdit={() => setShowCalcModal(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* COMMISSION PAYOUT MODAL (ADMIN ONLY) */}
      {showPayoutModal && !isPortal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordPayout}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">Record Commission Payout</h3>
              <button type="button" onClick={() => setShowPayoutModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Freelancer *</label>
                <select
                  required
                  value={payoutForm.freelancerId}
                  onChange={(e) => setPayoutForm({ ...payoutForm, freelancerId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                >
                  <option value="">Select Freelancer</option>
                  {store.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.username})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Amount (₹) *</label>
                  <NumericInput
                    required
                    type="number"
                    min="0.01"
                    step="any"
                    value={payoutForm.amount}
                    onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={payoutForm.date}
                    onChange={(e) => setPayoutForm({ ...payoutForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Payment Mode</label>
                  <select
                    value={payoutForm.paymentMode}
                    onChange={(e) => setPayoutForm({ ...payoutForm, paymentMode: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Reference</label>
                  <input
                    value={payoutForm.reference}
                    onChange={(e) => setPayoutForm({ ...payoutForm, reference: e.target.value })}
                    placeholder="UTR / Ref"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPayoutModal(false)}
                className="px-4 py-2 rounded-full bg-slate-100 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-emerald-600 text-white font-extrabold">
                Save Payout
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

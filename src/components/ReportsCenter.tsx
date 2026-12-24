import React, { useMemo, useRef, useState } from 'react';
import {
  TrendingUp,
  ShoppingCart,
  Package,
  ShieldAlert,
  BarChart3,
  ArrowLeftRight,
  FileText,
  FileSpreadsheet,
  SlidersHorizontal,
  ChevronRight,
  Eye,
  Clock,
  X,
  Search,
  Wallet,
  CheckCircle2,
  ClipboardList,
  Landmark,
  Banknote,
  Truck,
  Users,
} from 'lucide-react';
import { getActiveFirmSettings, getActiveUser, type ErpFirm, type ErpPurchaseExpense, type ErpSaleSubEntry, type ErpState } from '../lib/erpStore';
import type { SavedEstimationRecord, SavedSaleOrderRecord, SavedCustomProduct } from '../types/priceMaster';
import type { ErpReportType } from './ErpDashboard';
import { isSaleOrderAdminVerified } from './SmartDeliveryModule';
import nationalLogoUrl from '../assets/national-logo.png';

export type ReportDatePreset =
  | 'today'
  | 'yesterday'
  | 'week'
  | 'month'
  | 'last_month'
  | 'year'
  | 'all'
  | 'custom';

interface RecentReportEntry {
  id: string;
  reportId: ErpReportType;
  title: string;
  format: 'PDF' | 'Excel' | 'Preview';
  dateLabel: string;
  rowCount: number;
  generatedAt: string;
}

const RECENT_REPORTS_KEY = 'NSDW_RECENT_REPORTS_V1';

const loadRecentReports = (): RecentReportEntry[] => {
  try {
    const raw = localStorage.getItem(RECENT_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const fmtINR = (n: number) =>
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface ReportsCenterProps {
  activeFirm: ErpFirm;
  isAdmin: boolean;
  erpState: ErpState;
  activeReport: ErpReportType;
  onChangeActiveReport: (r: ErpReportType) => void;
  firmSaleOrders: SavedSaleOrderRecord[];
  allFirmSaleOrders: SavedSaleOrderRecord[];
  firmEstimations: SavedEstimationRecord[];
  firmPurchases: ErpPurchaseExpense[];
  firmSaleEntries?: ErpSaleSubEntry[];
  savedCustomProducts: SavedCustomProduct[];
  allTransactions: Array<{
    id: string;
    date: string;
    type: string;
    refNo: string;
    party: string;
    amount: number;
    balance: number;
  }>;
}

interface UnifiedReportRow {
  id: string;
  date: string;
  type: string;
  refCode: string;
  partyItem: string;
  amount: number;
  balanceOrStatus: string;
  numericBalance?: number;
  bankId?: string;
}

export const ReportsCenter: React.FC<ReportsCenterProps> = ({
  activeFirm,
  isAdmin,
  erpState,
  activeReport,
  onChangeActiveReport,
  firmSaleOrders,
  allFirmSaleOrders,
  firmEstimations,
  firmPurchases,
  firmSaleEntries = [],
  savedCustomProducts,
  allTransactions,
}) => {
  const [datePreset, setDatePreset] = useState<ReportDatePreset>('month');
  const [reportSection, setReportSection] = useState<'dashboard' | 'center'>('dashboard');
  const [fromDate, setFromDate] = useState<string>(() => {
    const now = new Date();
    return toIso(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [toDate, setToDate] = useState<string>(() => toIso(new Date()));
  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | 'sales' | 'purchases' | 'stock' | 'finance' | 'parties'
  >('ALL');
  const activeUser = getActiveUser(erpState);
  const isOwner = activeUser.role === 'Owner';
  const canReadAllReports = isAdmin || isOwner;
  const canDownloadReports = isAdmin;
  const [staffFilter, setStaffFilter] = useState<string>(() =>
    canReadAllReports ? 'ALL' : activeUser.id
  );
  const effectiveStaffFilter = canReadAllReports ? staffFilter : activeUser.id;
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [showComplaintDetails, setShowComplaintDetails] = useState<boolean>(false);
  const [damageSearch, setDamageSearch] = useState<string>('');
  const [reportSearch, setReportSearch] = useState<string>('');
  const [selectedReportBankId, setSelectedReportBankId] = useState<string>('ALL');
  const previewRef = useRef<HTMLDivElement>(null);

  const scrollToPreview = () => {
    window.requestAnimationFrame(() => {
      previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [recentReports, setRecentReports] = useState<RecentReportEntry[]>(() =>
    loadRecentReports()
  );

  // Advanced settings drawer state
  const [visibleCols, setVisibleCols] = useState({
    date: true,
    type: true,
    refCode: true,
    partyItem: true,
    amount: true,
    balanceOrStatus: true,
  });
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amt_desc' | 'amt_asc'>('date_desc');
  const [pageLayout, setPageLayout] = useState<'portrait' | 'landscape'>('portrait');
  const [includeBranding, setIncludeBranding] = useState<boolean>(true);

  const dateRange = useMemo(() => {
    const now = new Date();
    const today = toIso(now);
    if (datePreset === 'today') return { from: today, to: today, label: 'Today' };
    if (datePreset === 'yesterday') {
      const y = new Date(now);
      y.setDate(now.getDate() - 1);
      const ys = toIso(y);
      return { from: ys, to: ys, label: 'Yesterday' };
    }
    if (datePreset === 'week') {
      const w = new Date(now);
      w.setDate(now.getDate() - 6);
      return { from: toIso(w), to: today, label: 'This Week' };
    }
    if (datePreset === 'month') {
      return {
        from: toIso(new Date(now.getFullYear(), now.getMonth(), 1)),
        to: today,
        label: 'This Month',
      };
    }
    if (datePreset === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { from: toIso(start), to: toIso(end), label: 'Last Month' };
    }
    if (datePreset === 'year') {
      return {
        from: `${now.getFullYear()}-01-01`,
        to: today,
        label: 'This Year',
      };
    }
    if (datePreset === 'all') return { from: '', to: '', label: 'All Time' };
    return {
      from: fromDate,
      to: toDate,
      label: `${fromDate || '...'} to ${toDate || '...'}`,
    };
  }, [datePreset, fromDate, toDate]);

  const inRange = (d?: string) => {
    if (!dateRange.from && !dateRange.to) return true;
    const clean = (d || '').slice(0, 10);
    if (!clean) return true;
    if (dateRange.from && clean < dateRange.from) return false;
    if (dateRange.to && clean > dateRange.to) return false;
    return true;
  };

  const overallComparison = useMemo(() => {
    const getPurchaseStaffId = (p: ErpPurchaseExpense): string | null => {
      if (p.owner_id) return p.owner_id;
      const orderRef = (p.billNo || '').replace(/^PB-/i, '').trim();
      if (orderRef) {
        const matchedOrder = firmSaleOrders.find(
          (o) => (o.orderNumber || '').toLowerCase() === orderRef.toLowerCase()
        );
        if (matchedOrder?.owner_id) return matchedOrder.owner_id;
      }
      if ((p.category || '').toUpperCase().includes('REWARD')) {
        const matchedClaim = (erpState.rewardClaims || []).find(
          (c) => p.billNo === c.id || (p.notes || '').includes(c.id)
        );
        if (matchedClaim?.staff_id) return matchedClaim.staff_id;
        const matchedUser = (erpState.users || []).find(
          (u) => u.name.trim().toLowerCase() === (p.partyName || '').trim().toLowerCase()
        );
        if (matchedUser) return matchedUser.id;
      }
      return null;
    };

    const rangeOrders = firmSaleOrders.filter((o) =>
      inRange(o.orderDate || o.createdAt)
    );
    const scopedOrders =
      effectiveStaffFilter === 'ALL'
        ? rangeOrders
        : rangeOrders.filter((o) => o.owner_id === effectiveStaffFilter);
    const rangePurchases = firmPurchases.filter((p) => inRange(p.date));
    const scopedPurchases =
      effectiveStaffFilter === 'ALL'
        ? rangePurchases
        : rangePurchases.filter((p) => getPurchaseStaffId(p) === effectiveStaffFilter);

    const rangeReturns = (firmSaleEntries || []).filter(
      (e) =>
        e.kind === 'sale_return' &&
        inRange(e.date) &&
        (effectiveStaffFilter === 'ALL' || e.owner_id === effectiveStaffFilter)
    );
    const totalSaleReturns = rangeReturns.reduce(
      (s, e) => s + (Number(e.amount) || 0),
      0
    );

    const grossSalesRevenue = scopedOrders.reduce(
      (s, o) => s + (Number(o.grandTotal) || 0),
      0
    );
    const totalSalesRevenue = Math.max(0, grossSalesRevenue - totalSaleReturns);
    const totalCollected = scopedOrders.reduce(
      (s, o) => s + (Number(o.advancePaid) || 0),
      0
    );
    const totalReceivables = scopedOrders.reduce(
      (s, o) => s + Math.max(0, Number(o.balanceDue) || 0),
      0
    );
    const openOrdersCount = scopedOrders.filter(
      (o) => (Number(o.balanceDue) || 0) > 0
    ).length;
    const totalPurchases = scopedPurchases.reduce(
      (s, p) => s + (Number(p.totalAmount) || 0),
      0
    );
    const netSale = totalSalesRevenue - totalPurchases;

    const monthMap = new Map<
      string,
      { month: string; sales: number; orders: number; expenses: number; expenseCount: number }
    >();
    for (const o of scopedOrders) {
      const m = (o.orderDate || o.createdAt || '').slice(0, 7) || 'Unknown';
      const entry = monthMap.get(m) || {
        month: m,
        sales: 0,
        orders: 0,
        expenses: 0,
        expenseCount: 0,
      };
      entry.sales += Number(o.grandTotal) || 0;
      entry.orders += 1;
      monthMap.set(m, entry);
    }
    for (const ret of rangeReturns) {
      const m = (ret.date || '').slice(0, 7) || 'Unknown';
      const entry = monthMap.get(m) || {
        month: m,
        sales: 0,
        orders: 0,
        expenses: 0,
        expenseCount: 0,
      };
      entry.sales -= Number(ret.amount) || 0;
      monthMap.set(m, entry);
    }
    for (const p of scopedPurchases) {
      const m = (p.date || '').slice(0, 7) || 'Unknown';
      const entry = monthMap.get(m) || {
        month: m,
        sales: 0,
        orders: 0,
        expenses: 0,
        expenseCount: 0,
      };
      const amt = Number(p.totalAmount) || 0;
      entry.expenses += p.type === 'purchase_return' ? -amt : amt;
      entry.expenseCount += 1;
      monthMap.set(m, entry);
    }
    const monthlyComparison = Array.from(monthMap.values()).sort((a, b) =>
      b.month.localeCompare(a.month)
    );

    const staffMap = new Map<
      string,
      { staffId: string; staffName: string; orders: number; sales: number; collected: number; expenses: number }
    >();
    for (const u of erpState.users || []) {
      if (!canReadAllReports && u.id !== activeUser.id) continue;
      staffMap.set(u.id, {
        staffId: u.id,
        staffName: u.name,
        orders: 0,
        sales: 0,
        collected: 0,
        expenses: 0,
      });
    }
    for (const o of rangeOrders) {
      const sid = o.owner_id || 'unassigned';
      if (!canReadAllReports && sid !== activeUser.id) continue;
      const uName =
        (erpState.users || []).find((u) => u.id === sid)?.name ||
        o.createdBy ||
        'Staff';
      const entry = staffMap.get(sid) || {
        staffId: sid,
        staffName: uName,
        orders: 0,
        sales: 0,
        collected: 0,
        expenses: 0,
      };
      entry.orders += 1;
      entry.sales += Number(o.grandTotal) || 0;
      entry.collected += Number(o.advancePaid) || 0;
      staffMap.set(sid, entry);
    }
    for (const p of rangePurchases) {
      const sid = getPurchaseStaffId(p);
      if (!sid) continue;
      if (!canReadAllReports && sid !== activeUser.id) continue;
      const entry = staffMap.get(sid);
      if (entry) {
        entry.expenses += Number(p.totalAmount) || 0;
      }
    }
    const staffComparison = Array.from(staffMap.values())
      .filter((s) => s.orders > 0 || (erpState.users || []).some((u) => u.id === s.staffId))
      .sort((a, b) => b.sales - a.sales);

    const catMap = new Map<
      string,
      { category: string; count: number; amount: number; paid: number; pending: number }
    >();
    for (const p of scopedPurchases) {
      const cat = p.category || 'OTHER';
      const entry = catMap.get(cat) || {
        category: cat,
        count: 0,
        amount: 0,
        paid: 0,
        pending: 0,
      };
      const amt = Number(p.totalAmount) || 0;
      const paid = p.paymentStatus === 'Pending' ? 0 : amt;
      const pend = p.paymentStatus === 'Pending' ? amt : 0;
      entry.count += 1;
      entry.amount += amt;
      entry.paid += paid;
      entry.pending += pend;
      catMap.set(cat, entry);
    }
    const categoryComparison = Array.from(catMap.values()).sort(
      (a, b) => b.amount - a.amount
    );

    return {
      totalSalesRevenue,
      ordersCount: scopedOrders.length,
      totalCollected,
      totalReceivables,
      openOrdersCount,
      totalPurchases,
      purchasesCount: scopedPurchases.length,
      netSale,
      monthlyComparison,
      staffComparison,
      categoryComparison,
    };
  }, [firmSaleOrders, firmPurchases, firmSaleEntries, dateRange, erpState.users, erpState.rewardClaims, effectiveStaffFilter, canReadAllReports, activeUser.id]);

  const reportCards: Array<{
    id: ErpReportType;
    title: string;
    subtitle: string;
    group: 'sales' | 'purchases' | 'stock' | 'finance' | 'parties';
    icon: React.ComponentType<{ className?: string }>;
    iconCls: string;
    adminOnly?: boolean;
  }> = [
    {
      id: 'sale_report',
      title: 'Sales Report',
      subtitle: 'Sales, quantity and revenue',
      group: 'sales',
      icon: TrendingUp,
      iconCls: 'bg-blue-50 text-blue-600',
    },
    {
      id: 'sale_return_report',
      title: 'Sales Return Report',
      subtitle: 'Item returns, credit notes & revenue deductions',
      group: 'sales',
      icon: ArrowLeftRight,
      iconCls: 'bg-rose-50 text-rose-600',
    },
    {
      id: 'total_receivable',
      title: 'Total Receivable',
      subtitle: 'Open customer orders & balances due',
      group: 'sales',
      icon: Wallet,
      iconCls: 'bg-emerald-50 text-emerald-600',
    },
    {
      id: 'advance_verification_report',
      title: 'Advance Verification Report',
      subtitle: 'Advance → Delivery payment stages & verification',
      group: 'sales',
      icon: CheckCircle2,
      iconCls: 'bg-amber-50 text-amber-600',
      adminOnly: true,
    },
    {
      id: 'estimation_report',
      title: 'Estimation Report',
      subtitle: 'All quotations & client estimates',
      group: 'sales',
      icon: ClipboardList,
      iconCls: 'bg-sky-50 text-sky-600',
    },
    {
      id: 'delivery_report',
      title: 'Smart Delivery Report',
      subtitle: 'Due dates, alerts, locations & delivery status',
      group: 'sales',
      icon: Truck,
      iconCls: 'bg-indigo-50 text-indigo-600',
    },
    {
      id: 'purchase_report',
      title: 'Purchase Report',
      subtitle: 'Supplier purchases, raw materials & base cost bills',
      group: 'purchases',
      icon: ShoppingCart,
      iconCls: 'bg-indigo-50 text-indigo-600',
      adminOnly: true,
    },
    {
      id: 'expenses_report',
      title: 'Expense Report',
      subtitle: 'Stationery, ad spend, staff rewards & operating expenses',
      group: 'purchases',
      icon: Wallet,
      iconCls: 'bg-rose-50 text-rose-600',
      adminOnly: true,
    },
    {
      id: 'stock_report',
      title: 'Stock Report',
      subtitle: 'Catalog SKUs, custom items & stationery stock',
      group: 'stock',
      icon: Package,
      iconCls: 'bg-indigo-50 text-indigo-600',
    },
    {
      id: 'damage_report' as ErpReportType,
      title: 'Damage Report',
      subtitle: 'Product complaints, defects & damaged items',
      group: 'stock',
      icon: ShieldAlert,
      iconCls: 'bg-orange-50 text-orange-600',
      adminOnly: true,
    },
    {
      id: 'pnl_report',
      title: 'Profit & Loss',
      subtitle: 'Income, expenses and net profit',
      group: 'finance',
      icon: BarChart3,
      iconCls: 'bg-purple-50 text-purple-600',
      adminOnly: true,
    },
    {
      id: 'bank_report',
      title: 'Bank Accounts',
      subtitle: 'Bank ledger, deposits, withdrawals & transfers',
      group: 'finance',
      icon: Landmark,
      iconCls: 'bg-blue-50 text-blue-600',
      adminOnly: true,
    },
    {
      id: 'cash_report',
      title: 'Cash In Hand',
      subtitle: 'Cash inflow, outflow & cash adjustments',
      group: 'finance',
      icon: Banknote,
      iconCls: 'bg-emerald-50 text-emerald-600',
      adminOnly: true,
    },
    {
      id: 'all_transactions',
      title: 'Transaction Report',
      subtitle: 'All money movements across orders & expenses',
      group: 'finance',
      icon: ArrowLeftRight,
      iconCls: 'bg-teal-50 text-teal-600',
    },
    {
      id: 'party_statement',
      title: 'Party Statement',
      subtitle: 'Customer, dealer & supplier transaction ledger',
      group: 'parties',
      icon: Users,
      iconCls: 'bg-violet-50 text-violet-600',
    },
    {
      id: 'dealer_statement',
      title: 'Dealer Statement',
      subtitle: 'Dealer & wholesale Sale Order running ledger',
      group: 'parties',
      icon: FileText,
      iconCls: 'bg-blue-50 text-blue-600',
    },
    {
      id: 'dealer_outstanding',
      title: 'Dealer Outstanding',
      subtitle: 'Pending receivable balance across dealers',
      group: 'parties',
      icon: Wallet,
      iconCls: 'bg-amber-50 text-amber-600',
    },
    {
      id: 'dealer_transactions',
      title: 'Dealer Transaction History',
      subtitle: 'All dealer & wholesale Sale Orders log',
      group: 'parties',
      icon: ArrowLeftRight,
      iconCls: 'bg-indigo-50 text-indigo-600',
    },
    {
      id: 'staff_ledger',
      title: 'Staff Ledger',
      subtitle: 'Staff salary, rewards & expense ledger',
      group: 'parties',
      icon: Users,
      iconCls: 'bg-purple-50 text-purple-600',
    },
  ];

  const visibleCards = reportCards.filter(
    (c) => (canReadAllReports || !c.adminOnly) && (categoryFilter === 'ALL' || c.group === categoryFilter)
  );

  const damageReportData = useMemo(() => {
    const complaints = (erpState.complaints || [])
      .filter(
        (c) =>
          (!c.firmId || c.firmId === erpState.activeFirmId) &&
          inRange(c.date) &&
          (canReadAllReports || c.owner_id === activeUser.id)
      )
      .map((c) => {
        const defects =
          c.defectItems && c.defectItems.length > 0
            ? c.defectItems
            : [{ category: c.defectCategory, issue: c.defectIssue }];
        const productsSummary =
          c.affectedItems && c.affectedItems.length > 0
            ? c.affectedItems
                .map((ai) => `${ai.itemName.split('(')[0].split('–')[0].trim()} × ${ai.affectedQty}`)
                .join(', ')
            : '—';
        const affectedTotal =
          c.affectedItems && c.affectedItems.length > 0
            ? c.affectedItems.reduce((s, ai) => s + (Number(ai.affectedAmount) || 0), 0)
            : 0;
        const itemCount =
          c.affectedItems && c.affectedItems.length > 0
            ? c.affectedItems.reduce((s, ai) => s + (Number(ai.affectedQty) || 0), 0)
            : 0;
        const linkedOrder = c.sourceOrderId
          ? allFirmSaleOrders.find((o) => o.id === c.sourceOrderId)
          : c.sourceOrderNo
            ? allFirmSaleOrders.find((o) => o.orderNo === c.sourceOrderNo)
            : undefined;
        const salesRep =
          linkedOrder?.owner_name ||
          (linkedOrder?.owner_id
            ? erpState.users.find((u) => u.id === linkedOrder.owner_id)?.name
            : undefined) ||
          c.owner_name ||
          '—';
        return {
          ...c,
          defects,
          productsSummary,
          affectedTotal,
          itemCount,
          salesRep,
        };
      })
      .filter((c) => {
        const q = damageSearch.trim().toLowerCase();
        if (!q) return true;
        const defectsText = c.defects.map((d) => `${d.category} ${d.issue}`).join(' ');
        const hay = `${c.complaintNo} ${c.sourceOrderNo || ''} ${c.salesRep} ${c.partyName} ${c.phone || ''} ${c.place || ''} ${c.productsSummary} ${defectsText} ${c.priority} ${c.status} ${c.resolutionAction || ''}`.toLowerCase();
        return hay.includes(q);
      });
    const totalComplaints = complaints.length;
    const inProgressCount = complaints.filter(
      (c) => c.status === 'Open' || c.status === 'In Progress'
    ).length;
    const resolvedCount = complaints.filter(
      (c) => c.status === 'Resolved' || c.status === 'Closed'
    ).length;
    const totalAffectedValue = complaints.reduce((s, c) => s + c.affectedTotal, 0);
    const totalAffectedItems = complaints.reduce((s, c) => s + c.itemCount, 0);
    const stationeryDamages = (erpState.stationeryDamageReports || []).filter(
      (d) => (!d.firmId || d.firmId === erpState.activeFirmId) && inRange(d.reported_date)
    );
    return {
      complaints,
      totalComplaints,
      inProgressCount,
      resolvedCount,
      totalAffectedValue,
      totalAffectedItems,
      stationeryDamages,
    };
  }, [erpState.complaints, erpState.stationeryDamageReports, erpState.activeFirmId, erpState.users, allFirmSaleOrders, dateRange, canReadAllReports, activeUser.id, damageSearch]);

  const reportRows: UnifiedReportRow[] = useMemo(() => {
    let rows: UnifiedReportRow[] = [];
    const repId = activeReport as string;

    if (repId === 'sale_report') {
      rows = firmSaleOrders
        .filter((o) => isSaleOrderAdminVerified(o) && inRange(o.orderDate))
        .map((o) => ({
          id: o.id,
          date: o.orderDate,
          type: 'Sale Order',
          refCode: o.orderNo,
          partyItem: o.client,
          amount: Number(o.grandTotal) || 0,
          balanceOrStatus: `Bal: ₹${fmtINR(o.balanceDue)}`,
          numericBalance: Number(o.balanceDue) || 0,
        }));
    } else if (repId === 'total_receivable') {
      rows = firmSaleOrders
        .filter((o) => o.balanceDue > 0 && inRange(o.orderDate))
        .map((o) => ({
          id: o.id,
          date: o.orderDate,
          type: 'Receivable',
          refCode: o.orderNo,
          partyItem: `${o.client}${o.phone ? ` (${o.phone})` : ''}`,
          amount: Number(o.grandTotal) || 0,
          balanceOrStatus: `Due: ₹${fmtINR(o.balanceDue)}`,
          numericBalance: Number(o.balanceDue) || 0,
        }));
    } else if (repId === 'sale_return_report') {
      rows = (firmSaleEntries || [])
        .filter((e) => e.kind === 'sale_return' && inRange(e.date))
        .map((e) => ({
          id: e.id,
          date: e.date,
          type: 'Sale Return',
          refCode: e.refNo || 'CN',
          partyItem: `${e.partyName}${e.notes ? ` — ${e.notes}` : ''}`,
          amount: Number(e.amount) || 0,
          balanceOrStatus: e.sourceOrderNo ? `Order: ${e.sourceOrderNo}` : e.paymentMode,
        }));
    } else if (repId === 'advance_verification_report') {
      rows = allFirmSaleOrders
        .filter(
          (o) =>
            (Number(o.advancePaid) > 0 || o.advanceVerificationStatus === 'rejected') &&
            inRange(o.orderDate)
        )
        .map((o) => ({
          id: o.id,
          date: o.orderDate,
          type: o.paymentHistory?.map((p) => p.stage).join(' → ') || 'Advance',
          refCode: o.orderNo,
          partyItem: o.client,
          amount: Number(o.advancePaid) || 0,
          balanceOrStatus: (o.advanceVerificationStatus || 'verified').toUpperCase(),
        }));
    } else if (repId === 'estimation_report') {
      rows = firmEstimations
        .filter((e) => inRange(e.date))
        .map((e) => ({
          id: e.id,
          date: e.date,
          type: 'Estimation',
          refCode: e.estNo,
          partyItem: e.client,
          amount: Number(e.grandTotal) || 0,
          balanceOrStatus: `Qty: ${e.totalQty}`,
        }));
    } else if (repId === 'delivery_report') {
      let trackingMap: Record<string, { delivered?: boolean; actualDeliveryDate?: string }> = {};
      try {
        const raw = localStorage.getItem('nsdw_smart_delivery_tracking_v1');
        if (raw) trackingMap = JSON.parse(raw);
      } catch {
        trackingMap = {};
      }
      const todayIso = new Date().toISOString().slice(0, 10);
      rows = firmSaleOrders
        .filter((o) => isSaleOrderAdminVerified(o) && inRange(o.orderDate))
        .map((o) => {
          const tr = trackingMap[o.id];
          const isDel = Boolean(tr?.delivered);
          const isOverdue = !isDel && Boolean(o.dueDate) && o.dueDate < todayIso;
          return {
            id: o.id,
            date: o.orderDate,
            type: o.dueDate ? `Due: ${o.dueDate}` : 'Delivery',
            refCode: o.orderNo,
            partyItem: `${o.client}${o.location ? ` • ${o.location}` : ''}`,
            amount: Number(o.grandTotal) || 0,
            balanceOrStatus: isDel
              ? `Delivered (${tr?.actualDeliveryDate || 'Done'})`
              : isOverdue
                ? 'Overdue'
                : 'Pending',
          };
        });
    } else if (repId === 'purchase_report') {
      rows = firmPurchases
        .filter((p) => inRange(p.date) && p.type === 'purchase')
        .map((p) => ({
          id: p.id,
          date: p.date,
          type: p.category || 'Purchase',
          refCode: p.billNo || '-',
          partyItem: `${p.partyName}${p.notes ? ` — ${p.notes}` : ''}`,
          amount: Number(p.totalAmount) || 0,
          balanceOrStatus: p.paymentStatus || (p.balanceDue > 0 ? `Due: ₹${fmtINR(p.balanceDue)}` : 'Paid'),
        }));
    } else if (repId === 'expenses_report') {
      rows = firmPurchases
        .filter((p) => inRange(p.date) && p.type !== 'purchase')
        .map((p) => ({
          id: p.id,
          date: p.date,
          type: p.category || p.type,
          refCode: p.billNo || '-',
          partyItem: `${p.partyName}${p.notes ? ` — ${p.notes}` : ''}`,
          amount: Number(p.totalAmount) || 0,
          balanceOrStatus: p.paymentStatus || (p.balanceDue > 0 ? `Due: ₹${fmtINR(p.balanceDue)}` : 'Paid'),
        }));
    } else if (repId === 'stock_report') {
      const customRows: UnifiedReportRow[] = savedCustomProducts.map((p) => ({
        id: p.id,
        date: p.updatedAt.slice(0, 10),
        type: 'Custom SKU',
        refCode: p.frameSize,
        partyItem: p.productName,
        amount: Number(p.savedFinalPrice) || 0,
        balanceOrStatus: 'In Catalog',
      }));
      const stationeryRows: UnifiedReportRow[] = (erpState.stationeryItems || [])
        .filter((i) => !i.firmId || i.firmId === erpState.activeFirmId)
        .map((i) => ({
          id: i.id,
          date: i.updatedAt.slice(0, 10),
          type: `Stationery (${i.category || 'General'})`,
          refCode: i.item_code || '-',
          partyItem: i.name,
          amount: Number(i.purchase_price) || 0,
          balanceOrStatus: `Stock: ${i.stock} ${i.unit}`,
        }));
      rows = [...stationeryRows, ...customRows];
    } else if (repId === 'damage_report') {
      const stationeryDamageRows: UnifiedReportRow[] = (erpState.stationeryDamageReports || [])
        .filter((d) => (!d.firmId || d.firmId === erpState.activeFirmId) && inRange(d.reported_date))
        .map((d) => ({
          id: d.id,
          date: d.reported_date.slice(0, 10),
          type: 'Stationery Damage',
          refCode: `#${d.report_no}`,
          partyItem: `${d.item_name} (${d.reported_by_name})`,
          amount: d.reported_qty,
          balanceOrStatus: `${d.status.toUpperCase()} · Damaged: ${d.confirmed_damaged_qty} ${d.unit}`,
        }));
      const complaintDamageRows: UnifiedReportRow[] = (erpState.complaints || [])
        .filter(
          (c) =>
            (!c.firmId || c.firmId === erpState.activeFirmId) &&
            inRange(c.date) &&
            (canReadAllReports || c.owner_id === activeUser.id)
        )
        .map((c) => {
          const issuesText =
            c.defectItems && c.defectItems.length > 0
              ? c.defectItems.map((di) => `${di.category}: ${di.issue}`).join(', ')
              : `${c.defectCategory}: ${c.defectIssue}`;
          const itemsText =
            c.affectedItems && c.affectedItems.length > 0
              ? ` · [${c.affectedItems
                  .map((ai) => `${ai.itemName.split('(')[0].trim()} × ${ai.affectedQty}`)
                  .join(', ')}]`
              : '';
          const affectedTotal =
            c.affectedItems && c.affectedItems.length > 0
              ? c.affectedItems.reduce((s, ai) => s + (Number(ai.affectedAmount) || 0), 0)
              : 0;
          return {
            id: `cmp-dmg-${c.id}`,
            date: c.date,
            type: 'Product Complaint',
            refCode: `${c.complaintNo}${c.sourceOrderNo ? ` · ${c.sourceOrderNo}` : ''}`,
            partyItem: `${c.partyName} — ${issuesText}${itemsText}`,
            amount: affectedTotal,
            balanceOrStatus: `${c.status.toUpperCase()} · ${c.priority} · ${c.resolutionAction || 'Pending'}`,
          };
        });
      rows = [...complaintDamageRows, ...stationeryDamageRows];
    } else if (repId === 'pnl_report') {
      const filteredOrders = firmSaleOrders.filter((o) => inRange(o.orderDate));
      const filteredReturns = (firmSaleEntries || []).filter(
        (e) =>
          e.kind === 'sale_return' &&
          inRange(e.date) &&
          e.returnVerificationStatus !== 'pending' &&
          e.returnVerificationStatus !== 'rejected'
      );
      const grossSales = filteredOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
      const returnsTotal = filteredReturns.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const salesTotal = grossSales - returnsTotal;
      const filteredExpenses = firmPurchases.filter((p) => inRange(p.date));
      const expTotal = filteredExpenses.reduce(
        (s, p) => s + (p.type === 'purchase_return' ? -(Number(p.totalAmount) || 0) : Number(p.totalAmount) || 0),
        0
      );
      rows = [
        ...filteredOrders.map((o) => ({
          id: `pnl-inc-${o.id}`,
          date: o.orderDate || dateRange.to || toIso(new Date()),
          type: 'Income (Sale Order)',
          refCode: o.orderNo || o.orderNumber || 'SO',
          partyItem: o.client || 'Walk-in Client',
          amount: Number(o.grandTotal) || 0,
          balanceOrStatus: 'Credit (+)',
        })),
        ...filteredReturns.map((ret) => {
          const shortItems =
            ret.returnedItems && ret.returnedItems.length > 0
              ? ret.returnedItems
                  .map((ri) => `${(ri.itemName || 'Item').split('(')[0].split('–')[0].trim()} × ${ri.returnQty} qty`)
                  .join(', ')
              : '';
          return {
            id: `pnl-ret-${ret.id}`,
            date: ret.date || dateRange.to || toIso(new Date()),
            type: 'Less: Sale Return',
            refCode: ret.refNo || 'CN',
            partyItem: `Return (${ret.partyName}${shortItems ? ` · ${shortItems}` : ''})`,
            amount: -(Number(ret.amount) || 0),
            balanceOrStatus: 'Credit (+)',
          };
        }),
        ...filteredExpenses.map((p) => ({
          id: `pnl-exp-${p.id}`,
          date: p.date || dateRange.to || toIso(new Date()),
          type:
            p.type === 'purchase_return'
              ? 'Less: Purchase Return'
              : `${p.type === 'purchase' ? 'Purchase' : 'Expense'} (${p.category || 'OTHER'})`,
          refCode: p.billNo && p.billNo !== '-' ? p.billNo : p.category || (p.type === 'purchase' ? 'PUR' : 'EXP'),
          partyItem: `${p.partyName || 'Expense'}${p.notes ? ` — ${p.notes}` : ''}`,
          amount: p.type === 'purchase_return' ? -(Number(p.totalAmount) || 0) : Number(p.totalAmount) || 0,
          balanceOrStatus:
            p.type === 'purchase' || p.type === 'purchase_return' ? 'Purchase (-)' : 'Debit (-)',
        })),
        {
          id: 'pnl-net',
          date: dateRange.to || toIso(new Date()),
          type: 'Net Profit',
          refCode: 'NET',
          partyItem: salesTotal - expTotal >= 0 ? 'Net Profit' : 'Net Loss',
          amount: salesTotal - expTotal,
          balanceOrStatus: salesTotal - expTotal >= 0 ? 'PROFIT' : 'LOSS',
        },
      ];
    } else if (
      repId === 'party_statement' ||
      repId === 'dealer_statement' ||
      repId === 'dealer_outstanding' ||
      repId === 'dealer_transactions'
    ) {
      const firmParties = (erpState.parties || []).filter(
        (p) => !p.firmId || p.firmId === erpState.activeFirmId
      );
      const dealerNames = new Set(
        firmParties
          .filter((p) => p.type === 'dealer' || p.type === 'wholesale')
          .map((p) => p.name.trim().toLowerCase())
      );

      if (repId === 'dealer_outstanding') {
        const dealerMap = new Map<
          string,
          { name: string; type: string; billed: number; paid: number; due: number }
        >();
        for (const p of firmParties) {
          if (p.type === 'dealer' || p.type === 'wholesale') {
            dealerMap.set(p.name.trim().toLowerCase(), {
              name: p.name,
              type: p.type,
              billed: 0,
              paid: 0,
              due: Number(p.openingBalance) || 0,
            });
          }
        }
        for (const o of firmSaleOrders) {
          if (!inRange(o.orderDate)) continue;
          const key = (o.client || '').trim().toLowerCase();
          const cur = dealerMap.get(key);
          if (cur) {
            cur.billed += Number(o.grandTotal) || 0;
            cur.paid += Number(o.advancePaid) || 0;
            cur.due += Math.max(0, Number(o.balanceDue) || 0);
          }
        }
        rows = Array.from(dealerMap.values()).map((d, idx) => ({
          id: `do-${idx}-${d.name}`,
          date: dateRange.to || toIso(new Date()),
          type: d.type.toUpperCase(),
          refCode: `Billed ₹${fmtINR(d.billed)}`,
          partyItem: d.name,
          amount: d.billed,
          balanceOrStatus: `Due: ₹${fmtINR(d.due)}`,
        }));
      } else {
        const soRows: UnifiedReportRow[] = firmSaleOrders
          .filter((o) => {
            if (!inRange(o.orderDate)) return false;
            if (repId === 'party_statement') return true;
            return dealerNames.has((o.client || '').trim().toLowerCase());
          })
          .map((o) => ({
            id: `ps-so-${o.id}`,
            date: o.orderDate || o.createdAt.slice(0, 10),
            type: 'Sale Order',
            refCode: o.orderNo,
            partyItem: o.client || 'Walk-in Client',
            amount: Number(o.grandTotal) || 0,
            balanceOrStatus:
              Number(o.balanceDue) > 0 ? `Due: ₹${fmtINR(o.balanceDue)}` : 'Paid',
          }));
        if (repId === 'party_statement') {
          const purRows: UnifiedReportRow[] = firmPurchases
            .filter((p) => inRange(p.date))
            .map((p) => {
              const rawName = (p.partyName || p.category || '').trim();
              const cleanName = /^Order Base Cost\s*[—–-]/i.test(rawName)
                ? rawName.replace(/^Order Base Cost\s*[—–-]\s*/i, '').trim() || 'Walk-in Client'
                : rawName;
              return {
                id: `ps-pur-${p.id}`,
                date: p.date,
                type: p.type === 'purchase' ? 'Purchase' : 'Expense',
                refCode: p.billNo || 'EXP',
                partyItem: cleanName,
                amount: Number(p.totalAmount) || 0,
                balanceOrStatus:
                  Number(p.balanceDue) > 0 ? `Payable: ₹${fmtINR(p.balanceDue)}` : 'Paid',
              };
            });
          rows = [...soRows, ...purRows];
        } else {
          rows = soRows;
        }
      }
    } else if (repId === 'staff_ledger') {
      const staffNames = new Set(
        (erpState.users || [])
          .map((u) => u.name.trim().toLowerCase())
          .filter(Boolean)
      );
      rows = firmPurchases
        .filter((p) => {
          if (!inRange(p.date)) return false;
          const partyKey = (p.partyName || '').trim().toLowerCase();
          const catUpper = (p.category || '').trim().toUpperCase();
          return (
            staffNames.has(partyKey) ||
            catUpper === 'SALES STAFF REWARD' ||
            catUpper === 'SALARY'
          );
        })
        .map((p) => ({
          id: `sl-${p.id}`,
          date: p.date,
          type: p.category || (p.type === 'expense' ? 'Expense' : 'Purchase'),
          refCode: p.billNo || 'EXP',
          partyItem: p.partyName || p.notes || 'Staff',
          amount: Number(p.totalAmount) || 0,
          balanceOrStatus:
            Number(p.balanceDue) > 0 ? `Due: ₹${fmtINR(p.balanceDue)}` : 'Paid',
        }));
    } else if (repId === 'bank_report') {
      const firmBanks = (erpState.bankAccounts || []).filter((b) => b.firmId === erpState.activeFirmId);
      const defaultBank = firmBanks.find((b) => b.isDefault) || firmBanks[0] || null;
      const bankNameById = (id?: string) =>
        firmBanks.find((b) => b.id === id)?.name || 'Bank Account';
      const bankRows: UnifiedReportRow[] = [];

      for (const b of firmBanks) {
        if ((Number(b.openingBalance) || 0) !== 0) {
          bankRows.push({
            id: `br-open-${b.id}`,
            date: b.asOfDate || toIso(new Date()),
            type: 'Opening Balance',
            refCode: b.name,
            partyItem: `${b.bankName || b.name} (Opening)`,
            amount: Number(b.openingBalance) || 0,
            balanceOrStatus: 'Opening',
            bankId: b.id,
          });
        }
      }

      if (defaultBank) {
        for (const o of firmSaleOrders) {
          const adv = Number(o.advancePaid) || 0;
          if (adv > 0 && o.paymentType !== 'Cash' && inRange(o.orderDate)) {
            bankRows.push({
              id: `br-so-${o.id}`,
              date: o.orderDate || o.createdAt.slice(0, 10),
              type: 'Sale Advance',
              refCode: `${defaultBank.name} · ${o.orderNo}`,
              partyItem: `${o.client || 'Walk-in Client'} (${o.paymentType || 'Bank'})`,
              amount: adv,
              balanceOrStatus: 'Credit (+)',
              bankId: defaultBank.id,
            });
          }
        }
        for (const se of firmSaleEntries || []) {
          if (se.paymentMode !== 'Cash' && inRange(se.date)) {
            if (se.kind === 'payment_in') {
              bankRows.push({
                id: `br-pi-${se.id}`,
                date: se.date,
                type: 'Payment-In',
                refCode: `${defaultBank.name}${se.refNo ? ` · ${se.refNo}` : ''}`,
                partyItem: `${se.partyName} (${se.paymentMode})`,
                amount: Number(se.amount) || 0,
                balanceOrStatus: 'Credit (+)',
                bankId: defaultBank.id,
              });
            } else if (se.kind === 'payment_out') {
              bankRows.push({
                id: `br-po-${se.id}`,
                date: se.date,
                type: 'Payment-Out',
                refCode: `${defaultBank.name}${se.refNo ? ` · ${se.refNo}` : ''}`,
                partyItem: `${se.partyName} (${se.paymentMode})`,
                amount: Number(se.amount) || 0,
                balanceOrStatus: 'Debit (-)',
                bankId: defaultBank.id,
              });
            }
          }
        }
        for (const p of firmPurchases) {
          const paid = Number(p.paidAmount) || 0;
          if (paid > 0 && p.paymentMode !== 'Cash' && inRange(p.date)) {
            bankRows.push({
              id: `br-pur-${p.id}`,
              date: p.date,
              type: p.type === 'expense' ? 'Expense' : 'Purchase',
              refCode: `${defaultBank.name}${p.billNo ? ` · ${p.billNo}` : ''}`,
              partyItem: `${p.partyName || p.category} (${p.paymentMode})`,
              amount: paid,
              balanceOrStatus: 'Debit (-)',
              bankId: defaultBank.id,
            });
          }
        }
      }

      const firmTxs = (erpState.cashBankTxs || []).filter(
        (t) => t.firmId === erpState.activeFirmId && inRange(t.date)
      );
      for (const tx of firmTxs) {
        if (tx.type === 'cash_to_bank' && tx.toAccountId) {
          bankRows.push({
            id: `br-tx-${tx.id}`,
            date: tx.date,
            type: 'Cash to Bank',
            refCode: bankNameById(tx.toAccountId),
            partyItem: tx.description || 'Cash deposited to Bank',
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Credit (+)',
            bankId: tx.toAccountId,
          });
        } else if (tx.type === 'bank_to_cash' && tx.fromAccountId) {
          bankRows.push({
            id: `br-tx-${tx.id}`,
            date: tx.date,
            type: 'Bank to Cash',
            refCode: bankNameById(tx.fromAccountId),
            partyItem: tx.description || 'Cash withdrawn from Bank',
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Debit (-)',
            bankId: tx.fromAccountId,
          });
        } else if (tx.type === 'bank_to_bank') {
          if (tx.fromAccountId) {
            bankRows.push({
              id: `br-tx-out-${tx.id}`,
              date: tx.date,
              type: 'Bank to Bank (Out)',
              refCode: bankNameById(tx.fromAccountId),
              partyItem: `To: ${bankNameById(tx.toAccountId)}`,
              amount: Number(tx.amount) || 0,
              balanceOrStatus: 'Debit (-)',
              bankId: tx.fromAccountId,
            });
          }
          if (tx.toAccountId) {
            bankRows.push({
              id: `br-tx-in-${tx.id}`,
              date: tx.date,
              type: 'Bank to Bank (In)',
              refCode: bankNameById(tx.toAccountId),
              partyItem: `From: ${bankNameById(tx.fromAccountId)}`,
              amount: Number(tx.amount) || 0,
              balanceOrStatus: 'Credit (+)',
              bankId: tx.toAccountId,
            });
          }
        } else if (tx.type === 'bank_adjust_add' && tx.toAccountId) {
          bankRows.push({
            id: `br-tx-${tx.id}`,
            date: tx.date,
            type: 'Bank Adjust (+)',
            refCode: bankNameById(tx.toAccountId),
            partyItem: tx.description || 'Balance Increase',
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Credit (+)',
            bankId: tx.toAccountId,
          });
        } else if (tx.type === 'bank_adjust_reduce' && tx.fromAccountId) {
          bankRows.push({
            id: `br-tx-${tx.id}`,
            date: tx.date,
            type: 'Bank Adjust (-)',
            refCode: bankNameById(tx.fromAccountId),
            partyItem: tx.description || 'Balance Reduction',
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Debit (-)',
            bankId: tx.fromAccountId,
          });
        }
      }
      rows =
        selectedReportBankId === 'ALL'
          ? bankRows
          : bankRows.filter((r) => r.bankId === selectedReportBankId);
    } else if (repId === 'cash_report') {
      const activeSettings = getActiveFirmSettings(erpState);
      const openingCash = Number(activeSettings.accounting.cashOpeningBalance) || 0;
      const firmBanks = (erpState.bankAccounts || []).filter((b) => b.firmId === erpState.activeFirmId);
      const bankNameById = (id?: string) => firmBanks.find((b) => b.id === id)?.name || 'Bank';
      const cashRows: UnifiedReportRow[] = [];

      if (openingCash !== 0) {
        cashRows.push({
          id: 'cr-opening',
          date: toIso(new Date()),
          type: 'Opening Cash',
          refCode: 'CASH',
          partyItem: 'Opening Cash Balance',
          amount: openingCash,
          balanceOrStatus: openingCash >= 0 ? 'Cash In (+)' : 'Cash Out (-)',
        });
      }

      for (const o of firmSaleOrders) {
        const cashAmt = (Number(o.advancePaid) || 0) > 0 ? Number(o.advancePaid) : Number(o.grandTotal) || 0;
        if (cashAmt > 0 && inRange(o.orderDate)) {
          cashRows.push({
            id: `cr-so-${o.id}`,
            date: o.orderDate || o.createdAt.slice(0, 10),
            type: 'Sale Order',
            refCode: o.orderNo || 'SO',
            partyItem: o.client || 'Walk-in Client',
            amount: cashAmt,
            balanceOrStatus: 'Cash In (+)',
          });
        }
      }

      for (const se of firmSaleEntries || []) {
        if (se.paymentMode === 'Cash' && inRange(se.date)) {
          if (se.kind === 'payment_in') {
            cashRows.push({
              id: `cr-pi-${se.id}`,
              date: se.date,
              type: 'Payment-In',
              refCode: se.refNo || 'PI',
              partyItem: se.partyName,
              amount: Number(se.amount) || 0,
              balanceOrStatus: 'Cash In (+)',
            });
          } else if (se.kind === 'payment_out') {
            cashRows.push({
              id: `cr-po-${se.id}`,
              date: se.date,
              type: 'Payment-Out',
              refCode: se.refNo || 'PO',
              partyItem: se.partyName,
              amount: Number(se.amount) || 0,
              balanceOrStatus: 'Cash Out (-)',
            });
          }
        }
      }

      for (const p of firmPurchases) {
        const paidAmt =
          p.sourceOrderId || p.paymentStatus === 'Pending'
            ? Number(p.paidAmount) || 0
            : (Number(p.paidAmount) || 0) > 0
            ? Number(p.paidAmount)
            : Number(p.totalAmount) || 0;
        if (paidAmt > 0 && p.paymentMode === 'Cash' && inRange(p.date)) {
          cashRows.push({
            id: `cr-pur-${p.id}`,
            date: p.date,
            type: p.type === 'expense' ? 'Expense' : 'Purchase',
            refCode: p.billNo || 'CASH',
            partyItem: p.partyName || p.category,
            amount: paidAmt,
            balanceOrStatus: 'Cash Out (-)',
          });
        }
      }

      const firmTxs = (erpState.cashBankTxs || []).filter(
        (t) => t.firmId === erpState.activeFirmId && inRange(t.date)
      );
      for (const tx of firmTxs) {
        if (tx.type === 'add_cash') {
          cashRows.push({
            id: `cr-tx-${tx.id}`,
            date: tx.date,
            type: 'Cash Increase',
            refCode: 'CASH',
            partyItem: tx.description || 'Add Cash',
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Cash In (+)',
          });
        } else if (tx.type === 'reduce_cash') {
          cashRows.push({
            id: `cr-tx-${tx.id}`,
            date: tx.date,
            type: 'Cash Reduce',
            refCode: 'CASH',
            partyItem: tx.description || 'Reduce Cash',
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Cash Out (-)',
          });
        } else if (tx.type === 'bank_to_cash') {
          cashRows.push({
            id: `cr-tx-${tx.id}`,
            date: tx.date,
            type: 'Cash Withdraw',
            refCode: bankNameById(tx.fromAccountId),
            partyItem: tx.description || `From ${bankNameById(tx.fromAccountId)}`,
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Cash In (+)',
          });
        } else if (tx.type === 'cash_to_bank') {
          cashRows.push({
            id: `cr-tx-${tx.id}`,
            date: tx.date,
            type: 'Cash Deposit',
            refCode: bankNameById(tx.toAccountId),
            partyItem: tx.description || `To ${bankNameById(tx.toAccountId)}`,
            amount: Number(tx.amount) || 0,
            balanceOrStatus: 'Cash Out (-)',
          });
        }
      }
      rows = cashRows;
    } else {
      rows = allTransactions
        .filter((tx) => inRange(tx.date))
        .map((tx) => ({
          id: tx.id,
          date: tx.date,
          type: tx.type,
          refCode: tx.refNo,
          partyItem: tx.party,
          amount: Number(tx.amount) || 0,
          balanceOrStatus: `₹${fmtINR(tx.balance)}`,
        }));
    }

    return [...rows].sort((a, b) => {
      if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
      if (sortBy === 'amt_desc') return b.amount - a.amount;
      if (sortBy === 'amt_asc') return a.amount - b.amount;
      return b.date.localeCompare(a.date);
    });
  }, [
    activeReport,
    firmSaleOrders,
    allFirmSaleOrders,
    firmEstimations,
    firmPurchases,
    savedCustomProducts,
    erpState.stationeryItems,
    erpState.stationeryDamageReports,
    erpState.bankAccounts,
    erpState.cashBankTxs,
    erpState.activeFirmId,
    selectedReportBankId,
    allTransactions,
    dateRange,
    sortBy,
  ]);

  const activeCard =
    reportCards.find((c) => c.id === activeReport) || reportCards[0];

  const logRecentReport = (format: 'PDF' | 'Excel' | 'Preview') => {
    const entry: RecentReportEntry = {
      id: `rep_${Date.now()}`,
      reportId: activeReport,
      title: activeCard.title,
      format,
      dateLabel: dateRange.label,
      rowCount: reportRows.length,
      generatedAt: new Date().toISOString(),
    };
    const next = [entry, ...recentReports].slice(0, 10);
    setRecentReports(next);
    try {
      localStorage.setItem(RECENT_REPORTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleExcelExport = () => {
    if (!canDownloadReports) return;
    const headers: string[] = [];
    if (visibleCols.date) headers.push('Date');
    if (visibleCols.type) headers.push('Type');
    if (visibleCols.refCode) headers.push('Ref / Code');
    if (visibleCols.partyItem) headers.push('Party / Item');
    if (visibleCols.amount) headers.push('Amount');
    if (visibleCols.balanceOrStatus) headers.push('Balance / Status');

    const lines = [
      headers.join(','),
      ...reportRows.map((r) => {
        const cols: string[] = [];
        if (visibleCols.date) cols.push(`"${r.date}"`);
        if (visibleCols.type) cols.push(`"${r.type.replace(/"/g, '""')}"`);
        if (visibleCols.refCode) cols.push(`"${r.refCode.replace(/"/g, '""')}"`);
        if (visibleCols.partyItem) cols.push(`"${r.partyItem.replace(/"/g, '""')}"`);
        if (visibleCols.amount) cols.push(String(r.amount));
        if (visibleCols.balanceOrStatus) cols.push(`"${r.balanceOrStatus.replace(/"/g, '""')}"`);
        return cols.join(',');
      }),
    ];

    if (visibleCols.amount && reportRows.length > 0) {
      const amtIdx = headers.indexOf('Amount');
      const colLetter = String.fromCharCode(65 + amtIdx);
      const totalRow = headers.map((_, i) =>
        i === 0 ? '"TOTAL"' : i === amtIdx ? `=SUM(${colLetter}2:${colLetter}${reportRows.length + 1})` : '""'
      );
      lines.push(totalRow.join(','));
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCard.title.replace(/\s+/g, '_')}_${toIso(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    logRecentReport('Excel');
  };

  const formatPnlExpenseLabel = (exp: UnifiedReportRow): string => {
    if (exp.type === 'Less: Purchase Return') {
      const client = exp.partyItem
        .replace(/^Order Base (?:Return|Cost)\s*—\s*/i, '')
        .split('—')[0]
        ?.trim();
      const prCode = exp.refCode.replace(/^PR-CN-/, 'PR-');
      return `Less: Purchase Return — ${prCode}${client ? ` (${client})` : ''}`;
    }
    const rawCat = exp.type.replace(/^(?:Purchase|Expense) \((.*)\)$/, '$1');
    if (rawCat === 'STATIONARY') {
      const m = exp.partyItem.match(/Stationery Purchase:\s*([^()]+(?:\([^)]*\))?)/i);
      return m ? `Stationery — ${m[1].replace(/\s*@.*?\)/, ')').trim()}` : 'Stationery Purchase';
    }
    if (rawCat === 'LEAD / AD SPEND') {
      const party = exp.partyItem.split('—')[0]?.trim() || 'Ad Spend';
      return `Ad Spend — ${party}`;
    }
    if (rawCat === 'SALES STAFF REWARD') {
      const staff = exp.partyItem.split('—')[0]?.trim() || 'Staff';
      return `Staff Reward — ${staff}`;
    }
    if (rawCat === 'Order Base Price (Auto)') {
      const soMatch = exp.partyItem.match(/Sale Order\s+(SO-\d+)/i);
      const clientMatch = exp.partyItem.match(/Order Base Cost\s*—\s*([^—]+)/i);
      const pbPart = exp.refCode?.startsWith('PB-')
        ? exp.refCode
        : soMatch
          ? `PB-${soMatch[1]}`
          : exp.refCode;
      const clientPart = clientMatch ? ` (${clientMatch[1].trim()})` : '';
      return `Base Cost — ${pbPart}${clientPart}`;
    }
    const party = exp.partyItem.split('—')[0]?.trim() || exp.partyItem;
    return `${rawCat} — ${party}`;
  };

  const getComplaintProductDetails = (
    c: (typeof damageReportData.complaints)[number]
  ): { heading: string; rows: Array<{ name: string; qty: string }> } => {
    if (c.affectedItems && c.affectedItems.length > 0) {
      return {
        heading: c.sourceOrderNo ? `Complained Products (${c.sourceOrderNo})` : 'Complained Products',
        rows: c.affectedItems.map((ai) => ({
          name: ai.itemName,
          qty: `${ai.affectedQty} qty`,
        })),
      };
    }
    const raw = (c.notes || c.resolutionAction || 'Inspection pending.').trim();
    const colonIdx = raw.indexOf(':');
    if (colonIdx > 0 && raw.slice(0, colonIdx).toLowerCase().includes('complaint on')) {
      const heading = raw.slice(0, colonIdx).trim();
      const rest = raw.slice(colonIdx + 1).trim();
      const items = rest
        .split(/,\s*(?=[^)]*(?:\(|$))|,\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length > 0) {
        return {
          heading,
          rows: items.map((it) => {
            const m = it.match(/^(.*?)\s*×\s*(\d+(?:\.\d+)?)\s*(qty)?$/i);
            return m ? { name: m[1].trim(), qty: `${m[2]} qty` } : { name: it, qty: '—' };
          }),
        };
      }
    }
    return { heading: 'Complained Products', rows: [{ name: raw, qty: '—' }] };
  };

  const handleSingleComplaintPdf = (
    c: (typeof damageReportData.complaints)[number]
  ) => {
    if (!canDownloadReports) return;
    logRecentReport('PDF');
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    const generatedDate = new Date().toLocaleDateString('en-GB');
    const compDate = c.date.split('-').reverse().join('-');
    const html = `<!doctype html>
<html>
<head>
  <title>${c.complaintNo} — ${c.partyName} | Damage Report</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1e293b; margin: 0; font-size: 11.5px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1e3a5f; padding-bottom: 10px; margin-bottom: 16px; }
    .firm { font-size: 18px; font-weight: 800; color: #1e3a5f; }
    .sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .rtitle { font-size: 18px; font-weight: 900; color: #1e3a5f; text-align: right; }
    .det-hdr { font-size: 13px; font-weight: 800; color: #1e3a5f; margin: 0 0 8px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #cbd5e1; }
    .info-col { border-right: 1px solid #cbd5e1; }
    .info-col:last-child { border-right: 0; }
    .info-title { background: #f1f5f9; padding: 7px 10px; font-weight: 700; border-bottom: 1px solid #cbd5e1; font-size: 11px; }
    .info-body { padding: 10px; line-height: 1.7; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; margin-top: 0; }
    th { background: #1e3a5f; color: #fff; text-align: left; padding: 8px 10px; font-size: 11px; font-weight: 700; }
    td { padding: 8px 10px; border: 1px solid #cbd5e1; font-size: 11px; }
    .step { margin-top: 10px; padding: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 11px; }
    .footer { border-top: 1px solid #cbd5e1; margin-top: 24px; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:12px;">
      <img src="${resolvedLogoUrl}" alt="National Steel Doors &amp; Windows" style="height:44px;width:auto;object-fit:contain;" />
      <div>
        <div class="firm">${activeFirm.name.toUpperCase()}</div>
        <div class="sub">Product Complaint &amp; Damage Record</div>
      </div>
    </div>
    <div>
      <div class="rtitle">${c.complaintNo}</div>
      <div class="sub" style="text-align:right">Generated: ${generatedDate}</div>
    </div>
  </div>
  <div class="det-hdr">${c.complaintNo} | ${c.partyName} | ${c.sourceOrderNo || 'Direct'}</div>
  <div class="info-grid">
    <div class="info-col">
      <div class="info-title">Order &amp; Product Information</div>
      <div class="info-body">
        Customer: <strong>${c.partyName}</strong><br/>
        ${c.phone ? `Phone: <strong>${c.phone}</strong><br/>` : ''}
        ${c.place ? `Place: <strong>${c.place}</strong><br/>` : ''}
        Sales Order: <strong>${c.sourceOrderNo || '—'}</strong><br/>
        Sales Representative: <strong>${c.salesRep}</strong><br/>
        Affected Order Value: <strong>₹${fmtINR(c.affectedTotal)}</strong>
      </div>
    </div>
    <div class="info-col">
      <div class="info-title">Complaint Information</div>
      <div class="info-body">
        Complaint Date: <strong>${compDate}</strong><br/>
        Priority: <strong>${c.priority.toUpperCase()}</strong><br/>
        Current Status: <strong>${c.status.toUpperCase()} — ${c.resolutionAction || 'Pending Inspection'}</strong>
      </div>
    </div>
  </div>
  <table>
    <thead><tr><th style="width:35%">Defect Category</th><th>Reported Defect</th></tr></thead>
    <tbody>
      ${c.defects.map((d) => `<tr><td>${d.category}</td><td><strong>${d.issue}</strong></td></tr>`).join('')}
    </tbody>
  </table>
  ${(() => {
    const parsed = getComplaintProductDetails(c);
    return `<table style="margin-top:10px;">
      <thead>
        <tr>
          <th>${parsed.heading}</th>
          <th style="width:90px;text-align:right;">Qty</th>
        </tr>
      </thead>
      <tbody>
        ${parsed.rows
          .map(
            (r) => `<tr>
              <td>${r.name}</td>
              <td style="text-align:right;font-family:monospace;font-weight:700;">${r.qty}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>`;
  })()}
  ${
    c.images && c.images.length > 0
      ? `<div style="margin-top:10px;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;">
          <div style="background:#1e3a5f;color:#ffffff;padding:7px 10px;font-weight:700;font-size:11px;">
            Attached Defect Photos (${c.images.length})
          </div>
          <div style="padding:10px;display:flex;flex-wrap:wrap;gap:8px;background:#ffffff;">
            ${c.images
              .map(
                (src, idx) =>
                  `<img src="${src}" alt="Defect ${idx + 1}" style="height:110px;width:auto;max-width:170px;object-fit:cover;border:1px solid #cbd5e1;border-radius:4px;" />`
              )
              .join('')}
          </div>
        </div>`
      : ''
  }
  <div class="footer">
    <span>${activeFirm.name} | Individual Complaint Report (${c.complaintNo})</span>
    <span>Generated ${generatedDate}</span>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const handlePdfExport = () => {
    if (!canDownloadReports) return;
    logRecentReport('PDF');
    const win = window.open('', '_blank', 'width=1000,height=750');
    if (!win) {
      window.print();
      return;
    }

    const resolvedLogoUrl = (() => {
      try {
        return new URL(nationalLogoUrl, window.location.href).href;
      } catch {
        return nationalLogoUrl;
      }
    })();

    if (activeReport === 'damage_report') {
      const generatedDate = new Date().toLocaleDateString('en-GB');
      const html = `<!doctype html>
<html>
<head>
  <title>Damage Report — ${activeFirm.name}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1e293b; margin: 0; font-size: 11px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1e3a5f; padding-bottom: 10px; margin-bottom: 12px; }
    .firm { font-size: 18px; font-weight: 800; color: #1e3a5f; letter-spacing: 0.3px; }
    .sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .rtitle { font-size: 22px; font-weight: 900; color: #1e3a5f; text-align: right; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid #cbd5e1; background: #f8fafc; margin-bottom: 14px; }
    .kpi { padding: 10px 12px; border-right: 1px solid #cbd5e1; }
    .kpi:last-child { border-right: 0; }
    .kval { font-size: 14px; font-weight: 800; color: #0f172a; font-family: monospace; }
    .klbl { font-size: 10px; color: #64748b; margin-top: 2px; }
    h2 { font-size: 13px; font-weight: 800; color: #1e3a5f; margin: 14px 0 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    th { background: #1e3a5f; color: #fff; text-align: left; padding: 7px 8px; font-size: 10px; font-weight: 700; }
    td { padding: 7px 8px; border: 1px solid #cbd5e1; vertical-align: top; font-size: 10.5px; }
    .num { text-align: right; font-family: monospace; font-weight: 700; }
    .tot td { background: #f1f5f9; font-weight: 800; }
    .note { font-size: 9.5px; color: #64748b; font-style: italic; margin-bottom: 14px; }
    .det-hdr { font-size: 12px; font-weight: 800; color: #1e3a5f; margin: 14px 0 6px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #cbd5e1; margin-bottom: 0; }
    .info-col { border-right: 1px solid #cbd5e1; }
    .info-col:last-child { border-right: 0; }
    .info-title { background: #f1f5f9; padding: 6px 10px; font-weight: 700; border-bottom: 1px solid #cbd5e1; font-size: 10.5px; }
    .info-body { padding: 8px 10px; line-height: 1.6; font-size: 10.5px; }
    .footer { border-top: 1px solid #cbd5e1; margin-top: 16px; padding-top: 6px; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:12px;">
      <img src="${resolvedLogoUrl}" alt="National Steel Doors &amp; Windows" style="height:44px;width:auto;object-fit:contain;" />
      <div>
        <div class="firm">${activeFirm.name.toUpperCase()}</div>
        <div class="sub">Product Complaint &amp; Damage Tracking</div>
      </div>
    </div>
    <div>
      <div class="rtitle">DAMAGE REPORT</div>
      <div class="sub" style="text-align:right">Period: ${dateRange.label} &nbsp;|&nbsp; Generated: ${generatedDate}</div>
    </div>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="kval">${damageReportData.totalComplaints}</div><div class="klbl">Total Complaints</div></div>
    <div class="kpi"><div class="kval">${damageReportData.inProgressCount}</div><div class="klbl">Open / In Progress</div></div>
    <div class="kpi"><div class="kval">${damageReportData.resolvedCount}</div><div class="klbl">Resolved / Closed</div></div>
    <div class="kpi"><div class="kval">₹${fmtINR(damageReportData.totalAffectedValue)}</div><div class="klbl">Affected Order Value</div></div>
  </div>
  <h2>1. Complaint Register Summary</h2>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Complaint ID</th>
        <th>Sales Order</th>
        <th>Sales Rep</th>
        <th>Customer</th>
        <th>Product / Qty</th>
        <th>Reported Defects</th>
        <th style="text-align:right">Affected Order Value</th>
        <th>Priority</th>
        <th>Status / Next Step</th>
      </tr>
    </thead>
    <tbody>
      ${damageReportData.complaints
        .map(
          (c) => `<tr>
            <td>${c.date.split('-').reverse().join('-')}</td>
            <td><strong>${c.complaintNo}</strong></td>
            <td>${c.sourceOrderNo || '—'}</td>
            <td><strong>${c.salesRep}</strong></td>
            <td>${c.partyName}${c.place ? `<br/><span style="color:#64748b;font-size:9.5px">${c.place}</span>` : ''}</td>
            <td>${c.productsSummary}</td>
            <td>${c.defects.map((d) => `${d.category.replace(' Defect', '')}: ${d.issue}`).join('<br/>')}</td>
            <td class="num">₹${fmtINR(c.affectedTotal)}</td>
            <td style="font-weight:800;color:${c.priority === 'Critical' || c.priority === 'High' ? '#dc2626' : '#b45309'}">${c.priority.toUpperCase()}</td>
            <td>${c.status.toUpperCase()}<br/><span style="color:#475569">${c.resolutionAction || 'Pending Inspection'}</span></td>
          </tr>`
        )
        .join('')}
      <tr class="tot">
        <td>TOTAL</td>
        <td>${damageReportData.totalComplaints} records</td>
        <td>—</td>
        <td>—</td>
        <td>—</td>
        <td>${damageReportData.totalAffectedItems} items</td>
        <td>—</td>
        <td class="num">₹${fmtINR(damageReportData.totalAffectedValue)}</td>
        <td>—</td>
        <td>${damageReportData.inProgressCount} open / in progress</td>
      </tr>
    </tbody>
  </table>
  <div class="note">Note: The amounts shown above are affected order values from the supplied report. They are not confirmed repair costs, damage expenses, refunds, or credit-note values.</div>
  <h2>2. Individual Complaint Details</h2>
  ${damageReportData.complaints
    .map(
      (c) => `<div style="page-break-inside:avoid;margin-bottom:14px;">
        <div class="det-hdr">${c.complaintNo} | ${c.partyName} | ${c.sourceOrderNo || 'Direct'}</div>
        <div class="info-grid">
          <div class="info-col">
            <div class="info-title">Order &amp; Product Information</div>
            <div class="info-body">
              Customer: <strong>${c.partyName}</strong><br/>
              ${c.place ? `Place: <strong>${c.place}</strong><br/>` : ''}
              Sales Order: <strong>${c.sourceOrderNo || '—'}</strong><br/>
              Sales Representative: <strong>${c.salesRep}</strong><br/>
              Affected Order Value: <strong>₹${fmtINR(c.affectedTotal)}</strong>
            </div>
          </div>
          <div class="info-col">
            <div class="info-title">Complaint Information</div>
            <div class="info-body">
              Complaint Date: <strong>${c.date.split('-').reverse().join('-')}</strong><br/>
              Priority: <strong>${c.priority.toUpperCase()}</strong><br/>
              Current Status: <strong>${c.status.toUpperCase()} — ${c.resolutionAction || 'Pending Inspection'}</strong>
            </div>
          </div>
        </div>
        <table>
          <thead><tr><th>Defect Category</th><th>Reported Defect</th></tr></thead>
          <tbody>
            ${c.defects.map((d) => `<tr><td>${d.category}</td><td>${d.issue}</td></tr>`).join('')}
          </tbody>
        </table>
        ${(() => {
          const parsed = getComplaintProductDetails(c);
          return `<table style="margin-top:8px;">
            <thead>
              <tr>
                <th>${parsed.heading}</th>
                <th style="width:85px;text-align:right;">Qty</th>
              </tr>
            </thead>
            <tbody>
              ${parsed.rows
                .map(
                  (r) => `<tr>
                    <td>${r.name}</td>
                    <td style="text-align:right;font-family:monospace;font-weight:700;">${r.qty}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>`;
        })()}
        ${
          c.images && c.images.length > 0
            ? `<div style="margin-top:8px;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;">
                <div style="background:#1e3a5f;color:#ffffff;padding:6px 10px;font-weight:700;font-size:10.5px;">
                  Attached Defect Photos (${c.images.length})
                </div>
                <div style="padding:8px;display:flex;flex-wrap:wrap;gap:8px;background:#ffffff;">
                  ${c.images
                    .map(
                      (src, idx) =>
                        `<img src="${src}" alt="Defect ${idx + 1}" style="height:95px;width:auto;max-width:150px;object-fit:cover;border:1px solid #cbd5e1;border-radius:4px;" />`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>`
    )
    .join('')}
  <div class="footer">
    <span>${activeFirm.name} | Internal Damage &amp; Complaint Record</span>
    <span>Generated ${generatedDate}</span>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;
      win.document.open();
      win.document.write(html);
      win.document.close();
      return;
    }

    if (activeReport === 'pnl_report') {
      const incomeRows = reportRows.filter((r) => r.balanceOrStatus === 'Credit (+)');
      const purchaseRows = reportRows.filter((r) => r.balanceOrStatus === 'Purchase (-)');
      const expenseRows = reportRows.filter((r) => r.balanceOrStatus === 'Debit (-)');
      const totalIncome = incomeRows.reduce((s, r) => s + r.amount, 0);
      const totalPurchases = purchaseRows.reduce((s, r) => s + r.amount, 0);
      const grossProfit = totalIncome - totalPurchases;
      const grossMarginPct = totalIncome > 0 ? (grossProfit / totalIncome) * 100 : 0;
      const totalExpenses = expenseRows.reduce((s, r) => s + r.amount, 0);
      const netProfit = grossProfit - totalExpenses;
      const netMarginPct = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;
      const isLoss = netProfit < 0;

      win.document.write(`<!doctype html>
<html>
<head>
  <title>P&L Statement - ${dateRange.label}</title>
  <style>
    @page { size: A4 ${pageLayout}; margin: 14mm; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; }
    .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1e2235; padding-bottom: 10px; margin-bottom: 16px; }
    .hdr-brand { display: flex; align-items: center; gap: 12px; }
    .hdr-logo { height: 52px; width: auto; object-fit: contain; }
    .hdr h1 { margin: 0; font-size: 20px; color: #1e2235; }
    .meta { font-size: 11px; color: #475569; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #cbd5e1; }
    th { background: #1e2235; color: #ffffff; text-align: left; padding: 9px 12px; font-weight: 800; }
    th.num { text-align: right; }
    td { padding: 7px 12px; border-bottom: 1px solid #e2e8f0; }
    .num { text-align: right; font-family: monospace; font-weight: 700; }
    .sec-inc { background: #ecfdf5; color: #065f46; font-weight: 800; font-size: 13px; }
    .tot-inc { background: #d1fae5; color: #064e3b; font-weight: 800; font-size: 13px; }
    .sec-pur { background: #fffbeb; color: #92400e; font-weight: 800; font-size: 13px; }
    .tot-pur { background: #fef3c7; color: #78350f; font-weight: 800; font-size: 13px; }
    .sec-exp { background: #fff1f2; color: #9f1239; font-weight: 800; font-size: 13px; }
    .tot-exp { background: #ffe4e6; color: #881337; font-weight: 800; font-size: 13px; }
    .gross { background: #dbeafe; color: #1e3a8a; font-weight: 800; font-size: 13px; }
    .net-profit { background: #e0e7ff; color: #312e81; font-weight: 900; font-size: 14px; }
    .net-loss { background: #ffe4e6; color: #881337; font-weight: 900; font-size: 14px; }
    .dt { color: #64748b; font-size: 10px; font-family: monospace; margin-left: 6px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div class="hdr-brand">
      ${includeBranding ? `<img src="${resolvedLogoUrl}" alt="National Steel Doors & Windows" class="hdr-logo" />` : ''}
      <div>
        ${includeBranding ? `<div class="meta"><strong>${activeFirm.name}</strong>${activeFirm.gstin ? ` · GSTIN: ${activeFirm.gstin}` : ''}</div>` : ''}
        <h1>P&amp;L Statement</h1>
        <div class="meta">Period: ${dateRange.label} · Generated ${new Date().toLocaleString()}</div>
      </div>
    </div>
    <div class="meta" style="text-align:right"><strong>${dateRange.label}</strong></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Particulars</th>
        <th class="num">Amount (₹)</th>
      </tr>
    </thead>
    <tbody>
      <tr class="sec-inc"><td colspan="2">Income</td></tr>
      ${
        incomeRows.length === 0
          ? '<tr><td style="color:#64748b;font-style:italic">No income recorded</td><td class="num">₹0.00</td></tr>'
          : incomeRows
              .map(
                (inc) =>
                  `<tr><td><strong>${inc.refCode}</strong> · ${inc.partyItem}<span class="dt">(${inc.date})</span></td><td class="num">₹${fmtINR(inc.amount)}</td></tr>`
              )
              .join('')
      }
      <tr class="tot-inc"><td>Total Income (A)</td><td class="num">₹${fmtINR(totalIncome)}</td></tr>
      <tr class="sec-pur"><td colspan="2">Purchases</td></tr>
      ${
        purchaseRows.length === 0
          ? '<tr><td style="color:#64748b;font-style:italic">No purchases recorded</td><td class="num">₹0.00</td></tr>'
          : purchaseRows
              .map(
                (pur) =>
                  `<tr><td><strong>${formatPnlExpenseLabel(pur)}</strong><span class="dt">(${pur.date})</span></td><td class="num">₹${fmtINR(pur.amount)}</td></tr>`
              )
              .join('')
      }
      <tr class="tot-pur"><td>Total Purchases (B)</td><td class="num">₹${fmtINR(totalPurchases)}</td></tr>
      <tr class="gross"><td>Gross Profit (A − B)</td><td class="num">₹${fmtINR(grossProfit)}</td></tr>
      <tr><td>Gross Profit Margin</td><td class="num">${grossMarginPct.toFixed(1)}%</td></tr>
      <tr class="sec-exp"><td colspan="2">Expenses</td></tr>
      ${
        expenseRows.length === 0
          ? '<tr><td style="color:#64748b;font-style:italic">No expenses recorded</td><td class="num">₹0.00</td></tr>'
          : expenseRows
              .map(
                (exp) =>
                  `<tr><td><strong>${formatPnlExpenseLabel(exp)}</strong><span class="dt">(${exp.date})</span></td><td class="num">₹${fmtINR(exp.amount)}</td></tr>`
              )
              .join('')
      }
      <tr class="tot-exp"><td>Total Expenses (C)</td><td class="num">₹${fmtINR(totalExpenses)}</td></tr>
      <tr class="${isLoss ? 'net-loss' : 'net-profit'}"><td>${isLoss ? 'Net Loss' : 'Net Profit'} (A − B − C)</td><td class="num">₹${fmtINR(netProfit)}</td></tr>
      <tr class="${isLoss ? 'sec-exp' : ''}"><td>${isLoss ? 'Net Loss Margin' : 'Net Profit Margin'}</td><td class="num">${netMarginPct.toFixed(1)}%</td></tr>
    </tbody>
  </table>
</body>
</html>`);
      win.document.close();
      win.focus();
      window.setTimeout(() => win.print(), 250);
      return;
    }

    const q = reportSearch.trim().toLowerCase();
    const pdfRows = q
      ? reportRows.filter((r) =>
          `${r.date} ${r.type} ${r.refCode} ${r.partyItem} ${r.balanceOrStatus}`
            .toLowerCase()
            .includes(q)
        )
      : reportRows;
    const totalAmount = pdfRows.reduce((s, r) => s + r.amount, 0);
    const totalBalDue = pdfRows.reduce((s, r) => s + (Number(r.numericBalance) || 0), 0);
    const hasNumericBal = pdfRows.some((r) => r.numericBalance !== undefined);
    const avgAmount = pdfRows.length > 0 ? totalAmount / pdfRows.length : 0;
    const generatedDate = new Date().toLocaleDateString('en-GB');
    win.document.write(`<!doctype html>
<html>
<head>
  <title>${activeCard.title} — ${activeFirm.name}</title>
  <style>
    @page { size: A4 ${pageLayout}; margin: 12mm; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1e293b; margin: 0; font-size: 11px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1e3a5f; padding-bottom: 10px; margin-bottom: 12px; }
    .firm { font-size: 17px; font-weight: 800; color: #1e3a5f; letter-spacing: 0.3px; }
    .sub { font-size: 10.5px; color: #64748b; margin-top: 2px; }
    .rtitle { font-size: 20px; font-weight: 900; color: #1e3a5f; text-align: right; text-transform: uppercase; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid #cbd5e1; background: #f8fafc; margin-bottom: 14px; }
    .kpi { padding: 9px 12px; border-right: 1px solid #cbd5e1; }
    .kpi:last-child { border-right: 0; }
    .kval { font-size: 13.5px; font-weight: 800; color: #0f172a; font-family: monospace; }
    .klbl { font-size: 10px; color: #64748b; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th { background: #1e3a5f; color: #ffffff; text-align: left; padding: 7px 8px; font-weight: 700; font-size: 10px; }
    th.num { text-align: right; }
    td { padding: 6.5px 8px; border: 1px solid #cbd5e1; }
    .num { text-align: right; font-family: monospace; font-weight: 700; }
    .tot td { font-weight: 800; background: #f1f5f9; }
    .footer { border-top: 1px solid #cbd5e1; margin-top: 14px; padding-top: 6px; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:12px;">
      ${includeBranding ? `<img src="${resolvedLogoUrl}" alt="Logo" style="height:44px;width:auto;object-fit:contain;" />` : ''}
      <div>
        ${includeBranding ? `<div class="firm">${activeFirm.name.toUpperCase()}</div>` : ''}
        <div class="sub">${activeCard.subtitle}</div>
      </div>
    </div>
    <div>
      <div class="rtitle">${activeCard.title}</div>
      <div class="sub" style="text-align:right">Period: ${dateRange.label} &nbsp;|&nbsp; Generated: ${generatedDate}</div>
    </div>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="kval">${pdfRows.length}</div><div class="klbl">Total Records</div></div>
    <div class="kpi"><div class="kval">₹${fmtINR(totalAmount)}</div><div class="klbl">Total Amount</div></div>
    <div class="kpi"><div class="kval">${hasNumericBal ? `₹${fmtINR(totalBalDue)}` : `₹${fmtINR(avgAmount)}`}</div><div class="klbl">${hasNumericBal ? 'Balance / Due' : 'Average / Record'}</div></div>
    <div class="kpi"><div class="kval">${dateRange.label}</div><div class="klbl">Report Period</div></div>
  </div>
  <table>
    <thead>
      <tr>
        ${visibleCols.date ? '<th>Date</th>' : ''}
        ${visibleCols.type ? '<th>Type</th>' : ''}
        ${visibleCols.refCode ? '<th>Ref / Code</th>' : ''}
        ${visibleCols.partyItem ? '<th>Party / Item</th>' : ''}
        ${visibleCols.amount ? '<th class="num">Amount (₹)</th>' : ''}
        ${visibleCols.balanceOrStatus ? '<th class="num">Balance / Status</th>' : ''}
      </tr>
    </thead>
    <tbody>
      ${pdfRows
        .map(
          (r) => `<tr>
            ${visibleCols.date ? `<td>${r.date}</td>` : ''}
            ${visibleCols.type ? `<td>${r.type}</td>` : ''}
            ${visibleCols.refCode ? `<td><strong>${r.refCode}</strong></td>` : ''}
            ${visibleCols.partyItem ? `<td>${r.partyItem}</td>` : ''}
            ${visibleCols.amount ? `<td class="num">₹${fmtINR(r.amount)}</td>` : ''}
            ${visibleCols.balanceOrStatus ? `<td class="num">${r.balanceOrStatus}</td>` : ''}
          </tr>`
        )
        .join('')}
      ${
        visibleCols.amount
          ? `<tr class="tot">
              <td colspan="${[visibleCols.date, visibleCols.type, visibleCols.refCode, visibleCols.partyItem].filter(Boolean).length || 1}">TOTAL (${pdfRows.length} records)</td>
              <td class="num">₹${fmtINR(totalAmount)}</td>
              ${visibleCols.balanceOrStatus ? `<td class="num">${hasNumericBal ? `₹${fmtINR(totalBalDue)}` : '—'}</td>` : ''}
            </tr>`
          : ''
      }
    </tbody>
  </table>
  <div class="footer">
    <span>${activeFirm.name} | ${activeCard.title}</span>
    <span>Generated ${generatedDate}</span>
  </div>
</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  return (
    <div className="space-y-6">
      {/* Two-Section Switcher: 1. Report Dashboard | 2. Report Center */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReportSection('dashboard')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              reportSection === 'dashboard'
                ? 'bg-[#1e2235] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>1. Report Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setReportSection('center')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              reportSection === 'center'
                ? 'bg-[#1e2235] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>2. Report Center</span>
          </button>
        </div>
        <div className="flex items-center gap-2 pr-2">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
            {dateRange.label}
          </span>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Live Data
          </span>
        </div>
      </div>

      {/* SECTION 2: REPORT CENTER (Vyapar-style Two-Pane Layout: Left Report List + Right Toolbar & Live Preview) */}
      {reportSection === 'center' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Sidebar: Grouped Reports List */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden lg:sticky lg:top-4">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1e3a5f] uppercase tracking-wide">
                Reports Menu
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                {visibleCards.length} Reports
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[75vh] overflow-y-auto">
              {(
                [
                  { group: 'sales', heading: 'Transaction & Sales' },
                  { group: 'purchases', heading: 'Purchase & Expense' },
                  { group: 'stock', heading: 'Item / Stock & Damage' },
                  { group: 'finance', heading: 'Finance & Ledger' },
                  { group: 'parties', heading: 'Parties & Dealers' },
                ] as const
              ).map(({ group, heading }) => {
                const items = visibleCards.filter((c) => c.group === group);
                if (items.length === 0) return null;
                return (
                  <div key={group} className="py-1.5">
                    <div className="px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      {heading}
                    </div>
                    {items.map((card) => {
                      const isActive = activeReport === card.id;
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => {
                            onChangeActiveReport(card.id);
                            setShowPreview(true);
                          }}
                          className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-slate-200/75 text-[#1e3a5f] font-extrabold border-l-4 border-[#1e3a5f]'
                              : 'text-slate-700 hover:bg-slate-50 font-medium border-l-4 border-transparent'
                          }`}
                        >
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-[#1e3a5f]' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{card.title}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Pane: Compact Toolbar + Live Report Preview */}
          <div className="lg:col-span-9 space-y-4 min-w-0">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={datePreset}
                  onChange={(e) => setDatePreset(e.target.value as ReportDatePreset)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-extrabold text-slate-800 cursor-pointer"
                >
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="year">This Year</option>
                  <option value="all">All Time</option>
                  <option value="custom">Custom Range</option>
                </select>
                <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
                  <span className="text-[11px] font-bold text-slate-500">Between</span>
                  <input
                    type="date"
                    value={datePreset === 'custom' ? fromDate : dateRange.from || ''}
                    onChange={(e) => {
                      setDatePreset('custom');
                      setFromDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                  />
                  <span className="text-[11px] font-bold text-slate-500">To</span>
                  <input
                    type="date"
                    value={datePreset === 'custom' ? toDate : dateRange.to || ''}
                    onChange={(e) => {
                      setDatePreset('custom');
                      setToDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                  />
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700">
                  {activeFirm.name}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {canDownloadReports && (
                  <>
                    <button
                      type="button"
                      onClick={handleExcelExport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                      title="Export Excel / CSV"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePdfExport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                      title="Export / Print PDF"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Print / PDF</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowSettingsDrawer(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  title="Report Column & PDF Settings"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Live Report Preview (always visible on the right pane) */}
            {showPreview && (
        <div
          ref={previewRef}
          className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden scroll-mt-4"
        >
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {activeCard.title} — Live Preview
              </h3>
              <p className="text-xs text-slate-500">
                Period: {dateRange.label} · {reportRows.length} entries
              </p>
            </div>
            <div className="text-xs font-extrabold text-slate-700 font-mono">
              {activeReport === 'pnl_report'
                ? `Net: ₹${fmtINR(reportRows.find((r) => r.refCode === 'NET')?.amount ?? 0)}`
                : `Total: ₹${fmtINR(reportRows.reduce((s, r) => s + r.amount, 0))}`}
            </div>
          </div>
          {activeReport === 'damage_report' ? (
            <div className="p-5 bg-slate-50/40">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs p-5 space-y-5">
                {/* Report Header */}
                <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1e3a5f] pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={nationalLogoUrl}
                      alt="National Steel Doors & Windows"
                      className="h-11 w-auto object-contain"
                    />
                    <div>
                      <div className="text-base font-black text-[#1e3a5f] tracking-wide uppercase">
                        {activeFirm.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Product Complaint &amp; Damage Tracking
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-lg font-black text-[#1e3a5f] tracking-wide">
                        DAMAGE REPORT
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Period: {dateRange.label} &nbsp;|&nbsp; Generated:{' '}
                        {new Date().toLocaleDateString('en-GB')}
                      </div>
                    </div>
                    {canDownloadReports && (
                      <button
                        type="button"
                        onClick={handlePdfExport}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" /> PDF
                      </button>
                    )}
                  </div>
                </div>

                {/* Search Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={damageSearch}
                      onChange={(e) => setDamageSearch(e.target.value)}
                      placeholder="Search Complaint ID, Sales Order, Sales Rep, Customer, Product, or Defect..."
                      className="w-full pl-8 pr-8 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1e3a5f]"
                    />
                    {damageSearch && (
                      <button
                        type="button"
                        onClick={() => setDamageSearch('')}
                        title="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 4-Box Summary KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/70">
                  <div className="p-3 border-b lg:border-b-0 border-r border-slate-200">
                    <div className="text-sm font-black font-mono text-slate-900">
                      {damageReportData.totalComplaints}
                    </div>
                    <div className="text-[11px] text-slate-500">Total Complaints</div>
                  </div>
                  <div className="p-3 border-b lg:border-b-0 lg:border-r border-slate-200">
                    <div className="text-sm font-black font-mono text-slate-900">
                      {damageReportData.inProgressCount}
                    </div>
                    <div className="text-[11px] text-slate-500">Open / In Progress</div>
                  </div>
                  <div className="p-3 border-r border-slate-200">
                    <div className="text-sm font-black font-mono text-slate-900">
                      {damageReportData.resolvedCount}
                    </div>
                    <div className="text-[11px] text-slate-500">Resolved / Closed</div>
                  </div>
                  <div className="p-3">
                    <div className="text-sm font-black font-mono text-slate-900">
                      ₹{fmtINR(damageReportData.totalAffectedValue)}
                    </div>
                    <div className="text-[11px] text-slate-500">Affected Order Value</div>
                  </div>
                </div>

                {/* 1. Complaint Register Summary */}
                <div className="space-y-2">
                  <h4 className="text-sm font-extrabold text-[#1e3a5f] m-0">
                    1. Complaint Register Summary
                  </h4>
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#1e3a5f] text-white text-[11px]">
                          <th className="px-3 py-2 text-left font-bold">Date</th>
                          <th className="px-3 py-2 text-left font-bold">Complaint ID</th>
                          <th className="px-3 py-2 text-left font-bold">Sales Order</th>
                          <th className="px-3 py-2 text-left font-bold">Sales Rep</th>
                          <th className="px-3 py-2 text-left font-bold">Customer</th>
                          <th className="px-3 py-2 text-left font-bold">Product / Qty</th>
                          <th className="px-3 py-2 text-left font-bold">Reported Defects</th>
                          <th className="px-3 py-2 text-right font-bold">Affected Order Value</th>
                          <th className="px-3 py-2 text-left font-bold">Priority</th>
                          <th className="px-3 py-2 text-left font-bold">Status / Next Step</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {damageReportData.complaints.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                              No complaints recorded in this date range.
                            </td>
                          </tr>
                        ) : (
                          damageReportData.complaints.map((c) => (
                            <tr key={c.id} className="hover:bg-slate-50/70 align-top">
                              <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">
                                {c.date.split('-').reverse().join('-')}
                              </td>
                              <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                                {c.complaintNo}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-700 whitespace-nowrap">
                                {c.sourceOrderNo || '—'}
                              </td>
                              <td className="px-3 py-2 font-bold text-blue-700 whitespace-nowrap">
                                {c.salesRep}
                              </td>
                              <td className="px-3 py-2 font-semibold text-slate-800">
                                <div>{c.partyName}</div>
                                {c.place && (
                                  <div className="text-[10px] text-slate-500 font-normal">
                                    {c.place}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-700">{c.productsSummary}</td>
                              <td className="px-3 py-2 text-slate-700">
                                {c.defects.map((d, di) => (
                                  <div key={di}>
                                    {d.category.replace(' Defect', '')}: {d.issue}
                                  </div>
                                ))}
                              </td>
                              <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
                                ₹{fmtINR(c.affectedTotal)}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`font-extrabold text-[11px] ${
                                    c.priority === 'Critical' || c.priority === 'High'
                                      ? 'text-rose-600'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {c.priority.toUpperCase()}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[11px]">
                                <div className="font-bold text-slate-800">{c.status.toUpperCase()}</div>
                                <div className="text-slate-500">
                                  {c.resolutionAction || 'Pending Inspection'}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      {damageReportData.complaints.length > 0 && (
                        <tfoot>
                          <tr className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-300">
                            <td className="px-3 py-2">TOTAL</td>
                            <td className="px-3 py-2">{damageReportData.totalComplaints} records</td>
                            <td className="px-3 py-2">—</td>
                            <td className="px-3 py-2">—</td>
                            <td className="px-3 py-2">—</td>
                            <td className="px-3 py-2">{damageReportData.totalAffectedItems} items</td>
                            <td className="px-3 py-2">—</td>
                            <td className="px-3 py-2 text-right font-mono">
                              ₹{fmtINR(damageReportData.totalAffectedValue)}
                            </td>
                            <td className="px-3 py-2">—</td>
                            <td className="px-3 py-2">
                              {damageReportData.inProgressCount} open / in progress
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                  <p className="text-[10.5px] italic text-slate-500 m-0">
                    Note: The amounts shown above are affected order values from the supplied report. They are not confirmed repair costs, damage expenses, refunds, or credit-note values.
                  </p>
                </div>

                {/* 2. Individual Complaint Details (Show More / Show Less toggle) */}
                {damageReportData.complaints.length > 0 && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-[#1e3a5f] m-0">
                        2. Individual Complaint Details ({damageReportData.complaints.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowComplaintDetails((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#1e3a5f] cursor-pointer shadow-2xs"
                      >
                        {showComplaintDetails ? 'Show Less ▲' : 'Show More ▼'}
                      </button>
                    </div>
                    {showComplaintDetails && (
                      <div className="space-y-4">
                        {damageReportData.complaints.map((c) => (
                      <div key={c.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-extrabold text-[#1e3a5f]">
                            {c.complaintNo} | {c.partyName} | {c.sourceOrderNo || 'Direct'}
                          </div>
                          {canDownloadReports && (
                            <button
                              type="button"
                              onClick={() => handleSingleComplaintPdf(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                              title={`Export ${c.complaintNo} PDF`}
                            >
                              <FileText className="h-3 w-3" /> PDF
                            </button>
                          )}
                        </div>
                        <div className="border border-slate-300 rounded-lg overflow-hidden">
                          <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-300">
                            <div className="border-b md:border-b-0 md:border-r border-slate-300">
                              <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-800 border-b border-slate-300">
                                Order &amp; Product Information
                              </div>
                              <div className="p-3 text-[11px] space-y-0.5 text-slate-700">
                                <div>
                                  Customer: <strong className="text-slate-900">{c.partyName}</strong>
                                </div>
                                {c.place && (
                                  <div>
                                    Place: <strong className="text-slate-900">{c.place}</strong>
                                  </div>
                                )}
                                <div>
                                  Sales Order:{' '}
                                  <strong className="text-slate-900">{c.sourceOrderNo || '—'}</strong>
                                </div>
                                <div>
                                  Sales Representative:{' '}
                                  <strong className="text-blue-700">{c.salesRep}</strong>
                                </div>
                                <div>
                                  Affected Order Value:{' '}
                                  <strong className="text-slate-900 font-mono">
                                    ₹{fmtINR(c.affectedTotal)}
                                  </strong>
                                </div>
                              </div>
                            </div>
                            <div>
                              <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-800 border-b border-slate-300">
                                Complaint Information
                              </div>
                              <div className="p-3 text-[11px] space-y-0.5 text-slate-700">
                                <div>
                                  Complaint Date:{' '}
                                  <strong className="text-slate-900 font-mono">
                                    {c.date.split('-').reverse().join('-')}
                                  </strong>
                                </div>
                                <div>
                                  Priority:{' '}
                                  <strong className="text-slate-900">{c.priority.toUpperCase()}</strong>
                                </div>
                                <div>
                                  Current Status:{' '}
                                  <strong className="text-slate-900">
                                    {c.status.toUpperCase()} — {c.resolutionAction || 'Pending Inspection'}
                                  </strong>
                                </div>
                              </div>
                            </div>
                          </div>
                          <table className="w-full text-[11px] border-collapse">
                            <thead>
                              <tr className="bg-[#1e3a5f] text-white">
                                <th className="px-3 py-1.5 text-left font-bold w-1/3">Defect Category</th>
                                <th className="px-3 py-1.5 text-left font-bold">Reported Defect</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {c.defects.map((d, di) => (
                                <tr key={di}>
                                  <td className="px-3 py-1.5 text-slate-800">{d.category}</td>
                                  <td className="px-3 py-1.5 font-semibold text-slate-900">{d.issue}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {(() => {
                          const parsed = getComplaintProductDetails(c);
                          return (
                            <div className="border border-slate-300 rounded-lg overflow-hidden">
                              <table className="w-full text-[11px] border-collapse">
                                <thead>
                                  <tr className="bg-[#1e3a5f] text-white">
                                    <th className="px-3 py-1.5 text-left font-bold">
                                      {parsed.heading}
                                    </th>
                                    <th className="px-3 py-1.5 text-right font-bold w-24">Qty</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 bg-white">
                                  {parsed.rows.map((r, idx) => (
                                    <tr key={idx}>
                                      <td className="px-3 py-1.5 text-slate-800">{r.name}</td>
                                      <td className="px-3 py-1.5 text-right font-mono font-bold text-slate-900">
                                        {r.qty}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        })()}
                        {c.images && c.images.length > 0 && (
                          <div className="border border-slate-300 rounded-lg overflow-hidden">
                            <div className="bg-[#1e3a5f] text-white px-3 py-1.5 text-[11px] font-bold">
                              Attached Defect Photos ({c.images.length})
                            </div>
                            <div className="p-2.5 bg-white flex flex-wrap gap-2">
                              {c.images.map((src, idx) => (
                                <a
                                  key={idx}
                                  href={src}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block border border-slate-200 rounded overflow-hidden hover:opacity-90"
                                >
                                  <img
                                    src={src}
                                    alt={`Defect ${idx + 1}`}
                                    className="h-24 w-auto max-w-[140px] object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : activeReport === 'pnl_report' ? (
            (() => {
              const incomeRows = reportRows.filter((r) => r.balanceOrStatus === 'Credit (+)');
              const purchaseRows = reportRows.filter((r) => r.balanceOrStatus === 'Purchase (-)');
              const expenseRows = reportRows.filter((r) => r.balanceOrStatus === 'Debit (-)');
              const totalIncome = incomeRows.reduce((s, r) => s + r.amount, 0);
              const totalPurchases = purchaseRows.reduce((s, r) => s + r.amount, 0);
              const grossProfit = totalIncome - totalPurchases;
              const grossMarginPct = totalIncome > 0 ? (grossProfit / totalIncome) * 100 : 0;
              const totalExpenses = expenseRows.reduce((s, r) => s + r.amount, 0);
              const netProfit = grossProfit - totalExpenses;
              const netMarginPct = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;
              const isLoss = netProfit < 0;
              const partyTypeByName = new Map<string, string>();
              for (const p of erpState.parties || []) {
                if (!p.firmId || p.firmId === erpState.activeFirmId) {
                  partyTypeByName.set((p.name || '').trim().toLowerCase(), p.type);
                }
              }
              const renderPartyTypeBadge = (rawName: string) => {
                const clean = (rawName || '')
                  .replace(/^Order Base Cost\s*[—–-]\s*/i, '')
                  .trim()
                  .toLowerCase();
                const pType = partyTypeByName.get(clean);
                if (
                  !pType &&
                  (erpState.users || []).some((u) => u.name.trim().toLowerCase() === clean)
                ) {
                  return (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[9px] font-extrabold uppercase">
                      Staff
                    </span>
                  );
                }
                if (pType === 'dealer') {
                  return (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-extrabold uppercase">
                      Dealer
                    </span>
                  );
                }
                if (pType === 'wholesale') {
                  return (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-extrabold uppercase">
                      Wholesaler
                    </span>
                  );
                }
                return null;
              };

              return (
                <div className="p-5">
                  <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-5 py-3.5 flex items-center justify-between border-b border-slate-200 bg-slate-50/70">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={nationalLogoUrl}
                          alt="National Steel Doors & Windows"
                          className="h-9 w-auto object-contain"
                        />
                        <span className="text-base font-extrabold text-[#182235]">P&amp;L Statement</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-slate-600">{dateRange.label}</span>
                        {canDownloadReports && (
                          <button
                            type="button"
                            onClick={handlePdfExport}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            <FileText className="h-3 w-3" /> PDF
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#1e2235] text-white">
                            <th className="px-4 py-2.5 text-left font-extrabold">Particulars</th>
                            <th className="px-4 py-2.5 text-right font-extrabold">Amount (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {/* Income Section */}
                          <tr className="bg-emerald-50 text-emerald-900">
                            <td colSpan={2} className="px-4 py-2 font-extrabold text-sm">
                              Income
                            </td>
                          </tr>
                          {incomeRows.length === 0 ? (
                            <tr>
                              <td className="px-4 py-2.5 text-slate-400 italic">No income recorded</td>
                              <td className="px-4 py-2.5 text-right font-mono text-slate-500">₹0.00</td>
                            </tr>
                          ) : (
                            incomeRows.map((inc) => (
                              <tr key={inc.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-2 text-slate-800">
                                  <span className="font-semibold">{inc.refCode}</span> · {inc.partyItem}
                                  {renderPartyTypeBadge(inc.partyItem)}
                                  <span className="text-[10px] text-slate-400 ml-2 font-mono">({inc.date})</span>
                                </td>
                                <td className="px-4 py-2 text-right font-mono font-bold text-slate-900">
                                  ₹{fmtINR(inc.amount)}
                                </td>
                              </tr>
                            ))
                          )}
                          <tr className="bg-emerald-100/80 text-emerald-950 border-t border-emerald-200">
                            <td className="px-4 py-2.5 font-extrabold text-sm">Total Income (A)</td>
                            <td className="px-4 py-2.5 text-right font-mono font-black text-sm">
                              ₹{fmtINR(totalIncome)}
                            </td>
                          </tr>

                          {/* Purchases Section */}
                          <tr className="bg-amber-50 text-amber-900">
                            <td colSpan={2} className="px-4 py-2 font-extrabold text-sm">
                              Purchases
                            </td>
                          </tr>
                          {purchaseRows.length === 0 ? (
                            <tr>
                              <td className="px-4 py-2.5 text-slate-400 italic">No purchases recorded</td>
                              <td className="px-4 py-2.5 text-right font-mono text-slate-500">₹0.00</td>
                            </tr>
                          ) : (
                            purchaseRows.map((pur) => (
                              <tr key={pur.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-2 text-slate-800">
                                  <span className="font-semibold">{formatPnlExpenseLabel(pur)}</span>
                                  {renderPartyTypeBadge(pur.partyItem)}
                                  <span className="text-[10px] text-slate-400 ml-2 font-mono">
                                    ({pur.date})
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-right font-mono font-bold text-slate-900">
                                  ₹{fmtINR(pur.amount)}
                                </td>
                              </tr>
                            ))
                          )}
                          <tr className="bg-amber-100/80 text-amber-950 border-t border-amber-200">
                            <td className="px-4 py-2.5 font-extrabold text-sm">Total Purchases (B)</td>
                            <td className="px-4 py-2.5 text-right font-mono font-black text-sm">
                              ₹{fmtINR(totalPurchases)}
                            </td>
                          </tr>

                          {/* Gross Profit (A - B) */}
                          <tr className="bg-blue-100/80 text-blue-950 border-t border-blue-200">
                            <td className="px-4 py-2.5 font-extrabold text-sm">Gross Profit (A − B)</td>
                            <td className="px-4 py-2.5 text-right font-mono font-black text-sm">
                              ₹{fmtINR(grossProfit)}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 text-slate-700 font-semibold">Gross Profit Margin</td>
                            <td className="px-4 py-2 text-right font-mono font-bold text-slate-900">
                              {grossMarginPct.toFixed(1)}%
                            </td>
                          </tr>

                          {/* Expenses Section */}
                          <tr className="bg-rose-50 text-rose-900">
                            <td colSpan={2} className="px-4 py-2 font-extrabold text-sm">
                              Expenses
                            </td>
                          </tr>
                          {expenseRows.length === 0 ? (
                            <tr>
                              <td className="px-4 py-2.5 text-slate-400 italic">No expenses recorded</td>
                              <td className="px-4 py-2.5 text-right font-mono text-slate-500">₹0.00</td>
                            </tr>
                          ) : (
                            expenseRows.map((exp) => (
                              <tr key={exp.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-2 text-slate-800">
                                  <span className="font-semibold">{formatPnlExpenseLabel(exp)}</span>
                                  <span className="text-[10px] text-slate-400 ml-2 font-mono">
                                    ({exp.date})
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-right font-mono font-bold text-slate-900">
                                  ₹{fmtINR(exp.amount)}
                                </td>
                              </tr>
                            ))
                          )}
                          <tr className="bg-rose-100/80 text-rose-950 border-t border-rose-200">
                            <td className="px-4 py-2.5 font-extrabold text-sm">Total Expenses (C)</td>
                            <td className="px-4 py-2.5 text-right font-mono font-black text-sm">
                              ₹{fmtINR(totalExpenses)}
                            </td>
                          </tr>

                          {/* Net Profit / Net Loss */}
                          <tr
                            className={`border-t-2 ${
                              isLoss
                                ? 'bg-rose-100 text-rose-900 border-rose-300'
                                : 'bg-indigo-100 text-indigo-950 border-indigo-300'
                            }`}
                          >
                            <td className="px-4 py-3 font-black text-sm">
                              {isLoss ? 'Net Loss' : 'Net Profit'} (A − B − C)
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-black text-base">
                              ₹{fmtINR(netProfit)}
                            </td>
                          </tr>
                          <tr className={isLoss ? 'bg-rose-50/70 text-rose-800' : 'bg-indigo-50/70 text-indigo-900'}>
                            <td className="px-4 py-2 font-bold">
                              {isLoss ? 'Net Loss Margin' : 'Net Profit Margin'}
                            </td>
                            <td className="px-4 py-2 text-right font-mono font-extrabold">
                              {netMarginPct.toFixed(1)}%
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            (() => {
              const q = reportSearch.trim().toLowerCase();
              const filteredRows = q
                ? reportRows.filter((r) =>
                    `${r.date} ${r.type} ${r.refCode} ${r.partyItem} ${r.balanceOrStatus}`
                      .toLowerCase()
                      .includes(q)
                  )
                : reportRows;
              const totalAmt = filteredRows.reduce((s, r) => s + r.amount, 0);
              const totalBalDue = filteredRows.reduce((s, r) => s + (Number(r.numericBalance) || 0), 0);
              const hasNumericBal = filteredRows.some((r) => r.numericBalance !== undefined);
              const avgAmt = filteredRows.length > 0 ? totalAmt / filteredRows.length : 0;

              return (
                <div className="p-5 bg-slate-50/40">
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs p-5 space-y-5">
                    {/* Report Header */}
                    <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1e3a5f] pb-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={nationalLogoUrl}
                          alt="National Steel Doors & Windows"
                          className="h-11 w-auto object-contain"
                        />
                        <div>
                          <div className="text-base font-black text-[#1e3a5f] tracking-wide uppercase">
                            {activeFirm.name}
                          </div>
                          <div className="text-[11px] text-slate-500">{activeCard.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-lg font-black text-[#1e3a5f] tracking-wide uppercase">
                            {activeCard.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Period: {dateRange.label} &nbsp;|&nbsp; Generated:{' '}
                            {new Date().toLocaleDateString('en-GB')}
                          </div>
                        </div>
                        {canDownloadReports && (
                          <button
                            type="button"
                            onClick={handlePdfExport}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" /> PDF
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Bank Account Individual Selector (for Bank Accounts report) */}
                    {activeReport === 'bank_report' && (() => {
                      const firmBanks = (erpState.bankAccounts || []).filter(
                        (b) => b.firmId === erpState.activeFirmId
                      );
                      if (firmBanks.length === 0) return null;
                      return (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedReportBankId('ALL')}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                              selectedReportBankId === 'ALL'
                                ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            All Banks ({firmBanks.length})
                          </button>
                          {firmBanks.map((b) => {
                            const isSel = selectedReportBankId === b.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setSelectedReportBankId(b.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                  isSel
                                    ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <Landmark className="h-3 w-3" />
                                <span>{b.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {/* Search Bar */}
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={reportSearch}
                        onChange={(e) => setReportSearch(e.target.value)}
                        placeholder={`Search ${activeCard.title} by Date, Ref / Code, Party / Item, or Status...`}
                        className="w-full pl-8 pr-8 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1e3a5f]"
                      />
                      {reportSearch && (
                        <button
                          type="button"
                          onClick={() => setReportSearch('')}
                          title="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* 4-Box Summary KPI Strip */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/70">
                      <div className="p-3 border-b lg:border-b-0 border-r border-slate-200">
                        <div className="text-sm font-black font-mono text-slate-900">
                          {filteredRows.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Total Records</div>
                      </div>
                      <div className="p-3 border-b lg:border-b-0 lg:border-r border-slate-200">
                        <div className="text-sm font-black font-mono text-slate-900">
                          ₹{fmtINR(totalAmt)}
                        </div>
                        <div className="text-[11px] text-slate-500">Total Amount</div>
                      </div>
                      <div className="p-3 border-r border-slate-200">
                        <div className="text-sm font-black font-mono text-slate-900">
                          {hasNumericBal ? `₹${fmtINR(totalBalDue)}` : `₹${fmtINR(avgAmt)}`}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {hasNumericBal ? 'Balance / Due' : 'Average / Record'}
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-sm font-black text-slate-900 truncate">
                          {dateRange.label}
                        </div>
                        <div className="text-[11px] text-slate-500">Report Period</div>
                      </div>
                    </div>

                    {/* Navy Summary Table */}
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="bg-[#1e3a5f] text-white text-[11px]">
                            {visibleCols.date && <th className="px-3 py-2 font-bold">Date</th>}
                            {visibleCols.type && <th className="px-3 py-2 font-bold">Type</th>}
                            {visibleCols.refCode && <th className="px-3 py-2 font-bold">Ref / Code</th>}
                            {visibleCols.partyItem && <th className="px-3 py-2 font-bold">Party / Item</th>}
                            {visibleCols.amount && <th className="px-3 py-2 text-right font-bold">Amount (₹)</th>}
                            {visibleCols.balanceOrStatus && (
                              <th className="px-3 py-2 text-right font-bold">Balance / Status</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredRows.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                                No records found for this date range.
                              </td>
                            </tr>
                          ) : (
                            filteredRows.map((r) => {
                              const isNetRow = r.type === 'Net Profit' || r.refCode === 'NET';
                              const isLoss = isNetRow && (r.balanceOrStatus === 'LOSS' || r.amount < 0);
                              const isProfit = isNetRow && !isLoss;
                              return (
                                <tr
                                  key={r.id}
                                  className={
                                    isLoss
                                      ? 'bg-rose-50 border-t-2 border-rose-200 font-extrabold'
                                      : isProfit
                                        ? 'bg-emerald-50 border-t-2 border-emerald-200 font-extrabold'
                                        : 'hover:bg-slate-50/70'
                                  }
                                >
                                  {visibleCols.date && (
                                    <td className={`px-3 py-2 font-mono ${isLoss ? 'text-rose-800' : isProfit ? 'text-emerald-800' : 'text-slate-600'}`}>
                                      {r.date}
                                    </td>
                                  )}
                                  {visibleCols.type && (
                                    <td className={`px-3 py-2 font-semibold ${isLoss ? 'text-rose-800 font-extrabold' : isProfit ? 'text-emerald-800 font-extrabold' : 'text-slate-700'}`}>
                                      {r.type}
                                    </td>
                                  )}
                                  {visibleCols.refCode && (
                                    <td className={`px-3 py-2 font-mono font-bold ${isLoss ? 'text-rose-800' : isProfit ? 'text-emerald-800' : 'text-slate-900'}`}>
                                      {r.refCode}
                                    </td>
                                  )}
                                  {visibleCols.partyItem && (
                                    <td className={`px-3 py-2 ${isLoss ? 'text-rose-800 font-extrabold' : isProfit ? 'text-emerald-800 font-extrabold' : 'text-slate-800'}`}>
                                      {r.partyItem}
                                    </td>
                                  )}
                                  {visibleCols.amount && (
                                    <td className={`px-3 py-2 text-right font-mono font-bold ${isLoss ? 'text-rose-700 text-sm font-black' : isProfit ? 'text-emerald-700 text-sm font-black' : 'text-slate-900'}`}>
                                      ₹{fmtINR(r.amount)}
                                    </td>
                                  )}
                                  {visibleCols.balanceOrStatus && (
                                    <td className="px-3 py-2 text-right font-mono">
                                      {isNetRow ? (
                                        <span
                                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                            isLoss
                                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                          }`}
                                        >
                                          {r.balanceOrStatus}
                                        </span>
                                      ) : (
                                        <span className="text-slate-600">{r.balanceOrStatus}</span>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                        {filteredRows.length > 0 && visibleCols.amount && (
                          <tfoot>
                            <tr className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-300">
                              <td
                                colSpan={
                                  [visibleCols.date, visibleCols.type, visibleCols.refCode, visibleCols.partyItem].filter(
                                    Boolean
                                  ).length || 1
                                }
                                className="px-3 py-2"
                              >
                                TOTAL ({filteredRows.length} records)
                              </td>
                              <td className="px-3 py-2 text-right font-mono">₹{fmtINR(totalAmt)}</td>
                              {visibleCols.balanceOrStatus && (
                                <td className="px-3 py-2 text-right font-mono">
                                  {hasNumericBal ? `₹${fmtINR(totalBalDue)}` : '—'}
                                </td>
                              )}
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 1: REPORT DASHBOARD (Overall Expenditure & Comparison) */}
      {reportSection === 'dashboard' && (
      <div className="space-y-5">
        <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#182235]">
                Overall Expenditure &amp; Comparison
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sales revenue vs Collected amount vs Receivables &amp; Purchase expenditure ({dateRange.label})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canReadAllReports ? (
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                  <span className="text-xs font-bold text-slate-600">Staff View:</span>
                  <select
                    value={staffFilter}
                    onChange={(e) => setStaffFilter(e.target.value)}
                    className="text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="ALL">All Staff ({(erpState.users || []).length})</option>
                    {(erpState.users || []).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                  Personal View: {activeUser.name}
                </span>
              )}
              {canDownloadReports && (
                <button
                  type="button"
                  onClick={handleExcelExport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Export Comparison CSV
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
              <div className="text-[11px] font-bold text-indigo-700">Total Sales Revenue</div>
              <div className="text-xl font-black font-mono text-indigo-900 mt-1">
                ₹{fmtINR(overallComparison.totalSalesRevenue)}
              </div>
              <div className="text-[11px] text-indigo-700 mt-0.5">
                {overallComparison.ordersCount} sale orders
              </div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[11px] font-bold text-emerald-700">Total Collected</div>
              <div className="text-xl font-black font-mono text-emerald-900 mt-1">
                ₹{fmtINR(overallComparison.totalCollected)}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                Advance &amp; delivery payments
              </div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-[11px] font-bold text-amber-700">Total Receivables (Due)</div>
              <div className="text-xl font-black font-mono text-amber-900 mt-1">
                ₹{fmtINR(overallComparison.totalReceivables)}
              </div>
              <div className="text-[11px] text-amber-700 mt-0.5">
                {overallComparison.openOrdersCount} open orders
              </div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
              <div className="text-[11px] font-bold text-rose-700">
                {effectiveStaffFilter === 'ALL' ? 'Total Purchase & Expenses' : 'Staff Expenses'}
              </div>
              <div className="text-xl font-black font-mono text-rose-900 mt-1">
                ₹{fmtINR(overallComparison.totalPurchases)}
              </div>
              <div className="text-[11px] text-rose-700 mt-0.5">
                {overallComparison.purchasesCount} expense entries
              </div>
            </div>
            <div
              className={`p-4 rounded-xl border ${
                overallComparison.netSale >= 0
                  ? 'bg-teal-50 border-teal-200'
                  : 'bg-rose-100/70 border-rose-300'
              }`}
            >
              <div
                className={`text-[11px] font-bold ${
                  overallComparison.netSale >= 0 ? 'text-teal-700' : 'text-rose-800'
                }`}
              >
                Net Sale (Sales − Expenses)
              </div>
              <div
                className={`text-xl font-black font-mono mt-1 ${
                  overallComparison.netSale >= 0 ? 'text-teal-900' : 'text-rose-900'
                }`}
              >
                ₹{fmtINR(overallComparison.netSale)}
              </div>
              <div
                className={`text-[11px] mt-0.5 ${
                  overallComparison.netSale >= 0 ? 'text-teal-700' : 'text-rose-700'
                }`}
              >
                {overallComparison.netSale >= 0 ? 'Net Profit' : 'Net Deficit'}
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#182235]">
              Monthly Sales vs Expenditure Comparison
            </h3>
            {overallComparison.monthlyComparison.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No sales or expense entries for this period.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const maxVal = Math.max(
                    1,
                    ...overallComparison.monthlyComparison.map((m) =>
                      Math.max(m.sales, m.expenses)
                    )
                  );
                  return overallComparison.monthlyComparison.map((m) => {
                    const salesPct = Math.round((m.sales / maxVal) * 100);
                    const expPct = Math.round((m.expenses / maxVal) * 100);
                    return (
                      <div
                        key={m.month}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-[#182235]">
                            {m.month}{' '}
                            <span className="text-slate-500 font-semibold">
                              ({m.orders} orders · {m.expenseCount} exp)
                            </span>
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-700">
                            Net: ₹{fmtINR(m.sales - m.expenses)}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-indigo-700 font-semibold">Sales</span>
                            <strong className="font-mono text-indigo-700">₹{fmtINR(m.sales)}</strong>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${salesPct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] pt-0.5">
                            <span className="text-rose-700 font-semibold">Expenses</span>
                            <strong className="font-mono text-rose-700">₹{fmtINR(m.expenses)}</strong>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-rose-500"
                              style={{ width: `${expPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </section>

          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#182235]">
              Staff Sales &amp; Collection Comparison
            </h3>
            {overallComparison.staffComparison.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No staff sales data for this period.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const maxStaffSales = Math.max(
                    1,
                    ...overallComparison.staffComparison.map((s) => s.sales)
                  );
                  return overallComparison.staffComparison.map((st) => {
                    const pct = Math.round((st.sales / maxStaffSales) * 100);
                    const isSelected = staffFilter === st.staffId;
                    return (
                      <div
                        key={st.staffId}
                        className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                          isSelected
                            ? 'bg-amber-50 border-amber-300'
                            : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-[#182235]">{st.staffName}</span>
                            <span className="text-slate-500 ml-2">
                              {st.orders} orders · Paid ₹{fmtINR(st.collected)} · Exp ₹{fmtINR(st.expenses)} · Net ₹{fmtINR(st.sales - st.expenses)}
                            </span>
                          </div>
                          <strong className="font-mono text-amber-700">
                            ₹{fmtINR(st.sales)}
                          </strong>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </section>
        </div>

        <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="text-sm font-extrabold text-[#182235]">
            Category-Wise Expenditure Comparison
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-3 py-2.5">Expense Category</th>
                  <th className="px-3 py-2.5 text-right">Entries</th>
                  <th className="px-3 py-2.5 text-right">Total Spend (₹)</th>
                  <th className="px-3 py-2.5 text-right">Paid (₹)</th>
                  <th className="px-3 py-2.5 text-right">Pending (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overallComparison.categoryComparison.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                      No expense entries recorded for {dateRange.label}.
                    </td>
                  </tr>
                ) : (
                  overallComparison.categoryComparison.map((cat) => (
                    <tr key={cat.category} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold text-[#182235]">{cat.category}</td>
                      <td className="px-3 py-2.5 text-right text-slate-600">{cat.count}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-indigo-700">
                        ₹{fmtINR(cat.amount)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                        ₹{fmtINR(cat.paid)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-rose-700">
                        ₹{fmtINR(cat.pending)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      )}

      {/* Recent Reports */}
      {recentReports.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-500" />
              Recent Reports
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {recentReports.map((rr) => (
              <div
                key={rr.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">
                    {rr.format}
                  </span>
                  <strong className="text-slate-900">{rr.title}</strong>
                  <span className="text-slate-500">
                    ({rr.dateLabel} · {rr.rowCount} rows)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-400">
                    {new Date(rr.generatedAt).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeActiveReport(rr.reportId);
                      setShowPreview(true);
                    }}
                    className="text-blue-600 font-bold hover:underline cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Advanced Settings Drawer */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-sm bg-white h-full p-6 shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="text-base font-extrabold text-slate-900">Report Settings</h3>
                <button
                  type="button"
                  onClick={() => setShowSettingsDrawer(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase">Column Visibility</div>
                {(
                  [
                    { key: 'date', label: 'Date' },
                    { key: 'type', label: 'Type / Stage' },
                    { key: 'refCode', label: 'Ref / Code' },
                    { key: 'partyItem', label: 'Party / Item' },
                    { key: 'amount', label: 'Amount (₹)' },
                    { key: 'balanceOrStatus', label: 'Balance / Status' },
                  ] as const
                ).map((col) => (
                  <label key={col.key} className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleCols[col.key]}
                      onChange={(e) =>
                        setVisibleCols((p) => ({ ...p, [col.key]: e.target.checked }))
                      }
                    />
                    {col.label}
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Sort Order
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="date_desc">Date (Newest First)</option>
                  <option value="date_asc">Date (Oldest First)</option>
                  <option value="amt_desc">Amount (High → Low)</option>
                  <option value="amt_asc">Amount (Low → High)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  PDF Page Layout
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['portrait', 'landscape'] as const).map((layout) => (
                    <button
                      key={layout}
                      type="button"
                      onClick={() => setPageLayout(layout)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize border ${
                        pageLayout === layout
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {layout}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBranding}
                  onChange={(e) => setIncludeBranding(e.target.checked)}
                />
                Include Company Branding &amp; GSTIN in PDF
              </label>
            </div>

            <button
              type="button"
              onClick={() => setShowSettingsDrawer(false)}
              className="w-full py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

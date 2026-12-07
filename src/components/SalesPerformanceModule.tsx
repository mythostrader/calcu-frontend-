import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  PhoneCall,
  Plus,
  ShieldCheck,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  appendAuditLog,
  approveRewardClaimRequest,
  canUserAccessRecord,
  getActiveFirm,
  getActiveUser,
  isAdminUser,
  rejectRewardClaimRequest,
  saveErpState,
  submitRewardClaimRequest,
} from '../lib/erpStore';
import type {
  ErpEnquiry,
  ErpEnquiryStatus,
  ErpRewardClaim,
  ErpRewardClaimStatus,
  ErpSalesTarget,
  ErpState,
  ErpUser,
} from '../lib/erpStore';
import type { SavedEstimationRecord, SavedSaleOrderRecord } from '../types/priceMaster';
import { exportExactPrintDomToVectorPdf } from '../lib/quotationPdfExport';

interface SalesPerformanceModuleProps {
  erpState: ErpState;
  onChangeErpState: (next: ErpState) => void;
  firmEstimations: SavedEstimationRecord[];
  firmSaleOrders: SavedSaleOrderRecord[];
  initialSubView?: 'overview' | 'comparison' | 'charts' | 'targets' | 'claim_requests';
  onToast: (msg: string) => void;
}

type DatePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'prev_month'
  | 'custom';

type SortMetric = 'sales' | 'conversion' | 'orders';

const fmtINR = (n: number) =>
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtCompact = (n: number) => {
  const v = Number(n) || 0;
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(2)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(2)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  return `₹${v.toFixed(0)}`;
};

const toIsoDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getPresetDateRange = (
  preset: DatePreset,
  customFrom: string,
  customTo: string
): { from: string; to: string; label: string } => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (preset === 'today') {
    const s = toIsoDate(today);
    return { from: s, to: s, label: 'Today' };
  }
  if (preset === 'yesterday') {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    const s = toIsoDate(y);
    return { from: s, to: s, label: 'Yesterday' };
  }
  if (preset === 'this_week') {
    const start = new Date(today);
    const diff = start.getDay() === 0 ? 6 : start.getDay() - 1; // Monday start
    start.setDate(start.getDate() - diff);
    return { from: toIsoDate(start), to: toIsoDate(today), label: 'This Week' };
  }
  if (preset === 'this_month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: toIsoDate(start), to: toIsoDate(today), label: 'This Month' };
  }
  if (preset === 'prev_month') {
    const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const end = new Date(today.getFullYear(), today.getMonth(), 0);
    return { from: toIsoDate(start), to: toIsoDate(end), label: 'Previous Month' };
  }
  return {
    from: customFrom || toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)),
    to: customTo || toIsoDate(today),
    label: `${customFrom || '...'} to ${customTo || '...'}`,
  };
};

interface StaffMetrics {
  user: ErpUser;
  enquiriesReceived: number;
  enquiriesHandled: number;
  leadsContacted: number;
  followUpsCompleted: number;
  pendingFollowUps: number;
  estimationsCount: number;
  estimationsValue: number;
  ordersCount: number;
  ordersValue: number;
  lostDeals: number;
  conversionRate: number;
  followUpCompletionRate: number;
  targetAmount: number;
  achievedAmount: number;
  remainingTarget: number;
  targetAchievementPct: number;
  marginRewardSharePct: number;
  totalMarginEarned: number;
  marginReward: number;
  rewardPercent: number;
  targetBonus: number;
  commissionReward: number;
  bonusUnlocked: number;
  totalReward: number;
  claimedReward: number;
  pendingClaimReward: number;
  availableReward: number;
}

const ENQUIRY_STATUS_LABELS: Record<ErpEnquiryStatus, { label: string; cls: string }> = {
  new: { label: 'New Enquiry', cls: 'bg-sky-100 text-sky-700' },
  contacted: { label: 'Contacted', cls: 'bg-indigo-100 text-indigo-700' },
  follow_up_pending: { label: 'Follow-up Pending', cls: 'bg-amber-100 text-amber-800' },
  follow_up_completed: { label: 'Follow-up Done', cls: 'bg-teal-100 text-teal-700' },
  quoted: { label: 'Quoted', cls: 'bg-violet-100 text-violet-700' },
  converted: { label: 'Converted', cls: 'bg-emerald-100 text-emerald-700' },
  lost: { label: 'Lost', cls: 'bg-rose-100 text-rose-700' },
};

export const SalesPerformanceModule: React.FC<SalesPerformanceModuleProps> = ({
  erpState,
  onChangeErpState,
  firmEstimations,
  firmSaleOrders,
  initialSubView,
  onToast,
}) => {
  const activeFirm = getActiveFirm(erpState);
  const activeUser = getActiveUser(erpState);
  const isAdmin = isAdminUser(activeUser);

  // Filters
  const [datePreset, setDatePreset] = useState<DatePreset>('this_month');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    return toIsoDate(new Date(d.getFullYear(), d.getMonth(), 1));
  });
  const [customTo, setCustomTo] = useState(() => toIsoDate(new Date()));
  const [selectedStaffId, setSelectedStaffId] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortMetric>('sales');
  const [targetMonth, setTargetMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [activeSubView, setActiveSubView] = useState<
    'overview' | 'comparison' | 'charts' | 'targets' | 'claim_requests' | 'enquiries'
  >(() => initialSubView || 'overview');

  useEffect(() => {
    if (initialSubView) setActiveSubView(initialSubView);
  }, [initialSubView]);

  // Target & Reward inline edits
  const [targetDrafts, setTargetDrafts] = useState<Record<string, string>>({});
  const [marginShareDrafts, setMarginShareDrafts] = useState<Record<string, string>>({});
  const [rewardPctDrafts, setRewardPctDrafts] = useState<Record<string, string>>({});
  const [bonusDrafts, setBonusDrafts] = useState<Record<string, string>>({});
  const [showRewardDetails, setShowRewardDetails] = useState(false);

  // Reward Claim Request UI state
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimAmountInput, setClaimAmountInput] = useState('');
  const [claimMessageInput, setClaimMessageInput] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimStatusFilter, setClaimStatusFilter] = useState<'ALL' | ErpRewardClaimStatus>('ALL');
  const [approvingClaim, setApprovingClaim] = useState<ErpRewardClaim | null>(null);
  const [approvePaymentStatus, setApprovePaymentStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [approvePaymentMode, setApprovePaymentMode] = useState<string>('Cash');
  const [approveNoteInput, setApproveNoteInput] = useState('');
  const [rejectingClaim, setRejectingClaim] = useState<ErpRewardClaim | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfTargetUserId, setPdfTargetUserId] = useState<string | null>(null);

  // New Enquiry Modal
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({
    clientName: '',
    phone: '',
    source: 'Walk-in',
    status: 'follow_up_pending' as ErpEnquiryStatus,
    estimatedValue: '',
    followUpDate: toIsoDate(new Date()),
    notes: '',
    lostReason: '',
  });

  // Strict RBAC scope: Sales Executive can NEVER view another user
  const effectiveStaffId = isAdmin ? selectedStaffId : activeUser.id;
  const dateRange = useMemo(
    () => getPresetDateRange(datePreset, customFrom, customTo),
    [datePreset, customFrom, customTo]
  );

  // Sales team users (Sales + Admin + Manager who may create quotes/orders)
  const salesTeamUsers = useMemo(
    () =>
      isAdmin
        ? erpState.users
        : erpState.users.filter((u) => u.id === activeUser.id),
    [erpState.users, isAdmin, activeUser.id]
  );

  const activeSalesExecutivesCount = useMemo(
    () => erpState.users.filter((u) => u.active && u.role === 'Sales').length,
    [erpState.users]
  );

  // Firm + RBAC isolated enquiries
  const firmEnquiries = useMemo(
    () =>
      (erpState.enquiries || []).filter(
        (enq) =>
          enq.firmId === erpState.activeFirmId &&
          canUserAccessRecord(activeUser, enq.owner_id)
      ),
    [erpState.enquiries, erpState.activeFirmId, activeUser]
  );

  // Firm targets & rewards for selected month
  const monthTargetsMap = useMemo(() => {
    const map: Record<
      string,
      { targetAmount: number; marginRewardSharePct: number; rewardPercent: number; targetBonus: number }
    > = {};
    for (const t of erpState.salesTargets || []) {
      if (t.firmId === erpState.activeFirmId && t.month === targetMonth) {
        map[t.userId] = {
          targetAmount: Number(t.targetAmount) || 0,
          marginRewardSharePct:
            t.marginRewardSharePct !== undefined ? Number(t.marginRewardSharePct) : 40,
          rewardPercent: Number(t.rewardPercent) || 0,
          targetBonus: Number(t.targetBonus) || 0,
        };
      }
    }
    return map;
  }, [erpState.salesTargets, erpState.activeFirmId, targetMonth]);

  const inDateRange = (dateStr: string | undefined) => {
    const d = (dateStr || '').slice(0, 10);
    if (!d) return true;
    return d >= dateRange.from && d <= dateRange.to;
  };

  // Compute exact metrics per staff member from real DB records
  const computeMetricsForUser = (
    user: ErpUser,
    fromDate: string,
    toDate: string
  ): StaffMetrics => {
    const inRange = (dt?: string) => {
      const s = (dt || '').slice(0, 10);
      if (!s) return false;
      return s >= fromDate && s <= toDate;
    };

    const userEnqs = firmEnquiries.filter(
      (e) => e.owner_id === user.id && inRange(e.createdAt)
    );
    const userEsts = firmEstimations.filter(
      (e) => e.owner_id === user.id && inRange(e.date || e.createdAt)
    );
    const userOrders = firmSaleOrders.filter(
      (o) => o.owner_id === user.id && inRange(o.orderDate || o.createdAt)
    );

    const enquiriesReceived = userEnqs.length;
    const leadsContacted = userEnqs.filter((e) => e.status !== 'new').length;
    const enquiriesHandled = userEnqs.filter(
      (e) => e.status !== 'new' && e.status !== 'lost'
    ).length;
    const pendingFollowUps = userEnqs.filter(
      (e) => e.status === 'follow_up_pending' || e.status === 'new'
    ).length;
    const followUpsCompleted = userEnqs.reduce(
      (sum, e) =>
        sum +
        (Number(e.followUpsCompleted) ||
          (e.status === 'follow_up_completed' || e.status === 'converted' || e.status === 'quoted'
            ? 1
            : 0)),
      0
    );
    const lostDeals = userEnqs.filter((e) => e.status === 'lost').length;

    const estimationsCount = userEsts.length;
    const estimationsValue = userEsts.reduce((s, e) => s + (Number(e.grandTotal) || 0), 0);
    const ordersCount = userOrders.length;
    const ordersValue = userOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);

    // Conversion denominator: real enquiries if logged, otherwise estimations created
    const conversionBase = Math.max(enquiriesReceived, estimationsCount);
    const conversionRate =
      conversionBase > 0 ? Math.min(100, (ordersCount / conversionBase) * 100) : 0;

    const totalFollowUpActivity = followUpsCompleted + pendingFollowUps;
    const followUpCompletionRate =
      totalFollowUpActivity > 0 ? (followUpsCompleted / totalFollowUpActivity) * 100 : 0;

    // Monthly target achievement & rewards (always based on targetMonth confirmed sales)
    const cfg = monthTargetsMap[user.id] || {
      targetAmount: 0,
      marginRewardSharePct: 40,
      rewardPercent: 0,
      targetBonus: 0,
    };
    const targetAmount = cfg.targetAmount;
    const marginRewardSharePct = cfg.marginRewardSharePct;
    const rewardPercent = cfg.rewardPercent;
    const targetBonus = cfg.targetBonus;
    const monthOrders = firmSaleOrders.filter(
      (o) => o.owner_id === user.id && (o.orderDate || o.createdAt || '').slice(0, 7) === targetMonth
    );
    const achievedAmount = monthOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
    const remainingTarget = Math.max(0, targetAmount - achievedAmount);
    const targetAchievementPct =
      targetAmount > 0 ? Math.min(999, (achievedAmount / targetAmount) * 100) : 0;

    // Extra Margin Earned above Base Rate (e.g. W3 base 9430 sold at +5% margin = 9926.32 -> margin 496.32 -> 40% share = 198.53)
    let totalMarginEarned = 0;
    for (const ord of monthOrders) {
      let grossOrderMargin = 0;
      for (const it of ord.items || []) {
        const qty = Number(it.qty) || 0;
        const sellPrice = Number(it.price) || 0;
        let unitMargin = 0;
        if (it.basePrice !== undefined && Number(it.basePrice) > 0) {
          unitMargin = Math.max(0, sellPrice - Number(it.basePrice));
        } else if (it.marginAmount !== undefined && Number(it.marginAmount) > 0) {
          unitMargin = Number(it.marginAmount);
        } else if (it.marginPct !== undefined && Number(it.marginPct) > 0) {
          const pct = Math.min(99.99, Number(it.marginPct));
          unitMargin = Math.max(0, sellPrice - sellPrice * ((100 - pct) / 100));
        }
        grossOrderMargin += unitMargin * qty;
      }
      const orderDiscount = (Number(ord.totalItemDiscount) || 0) + (Number(ord.discountAmt) || 0);
      totalMarginEarned += Math.max(0, grossOrderMargin - orderDiscount);
    }
    totalMarginEarned = Number(totalMarginEarned.toFixed(2));
    const marginReward = Number(((totalMarginEarned * marginRewardSharePct) / 100).toFixed(2));
    const commissionReward = Number(((achievedAmount * rewardPercent) / 100).toFixed(2));
    const bonusUnlocked = targetAmount > 0 && achievedAmount >= targetAmount ? targetBonus : 0;
    const totalReward = Number((marginReward + commissionReward + bonusUnlocked).toFixed(2));

    // Unified Reward Wallet deduction from APPROVED claims in reward_claims
    const userClaims = (erpState.rewardClaims || []).filter(
      (c) => c.firmId === erpState.activeFirmId && c.staff_id === user.id
    );
    const claimedReward = Number(
      userClaims
        .filter((c) => c.status === 'APPROVED')
        .reduce((s, c) => s + (Number(c.claim_amount) || 0), 0)
        .toFixed(2)
    );
    const pendingClaimReward = Number(
      userClaims
        .filter((c) => c.status === 'PENDING')
        .reduce((s, c) => s + (Number(c.claim_amount) || 0), 0)
        .toFixed(2)
    );
    const availableReward = Number(Math.max(0, totalReward - claimedReward).toFixed(2));

    return {
      user,
      enquiriesReceived,
      enquiriesHandled,
      leadsContacted,
      followUpsCompleted,
      pendingFollowUps,
      estimationsCount,
      estimationsValue,
      ordersCount,
      ordersValue,
      lostDeals,
      conversionRate,
      followUpCompletionRate,
      targetAmount,
      achievedAmount,
      remainingTarget,
      targetAchievementPct,
      marginRewardSharePct,
      totalMarginEarned,
      marginReward,
      rewardPercent,
      targetBonus,
      commissionReward,
      bonusUnlocked,
      totalReward,
      claimedReward,
      pendingClaimReward,
      availableReward,
    };
  };

  // All staff metrics for selected date range
  const staffMetricsList = useMemo(() => {
    const list = salesTeamUsers.map((u) =>
      computeMetricsForUser(u, dateRange.from, dateRange.to)
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'conversion') return b.conversionRate - a.conversionRate;
      if (sortBy === 'orders') return b.ordersCount - a.ordersCount;
      return b.ordersValue - a.ordersValue;
    });
  }, [salesTeamUsers, firmEnquiries, firmEstimations, firmSaleOrders, dateRange, monthTargetsMap, targetMonth, sortBy, erpState.rewardClaims]);

  // RBAC-isolated Reward Claim Requests
  const visibleClaims = useMemo(() => {
    const allFirm = (erpState.rewardClaims || []).filter(
      (c) => c.firmId === erpState.activeFirmId
    );
    if (isAdmin) return allFirm;
    return allFirm.filter((c) => c.staff_id === activeUser.id);
  }, [erpState.rewardClaims, erpState.activeFirmId, isAdmin, activeUser.id]);

  const pendingClaimsCount = useMemo(
    () => visibleClaims.filter((c) => c.status === 'PENDING').length,
    [visibleClaims]
  );

  const myMetrics = useMemo(
    () => staffMetricsList.find((m) => m.user.id === activeUser.id) || null,
    [staffMetricsList, activeUser.id]
  );

  const handleOpenClaimModal = () => {
    const avail = myMetrics?.availableReward || 0;
    const pending = myMetrics?.pendingClaimReward || 0;
    const maxClaimable = Math.max(0, Number((avail - pending).toFixed(2)));
    setClaimAmountInput(maxClaimable > 0 ? String(maxClaimable) : '');
    setClaimMessageInput('');
    setShowRewardDetails(false);
    setShowClaimModal(true);
  };

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingClaim) return;
    setSubmittingClaim(true);
    try {
      const avail = myMetrics?.availableReward || 0;
      const res = submitRewardClaimRequest(erpState, {
        claimAmount: Number(claimAmountInput) || 0,
        availableBalance: avail,
        message: claimMessageInput,
      });
      if (!res.ok) {
        onToast(res.error || 'Could not submit reward claim.');
        return;
      }
      onChangeErpState(res.nextState);
      setShowClaimModal(false);
      setClaimAmountInput('');
      setClaimMessageInput('');
      onToast(
        `Reward claim request of ₹${fmtINR(res.claim?.claim_amount || 0)} submitted to Admin!`
      );
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleOpenApproveModal = (claim: ErpRewardClaim) => {
    if (!isAdmin) {
      onToast('Permission denied: Only Admin can approve reward claims.');
      return;
    }
    setApprovingClaim(claim);
    setApprovePaymentStatus('Paid');
    setApprovePaymentMode('Cash');
    setApproveNoteInput('');
  };

  const handleConfirmApproveClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !approvingClaim) return;
    const staffStats = staffMetricsList.find((m) => m.user.id === approvingClaim.staff_id);
    const liveBalance = staffStats ? staffStats.availableReward : approvingClaim.available_balance;
    const res = approveRewardClaimRequest(erpState, {
      claimId: approvingClaim.id,
      liveAvailableBalance: liveBalance,
      paymentStatus: approvePaymentStatus,
      paymentMode: approvePaymentMode,
      adminNote: approveNoteInput,
    });
    if (!res.ok) {
      onToast(res.error || 'Approval failed.');
      return;
    }
    onChangeErpState(res.nextState);
    onToast(
      `Approved ₹${fmtINR(approvingClaim.claim_amount)} for ${approvingClaim.staff_name} & posted to Company Expenses [SALES STAFF REWARD] (${approvePaymentStatus})!`
    );
    setApprovingClaim(null);
    setApproveNoteInput('');
  };

  const handleConfirmRejectClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !rejectingClaim) return;
    const res = rejectRewardClaimRequest(erpState, {
      claimId: rejectingClaim.id,
      reason: rejectReasonInput,
    });
    if (!res.ok) {
      onToast(res.error || 'Rejection failed.');
      return;
    }
    onChangeErpState(res.nextState);
    onToast(`Rejected reward claim for ${rejectingClaim.staff_name}.`);
    setRejectingClaim(null);
    setRejectReasonInput('');
  };

  // Scoped summary (All Team OR Selected Individual)
  const scopedMetrics = useMemo(() => {
    const rows =
      effectiveStaffId === 'ALL'
        ? staffMetricsList
        : staffMetricsList.filter((m) => m.user.id === effectiveStaffId);

    const enquiriesReceived = rows.reduce((s, r) => s + r.enquiriesReceived, 0);
    const enquiriesHandled = rows.reduce((s, r) => s + r.enquiriesHandled, 0);
    const leadsContacted = rows.reduce((s, r) => s + r.leadsContacted, 0);
    const followUpsCompleted = rows.reduce((s, r) => s + r.followUpsCompleted, 0);
    const pendingFollowUps = rows.reduce((s, r) => s + r.pendingFollowUps, 0);
    const estimationsCount = rows.reduce((s, r) => s + r.estimationsCount, 0);
    const estimationsValue = rows.reduce((s, r) => s + r.estimationsValue, 0);
    const ordersCount = rows.reduce((s, r) => s + r.ordersCount, 0);
    const ordersValue = rows.reduce((s, r) => s + r.ordersValue, 0);
    const lostDeals = rows.reduce((s, r) => s + r.lostDeals, 0);
    const targetAmount = rows.reduce((s, r) => s + r.targetAmount, 0);
    const achievedAmount = rows.reduce((s, r) => s + r.achievedAmount, 0);
    const totalMarginEarned = rows.reduce((s, r) => s + r.totalMarginEarned, 0);
    const marginReward = rows.reduce((s, r) => s + r.marginReward, 0);
    const commissionReward = rows.reduce((s, r) => s + r.commissionReward, 0);
    const bonusUnlocked = rows.reduce((s, r) => s + r.bonusUnlocked, 0);
    const totalReward = rows.reduce((s, r) => s + r.totalReward, 0);
    const claimedReward = rows.reduce((s, r) => s + r.claimedReward, 0);
    const pendingClaimReward = rows.reduce((s, r) => s + r.pendingClaimReward, 0);
    const availableReward = rows.reduce((s, r) => s + r.availableReward, 0);
    const base = Math.max(enquiriesReceived, estimationsCount);
    const conversionRate = base > 0 ? Math.min(100, (ordersCount / base) * 100) : 0;

    return {
      enquiriesReceived,
      enquiriesHandled,
      leadsContacted,
      followUpsCompleted,
      pendingFollowUps,
      estimationsCount,
      estimationsValue,
      ordersCount,
      ordersValue,
      lostDeals,
      conversionRate,
      targetAmount,
      achievedAmount,
      remainingTarget: Math.max(0, targetAmount - achievedAmount),
      targetAchievementPct:
        targetAmount > 0 ? Math.min(999, (achievedAmount / targetAmount) * 100) : 0,
      totalMarginEarned,
      marginReward,
      commissionReward,
      bonusUnlocked,
      totalReward,
      claimedReward,
      pendingClaimReward,
      availableReward,
    };
  }, [staffMetricsList, effectiveStaffId]);

  // Individual Daily / Weekly / Monthly breakdown (Section B)
  const individualCadence = useMemo(() => {
    const targetUser =
      effectiveStaffId !== 'ALL'
        ? salesTeamUsers.find((u) => u.id === effectiveStaffId) || activeUser
        : !isAdmin
          ? activeUser
          : null;
    if (!targetUser) return null;

    const todayR = getPresetDateRange('today', '', '');
    const weekR = getPresetDateRange('this_week', '', '');
    const monthR = getPresetDateRange('this_month', '', '');

    return {
      user: targetUser,
      daily: computeMetricsForUser(targetUser, todayR.from, todayR.to),
      weekly: computeMetricsForUser(targetUser, weekR.from, weekR.to),
      monthly: computeMetricsForUser(targetUser, monthR.from, monthR.to),
    };
  }, [effectiveStaffId, salesTeamUsers, activeUser, isAdmin, firmEnquiries, firmEstimations, firmSaleOrders, monthTargetsMap, targetMonth]);

  // Filtered raw lists for Charts
  const scopedOrders = useMemo(
    () =>
      firmSaleOrders.filter(
        (o) =>
          inDateRange(o.orderDate || o.createdAt) &&
          (effectiveStaffId === 'ALL' || o.owner_id === effectiveStaffId)
      ),
    [firmSaleOrders, dateRange, effectiveStaffId]
  );

  // Chart 1: Daily Sales Chart
  const dailySalesData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of scopedOrders) {
      const d = (o.orderDate || o.createdAt || '').slice(0, 10);
      if (!d) continue;
      map.set(d, (map.get(d) || 0) + (Number(o.grandTotal) || 0));
    }
    if (map.size === 0) {
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const dt = new Date(today);
        dt.setDate(today.getDate() - i);
        map.set(toIsoDate(dt), 0);
      }
    }
    const sorted = Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, amount]) => ({
        date,
        label: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        }),
        amount,
      }));
    const maxVal = Math.max(1000, ...sorted.map((x) => x.amount));
    return { items: sorted, maxVal };
  }, [scopedOrders]);

  // Chart 2: Monthly Sales Growth Chart (Last 6 months)
  const monthlyGrowthData = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; label: string; sales: number; orders: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const matching = firmSaleOrders.filter(
        (o) =>
          (o.orderDate || o.createdAt || '').slice(0, 7) === key &&
          (effectiveStaffId === 'ALL' || o.owner_id === effectiveStaffId)
      );
      buckets.push({
        key,
        label,
        sales: matching.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0),
        orders: matching.length,
      });
    }
    const maxVal = Math.max(1000, ...buckets.map((b) => b.sales));
    return { items: buckets, maxVal };
  }, [firmSaleOrders, effectiveStaffId]);

  // Enquiry Actions (automatically stamp authenticated owner_id)
  const handleAddEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryForm.clientName.trim()) {
      onToast('Enter client / lead name.');
      return;
    }
    const now = new Date().toISOString();
    const entry: ErpEnquiry = {
      id: `enq-${Date.now()}`,
      firmId: erpState.activeFirmId,
      owner_id: activeUser.id,
      owner_name: activeUser.name,
      clientName: enquiryForm.clientName.trim(),
      phone: enquiryForm.phone.trim(),
      source: enquiryForm.source,
      status: enquiryForm.status,
      estimatedValue: Math.max(0, Number(enquiryForm.estimatedValue) || 0),
      followUpDate: enquiryForm.followUpDate,
      followUpsCompleted:
        enquiryForm.status === 'follow_up_completed' || enquiryForm.status === 'converted' ? 1 : 0,
      notes: enquiryForm.notes.trim(),
      lostReason: enquiryForm.status === 'lost' ? enquiryForm.lostReason.trim() : undefined,
      createdAt: now,
      updatedAt: now,
    };
    let next: ErpState = {
      ...erpState,
      enquiries: [entry, ...(erpState.enquiries || [])],
    };
    next = appendAuditLog(
      next,
      'Sales Performance',
      'Logged Enquiry',
      `${entry.clientName} (${entry.status}) by ${activeUser.name}`
    );
    saveErpState(next);
    onChangeErpState(next);
    setShowEnquiryModal(false);
    setEnquiryForm({
      clientName: '',
      phone: '',
      source: 'Walk-in',
      status: 'follow_up_pending',
      estimatedValue: '',
      followUpDate: toIsoDate(new Date()),
      notes: '',
      lostReason: '',
    });
    onToast(`Enquiry saved for ${entry.clientName}`);
  };

  const handleUpdateEnquiryStatus = (id: string, nextStatus: ErpEnquiryStatus) => {
    const target = (erpState.enquiries || []).find((x) => x.id === id);
    if (!target || (!isAdmin && target.owner_id !== activeUser.id)) {
      onToast('Permission denied.');
      return;
    }
    let next: ErpState = {
      ...erpState,
      enquiries: (erpState.enquiries || []).map((x) =>
        x.id === id
          ? {
              ...x,
              status: nextStatus,
              followUpsCompleted:
                nextStatus === 'follow_up_completed'
                  ? (x.followUpsCompleted || 0) + 1
                  : x.followUpsCompleted,
              updatedAt: new Date().toISOString(),
            }
          : x
      ),
    };
    next = appendAuditLog(
      next,
      'Sales Performance',
      'Updated Enquiry Status',
      `${target.clientName} → ${nextStatus}`
    );
    saveErpState(next);
    onChangeErpState(next);
    onToast(`Updated "${target.clientName}" to ${ENQUIRY_STATUS_LABELS[nextStatus].label}`);
  };

  // Admin: Save Monthly Sales Target & Reward
  const handleSaveTarget = (userId: string) => {
    if (!isAdmin) {
      onToast('Only Admin can assign sales targets & rewards.');
      return;
    }
    const existingCfg = monthTargetsMap[userId] || {
      targetAmount: 0,
      marginRewardSharePct: 40,
      rewardPercent: 0,
      targetBonus: 0,
    };
    const amt = Math.max(0, Number(targetDrafts[userId] ?? existingCfg.targetAmount) || 0);
    const marginShare = Math.max(
      0,
      Math.min(100, Number(marginShareDrafts[userId] ?? existingCfg.marginRewardSharePct) || 0)
    );
    const pct = Math.max(0, Math.min(100, Number(rewardPctDrafts[userId] ?? existingCfg.rewardPercent) || 0));
    const bonus = Math.max(0, Number(bonusDrafts[userId] ?? existingCfg.targetBonus) || 0);
    const existingList = erpState.salesTargets || [];
    const exists = existingList.find(
      (t) => t.firmId === erpState.activeFirmId && t.userId === userId && t.month === targetMonth
    );
    const nextTargets: ErpSalesTarget[] = exists
      ? existingList.map((t) =>
          t.id === exists.id
            ? {
                ...t,
                targetAmount: amt,
                marginRewardSharePct: marginShare,
                rewardPercent: pct,
                targetBonus: bonus,
                updatedAt: new Date().toISOString(),
              }
            : t
        )
      : [
          ...existingList,
          {
            id: `tgt-${Date.now()}-${userId}`,
            firmId: erpState.activeFirmId,
            userId,
            month: targetMonth,
            targetAmount: amt,
            marginRewardSharePct: marginShare,
            rewardPercent: pct,
            targetBonus: bonus,
            updatedAt: new Date().toISOString(),
          },
        ];
    const staffName = erpState.users.find((u) => u.id === userId)?.name || userId;
    let next: ErpState = { ...erpState, salesTargets: nextTargets };
    next = appendAuditLog(
      next,
      'Sales Targets & Rewards',
      'Assigned Target & Reward',
      `${staffName} (${targetMonth}): Target ₹${fmtINR(amt)}, Margin Share ${marginShare}%, Comm ${pct}%, Bonus ₹${fmtINR(bonus)}`
    );
    saveErpState(next);
    onChangeErpState(next);
    onToast(`Saved ${targetMonth} target & rewards for ${staffName}!`);
  };

  // Export CSV (Admin only)
  const handleExportCsv = () => {
    if (!isAdmin) {
      onToast('Only Admin can export team reports.');
      return;
    }
    const headers = [
      'Salesperson',
      'Role',
      'Date Range',
      'Enquiries Received',
      'Enquiries Handled',
      'Estimations',
      'Estimation Value (INR)',
      'Confirmed Orders',
      'Confirmed Sales (INR)',
      'Conversion %',
      'Follow-ups Completed',
      'Pending Follow-ups',
      'Lost Deals',
      `Monthly Target (${targetMonth})`,
      'Target Achieved %',
    ];
    const rows = staffMetricsList.map((m) => [
      m.user.name,
      m.user.role,
      `${dateRange.from} to ${dateRange.to}`,
      m.enquiriesReceived,
      m.enquiriesHandled,
      m.estimationsCount,
      m.estimationsValue.toFixed(2),
      m.ordersCount,
      m.ordersValue.toFixed(2),
      `${m.conversionRate.toFixed(1)}%`,
      m.followUpsCompleted,
      m.pendingFollowUps,
      m.lostDeals,
      m.targetAmount.toFixed(2),
      `${m.targetAchievementPct.toFixed(1)}%`,
    ]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sales_Performance_${dateRange.from}_to_${dateRange.to}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
    onToast('Exported Sales Performance CSV!');
  };

  // Export Direct Vector PDF (Admin only — Team or Individual)
  const handleExportPdf = async (specificUserId: string | null) => {
    if (!isAdmin) {
      onToast('Only Admin can export PDF reports.');
      return;
    }
    setPdfTargetUserId(specificUserId);
    setExportingPdf(true);

    // Let React render the hidden PDF sheet with the requested scope
    await new Promise((resolve) => window.setTimeout(resolve, 120));

    try {
      const targetUser = specificUserId
        ? erpState.users.find((u) => u.id === specificUserId)
        : null;
      const fileName = targetUser
        ? `Sales_Report_${targetUser.name.replace(/\s+/g, '_')}_${dateRange.from}_to_${dateRange.to}.pdf`
        : `Team_Sales_Performance_${dateRange.from}_to_${dateRange.to}.pdf`;

      const pdfBytes = await exportExactPrintDomToVectorPdf({
        elementId: 'sales-performance-pdf-sheet',
        fileName,
        orientation: 'portrait',
        backgroundColor: '#ffffff',
      });

      if (pdfBytes) {
        const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
        onToast(`Downloaded ${fileName}`);
      } else {
        onToast('PDF endpoint unavailable — opening browser print preview.');
        window.print();
      }
    } finally {
      setExportingPdf(false);
    }
  };

  const pdfRows = useMemo(() => {
    if (pdfTargetUserId) {
      return staffMetricsList.filter((m) => m.user.id === pdfTargetUserId);
    }
    return staffMetricsList;
  }, [staffMetricsList, pdfTargetUserId]);

  const enquiryToEstPct =
    scopedMetrics.enquiriesReceived > 0
      ? Math.min(100, (scopedMetrics.estimationsCount / scopedMetrics.enquiriesReceived) * 100)
      : scopedMetrics.estimationsCount > 0
        ? 100
        : 0;
  const estToOrderPct =
    scopedMetrics.estimationsCount > 0
      ? Math.min(100, (scopedMetrics.ordersCount / scopedMetrics.estimationsCount) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* ==================== TOP HEADER & FILTERS (SECTION D & H) ==================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-extrabold text-slate-900 m-0">
                {isAdmin
                  ? 'Sales Team Performance & Reporting'
                  : `My Sales Performance (${activeUser.name})`}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              {isAdmin
                ? `Live team analytics across ${erpState.users.length} accounts • Period: ${dateRange.label} (${dateRange.from} → ${dateRange.to})`
                : `Personal performance report strictly isolated to your account (@${activeUser.username || 'sales'})`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <>
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() =>
                    void handleExportPdf(effectiveStaffId === 'ALL' ? null : effectiveStaffId)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e11d48] hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {exportingPdf
                    ? 'Generating PDF...'
                    : effectiveStaffId === 'ALL'
                      ? 'Export Team PDF'
                      : 'Export Individual PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </>
            )}
          </div>
        </div>

        {/* Date Preset Pills + Custom Range + Staff Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: 'this_week', label: 'This Week' },
                { id: 'this_month', label: 'This Month' },
                { id: 'prev_month', label: 'Previous Month' },
                { id: 'custom', label: 'Custom Range' },
              ] as Array<{ id: DatePreset; label: string }>
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDatePreset(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  datePreset === p.id
                    ? 'bg-[#182135] text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {p.label}
              </button>
            ))}

            {datePreset === 'custom' && (
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
            )}
          </div>

          {/* Staff Scope Selector (Admin only; Sales locked to self) */}
          <div className="flex items-center gap-2 text-xs">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            {isAdmin ? (
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 font-bold text-slate-800"
              >
                <option value="ALL">All Sales Team ({erpState.users.length})</option>
                {erpState.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-bold">
                <ShieldCheck className="h-3.5 w-3.5" /> {activeUser.name} (Own Data Only)
              </span>
            )}
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {(
            [
              { id: 'overview', label: isAdmin ? 'Dashboard & KPIs' : 'My Performance' },
              ...(isAdmin ? [{ id: 'comparison' as const, label: 'Team Comparison' }] : []),
              { id: 'charts', label: 'Charts & Funnels' },
              { id: 'targets', label: 'Sales Targets & Rewards' },
              {
                id: 'claim_requests',
                label: isAdmin
                  ? `Reward Claim Requests${pendingClaimsCount > 0 ? ` (${pendingClaimsCount})` : ''}`
                  : `My Rewards History (${visibleClaims.length})`,
              },
            ] as Array<{ id: typeof activeSubView; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubView(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                activeSubView === tab.id
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== SECTION A & B: KPI DASHBOARD ==================== */}
      {activeSubView === 'overview' && (
        <div className="space-y-5">
          {/* Clean Core Sales KPI Cards */}
          <div className={`grid grid-cols-2 sm:grid-cols-3 ${isAdmin && effectiveStaffId === 'ALL' ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-3.5`}>
            {isAdmin && effectiveStaffId === 'ALL' && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span>Active Sales Execs</span>
                  <Users className="h-4 w-4 text-blue-600" />
                </div>
                <div className="text-xl font-black font-mono text-slate-900 mt-1.5">
                  {activeSalesExecutivesCount}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  Out of {erpState.users.length} total accounts
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Estimations Created</span>
                <FileSpreadsheet className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-xl font-black font-mono text-slate-900 mt-1.5">
                {scopedMetrics.estimationsCount}
              </div>
              <div className="text-[10px] text-violet-700 font-semibold mt-1">
                In {dateRange.label}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Estimation Value</span>
                <TrendingUp className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-lg font-black font-mono text-slate-900 mt-1.5">
                ₹{fmtINR(scopedMetrics.estimationsValue)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Total quoted amount</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Confirmed Orders</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-xl font-black font-mono text-emerald-700 mt-1.5">
                {scopedMetrics.ordersCount}
              </div>
              <div className="text-[10px] text-emerald-700 font-semibold mt-1">
                Confirmed sale orders
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Confirmed Sales Value</span>
                <BarChart3 className="h-4 w-4 text-blue-600" />
              </div>
              <div className="text-lg font-black font-mono text-blue-700 mt-1.5">
                ₹{fmtINR(scopedMetrics.ordersValue)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Realized order value</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>Conversion %</span>
                <Award className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-xl font-black font-mono text-emerald-700 mt-1.5">
                {scopedMetrics.conversionRate.toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Orders vs Estimations</div>
            </div>
          </div>

          {/* Individual Daily / Weekly / Monthly Breakdown (Section B) */}
          {individualCadence && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 m-0 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Daily, Weekly & Monthly Performance — {individualCadence.user.name}
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Target ({targetMonth}): ₹{fmtINR(individualCadence.monthly.targetAmount)} • Achieved:{' '}
                  {individualCadence.monthly.targetAchievementPct.toFixed(1)}%
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {(
                  [
                    { title: 'Today (Daily)', data: individualCadence.daily, accent: 'border-sky-200 bg-sky-50/50' },
                    { title: 'This Week (Weekly)', data: individualCadence.weekly, accent: 'border-indigo-200 bg-indigo-50/50' },
                    { title: 'This Month (Monthly)', data: individualCadence.monthly, accent: 'border-emerald-200 bg-emerald-50/50' },
                  ] as const
                ).map((block) => (
                  <div key={block.title} className={`rounded-xl border p-4 space-y-2 ${block.accent}`}>
                    <div className="font-extrabold text-slate-900">{block.title}</div>
                    <div className="grid grid-cols-2 gap-2 font-mono">
                      <div>
                        <div className="text-[10px] text-slate-500 font-sans">Estimations</div>
                        <div className="font-bold text-violet-700">
                          {block.data.estimationsCount} ({fmtCompact(block.data.estimationsValue)})
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 font-sans">Confirmed Orders</div>
                        <div className="font-bold text-emerald-700">
                          {block.data.ordersCount} ({fmtCompact(block.data.ordersValue)})
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 font-sans">Confirmed Sales</div>
                        <div className="font-bold text-slate-900">
                          ₹{fmtINR(block.data.ordersValue)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 font-sans">Conversion</div>
                        <div className="font-bold text-blue-700">
                          {block.data.conversionRate.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Monthly Target vs Achievement Quick Strip (Section F) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-rose-600" />
                <h3 className="text-sm font-extrabold text-slate-900 m-0">
                  Monthly Target Progress ({targetMonth})
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="month"
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-xs"
                />
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveSubView('targets')}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    Assign Targets →
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">Monthly Target</div>
                <div className="text-base font-black font-mono text-slate-900 mt-0.5">
                  ₹{fmtINR(scopedMetrics.targetAmount)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-700 font-semibold">Achieved Sales</div>
                <div className="text-base font-black font-mono text-emerald-800 mt-0.5">
                  ₹{fmtINR(scopedMetrics.achievedAmount)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-amber-700 font-semibold">Remaining Target</div>
                <div className="text-base font-black font-mono text-amber-900 mt-0.5">
                  ₹{fmtINR(scopedMetrics.remainingTarget)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-blue-700 font-semibold">Achievement %</div>
                <div className="text-base font-black font-mono text-blue-800 mt-0.5">
                  {scopedMetrics.targetAchievementPct.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
                style={{ width: `${Math.min(100, scopedMetrics.targetAchievementPct)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== SECTION C: ADMIN-ONLY TEAM COMPARISON ==================== */}
      {activeSubView === 'comparison' && isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                Sales Team Performance Comparison
              </h3>
              <p className="text-xs text-slate-500 m-0">
                Comparing all staff for {dateRange.label} ({dateRange.from} to {dateRange.to})
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-semibold mr-1">Sort by:</span>
              {(
                [
                  { id: 'sales', label: 'Highest Sales' },
                  { id: 'conversion', label: 'Highest Conversion' },
                  { id: 'orders', label: 'Highest Orders' },
                ] as Array<{ id: SortMetric; label: string }>
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortBy(s.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold ${
                    sortBy === s.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-4 py-3">Salesperson</th>
                  <th className="px-3 py-3 text-right">Estimations</th>
                  <th className="px-3 py-3 text-right">Confirmed Orders</th>
                  <th className="px-3 py-3 text-right">Confirmed Sales</th>
                  <th className="px-3 py-3 text-right">Conversion %</th>
                  <th className="px-4 py-3 text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffMetricsList.map((m, idx) => (
                  <tr key={m.user.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">{m.user.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {m.user.role} • @{m.user.username || 'user'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      <div className="font-bold text-slate-900">{m.estimationsCount}</div>
                      <div className="text-[10px] text-slate-500">₹{fmtINR(m.estimationsValue)}</div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-emerald-700">
                      {m.ordersCount}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-extrabold text-blue-700">
                      ₹{fmtINR(m.ordersValue)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-emerald-700">
                      {m.conversionRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStaffId(m.user.id);
                            setActiveSubView('overview');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          disabled={exportingPdf}
                          onClick={() => void handleExportPdf(m.user.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
                        >
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SECTION E: 6 SALES PERFORMANCE CHARTS ==================== */}
      {activeSubView === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Daily Sales Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">1. Daily Sales Chart</h3>
            <div className="h-48 flex items-end gap-2 pt-4">
              {dailySalesData.items.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <span className="text-[9px] font-mono text-slate-500 truncate">
                    {d.amount > 0 ? fmtCompact(d.amount) : ''}
                  </span>
                  <div className="w-full h-32 bg-slate-100 rounded-t-lg flex items-end overflow-hidden">
                    <div
                      className="w-full bg-blue-600 hover:bg-blue-700 rounded-t-lg transition-all"
                      style={{
                        height: `${Math.max(d.amount > 0 ? 8 : 2, (d.amount / dailySalesData.maxVal) * 100)}%`,
                      }}
                      title={`${d.label}: ₹${fmtINR(d.amount)}`}
                    />
                  </div>
                  <span className="text-[9px] text-slate-500 truncate">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Monthly Sales Growth Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              2. Monthly Sales Growth (Last 6 Months)
            </h3>
            <div className="h-48 flex items-end gap-3 pt-4">
              {monthlyGrowthData.items.map((m) => (
                <div key={m.key} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <span className="text-[10px] font-mono font-bold text-emerald-700">
                    {fmtCompact(m.sales)}
                  </span>
                  <div className="w-full h-32 bg-slate-100 rounded-t-lg flex items-end overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-lg transition-all"
                      style={{
                        height: `${Math.max(m.sales > 0 ? 10 : 3, (m.sales / monthlyGrowthData.maxVal) * 100)}%`,
                      }}
                      title={`${m.label}: ₹${fmtINR(m.sales)} (${m.orders} orders)`}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-600">{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Individual Employee Comparison Chart (Admin only) */}
          {isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                3. Individual Employee Comparison
              </h3>
              <div className="space-y-3">
                {(() => {
                  const maxEmp = Math.max(
                    1000,
                    ...staffMetricsList.map((x) => Math.max(x.ordersValue, x.estimationsValue))
                  );
                  return staffMetricsList.map((m) => (
                    <div key={m.user.id} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{m.user.name}</span>
                        <span className="font-mono text-[11px] text-blue-700 font-bold">
                          Sales: ₹{fmtINR(m.ordersValue)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${(m.ordersValue / maxEmp) * 100}%` }}
                        />
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-violet-400 rounded-full"
                          style={{ width: `${(m.estimationsValue / maxEmp) * 100}%` }}
                        />
                      </div>
                    </div>
                  ));
                })()}
              </div>
              <div className="flex items-center gap-4 text-[10px] text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-blue-600" /> Confirmed Sales
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-violet-400" /> Estimations Value
                </span>
              </div>
            </div>
          )}

          {/* 4 & 5. Conversion Funnels (Enquiry→Estimation & Estimation→Order) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              4 & 5. Conversion Funnels (Enquiry → Estimation → Order)
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-700">Enquiry → Estimation Conversion</span>
                  <span className="font-mono text-violet-700">{enquiryToEstPct.toFixed(1)}%</span>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-600 rounded-full transition-all"
                    style={{ width: `${enquiryToEstPct}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {scopedMetrics.enquiriesReceived} Enquiries → {scopedMetrics.estimationsCount} Estimations
                </div>
              </div>

              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-700">Estimation → Confirmed Order Conversion</span>
                  <span className="font-mono text-emerald-700">{estToOrderPct.toFixed(1)}%</span>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${estToOrderPct}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {scopedMetrics.estimationsCount} Estimations → {scopedMetrics.ordersCount} Confirmed Orders
                </div>
              </div>
            </div>
          </div>

          {/* 6. Sales Target vs Achievement Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 lg:col-span-2">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              6. Sales Target vs Achievement ({targetMonth})
            </h3>
            <div className="space-y-3">
              {staffMetricsList
                .filter((m) => effectiveStaffId === 'ALL' || m.user.id === effectiveStaffId)
                .map((m) => {
                  const maxT = Math.max(1000, m.targetAmount, m.achievedAmount);
                  return (
                    <div key={m.user.id} className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{m.user.name}</span>
                        <span className="font-mono text-[11px] text-slate-600">
                          Target: <strong>₹{fmtINR(m.targetAmount)}</strong> • Achieved:{' '}
                          <strong className="text-emerald-700">₹{fmtINR(m.achievedAmount)}</strong> (
                          {m.targetAchievementPct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1">
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-400 rounded-full"
                            style={{ width: `${(m.targetAmount / maxT) * 100}%` }}
                          />
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${(m.achievedAmount / maxT) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== SECTION F: SALES TARGET MANAGEMENT ==================== */}
      {activeSubView === 'targets' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                Monthly Sales Target Management ({targetMonth})
              </h3>
              <p className="text-xs text-slate-500 m-0">
                {isAdmin
                  ? 'Assign monthly sales targets to individual staff and track real-time achievement.'
                  : 'Your assigned monthly sales target and achievement progress.'}
              </p>
            </div>
            <input
              type="month"
              value={targetMonth}
              onChange={(e) => setTargetMonth(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-xs"
            />
          </div>

          <div className="space-y-3">
            {staffMetricsList.map((m) => (
              <div
                key={m.user.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-extrabold text-slate-900">
                      {m.user.name}{' '}
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 ml-1">
                        {m.user.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Achieved: <strong className="text-emerald-700">₹{fmtINR(m.achievedAmount)}</strong> •
                      Extra Margin: <strong className="text-indigo-700">₹{fmtINR(m.totalMarginEarned)}</strong> •
                      Margin Reward ({m.marginRewardSharePct}%):{' '}
                      <strong className="text-fuchsia-700">₹{fmtINR(m.marginReward)}</strong> •
                      Total Reward: <strong className="text-fuchsia-700">₹{fmtINR(m.totalReward)}</strong>
                    </div>
                  </div>

                  {isAdmin ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">
                          Target (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={targetDrafts[m.user.id] ?? String(m.targetAmount || '')}
                          onChange={(e) =>
                            setTargetDrafts((prev) => ({ ...prev, [m.user.id]: e.target.value }))
                          }
                          placeholder="500000"
                          className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-fuchsia-600 uppercase mb-0.5">
                          Margin Share %
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={marginShareDrafts[m.user.id] ?? String(m.marginRewardSharePct)}
                          onChange={(e) =>
                            setMarginShareDrafts((prev) => ({ ...prev, [m.user.id]: e.target.value }))
                          }
                          placeholder="40"
                          className="w-20 px-2.5 py-1.5 rounded-lg border border-fuchsia-300 bg-fuchsia-50/40 font-mono text-xs font-bold text-fuchsia-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">
                          Sales Comm %
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={rewardPctDrafts[m.user.id] ?? String(m.rewardPercent || '')}
                          onChange={(e) =>
                            setRewardPctDrafts((prev) => ({ ...prev, [m.user.id]: e.target.value }))
                          }
                          placeholder="0"
                          className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">
                          Target Bonus (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={bonusDrafts[m.user.id] ?? String(m.targetBonus || '')}
                          onChange={(e) =>
                            setBonusDrafts((prev) => ({ ...prev, [m.user.id]: e.target.value }))
                          }
                          placeholder="0"
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveTarget(m.user.id)}
                        className="mt-3.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="text-right font-mono">
                      <div className="font-extrabold text-slate-900 text-sm">
                        Target: ₹{fmtINR(m.targetAmount)}
                      </div>
                      <div className="text-[11px] font-bold text-fuchsia-700">
                        Margin Reward Share: {m.marginRewardSharePct}% of Margin
                        {m.rewardPercent > 0 ? ` • +${m.rewardPercent}% Comm` : ''}
                      </div>
                    </div>
                  )}
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, m.targetAchievementPct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== REWARD CLAIM REQUESTS (ADMIN) & HISTORY (STAFF) ==================== */}
      {activeSubView === 'claim_requests' && (() => {
        const filteredClaims = visibleClaims.filter((c) =>
          claimStatusFilter === 'ALL' ? true : c.status === claimStatusFilter
        );
        const totalApproved = visibleClaims
          .filter((c) => c.status === 'APPROVED')
          .reduce((s, c) => s + (Number(c.claim_amount) || 0), 0);
        const totalPendingAmt = visibleClaims
          .filter((c) => c.status === 'PENDING')
          .reduce((s, c) => s + (Number(c.claim_amount) || 0), 0);
        const rejectedCount = visibleClaims.filter((c) => c.status === 'REJECTED').length;

        return (
          <div className="space-y-4">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">
                  {isAdmin ? 'Pending Requests' : 'Available Balance'}
                </div>
                <div className="text-xl font-black font-mono text-fuchsia-700 mt-1">
                  {isAdmin
                    ? pendingClaimsCount
                    : `₹${fmtINR(myMetrics?.availableReward || 0)}`}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                  {isAdmin
                    ? `Pending value: ₹${fmtINR(totalPendingAmt)}`
                    : `Pending claims: ₹${fmtINR(myMetrics?.pendingClaimReward || 0)}`}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">Total Claimed (Approved)</div>
                <div className="text-xl font-black font-mono text-emerald-700 mt-1">
                  ₹{fmtINR(totalApproved)}
                </div>
                <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                  {visibleClaims.filter((c) => c.status === 'APPROVED').length} approved request(s)
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">Pending Amount</div>
                <div className="text-xl font-black font-mono text-amber-700 mt-1">
                  ₹{fmtINR(totalPendingAmt)}
                </div>
                <div className="text-[10px] text-amber-700 font-semibold mt-0.5">
                  Awaiting Admin review
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-slate-500 font-bold">Rejected Requests</div>
                <div className="text-xl font-black font-mono text-rose-600 mt-1">
                  {rejectedCount}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">No rewards deducted</div>
              </div>
            </div>

            {/* Table Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">
                    {isAdmin ? 'Reward Claim Requests' : 'My Rewards History'}
                  </h3>
                  <p className="text-xs text-slate-500 m-0">
                    {isAdmin
                      ? 'Review, approve, or reject reward claim requests submitted by sales staff.'
                      : 'Track your pending, approved, and rejected reward claim requests.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setClaimStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        claimStatusFilter === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {st === 'ALL' ? `All (${visibleClaims.length})` : st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleOpenClaimModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-extrabold shadow-xs"
                  >
                    <Wallet className="h-3.5 w-3.5" /> Claim Rewards
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="px-4 py-3">Staff Name</th>
                      <th className="px-3 py-3 text-right">Claim Amount</th>
                      <th className="px-3 py-3 text-right">Available Balance</th>
                      <th className="px-3 py-3">Request Date</th>
                      <th className="px-3 py-3">Staff Message</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-4 py-3 text-right">
                        {isAdmin ? 'Actions' : 'Review Note'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClaims.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                          No reward claim requests found.
                        </td>
                      </tr>
                    ) : (
                      filteredClaims.map((claim) => {
                        const staffLive = staffMetricsList.find(
                          (m) => m.user.id === claim.staff_id
                        );
                        const liveBal = staffLive
                          ? staffLive.availableReward
                          : claim.available_balance;

                        return (
                          <tr key={claim.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900">{claim.staff_name}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {claim.staff_id}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-extrabold text-fuchsia-700">
                              ₹{fmtINR(claim.claim_amount)}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-slate-700">
                              ₹{fmtINR(claim.status === 'PENDING' ? liveBal : claim.available_balance)}
                            </td>
                            <td className="px-3 py-3 font-mono text-slate-600">
                              {new Date(claim.requested_at).toLocaleString('en-IN')}
                            </td>
                            <td className="px-3 py-3 text-slate-700 max-w-[220px]">
                              {claim.message || <span className="text-slate-400">—</span>}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                                  claim.status === 'APPROVED'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : claim.status === 'REJECTED'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {claim.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {isAdmin && claim.status === 'PENDING' ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenApproveModal(claim)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] shadow-xs"
                                  >
                                    APPROVE
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingClaim(claim);
                                      setRejectReasonInput('');
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[11px] shadow-xs"
                                  >
                                    REJECT
                                  </button>
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-500">
                                  {claim.admin_note ? (
                                    <div>
                                      <span className="font-semibold text-slate-700">
                                        {claim.admin_note}
                                      </span>
                                      {claim.reviewed_at && (
                                        <div className="text-[10px] font-mono text-slate-400">
                                          {new Date(claim.reviewed_at).toLocaleDateString('en-IN')}
                                          {claim.reviewed_by_name
                                            ? ` • ${claim.reviewed_by_name}`
                                            : ''}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span>Pending review</span>
                                  )}
                                </div>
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

      {/* ==================== ENQUIRIES & FOLLOW-UPS TRACKER ==================== */}
      {activeSubView === 'enquiries' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                Leads, Enquiries & Follow-ups ({firmEnquiries.length})
              </h3>
              <p className="text-xs text-slate-500 m-0">
                {isAdmin
                  ? 'All company enquiries across every salesperson.'
                  : 'Private enquiries & follow-ups owned by your account.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEnquiryModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" /> Add Enquiry
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="px-4 py-2.5">Client / Lead</th>
                  {isAdmin && <th className="px-3 py-2.5">Owner</th>}
                  <th className="px-3 py-2.5">Source</th>
                  <th className="px-3 py-2.5">Follow-up Date</th>
                  <th className="px-3 py-2.5 text-right">Est. Value</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {firmEnquiries
                  .filter((e) => effectiveStaffId === 'ALL' || e.owner_id === effectiveStaffId)
                  .map((enq) => {
                    const st = ENQUIRY_STATUS_LABELS[enq.status] || ENQUIRY_STATUS_LABELS.new;
                    return (
                      <tr key={enq.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{enq.clientName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {enq.phone || '—'} {enq.notes ? `• ${enq.notes}` : ''}
                          </div>
                        </td>
                        {isAdmin && (
                          <td className="px-3 py-2.5 text-slate-700 font-semibold">
                            {enq.owner_name}
                          </td>
                        )}
                        <td className="px-3 py-2.5 text-slate-600">{enq.source}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-600">
                          {enq.followUpDate || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-800">
                          ₹{fmtINR(enq.estimatedValue)}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <select
                            value={enq.status}
                            onChange={(e) =>
                              handleUpdateEnquiryStatus(enq.id, e.target.value as ErpEnquiryStatus)
                            }
                            className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="follow_up_pending">Follow-up Pending</option>
                            <option value="follow_up_completed">Follow-up Done</option>
                            <option value="quoted">Quoted</option>
                            <option value="converted">Converted</option>
                            <option value="lost">Lost</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                {firmEnquiries.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6} className="px-4 py-8 text-center text-slate-400">
                      No enquiries logged yet. Click <strong>+ Add Enquiry</strong> to track leads & follow-ups.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ADD ENQUIRY MODAL ==================== */}
      {showEnquiryModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowEnquiryModal(false)}
        >
          <form
            onSubmit={handleAddEnquiry}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 m-0">
                Log New Enquiry / Follow-up (Owner: {activeUser.name})
              </h3>
              <button
                type="button"
                onClick={() => setShowEnquiryModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Client Name *</label>
                <input
                  type="text"
                  required
                  value={enquiryForm.clientName}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, clientName: e.target.value })}
                  placeholder="Customer / Builder name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={enquiryForm.phone}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                  placeholder="+91 98765 00000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Lead Source</label>
                <select
                  value={enquiryForm.source}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, source: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Walk-in">Walk-in</option>
                  <option value="Phone Call">Phone Call</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Referral">Referral</option>
                  <option value="Builder / Site">Builder / Site</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Status</label>
                <select
                  value={enquiryForm.status}
                  onChange={(e) =>
                    setEnquiryForm({ ...enquiryForm, status: e.target.value as ErpEnquiryStatus })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="new">New Enquiry</option>
                  <option value="contacted">Contacted</option>
                  <option value="follow_up_pending">Follow-up Pending</option>
                  <option value="follow_up_completed">Follow-up Completed</option>
                  <option value="quoted">Quoted</option>
                  <option value="converted">Converted</option>
                  <option value="lost">Lost</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Estimated Value (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={enquiryForm.estimatedValue}
                  onChange={(e) =>
                    setEnquiryForm({ ...enquiryForm, estimatedValue: e.target.value })
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Follow-up Date</label>
                <input
                  type="date"
                  value={enquiryForm.followUpDate}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, followUpDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={enquiryForm.notes}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, notes: e.target.value })}
                  placeholder="Requirement details, site location, follow-up notes..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowEnquiryModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
              >
                Save Enquiry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== HIDDEN PRINTABLE A4 VECTOR PDF SHEET ==================== */}
      <div className="hidden">
        <div id="sales-performance-pdf-sheet" className="bg-white text-slate-900 p-6 font-sans">
          <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-start justify-between">
            <div>
              <h1 className="text-xl font-black text-slate-900 m-0">{activeFirm.name}</h1>
              <p className="text-xs text-slate-600 m-0 mt-0.5">
                {pdfTargetUserId
                  ? `Individual Salesperson Performance Report — ${
                      erpState.users.find((u) => u.id === pdfTargetUserId)?.name || ''
                    }`
                  : 'Complete Sales Team Performance Report'}
              </p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <div className="font-bold">
                Period: {dateRange.from} to {dateRange.to}
              </div>
              <div>Generated: {new Date().toLocaleString()}</div>
            </div>
          </div>

          <table className="w-full border-collapse text-xs mb-4">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-2 text-left border border-slate-700">Salesperson</th>
                <th className="p-2 text-right border border-slate-700">Enquiries</th>
                <th className="p-2 text-right border border-slate-700">Estimations</th>
                <th className="p-2 text-right border border-slate-700">Est. Value (₹)</th>
                <th className="p-2 text-right border border-slate-700">Orders</th>
                <th className="p-2 text-right border border-slate-700">Confirmed Sales (₹)</th>
                <th className="p-2 text-right border border-slate-700">Conv %</th>
                <th className="p-2 text-right border border-slate-700">Target ({targetMonth})</th>
              </tr>
            </thead>
            <tbody>
              {pdfRows.map((r) => (
                <tr key={r.user.id}>
                  <td className="p-2 border border-slate-300 font-bold">
                    {r.user.name} ({r.user.role})
                  </td>
                  <td className="p-2 border border-slate-300 text-right">{r.enquiriesReceived}</td>
                  <td className="p-2 border border-slate-300 text-right">{r.estimationsCount}</td>
                  <td className="p-2 border border-slate-300 text-right">
                    ₹{fmtINR(r.estimationsValue)}
                  </td>
                  <td className="p-2 border border-slate-300 text-right font-bold">
                    {r.ordersCount}
                  </td>
                  <td className="p-2 border border-slate-300 text-right font-bold">
                    ₹{fmtINR(r.ordersValue)}
                  </td>
                  <td className="p-2 border border-slate-300 text-right">
                    {r.conversionRate.toFixed(1)}%
                  </td>
                  <td className="p-2 border border-slate-300 text-right">
                    ₹{fmtINR(r.targetAmount)} ({r.targetAchievementPct.toFixed(0)}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-200">
            Generated from {activeFirm.name} ERP • Single Company Database • RBAC Verified
          </div>
        </div>
      </div>

      {/* ==================== FLOATING REWARDS BADGE (MATCHES SCREENSHOT) ==================== */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5 print:hidden">
        {showRewardDetails && (
          <div className="w-80 bg-white rounded-2xl border border-fuchsia-200 shadow-2xl p-4 text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="font-extrabold text-slate-900">
                {isAdmin && effectiveStaffId === 'ALL'
                  ? `Team Rewards Breakdown (${targetMonth})`
                  : `My Rewards (${targetMonth})`}
              </div>
              <button
                type="button"
                onClick={() => setShowRewardDetails(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">Achieved Sales:</span>
                <strong className="text-slate-900">₹{fmtINR(scopedMetrics.achievedAmount)}</strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">Extra Margin Above Base:</span>
                <strong className="text-indigo-700">₹{fmtINR(scopedMetrics.totalMarginEarned)}</strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">Margin Share Reward (40%):</span>
                <strong className="text-fuchsia-700">₹{fmtINR(scopedMetrics.marginReward)}</strong>
              </div>
              {scopedMetrics.commissionReward > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span className="font-sans">Sales Commission:</span>
                  <strong className="text-emerald-700">₹{fmtINR(scopedMetrics.commissionReward)}</strong>
                </div>
              )}
              {scopedMetrics.bonusUnlocked > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span className="font-sans">Target Bonus Unlocked:</span>
                  <strong className="text-amber-600">₹{fmtINR(scopedMetrics.bonusUnlocked)}</strong>
                </div>
              )}
              <div className="flex justify-between text-slate-600 pt-1.5 border-t border-slate-100">
                <span className="font-sans">Total Earned:</span>
                <strong className="text-slate-900">₹{fmtINR(scopedMetrics.totalReward)}</strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">Claimed (Approved):</span>
                <strong className="text-emerald-700">-₹{fmtINR(scopedMetrics.claimedReward)}</strong>
              </div>
              {scopedMetrics.pendingClaimReward > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span className="font-sans">Pending Claim Requests:</span>
                  <strong>₹{fmtINR(scopedMetrics.pendingClaimReward)}</strong>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
                <span className="font-sans font-extrabold text-slate-900">Available Rewards:</span>
                <strong className="text-fuchsia-700 font-black">
                  ₹{fmtINR(scopedMetrics.availableReward)}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={handleOpenClaimModal}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-700 hover:to-purple-700 text-white font-extrabold text-xs shadow-sm"
              >
                CLAIM REWARDS
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRewardDetails(false);
                  setActiveSubView('claim_requests');
                }}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                {isAdmin
                  ? `Review Claim Requests (${pendingClaimsCount} Pending) →`
                  : `View My Rewards History (${visibleClaims.length}) →`}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowRewardDetails(false);
                    setActiveSubView('targets');
                  }}
                  className="w-full py-1.5 rounded-xl text-blue-600 hover:bg-blue-50 font-bold text-[11px]"
                >
                  Configure Staff Targets &amp; Rewards →
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowRewardDetails((v) => !v)}
          className="group flex items-center gap-3.5 pl-4 pr-5 py-2.5 rounded-2xl text-white shadow-xl shadow-fuchsia-700/35 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, #9333ea 0%, #c026d3 55%, #a21caf 100%)',
          }}
          title="Click to view Rewards breakdown"
        >
          {/* Crisp Green Cash Notes Icon */}
          <div className="relative h-9 w-11 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 48 36" className="h-9 w-11 drop-shadow-sm" fill="none">
              <rect
                x="6"
                y="3"
                width="36"
                height="22"
                rx="4"
                transform="rotate(-8 6 3)"
                fill="#4ade80"
                stroke="#14532d"
                strokeWidth="2"
              />
              <rect
                x="5"
                y="9"
                width="38"
                height="23"
                rx="4"
                fill="#22c55e"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <circle cx="24" cy="20.5" r="6.5" fill="#15803d" stroke="#bbf7d0" strokeWidth="1.5" />
              <text
                x="24"
                y="24"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="900"
                fontFamily="system-ui, sans-serif"
              >
                ₹
              </text>
            </svg>
          </div>
          <div className="h-8 w-px bg-white/30" />
          <div className="text-left leading-tight">
            <div className="text-[11px] font-semibold text-fuchsia-100">Rewards</div>
            <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-white">
              ₹{fmtINR(scopedMetrics.availableReward)}
            </div>
          </div>
        </button>
      </div>

      {/* ==================== CLAIM REWARDS CONFIRMATION MODAL ==================== */}
      {showClaimModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowClaimModal(false)}
        >
          <form
            onSubmit={handleSubmitClaim}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-xs"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                <h3 className="text-sm font-extrabold m-0">Claim Rewards Request</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowClaimModal(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-fuchsia-50 border border-fuchsia-200 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-500 font-semibold">Staff Name</div>
                  <div className="text-sm font-extrabold text-slate-900">{activeUser.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-fuchsia-700 font-semibold">
                    Available Balance
                  </div>
                  <div className="text-base font-black font-mono text-fuchsia-700">
                    ₹{fmtINR(myMetrics?.availableReward || 0)}
                  </div>
                </div>
              </div>

              {(myMetrics?.pendingClaimReward || 0) > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                  Pending requests already awaiting approval: ₹
                  {fmtINR(myMetrics?.pendingClaimReward || 0)}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Claim Amount (₹) *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const maxAmt = Math.max(
                        0,
                        Number(
                          (
                            (myMetrics?.availableReward || 0) -
                            (myMetrics?.pendingClaimReward || 0)
                          ).toFixed(2)
                        )
                      );
                      setClaimAmountInput(maxAmt > 0 ? String(maxAmt) : '');
                    }}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    Use Max Available
                  </button>
                </div>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={claimAmountInput}
                  onChange={(e) => setClaimAmountInput(e.target.value)}
                  placeholder="Enter amount to claim"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm font-bold text-slate-900 focus:outline-none focus:border-fuchsia-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Message / Payment Note (Optional)
                </label>
                <textarea
                  rows={3}
                  value={claimMessageInput}
                  onChange={(e) => setClaimMessageInput(e.target.value)}
                  placeholder="e.g., Please transfer to UPI / Bank account..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-fuchsia-500 resize-none"
                />
              </div>

              <div className="text-[11px] text-slate-500">
                Rewards are deducted only after Admin approves your request.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="px-5 py-2 rounded-full bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-50 text-white font-extrabold shadow-sm"
                >
                  {submittingClaim ? 'Submitting...' : 'Submit Claim Request'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADMIN APPROVE & POST TO EXPENSES MODAL ==================== */}
      {isAdmin && approvingClaim && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setApprovingClaim(null)}
        >
          <form
            onSubmit={handleConfirmApproveClaim}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-emerald-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-emerald-700 m-0">
                Approve Reward Claim — {approvingClaim.staff_name}
              </h3>
              <button
                type="button"
                onClick={() => setApprovingClaim(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
              <div className="font-extrabold">
                Amount: ₹{fmtINR(approvingClaim.claim_amount)}
              </div>
              <div className="text-[11px] text-emerald-800">
                Approving deducts this from {approvingClaim.staff_name}&apos;s available rewards and
                automatically creates a <strong>SALES STAFF REWARD</strong> entry in{' '}
                <strong>Company Expenses</strong> (Ref: <span className="font-mono">{approvingClaim.id}</span>).
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Payment Status</label>
                <select
                  value={approvePaymentStatus}
                  onChange={(e) =>
                    setApprovePaymentStatus(e.target.value as 'Paid' | 'Pending')
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                >
                  <option value="Paid">Paid (Settled Now)</option>
                  <option value="Pending">Pending (Payable Later)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={approvePaymentMode}
                  onChange={(e) => setApprovePaymentMode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI / GPay">UPI / GPay</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Admin Note (Optional)</label>
              <input
                type="text"
                value={approveNoteInput}
                onChange={(e) => setApproveNoteInput(e.target.value)}
                placeholder="e.g., Paid via UPI ref #1234"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setApprovingClaim(null)}
                className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm"
              >
                Approve &amp; Post Expense
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADMIN REJECT REASON MODAL ==================== */}
      {isAdmin && rejectingClaim && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRejectingClaim(null)}
        >
          <form
            onSubmit={handleConfirmRejectClaim}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-rose-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-rose-700 m-0">
                Reject Reward Claim — {rejectingClaim.staff_name}
              </h3>
              <button
                type="button"
                onClick={() => setRejectingClaim(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
              Rejecting claim of <strong>₹{fmtINR(rejectingClaim.claim_amount)}</strong>. No
              rewards will be deducted from {rejectingClaim.staff_name}&apos;s balance.
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Rejection Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                autoFocus
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                placeholder="Enter reason for rejecting this claim..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-rose-500 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRejectingClaim(null)}
                className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

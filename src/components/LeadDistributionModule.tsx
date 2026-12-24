import React, { useEffect, useMemo, useRef, useState } from 'react';
import Tesseract from 'tesseract.js';
import {
  UploadCloud,
  Users,
  Sparkles,
  UserPlus,
  Trash2,
  Phone,
  FileImage,
  Send,
  CheckCircle2,
  LayoutDashboard,
  SlidersHorizontal,
  Search,
  ArrowLeft,
  X,
  Share2,
  BarChart3,
  Download,
  Printer,
  AlertTriangle,
  RotateCcw,
  Wallet,
  Plus,
  Eye,
  FileText,
  FileSpreadsheet,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import {
  addLeadCostTransaction,
  deleteLeadCostTransaction,
  loadErpState,
  saveErpState,
  type ErpLeadCostTransaction,
  type ErpNotification,
  type ErpState,
  type ErpUser,
} from '../lib/erpStore';
import { playNotificationChime } from '../lib/greetingUtils';
import { NumericInput } from './NumericInput';

const CRM_ALERT_STORAGE_KEY = 'NSDW_CRM_LEAD_ALERTS_V1';

interface LeadDistributionModuleProps {
  users: ErpUser[];
  onClose?: () => void;
  onErpStateUpdated?: (nextState: ErpState) => void;
}

interface AssigneeItem {
  id: string;
  name: string;
  username?: string;
  role: string;
  isCustom?: boolean;
}

const STORAGE_KEY = 'NSDW_LEAD_DISTRIBUTION_RECORDS_V1';

interface ExtractedLead {
  id: string;
  phone: string;
  source: string;
  rawText: string;
  status: 'Pending Review' | 'Assigned';
  assignedToId?: string;
  assignedTo?: string;
  createdAt?: string;
  distributedAt?: string;
  crmSynced?: boolean;
}

interface SavedDistributionState {
  leads: ExtractedLead[];
  customEmployees: AssigneeItem[];
  selectedIds: string[];
}

const loadSavedDistributionState = (): SavedDistributionState | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
};

export const LeadDistributionModule: React.FC<LeadDistributionModuleProps> = ({
  users,
  onClose,
  onErpStateUpdated,
}) => {
  const erpAssignees = useMemo<AssigneeItem[]>(
    () =>
      users
        .filter((u) => u.active)
        .map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          role: u.role,
          isCustom: false,
        })),
    [users]
  );

  const [initialSaved] = useState<SavedDistributionState | null>(() =>
    loadSavedDistributionState()
  );

  const [customEmployees, setCustomEmployees] = useState<AssigneeItem[]>(
    () => initialSaved?.customEmployees || []
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (initialSaved?.selectedIds && initialSaved.selectedIds.length > 0) {
      return initialSaved.selectedIds;
    }
    return users.filter((u) => u.active && u.role !== 'Admin').map((u) => u.id);
  });

  useEffect(() => {
    setSelectedIds((prev) => {
      const allValidIds = new Set([
        ...erpAssignees.map((u) => u.id),
        ...customEmployees.map((u) => u.id),
      ]);
      const kept = prev.filter((id) => allValidIds.has(id));
      if (kept.length > 0) return kept;
      const salesIds = erpAssignees.filter((u) => u.role !== 'Admin').map((u) => u.id);
      return salesIds.length > 0 ? salesIds : erpAssignees.map((u) => u.id);
    });
  }, [erpAssignees, customEmployees]);

  const allEmployees = useMemo(
    () => [...erpAssignees, ...customEmployees],
    [erpAssignees, customEmployees]
  );
  const activeAssignees = useMemo(
    () => allEmployees.filter((emp) => selectedIds.includes(emp.id)),
    [allEmployees, selectedIds]
  );

  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'workspace' | 'staff' | 'leads' | 'lead_cost' | 'report'
  >('dashboard');
  const [leadCostTxs, setLeadCostTxs] = useState<ErpLeadCostTransaction[]>(
    () => loadErpState().leadCostTransactions || []
  );
  const [leadCostForm, setLeadCostForm] = useState({
    transactionType: 'Ad Spend',
    amount: '',
    platform: 'Meta Ads',
    campaign: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'UPI',
    reference: '',
  });
  const [leadCostMsg, setLeadCostMsg] = useState<string>('');
  const [leadCostDateFilter, setLeadCostDateFilter] = useState<
    'all' | 'today' | 'yesterday' | 'last7' | 'month' | 'custom'
  >('all');
  const [leadCostFromDate, setLeadCostFromDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [leadCostToDate, setLeadCostToDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [staffFilter, setStaffFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<
    'all' | 'today' | 'yesterday' | 'last7' | 'month' | 'last_month' | 'year' | 'custom'
  >('all');
  const [reportCategory, setReportCategory] = useState<
    'ALL' | 'expenditure' | 'staff' | 'sources'
  >('ALL');
  const [showReportPreview, setShowReportPreview] = useState<boolean>(true);
  const [leadReportSection, setLeadReportSection] = useState<'dashboard' | 'center'>('dashboard');
  const reportPreviewRef = useRef<HTMLDivElement>(null);
  const [customFromDate, setCustomFromDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [customToDate, setCustomToDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [newEmployee, setNewEmployee] = useState('');
  const [leads, setLeads] = useState<ExtractedLead[]>(() => initialSaved?.leads || []);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [crmSyncMsg, setCrmSyncMsg] = useState<string | null>(null);
  const [duplicateAlert, setDuplicateAlert] = useState<{
    count: number;
    items: Array<{ phone: string; owner: string }>;
  } | null>(null);
  const assignments = useMemo(
    () => leads.filter((l) => l.status === 'Assigned' && Boolean(l.assignedToId)),
    [leads]
  );

  useEffect(() => {
    try {
      const payload: SavedDistributionState = {
        leads,
        customEmployees,
        selectedIds,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [leads, customEmployees, selectedIds]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Extract Indian mobile numbers (handles spaces/hyphens like +91 75007 62115)
  function extractNumbers(text: string): string[] {
    const matches =
      text.match(/(?<!\d)(?:\+?91[ \t-]?)?[6-9](?:[ \t-]?\d){9}(?!\d)/g) || [];
    return [...new Set(matches.map((n) => n.replace(/\D/g, '').slice(-10)))];
  }

  async function analyseScreenshots(files: File[]) {
    if (!files.length) return;
    setLoading(true);
    setCrmSyncMsg(null);
    setDuplicateAlert(null);
    setProgress('Analysing screenshots...');
    const extracted: ExtractedLead[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await Tesseract.recognize(files[i], 'eng', {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(
                `Analysing image ${i + 1}/${files.length}: ${Math.round(m.progress * 100)}%`
              );
            }
          },
        });
        const text = result.data.text || '';
        const numbers = extractNumbers(text);
        numbers.forEach((phone) => {
          extracted.push({
            id: phone,
            phone,
            source: files[i].name,
            rawText: text,
            status: 'Pending Review',
            createdAt: new Date().toISOString(),
          });
        });
      } catch (error) {
        console.error('OCR error:', error);
      }
    }

    // Check against existing Lead Distribution records & CRM leads
    const crmOwnerByPhone = new Map<string, string>();
    try {
      const rawCrm = localStorage.getItem('leads');
      if (rawCrm) {
        const crmLeads: Array<Record<string, unknown>> = JSON.parse(rawCrm);
        crmLeads.forEach((cl) => {
          const p = String(cl.phone || '').replace(/\D/g, '').slice(-10);
          if (p) crmOwnerByPhone.set(p, String(cl.owner_name || 'CRM'));
        });
      }
    } catch {
      // ignore
    }

    const existingMap = new Map<string, string>();
    leads.forEach((l) => {
      existingMap.set(l.phone, l.assignedTo || 'Pending List');
    });

    const seenInBatch = new Set<string>();
    const duplicates: Array<{ phone: string; owner: string }> = [];
    const unique: ExtractedLead[] = [];

    extracted.forEach((l) => {
      if (existingMap.has(l.phone)) {
        duplicates.push({
          phone: l.phone,
          owner: existingMap.get(l.phone) || 'Already Saved',
        });
        return;
      }
      if (crmOwnerByPhone.has(l.phone)) {
        duplicates.push({
          phone: l.phone,
          owner: `${crmOwnerByPhone.get(l.phone)} (CRM)`,
        });
        return;
      }
      if (seenInBatch.has(l.phone)) {
        duplicates.push({ phone: l.phone, owner: 'Duplicate in Screenshot' });
        return;
      }
      seenInBatch.add(l.phone);
      unique.push(l);
    });

    if (unique.length > 0) {
      setLeads((previous) => [...previous, ...unique]);
    }

    if (duplicates.length > 0) {
      setDuplicateAlert({ count: duplicates.length, items: duplicates });
    }

    setLoading(false);
    setProgress(
      `Analysis completed: ${unique.length} new lead(s) added` +
        (duplicates.length > 0 ? `, ${duplicates.length} repeat number(s) skipped.` : '.')
    );
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files || []).filter((file) =>
      file.type.startsWith('image/')
    );
    if (droppedFiles.length) {
      analyseScreenshots(droppedFiles);
    }
  }

  function toggleAssignee(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function addCustomEmployee() {
    const name = newEmployee.trim();
    if (!name || allEmployees.some((e) => e.name.toLowerCase() === name.toLowerCase())) return;
    const custom: AssigneeItem = {
      id: `custom-${Date.now()}`,
      name,
      role: 'Custom',
      isCustom: true,
    };
    setCustomEmployees((prev) => [...prev, custom]);
    setSelectedIds((prev) => [...prev, custom.id]);
    setNewEmployee('');
  }

  function removeCustomEmployee(id: string) {
    setCustomEmployees((prev) => prev.filter((e) => e.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  }

  function distributeLeads() {
    if (!activeAssignees.length || !leads.length) return;
    const hasPending = leads.some((l) => l.status !== 'Assigned' || !l.assignedToId);
    if (!hasPending) return;
    setCrmSyncMsg(null);
    const nowIso = new Date().toISOString();

    // Track current counts so new pending leads balance equally without touching already-assigned leads
    const counts = new Map<string, number>();
    activeAssignees.forEach((a) => {
      counts.set(
        a.id,
        leads.filter((l) => l.status === 'Assigned' && l.assignedToId === a.id).length
      );
    });

    const updated: ExtractedLead[] = leads.map((lead) => {
      if (lead.status === 'Assigned' && lead.assignedToId) {
        return lead;
      }
      let target = activeAssignees[0];
      let minCount = counts.get(target.id) ?? 0;
      for (let i = 1; i < activeAssignees.length; i++) {
        const candidate = activeAssignees[i];
        const c = counts.get(candidate.id) ?? 0;
        if (c < minCount) {
          minCount = c;
          target = candidate;
        }
      }
      counts.set(target.id, minCount + 1);
      return {
        ...lead,
        assignedToId: target.id,
        assignedTo: target.name,
        status: 'Assigned',
        distributedAt: nowIso,
      };
    });
    setLeads(updated);
  }

  function undoUnsentDistribution() {
    if (unsyncedAssignedCount === 0) return;
    setCrmSyncMsg(null);
    setLeads((prev) =>
      prev.map((lead) =>
        lead.status === 'Assigned' && !lead.crmSynced
          ? {
              ...lead,
              status: 'Pending Review',
              assignedToId: undefined,
              assignedTo: undefined,
              distributedAt: undefined,
            }
          : lead
      )
    );
  }

  function removeLead(id: string) {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  function clearAllRecords() {
    if (!leads.length) return;
    setLeads([]);
    setCrmSyncMsg(null);
  }

  function pushAssignedLeadsToCrm() {
    if (!assignments.length) return;
    try {
      const raw = localStorage.getItem('leads');
      const existingLeads: Array<Record<string, unknown>> = raw ? JSON.parse(raw) : [];
      const existingPhones = new Set(
        existingLeads.map((l) => String(l.phone || '').replace(/\D/g, '').slice(-10))
      );
      const todayIso = new Date().toISOString().split('T')[0];
      let addedCount = 0;
      const newEntries: Array<Record<string, unknown>> = [];
      const byRecipient = new Map<string, { name: string; phones: string[] }>();

      assignments.forEach((lead, idx) => {
        const cleanPhone = lead.phone.replace(/\D/g, '').slice(-10);
        if (!cleanPhone || existingPhones.has(cleanPhone)) return;
        existingPhones.add(cleanPhone);
        addedCount++;
        const recipientId = lead.assignedToId || 'user-admin-1';
        const recipientName = lead.assignedTo || 'Owner / Admin';
        if (!byRecipient.has(recipientId)) {
          byRecipient.set(recipientId, { name: recipientName, phones: [] });
        }
        byRecipient.get(recipientId)!.phones.push(cleanPhone);

        newEntries.push({
          id: `lead-ocr-${Date.now()}-${idx}`,
          name: `Lead ${cleanPhone}`,
          phone: cleanPhone,
          source: 'Admin',
          status: 'New',
          score: 50,
          actions: [],
          startDate: todayIso,
          followUpDate: todayIso,
          followUpStage: 0,
          notes: `Imported from ${lead.source}`,
          owner_id: recipientId,
          owner_name: recipientName,
          isUnread: true,
          createdAt: new Date().toISOString(),
        });
      });

      localStorage.setItem('leads', JSON.stringify([...newEntries, ...existingLeads]));
      window.dispatchEvent(new Event('nsdw-crm-leads-updated'));

      // Create ERP & CRM notification alerts for each assigned staff/admin
      if (byRecipient.size > 0) {
        const nowIso = new Date().toISOString();
        try {
          const freshErp = loadErpState();
          const newNotifs: ErpNotification[] = [];
          byRecipient.forEach((info, recipientId) => {
            const preview = info.phones.slice(0, 3).join(', ');
            const more = info.phones.length > 3 ? ` +${info.phones.length - 3} more` : '';
            newNotifs.push({
              id: `notif-lead-${Date.now()}-${recipientId}`,
              firmId: freshErp.activeFirmId,
              recipientUserId: recipientId,
              title: 'New CRM Leads Assigned',
              message: `Admin sent ${info.phones.length} new lead(s) to your CRM (${preview}${more}).`,
              kind: 'info',
              read: false,
              createdAt: nowIso,
            });
          });
          const nextErp: ErpState = {
            ...freshErp,
            notifications: [...newNotifs, ...(freshErp.notifications || [])].slice(0, 100),
          };
          saveErpState(nextErp);
          onErpStateUpdated?.(nextErp);
          playNotificationChime();
        } catch {
          // ignore ERP notification error
        }

        try {
          const rawAlerts = localStorage.getItem(CRM_ALERT_STORAGE_KEY);
          const existingAlerts: Array<Record<string, unknown>> = rawAlerts
            ? JSON.parse(rawAlerts)
            : [];
          const crmAlerts: Array<Record<string, unknown>> = [];
          byRecipient.forEach((info, recipientId) => {
            crmAlerts.push({
              id: `crm-alert-${Date.now()}-${recipientId}`,
              recipientUserId: recipientId,
              recipientName: info.name,
              count: info.phones.length,
              phones: info.phones,
              assignedAt: nowIso,
              read: false,
            });
          });
          localStorage.setItem(
            CRM_ALERT_STORAGE_KEY,
            JSON.stringify([...crmAlerts, ...existingAlerts].slice(0, 50))
          );
        } catch {
          // ignore CRM alert storage error
        }
      }

      setLeads((prev) =>
        prev.map((l) => (l.status === 'Assigned' ? { ...l, crmSynced: true } : l))
      );
      setCrmSyncMsg(
        addedCount > 0
          ? `Sent ${addedCount} new lead(s) to CRM Active Leads & notified ${byRecipient.size} staff account(s)!`
          : 'All distributed phone numbers already exist in CRM Active Leads.'
      );
    } catch {
      setCrmSyncMsg('Failed to sync leads to CRM storage.');
    }
  }

  function employeeCount(employeeId: string) {
    return assignments.filter((lead) => lead.assignedToId === employeeId).length;
  }

  const assignedCount = assignments.length;
  const crmSyncedCount = useMemo(() => leads.filter((l) => l.crmSynced).length, [leads]);
  const unsyncedAssignedCount = useMemo(
    () => leads.filter((l) => l.status === 'Assigned' && !l.crmSynced).length,
    [leads]
  );
  const pendingCount = leads.length - assignedCount;
  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const toLocalDateStr = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    const todayStr = toLocalDateStr(now);
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(now.getDate() - 1);
    const yesterdayStr = toLocalDateStr(yesterdayDate);
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    const weekAgoStr = toLocalDateStr(weekAgo);
    const monthPrefix = todayStr.slice(0, 7);
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthPrefix = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;
    const yearPrefix = todayStr.slice(0, 4);

    return leads.filter((l) => {
      if (staffFilter !== 'ALL' && (l.assignedToId || 'PENDING') !== staffFilter) return false;

      if (dateFilter !== 'all') {
        const rawDate = l.distributedAt || l.createdAt;
        if (!rawDate) return false;
        const leadDateStr = toLocalDateStr(new Date(rawDate));
        if (dateFilter === 'today' && leadDateStr !== todayStr) return false;
        if (dateFilter === 'yesterday' && leadDateStr !== yesterdayStr) return false;
        if (dateFilter === 'last7' && leadDateStr < weekAgoStr) return false;
        if (dateFilter === 'month' && !leadDateStr.startsWith(monthPrefix)) return false;
        if (dateFilter === 'last_month' && !leadDateStr.startsWith(lastMonthPrefix)) return false;
        if (dateFilter === 'year' && !leadDateStr.startsWith(yearPrefix)) return false;
        if (dateFilter === 'custom') {
          if (customFromDate && leadDateStr < customFromDate) return false;
          if (customToDate && leadDateStr > customToDate) return false;
        }
      }

      if (!q) return true;
      return (
        l.phone.toLowerCase().includes(q) ||
        (l.assignedTo || '').toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, staffFilter, dateFilter, customFromDate, customToDate]);

  const headerLeads =
    activeTab === 'leads' || activeTab === 'report' ? filteredLeads : leads;
  const headerTotalCount = headerLeads.length;
  const headerAssignedCount = headerLeads.filter(
    (l) => l.status === 'Assigned' && Boolean(l.assignedToId)
  ).length;
  const headerPendingCount = headerTotalCount - headerAssignedCount;

  const totalAdSpend = useMemo(
    () => leadCostTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
    [leadCostTxs]
  );

  const filteredLeadCostTxs = useMemo(() => {
    if (leadCostDateFilter === 'all') return leadCostTxs;
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yesterdayStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
    const last7 = new Date(now);
    last7.setDate(now.getDate() - 6);
    const last7Str = `${last7.getFullYear()}-${String(last7.getMonth() + 1).padStart(2, '0')}-${String(last7.getDate()).padStart(2, '0')}`;
    const monthPrefix = todayStr.slice(0, 7);

    return leadCostTxs.filter((tx) => {
      const d = (tx.date || tx.createdAt.slice(0, 10)).slice(0, 10);
      if (leadCostDateFilter === 'today') return d === todayStr;
      if (leadCostDateFilter === 'yesterday') return d === yesterdayStr;
      if (leadCostDateFilter === 'last7') return d >= last7Str && d <= todayStr;
      if (leadCostDateFilter === 'month') return d.startsWith(monthPrefix);
      if (leadCostDateFilter === 'custom') {
        if (leadCostFromDate && d < leadCostFromDate) return false;
        if (leadCostToDate && d > leadCostToDate) return false;
        return true;
      }
      return true;
    });
  }, [leadCostTxs, leadCostDateFilter, leadCostFromDate, leadCostToDate]);

  const filteredAdSpend = useMemo(
    () => filteredLeadCostTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
    [filteredLeadCostTxs]
  );

  const leadReportAnalytics = useMemo(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yesterdayStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
    const last7 = new Date(now);
    last7.setDate(now.getDate() - 6);
    const last7Str = `${last7.getFullYear()}-${String(last7.getMonth() + 1).padStart(2, '0')}-${String(last7.getDate()).padStart(2, '0')}`;
    const monthPrefix = todayStr.slice(0, 7);
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthPrefix = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;
    const yearPrefix = todayStr.slice(0, 4);

    const periodCostTxs = leadCostTxs.filter((tx) => {
      if (dateFilter === 'all') return true;
      const d = (tx.date || tx.createdAt.slice(0, 10)).slice(0, 10);
      if (dateFilter === 'today') return d === todayStr;
      if (dateFilter === 'yesterday') return d === yesterdayStr;
      if (dateFilter === 'last7') return d >= last7Str && d <= todayStr;
      if (dateFilter === 'month') return d.startsWith(monthPrefix);
      if (dateFilter === 'last_month') return d.startsWith(lastMonthPrefix);
      if (dateFilter === 'year') return d.startsWith(yearPrefix);
      if (dateFilter === 'custom') {
        if (customFromDate && d < customFromDate) return false;
        if (customToDate && d > customToDate) return false;
        return true;
      }
      return true;
    });

    const totalLeadSpend = periodCostTxs.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const assignedCount = filteredLeads.filter(
      (l) => l.status === 'Assigned' && Boolean(l.assignedToId)
    ).length;
    const crmSyncedCount = filteredLeads.filter((l) => l.crmSynced).length;
    const costPerLead = filteredLeads.length > 0 ? totalLeadSpend / filteredLeads.length : 0;
    const costPerSyncedLead = crmSyncedCount > 0 ? totalLeadSpend / crmSyncedCount : 0;

    // Month-over-Month Expenditure Comparison
    const monthMap = new Map<string, { month: string; count: number; spend: number }>();
    for (const tx of periodCostTxs) {
      const month = (tx.date || tx.createdAt || '').slice(0, 7) || 'Unknown';
      const entry = monthMap.get(month) || { month, count: 0, spend: 0 };
      entry.count += 1;
      entry.spend += Number(tx.amount) || 0;
      monthMap.set(month, entry);
    }
    const sortedAsc = Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));
    const monthlyComparison = sortedAsc
      .map((m, idx) => {
        const prev = idx > 0 ? sortedAsc[idx - 1].spend : 0;
        const delta = idx > 0 ? m.spend - prev : 0;
        const deltaPct = idx > 0 && prev > 0 ? (delta / prev) * 100 : null;
        return { ...m, delta, deltaPct };
      })
      .reverse();

    // Platform / Source Expenditure Comparison
    const platMap = new Map<string, { platform: string; count: number; spend: number }>();
    for (const tx of periodCostTxs) {
      const plat = tx.platform || 'Other';
      const entry = platMap.get(plat) || { platform: plat, count: 0, spend: 0 };
      entry.count += 1;
      entry.spend += Number(tx.amount) || 0;
      platMap.set(plat, entry);
    }
    const platformComparison = Array.from(platMap.values()).sort((a, b) => b.spend - a.spend);

    return {
      periodCostTxsCount: periodCostTxs.length,
      totalLeadSpend,
      assignedCount,
      crmSyncedCount,
      costPerLead,
      costPerSyncedLead,
      monthlyComparison,
      platformComparison,
    };
  }, [leadCostTxs, filteredLeads, dateFilter, customFromDate, customToDate]);

  const sidebarItems: Array<{
    id: 'dashboard' | 'workspace' | 'staff' | 'leads' | 'lead_cost' | 'report';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'workspace', label: 'Working Interface', icon: SlidersHorizontal },
    { id: 'staff', label: 'Connected Staff', icon: Users, badge: activeAssignees.length },
    { id: 'leads', label: 'Extracted Leads', icon: Phone, badge: leads.length },
    {
      id: 'lead_cost',
      label: 'Lead Cost',
      icon: Wallet,
      badge: totalAdSpend > 0 ? `₹${totalAdSpend.toLocaleString('en-IN')}` : undefined,
    },
    { id: 'report', label: 'Report', icon: BarChart3 },
  ];

  const handleExportReportCsv = () => {
    const rows = [
      ['SL', 'Mobile Number', 'Source', 'Assigned To', 'CRM Synced', 'Date'],
      ...filteredLeads.map((l, idx) => [
        String(idx + 1),
        l.phone,
        `"${(l.source || '').replace(/"/g, '""')}"`,
        `"${(l.assignedTo || 'Pending').replace(/"/g, '""')}"`,
        l.crmSynced ? 'Yes' : 'No',
        `"${l.distributedAt || l.createdAt || ''}"`,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lead-distribution-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLeadReportPdfExport = (
    categoryOverride?: 'ALL' | 'expenditure' | 'staff' | 'sources'
  ) => {
    const cat = categoryOverride ?? reportCategory;
    const titleMap: Record<'ALL' | 'expenditure' | 'staff' | 'sources', string> = {
      ALL: 'Lead Distribution — Complete Report',
      expenditure: 'Overall Expenditure & Lead Comparison',
      staff: 'Staff-Wise Distribution & Cost Share',
      sources: 'Screenshot / Source Breakdown',
    };
    const reportTitle = titleMap[cat];
    const fmt = (n: number) =>
      (Number(n) || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    const staffLabel =
      staffFilter === 'ALL'
        ? `All Staff (${allEmployees.length})`
        : staffFilter === 'PENDING'
          ? 'Pending Only'
          : allEmployees.find((e) => e.id === staffFilter)?.name || staffFilter;

    const expSection =
      cat === 'ALL' || cat === 'expenditure'
        ? `
        <div class="kpis">
          <div class="kpi"><div class="k-lbl">Total Lead / Ad Expenditure</div><div class="k-val">₹${fmt(leadReportAnalytics.totalLeadSpend)}</div><div class="k-sub">${leadReportAnalytics.periodCostTxsCount} transactions</div></div>
          <div class="kpi"><div class="k-lbl">Total Leads</div><div class="k-val">${filteredLeads.length}</div><div class="k-sub">${leadReportAnalytics.assignedCount} assigned · ${leadReportAnalytics.crmSyncedCount} CRM synced</div></div>
          <div class="kpi"><div class="k-lbl">Cost Per Lead (CPL)</div><div class="k-val">₹${fmt(leadReportAnalytics.costPerLead)}</div><div class="k-sub">Spend ÷ ${filteredLeads.length} leads</div></div>
          <div class="kpi"><div class="k-lbl">Cost Per CRM Lead</div><div class="k-val">₹${fmt(leadReportAnalytics.costPerSyncedLead)}</div><div class="k-sub">Spend ÷ ${leadReportAnalytics.crmSyncedCount} CRM synced</div></div>
        </div>
        <h2>Monthly Expenditure Comparison</h2>
        <table>
          <thead><tr><th>Month</th><th class="num">Transactions</th><th class="num">Spend (₹)</th></tr></thead>
          <tbody>
            ${
              leadReportAnalytics.monthlyComparison.length === 0
                ? '<tr><td colspan="3" style="text-align:center;color:#64748b">No transactions in period</td></tr>'
                : leadReportAnalytics.monthlyComparison
                    .map(
                      (m) =>
                        `<tr><td><strong>${m.month}</strong></td><td class="num">${m.count}</td><td class="num">₹${fmt(m.spend)}</td></tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
        <h2>Platform Expenditure Comparison</h2>
        <table>
          <thead><tr><th>Platform</th><th class="num">Transactions</th><th class="num">Spend (₹)</th></tr></thead>
          <tbody>
            ${
              leadReportAnalytics.platformComparison.length === 0
                ? '<tr><td colspan="3" style="text-align:center;color:#64748b">No platform spend in period</td></tr>'
                : leadReportAnalytics.platformComparison
                    .map(
                      (p) =>
                        `<tr><td><strong>${p.platform}</strong></td><td class="num">${p.count}</td><td class="num">₹${fmt(p.spend)}</td></tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>`
        : '';

    const staffSection =
      cat === 'ALL' || cat === 'staff'
        ? `
        <h2>Staff-Wise Distribution &amp; Cost Share (${filteredLeads.length} Leads)</h2>
        <table>
          <thead><tr><th>Staff Name</th><th>Role</th><th class="num">Assigned</th><th class="num">CRM Synced</th><th class="num">Est. Ad Cost Share (₹)</th><th class="num">Share %</th></tr></thead>
          <tbody>
            ${allEmployees
              .map((emp) => {
                const empLeads = filteredLeads.filter((l) => l.assignedToId === emp.id);
                const synced = empLeads.filter((l) => l.crmSynced).length;
                const pct =
                  filteredLeads.length > 0
                    ? Math.round((empLeads.length / filteredLeads.length) * 100)
                    : 0;
                const estCost = empLeads.length * leadReportAnalytics.costPerLead;
                return `<tr><td><strong>${emp.name}</strong></td><td>${emp.role}</td><td class="num">${empLeads.length}</td><td class="num">${synced}</td><td class="num">₹${fmt(estCost)}</td><td class="num">${pct}%</td></tr>`;
              })
              .join('')}
          </tbody>
        </table>`
        : '';

    const sourceNames = Array.from(new Set(filteredLeads.map((l) => l.source || 'Unknown')));
    const sourcesSection =
      cat === 'ALL' || cat === 'sources'
        ? `
        <h2>Screenshot / Source Breakdown</h2>
        <table>
          <thead><tr><th>Source File</th><th class="num">Extracted</th><th class="num">Assigned</th><th class="num">CRM Synced</th></tr></thead>
          <tbody>
            ${
              sourceNames.length === 0
                ? '<tr><td colspan="4" style="text-align:center;color:#64748b">No leads found</td></tr>'
                : sourceNames
                    .map((src) => {
                      const srcLeads = filteredLeads.filter((l) => (l.source || 'Unknown') === src);
                      const assigned = srcLeads.filter((l) => l.assignedToId).length;
                      const synced = srcLeads.filter((l) => l.crmSynced).length;
                      return `<tr><td><strong>${src}</strong></td><td class="num">${srcLeads.length}</td><td class="num">${assigned}</td><td class="num">${synced}</td></tr>`;
                    })
                    .join('')
            }
          </tbody>
        </table>`
        : '';

    const win = window.open('', '_blank', 'width=1000,height=750');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!doctype html>
<html>
<head>
  <title>${reportTitle}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; }
    .hdr { display: flex; justify-content: space-between; border-bottom: 2px solid #1e2235; padding-bottom: 10px; margin-bottom: 14px; }
    .hdr h1 { margin: 0; font-size: 18px; color: #1e2235; }
    .meta { font-size: 11px; color: #475569; }
    h2 { font-size: 13px; margin: 16px 0 6px; color: #1e2235; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; background: #f8fafc; }
    .k-lbl { font-size: 10px; font-weight: 700; color: #475569; }
    .k-val { font-size: 15px; font-weight: 900; font-family: monospace; margin-top: 2px; }
    .k-sub { font-size: 10px; color: #64748b; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 10px; }
    th { background: #f1f5f9; text-align: left; padding: 7px 8px; border-bottom: 1px solid #cbd5e1; font-weight: 700; }
    td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
    .num { text-align: right; font-family: monospace; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="meta"><strong>NATIONAL STEEL DOORS &amp; WINDOWS</strong> · Lead Distribution System</div>
      <h1>${reportTitle}</h1>
      <div class="meta">Filter: ${dateFilter.toUpperCase()} · Staff: ${staffLabel} · Generated ${new Date().toLocaleString()}</div>
    </div>
    <div class="meta" style="text-align:right">${filteredLeads.length} Leads</div>
  </div>
  ${expSection}
  ${staffSection}
  ${sourcesSection}
</body>
</html>`);
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 250);
  };

  return (
    <div className="relative min-h-screen w-full bg-[#f3f6fc] text-[#182235] overflow-x-hidden">
      {/* Left Sidebar (Store Pro Theme) */}
      <aside className="fixed top-0 left-0 bottom-0 w-[240px] z-40 bg-[#1e2235] text-slate-200 flex flex-col justify-between p-4 select-none overflow-y-auto border-r border-white/10">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-1 pb-4 border-b border-white/10">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
              <Share2 className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight truncate">
                Lead Distribution
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase truncate">
                ADMIN OCR SUITE
              </div>
            </div>
          </div>

          <nav className="space-y-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                    isActive
                      ? 'bg-[#363c57] text-white border border-white/15 shadow-sm'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 border border-white/20 text-slate-200 shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Close Lead Distribution & Return to ERP"
            className="fixed bottom-5 left-4 z-[9999] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/95 hover:bg-rose-600 text-white text-xs font-extrabold shadow-xl border border-white/15 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to ERP</span>
            <X className="h-3.5 w-3.5 ml-0.5 opacity-80" />
          </button>
        )}
      </aside>

      {/* Main Content */}
      <main className="ml-[240px] min-h-screen p-6 space-y-5">
      {/* Header + Summary Pills */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 m-0">
            LEAD MANAGEMENT SYSTEM
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5 mb-0">
            NATIONAL STEEL DOORS &amp; WINDOWS — Connected with Staff &amp; Admin Accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
            Total: {headerTotalCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            Assigned: {headerAssignedCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
            Pending: {headerPendingCount}
          </span>
        </div>
      </div>

      {/* DASHBOARD VIEW */}
      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Total Leads</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Extracted &amp; Saved</div>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-emerald-700 uppercase">Assigned</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">{assignedCount}</div>
              <div className="text-[11px] text-emerald-600 mt-0.5">
                {leads.length > 0 ? Math.round((assignedCount / leads.length) * 100) : 0}% distributed
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-amber-700 uppercase">Pending</div>
              <div className="text-2xl font-extrabold text-amber-700 mt-1">{pendingCount}</div>
              <div className="text-[11px] text-amber-600 mt-0.5">Waiting distribution</div>
            </div>
            <div className="bg-white rounded-2xl border border-blue-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-blue-700 uppercase">CRM Synced</div>
              <div className="text-2xl font-extrabold text-blue-700 mt-1">{crmSyncedCount}</div>
              <div className="text-[11px] text-blue-600 mt-0.5">Live in Staff CRM</div>
            </div>
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs">
              <div className="text-[11px] font-bold text-indigo-700 uppercase">Active Staff</div>
              <div className="text-2xl font-extrabold text-indigo-700 mt-1">
                {activeAssignees.length}
              </div>
              <div className="text-[11px] text-indigo-600 mt-0.5">
                of {allEmployees.length} total accounts
              </div>
            </div>
          </div>

          {/* Staff Distribution Progress & Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 m-0">
                  Staff-Wise Lead Allocation
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('workspace')}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Open Working Interface →
                </button>
              </div>
              <div className="space-y-3">
                {allEmployees.map((emp) => {
                  const count = employeeCount(emp.id);
                  const synced = leads.filter(
                    (l) => l.assignedToId === emp.id && l.crmSynced
                  ).length;
                  const pct = assignedCount > 0 ? Math.round((count / assignedCount) * 100) : 0;
                  return (
                    <div key={emp.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {emp.name}{' '}
                          <span className="text-[10px] font-semibold text-slate-400">
                            ({emp.role})
                          </span>
                        </span>
                        <span className="font-mono font-bold text-slate-700">
                          {count} Leads ({pct}%) •{' '}
                          <span className="text-blue-600">{synced} CRM</span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900 m-0">
                  Quick Actions
                </h2>
                <p className="text-xs text-slate-500 m-0">
                  Upload new screenshots, auto-distribute equally to Staff &amp; Admin, and push leads to CRM.
                </p>
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('workspace')}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2"
                  >
                    <UploadCloud className="h-4 w-4" /> Upload &amp; Extract Screenshots
                  </button>
                  <button
                    type="button"
                    onClick={distributeLeads}
                    disabled={loading || pendingCount === 0 || !activeAssignees.length}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-2"
                  >
                    <Sparkles className="h-4 w-4" /> Auto Distribute Equally
                  </button>
                  {assignedCount > 0 && (
                    <button
                      type="button"
                      onClick={pushAssignedLeadsToCrm}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-2"
                    >
                      <Send className="h-4 w-4" /> Send All to CRM Leads
                    </button>
                  )}
                </div>
                {crmSyncMsg && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{crmSyncMsg}</span>
                  </div>
                )}
              </div>
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                All extracted &amp; distributed records are auto-saved locally.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WORKING INTERFACE: UPLOAD SCREENSHOTS + LEAD SUMMARY & DISTRIBUTION */}
      {activeTab === 'workspace' && (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
          <UploadCloud className="h-4 w-4 text-blue-600" />
          1. Upload Screenshots
        </h2>

        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-7 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-blue-600 bg-blue-50'
              : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
          }`}
        >
          <FileImage className="h-8 w-8 mx-auto text-blue-600 mb-2" />
          <p className="text-sm font-bold text-slate-800 m-0">
            {isDragging
              ? 'Drop screenshots here...'
              : 'Drag & drop screenshots here, or click to choose files'}
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-0">
            Supports multiple image files (PNG, JPG, etc.) — extracts Indian mobile numbers automatically
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              analyseScreenshots(Array.from(e.target.files || []));
              e.target.value = '';
            }}
          />
        </div>

        {progress && (
          <div
            className={`text-xs font-bold px-3 py-2 rounded-lg border ${
              loading
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {progress}
          </div>
        )}

        {duplicateAlert && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-amber-800">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  Repeat Same Number Alert: {duplicateAlert.count} number
                  {duplicateAlert.count === 1 ? '' : 's'} already exist and skipped!
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateAlert(null)}
                className="text-amber-700 hover:text-amber-950 p-0.5 rounded"
                title="Dismiss alert"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {duplicateAlert.items.map((item, idx) => (
                <span
                  key={`${item.phone}-${idx}`}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 font-mono text-[11px] font-bold text-amber-900"
                >
                  {item.phone} — <span className="font-sans text-amber-700">{item.owner}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* 2. CONNECTED STAFF TAB (Full Width) */}
      {activeTab === 'staff' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
              <Users className="h-4 w-4 text-indigo-600" />
              2. Connected Staff &amp; Admin ({activeAssignees.length}/{allEmployees.length} selected)
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSelectedIds(allEmployees.map((e) => e.id))}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                All
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    allEmployees.filter((e) => e.role !== 'Admin').map((e) => e.id)
                  )
                }
                className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
              >
                Staff Only
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              value={newEmployee}
              onChange={(e) => setNewEmployee(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addCustomEmployee();
              }}
              placeholder="Optional: Add extra telecaller name"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={addCustomEmployee}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <UserPlus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {allEmployees.map((emp) => {
              const checked = selectedIds.includes(emp.id);
              return (
                <label
                  key={emp.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    checked
                      ? 'bg-blue-50/70 border-blue-300 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAssignee(emp.id)}
                      className="h-4 w-4 accent-blue-600 rounded"
                    />
                    <span className="truncate font-bold">{emp.name}</span>
                    {emp.username && (
                      <span className="text-[10px] font-mono text-slate-400">
                        @{emp.username}
                      </span>
                    )}
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        emp.role === 'Admin'
                          ? 'bg-blue-100 text-blue-700'
                          : emp.role === 'Sales'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {emp.role}
                    </span>
                  </div>
                  {emp.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        removeCustomEmployee(emp.id);
                      }}
                      className="text-rose-500 hover:text-rose-700 p-1 rounded"
                      title="Remove custom telecaller"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* WORKING INTERFACE: LEAD SUMMARY & DISTRIBUTION (Full Width) */}
      {activeTab === 'workspace' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              3. Lead Summary &amp; 4. Distribution
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={distributeLeads}
                disabled={loading || pendingCount === 0 || !activeAssignees.length}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-colors"
              >
                AUTO DISTRIBUTE EQUALLY
              </button>
              {unsyncedAssignedCount > 0 && (
                <button
                  type="button"
                  onClick={undoUnsentDistribution}
                  className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                  title="Undo distribution for leads not yet sent to CRM"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Undo ({unsyncedAssignedCount})
                </button>
              )}
              {assignedCount > 0 && (
                <button
                  type="button"
                  onClick={pushAssignedLeadsToCrm}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <Send className="h-3.5 w-3.5" /> Send to CRM Leads
                </button>
              )}
            </div>
          </div>

          {crmSyncMsg && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{crmSyncMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500">Total Unique</div>
              <div className="text-lg font-extrabold text-slate-900">{leads.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[11px] font-semibold text-emerald-700">Assigned</div>
              <div className="text-lg font-extrabold text-emerald-800">{assignedCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-[11px] font-semibold text-amber-700">Pending</div>
              <div className="text-lg font-extrabold text-amber-800">
                {leads.length - assignedCount}
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
            {activeAssignees.map((emp) => (
              <div
                key={emp.id}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs"
              >
                <span className="font-bold text-slate-900">
                  {emp.name}{' '}
                  <span className="text-[10px] font-semibold text-slate-500">({emp.role})</span>
                </span>
                <span className="font-extrabold text-blue-700">
                  {employeeCount(emp.id)} Leads
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Extracted Leads Table (Dedicated Side Tab) */}
      {activeTab === 'leads' && (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
            <Phone className="h-4 w-4 text-blue-600" />
            5. Extracted Leads ({filteredLeads.length}/{leads.length}) — Auto-Saved
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search phone / staff..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Staff</option>
              <option value="PENDING">Pending Only</option>
              {allEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
            <select
              value={dateFilter}
              onChange={(e) =>
                setDateFilter(
                  e.target.value as 'all' | 'today' | 'yesterday' | 'last7' | 'month' | 'custom'
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="last7">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Date to Date</option>
            </select>
            {dateFilter === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customFromDate}
                  onChange={(e) => setCustomFromDate(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-slate-700"
                />
                <span className="text-[11px] font-bold text-slate-500">to</span>
                <input
                  type="date"
                  value={customToDate}
                  onChange={(e) => setCustomToDate(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-slate-700"
                />
              </div>
            )}
            {(staffFilter !== 'ALL' || dateFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStaffFilter('ALL');
                  setDateFilter('all');
                  setSearchQuery('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-bold">SL</th>
                <th className="py-2.5 px-3 font-bold">Mobile Number</th>
                <th className="py-2.5 px-3 font-bold">Source</th>
                <th className="py-2.5 px-3 font-bold">Assigned To</th>
                <th className="py-2.5 px-3 font-bold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeads.map((lead, index) => (
                <tr key={lead.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-mono text-slate-500">{index + 1}</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                    {lead.phone}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{lead.source}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        lead.assignedTo
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {lead.assignedTo || 'Pending'}
                    </span>
                    {lead.crmSynced && (
                      <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                        CRM
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                    {lead.distributedAt
                      ? new Date(lead.distributedAt).toLocaleString([], {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : lead.createdAt
                      ? new Date(lead.createdAt).toLocaleString([], {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </td>
                </tr>
              ))}
              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                    No matching leads found. Upload screenshots or adjust your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
      {/* REPORT TAB */}
      {activeTab === 'report' && (
        <div className="space-y-5">
          {/* 2-Section Switcher Bar (matching Main Reports Pattern) */}
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLeadReportSection('dashboard')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  leadReportSection === 'dashboard'
                    ? 'bg-[#0b2343] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                1. Report Dashboard
              </button>
              <button
                type="button"
                onClick={() => setLeadReportSection('center')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  leadReportSection === 'center'
                    ? 'bg-[#0b2343] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                2. Report Center
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                {dateFilter === 'today'
                  ? 'Today'
                  : dateFilter === 'yesterday'
                    ? 'Yesterday'
                    : dateFilter === 'last7'
                      ? 'This Week'
                      : dateFilter === 'month'
                        ? 'This Month'
                        : dateFilter === 'last_month'
                          ? 'Last Month'
                          : dateFilter === 'year'
                            ? 'This Year'
                            : dateFilter === 'custom'
                              ? 'Custom'
                              : 'All Time'}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                Live Data
              </span>
            </div>
          </div>

          {leadReportSection === 'center' && (
            <>
          {/* Reports Center Card — Matches Main ERP Reports Center */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#182235] m-0">Reports Center</h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  Business intelligence &amp; lead reporting
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                Live Data
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-xs font-extrabold text-slate-900">Generate your report</div>
                <div className="text-[11px] text-slate-500">
                  Select a date range to get started.
                </div>
              </div>

              {/* Date Preset Pill Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1 bg-slate-50 border border-slate-200 rounded-2xl p-1">
                {(
                  [
                    { id: 'today', label: 'Today' },
                    { id: 'yesterday', label: 'Yesterday' },
                    { id: 'last7', label: 'This Week' },
                    { id: 'month', label: 'This Month' },
                    { id: 'last_month', label: 'Last Month' },
                    { id: 'year', label: 'This Year' },
                    { id: 'all', label: 'All Time' },
                    { id: 'custom', label: 'Custom' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDateFilter(p.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      dateFilter === p.id
                        ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {dateFilter === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">From</label>
                    <input
                      type="date"
                      value={customFromDate}
                      onChange={(e) => setCustomFromDate(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-semibold text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">To</label>
                    <input
                      type="date"
                      value={customToDate}
                      onChange={(e) => setCustomToDate(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-semibold text-slate-700"
                    />
                  </div>
                </div>
              )}

              {/* Report Category & Staff View */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Report category
                  </label>
                  <select
                    value={reportCategory}
                    onChange={(e) =>
                      setReportCategory(
                        e.target.value as 'ALL' | 'expenditure' | 'staff' | 'sources'
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white font-semibold text-slate-800"
                  >
                    <option value="ALL">All Reports</option>
                    <option value="expenditure">Overall Expenditure &amp; CPL</option>
                    <option value="staff">Staff-Wise Distribution &amp; Cost Share</option>
                    <option value="sources">Screenshot / Source Breakdown</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Staff View
                  </label>
                  <select
                    value={staffFilter}
                    onChange={(e) => setStaffFilter(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white font-semibold text-slate-800"
                  >
                    <option value="ALL">All Staff ({allEmployees.length})</option>
                    <option value="PENDING">Pending Only</option>
                    {allEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Full-Width Preview Report Button */}
              <button
                type="button"
                onClick={() => {
                  setShowReportPreview(true);
                  window.requestAnimationFrame(() => {
                    reportPreviewRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  });
                }}
                className="w-full py-3 rounded-xl bg-[#0f172a] hover:bg-slate-800 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Eye className="h-4 w-4" />
                Preview Report ({filteredLeads.length} records)
              </button>
            </div>

            {/* Export Center */}
            <div className="space-y-2.5 pt-1">
              <div className="text-xs font-extrabold text-slate-900">Export Center</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleLeadReportPdfExport()}
                  className="text-left p-4 rounded-2xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50/30 transition-all space-y-1.5 cursor-pointer"
                >
                  <div className="h-8 w-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">PDF Export</div>
                  <div className="text-xs text-slate-500">
                    {reportCategory === 'ALL'
                      ? 'Print-ready complete Report Library PDF'
                      : reportCategory === 'expenditure'
                        ? 'Overall Expenditure & Lead Comparison PDF'
                        : reportCategory === 'staff'
                          ? 'Staff-Wise Distribution & Cost Share PDF'
                          : 'Screenshot / Source Breakdown PDF'}
                  </div>
                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-700">
                    PDF
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportReportCsv}
                  className="text-left p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all space-y-1.5 cursor-pointer"
                >
                  <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">Excel Export</div>
                  <div className="text-xs text-slate-500">Editable data with lead &amp; spend details</div>
                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-700">
                    XLSX / CSV
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Report Library */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="text-sm font-extrabold text-slate-900 m-0">Report Library</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {(
                [
                  {
                    id: 'expenditure',
                    title: 'Overall Expenditure & Lead Comparison',
                    subtitle: 'Ad expenditure, Cost Per Lead (CPL), monthly & platform breakdown',
                    icon: TrendingUp,
                    iconCls: 'bg-blue-50 text-blue-600',
                  },
                  {
                    id: 'staff',
                    title: 'Staff-Wise Distribution & Cost Share',
                    subtitle: 'Assigned leads, CRM synced count, and ad cost allocation per staff',
                    icon: Users,
                    iconCls: 'bg-emerald-50 text-emerald-600',
                  },
                  {
                    id: 'sources',
                    title: 'Screenshot / Source Breakdown',
                    subtitle: 'Extracted leads, assignment, and CRM sync by source file',
                    icon: FileImage,
                    iconCls: 'bg-amber-50 text-amber-600',
                  },
                ] as const
              ).map((card) => {
                const Icon = card.icon;
                const isActive = reportCategory === card.id;
                return (
                  <div
                    key={card.id}
                    onClick={() => {
                      setReportCategory(card.id);
                      setShowReportPreview(true);
                      window.requestAnimationFrame(() => {
                        reportPreviewRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      });
                    }}
                    className={`w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isActive ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconCls}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 truncate">
                          {card.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{card.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReportCategory(card.id);
                          handleLeadReportPdfExport(card.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                        title={`Export ${card.title} as PDF`}
                      >
                        <FileText className="h-3 w-3" /> PDF
                      </button>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
            </>
          )}

          {((leadReportSection === 'center' && showReportPreview) || leadReportSection === 'dashboard') && (
            <div ref={reportPreviewRef} className="space-y-5 scroll-mt-4">
              {(leadReportSection === 'dashboard' || reportCategory === 'ALL' || reportCategory === 'expenditure') && (
                <>
          {/* Overall Expenditure & Comparison KPI Strip */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#182235] m-0">
                Overall Expenditure &amp; Lead Comparison
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-0">
                Ad expenditure vs Extracted leads, CRM synced leads, Cost Per Lead (CPL) &amp; staff allocation
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-[11px] font-bold text-indigo-700">Total Lead / Ad Expenditure</div>
                <div className="text-xl font-black font-mono text-indigo-900 mt-1">
                  ₹{leadReportAnalytics.totalLeadSpend.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-indigo-700 mt-0.5">
                  {leadReportAnalytics.periodCostTxsCount} transactions
                </div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-700">Total Leads (Assigned)</div>
                <div className="text-xl font-black font-mono text-emerald-900 mt-1">
                  {filteredLeads.length}
                </div>
                <div className="text-[11px] text-emerald-700 mt-0.5">
                  {leadReportAnalytics.assignedCount} assigned · {leadReportAnalytics.crmSyncedCount} CRM synced
                </div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-bold text-amber-700">Cost Per Lead (CPL)</div>
                <div className="text-xl font-black font-mono text-amber-900 mt-1">
                  ₹{leadReportAnalytics.costPerLead.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-amber-700 mt-0.5">
                  Spend ÷ {filteredLeads.length} leads
                </div>
              </div>
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-[11px] font-bold text-rose-700">Cost Per CRM Lead</div>
                <div className="text-xl font-black font-mono text-rose-900 mt-1">
                  ₹{leadReportAnalytics.costPerSyncedLead.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-rose-700 mt-0.5">
                  Spend ÷ {leadReportAnalytics.crmSyncedCount} CRM synced
                </div>
              </div>
            </div>
          </div>

          {/* Monthly & Platform Expenditure Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-[#182235] m-0">
                Monthly Expenditure Comparison
              </h3>
              {leadReportAnalytics.monthlyComparison.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center m-0">
                  No lead/ad transactions recorded for this date range.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(() => {
                    const maxSpend = Math.max(
                      1,
                      ...leadReportAnalytics.monthlyComparison.map((m) => m.spend)
                    );
                    return leadReportAnalytics.monthlyComparison.map((m) => {
                      const pct = Math.round((m.spend / maxSpend) * 100);
                      return (
                        <div
                          key={m.month}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-extrabold text-[#182235]">{m.month}</span>
                              <span className="text-slate-500 ml-2">({m.count} txns)</span>
                            </div>
                            <div className="flex items-center gap-2 font-mono">
                              {m.deltaPct !== null && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    m.delta > 0
                                      ? 'bg-rose-100 text-rose-700'
                                      : m.delta < 0
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {m.delta >= 0 ? '+' : ''}
                                  {m.deltaPct.toFixed(1)}% vs prev
                                </span>
                              )}
                              <strong className="text-indigo-700">
                                ₹{m.spend.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </strong>
                            </div>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-[#182235] m-0">
                Platform Expenditure Comparison
              </h3>
              {leadReportAnalytics.platformComparison.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center m-0">
                  No platform spend recorded for this date range.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(() => {
                    const maxPlatSpend = Math.max(
                      1,
                      ...leadReportAnalytics.platformComparison.map((p) => p.spend)
                    );
                    return leadReportAnalytics.platformComparison.map((p) => {
                      const pct = Math.round((p.spend / maxPlatSpend) * 100);
                      const sharePct =
                        leadReportAnalytics.totalLeadSpend > 0
                          ? Math.round((p.spend / leadReportAnalytics.totalLeadSpend) * 100)
                          : 0;
                      return (
                        <div
                          key={p.platform}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-extrabold text-[#182235]">{p.platform}</span>
                              <span className="text-slate-500 ml-2">
                                {p.count} txns · {sharePct}% share
                              </span>
                            </div>
                            <strong className="font-mono text-emerald-700">
                              ₹{p.spend.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </strong>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </div>

                </>
              )}

              {(leadReportSection === 'dashboard' || reportCategory === 'ALL' || reportCategory === 'staff') && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              Staff-Wise Distribution &amp; Cost Share Summary ({filteredLeads.length} Leads)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">Staff Name</th>
                    <th className="py-2.5 px-3 font-bold">Role</th>
                    <th className="py-2.5 px-3 font-bold text-right">Assigned Leads</th>
                    <th className="py-2.5 px-3 font-bold text-right">CRM Synced</th>
                    <th className="py-2.5 px-3 font-bold text-right">Est. Ad Cost Share (₹)</th>
                    <th className="py-2.5 px-3 font-bold text-right">Share %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allEmployees.map((emp) => {
                    const empLeads = filteredLeads.filter((l) => l.assignedToId === emp.id);
                    const synced = empLeads.filter((l) => l.crmSynced).length;
                    const pct =
                      filteredLeads.length > 0
                        ? Math.round((empLeads.length / filteredLeads.length) * 100)
                        : 0;
                    const estCostShare = empLeads.length * leadReportAnalytics.costPerLead;
                    const isSelected = staffFilter === emp.id;
                    return (
                      <tr
                        key={emp.id}
                        className={isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-900">{emp.name}</td>
                        <td className="py-2.5 px-3 text-slate-600">{emp.role}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {empLeads.length}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700">
                          {synced}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-700">
                          ₹{estCostShare.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-600">
                          {pct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
              )}

          {(leadReportSection === 'dashboard' || reportCategory === 'ALL' || reportCategory === 'sources') && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 m-0">
              Screenshot / Source Breakdown
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">Source File</th>
                    <th className="py-2.5 px-3 font-bold text-right">Extracted</th>
                    <th className="py-2.5 px-3 font-bold text-right">Assigned</th>
                    <th className="py-2.5 px-3 font-bold text-right">CRM Synced</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Array.from(new Set(filteredLeads.map((l) => l.source))).map((src) => {
                    const srcLeads = filteredLeads.filter((l) => l.source === src);
                    const srcAssigned = srcLeads.filter((l) => l.status === 'Assigned').length;
                    const srcSynced = srcLeads.filter((l) => l.crmSynced).length;
                    return (
                      <tr key={src} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-medium text-slate-800">{src}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          {srcLeads.length}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                          {srcAssigned}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700">
                          {srcSynced}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredLeads.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        No leads found for the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 6: LEAD COST — ADD TRANSACTION & HISTORY ==================== */}
      {activeTab === 'lead_cost' && (
        <div className="space-y-6">
          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Total Ad Spend</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                ₹{totalAdSpend.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Auto-synced to Expenses (LEAD / AD SPEND)</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Transactions</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{leadCostTxs.length}</div>
              <div className="text-[11px] text-slate-400 mt-1">Recorded ad / lead entries</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Cost Per Lead (CPL)</div>
              <div className="text-2xl font-black text-indigo-600 mt-1">
                ₹{leads.length > 0 ? Math.round(totalAdSpend / leads.length).toLocaleString('en-IN') : '0'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Across {leads.length} extracted leads</div>
            </div>
          </div>

          {leadCostMsg && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
              <span>{leadCostMsg}</span>
              <button type="button" onClick={() => setLeadCostMsg('')} className="text-emerald-700 underline">
                Dismiss
              </button>
            </div>
          )}

          {/* Add Transaction Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Lead Cost – Add Transaction</h2>
                <p className="text-xs text-slate-500">Advertising Expense · Saved transaction updates total spend &amp; Expenses</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                New transaction
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = addLeadCostTransaction({
                  transactionType: leadCostForm.transactionType,
                  amount: Number(leadCostForm.amount),
                  platform: leadCostForm.platform,
                  campaign: leadCostForm.campaign,
                  date: leadCostForm.date,
                  paymentMethod: leadCostForm.paymentMethod,
                  reference: leadCostForm.reference,
                });
                if (!res.ok || !res.nextState) {
                  setLeadCostMsg(res.error || 'Could not save transaction.');
                  return;
                }
                setLeadCostTxs(res.nextState.leadCostTransactions || []);
                onErpStateUpdated?.(res.nextState);
                setLeadCostForm((p) => ({ ...p, amount: '', campaign: '', reference: '' }));
                setLeadCostMsg('Advertising transaction saved & synced to Expenses!');
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Transaction Type</label>
                <select
                  value={leadCostForm.transactionType}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, transactionType: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Ad Spend">Ad Spend</option>
                  <option value="Campaign Boost">Campaign Boost</option>
                  <option value="Lead Agency">Lead Agency</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Amount (₹) *</label>
                <NumericInput
                  type="number"
                  min={1}
                  required
                  placeholder="2000"
                  value={leadCostForm.amount}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, amount: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Platform</label>
                <select
                  value={leadCostForm.platform}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, platform: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Meta Ads">Meta Ads</option>
                  <option value="Google Ads">Google Ads</option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube Ads">YouTube Ads</option>
                  <option value="Justdial">Justdial</option>
                  <option value="IndiaMART">IndiaMART</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Campaign</label>
                <input
                  placeholder="e.g. Kerala Steel Windows"
                  value={leadCostForm.campaign}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, campaign: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={leadCostForm.date}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Payment Method</label>
                <select
                  value={leadCostForm.paymentMethod}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank">Bank</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Reference / Transaction ID (Optional)</label>
                <input
                  placeholder="Transaction ID"
                  value={leadCostForm.reference}
                  onChange={(e) => setLeadCostForm((p) => ({ ...p, reference: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Save Transaction
                </button>
              </div>
            </form>
          </div>

          {/* Transaction History */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Transaction History ({filteredLeadCostTxs.length})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={leadCostDateFilter}
                  onChange={(e) =>
                    setLeadCostDateFilter(
                      e.target.value as 'all' | 'today' | 'yesterday' | 'last7' | 'month' | 'custom'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="last7">Last 7 Days</option>
                  <option value="month">This Month</option>
                  <option value="custom">Pick Date</option>
                </select>
                {leadCostDateFilter === 'custom' && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={leadCostFromDate}
                      onChange={(e) => setLeadCostFromDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-slate-700"
                      title="From Date"
                    />
                    <span className="text-xs text-slate-400 font-bold">to</span>
                    <input
                      type="date"
                      value={leadCostToDate}
                      onChange={(e) => setLeadCostToDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-slate-700"
                      title="To Date"
                    />
                  </div>
                )}
                <span className="text-xs font-bold text-emerald-700 ml-1">
                  Total spent: ₹{filteredAdSpend.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            {filteredLeadCostTxs.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No advertising transactions found for the selected date filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Campaign</th>
                      <th className="px-4 py-3">Method / Ref</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLeadCostTxs.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-slate-600">{tx.date}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {tx.platform} <span className="text-[11px] font-normal text-slate-500">({tx.transactionType})</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{tx.campaign || '-'}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {tx.paymentMethod}{tx.reference ? ` · ${tx.reference}` : ''}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700">
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              const res = deleteLeadCostTransaction(tx.id);
                              if (res.ok && res.nextState) {
                                setLeadCostTxs(res.nextState.leadCostTransactions || []);
                                onErpStateUpdated?.(res.nextState);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-extrabold">
                      <td colSpan={4} className="px-4 py-3 text-slate-900">
                        Total spent
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-700">
                        ₹{filteredAdSpend.toLocaleString('en-IN')}
                      </td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      </main>
    </div>
  );
};

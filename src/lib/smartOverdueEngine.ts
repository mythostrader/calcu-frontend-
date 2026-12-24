import { loadErpState, saveErpState, type ErpNotification, type ErpUser } from './erpStore';

export const OVERDUE_ALERT_STATE_KEY = 'nsdw_smart_overdue_state_v1';
export const OVERDUE_ALERT_LOGS_KEY = 'nsdw_smart_overdue_logs_v1';
export const OVERDUE_ALERT_EVENT = 'nsdw-smart-overdue-updated';

export type OverdueSeverityLevel =
  | 'due_today'
  | 'overdue_1d'
  | 'escalated_2d'
  | 'critical_3d';

export interface OverdueLeadTracker {
  leadId: string;
  lastCycleKey: string;
  lastNotifiedAt: string;
  nextAlertAt: string;
  lastLevel: OverdueSeverityLevel;
}

export interface OverdueNotificationLog {
  id: string;
  leadId: string;
  leadName: string;
  phone: string;
  staffId: string;
  staffName: string;
  alertLevel: OverdueSeverityLevel;
  alertLevelLabel: string;
  notifiedAt: string;
  deliveryStatus: 'Delivered' | 'Scheduled';
  completionStatus: 'Pending' | 'Completed';
}

export interface OverdueEngineMeta {
  lastRunAt: string;
  nextRunAt: string;
  trackers: Record<string, OverdueLeadTracker>;
}

export interface CrmLeadLite {
  id: string | number;
  name?: string;
  phone?: string;
  place?: string;
  status?: string;
  startDate?: string;
  date?: string;
  followUpDate?: string;
  followUpStage?: number;
  owner_id?: string;
  owner_name?: string;
  ownerName?: string;
  assignedTo?: string;
  notes?: string;
  history?: Array<{
    id?: string;
    date?: string;
    type?: string;
    title?: string;
    text?: string;
  }>;
}

export interface ClassifiedOverdueLead {
  lead: CrmLeadLite;
  leadId: string;
  staffId: string;
  staffName: string;
  overdueDays: number;
  level: OverdueSeverityLevel;
  levelLabel: string;
  lastFollowUpDate: string;
  nextFollowUpDate: string;
  lastRemarks: string;
  lastNotifiedAt?: string;
  nextAlertAt?: string;
}

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

export function getLevelLabel(level: OverdueSeverityLevel): string {
  switch (level) {
    case 'due_today':
      return 'Due Today (Staff)';
    case 'overdue_1d':
      return '1-Day Overdue Reminder';
    case 'escalated_2d':
      return '2-Day Admin Escalation';
    case 'critical_3d':
      return '3+ Days Critical Overdue';
  }
}

export function resolveLeadStaff(
  lead: CrmLeadLite,
  users: ErpUser[]
): { staffId: string; staffName: string } {
  const byId = lead.owner_id ? users.find((u) => u.id === lead.owner_id) : undefined;
  const staffName =
    lead.owner_name ||
    lead.ownerName ||
    lead.assignedTo ||
    byId?.name ||
    'Unassigned';
  const staffId = lead.owner_id || byId?.id || staffName;
  return { staffId, staffName };
}

export function loadOverdueEngineMeta(): OverdueEngineMeta {
  try {
    const raw = localStorage.getItem(OVERDUE_ALERT_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OverdueEngineMeta>;
      return {
        lastRunAt: parsed.lastRunAt || '',
        nextRunAt: parsed.nextRunAt || '',
        trackers: parsed.trackers || {},
      };
    }
  } catch {
    // ignore
  }
  return { lastRunAt: '', nextRunAt: '', trackers: {} };
}

export function loadOverdueLogs(): OverdueNotificationLog[] {
  try {
    const raw = localStorage.getItem(OVERDUE_ALERT_LOGS_KEY);
    return raw ? (JSON.parse(raw) as OverdueNotificationLog[]) : [];
  } catch {
    return [];
  }
}

export function classifyOverdueLeads(
  leads: CrmLeadLite[],
  users: ErpUser[],
  now: Date = new Date()
): ClassifiedOverdueLead[] {
  const meta = loadOverdueEngineMeta();
  const todayMidnight = new Date(now);
  todayMidnight.setHours(0, 0, 0, 0);

  const results: ClassifiedOverdueLead[] = [];

  for (const lead of leads) {
    if (!lead || !lead.followUpDate) continue;
    if (lead.status === 'Closed' || lead.status === 'Dead Lead' || lead.status === 'Fake Lead') {
      continue;
    }

    const cleanDate = String(lead.followUpDate).slice(0, 10);
    const fuDate = new Date(`${cleanDate}T00:00:00`);
    if (Number.isNaN(fuDate.getTime())) continue;

    const diffDays = Math.round((todayMidnight.getTime() - fuDate.getTime()) / 86400000);
    if (diffDays < 0) continue; // future follow-up

    let level: OverdueSeverityLevel = 'due_today';
    if (diffDays === 1) level = 'overdue_1d';
    else if (diffDays === 2) level = 'escalated_2d';
    else if (diffDays >= 3) level = 'critical_3d';

    const leadId = String(lead.id);
    const { staffId, staffName } = resolveLeadStaff(lead, users);
    const history = Array.isArray(lead.history) ? lead.history : [];
    const lastContact = history.find((h) => h.type !== 'system' && h.type !== 'Admin Report') || history[0];
    const tracker = meta.trackers[leadId];

    results.push({
      lead,
      leadId,
      staffId,
      staffName,
      overdueDays: diffDays,
      level,
      levelLabel: getLevelLabel(level),
      lastFollowUpDate: lastContact?.date || lead.startDate || lead.date || '—',
      nextFollowUpDate: cleanDate,
      lastRemarks: lastContact?.text || lead.notes || 'No remarks recorded yet',
      lastNotifiedAt: tracker?.lastNotifiedAt,
      nextAlertAt: tracker?.nextAlertAt,
    });
  }

  return results.sort((a, b) => b.overdueDays - a.overdueDays);
}

/**
 * Runs the automatic 12-hour overdue alert scheduler.
 * Safe to invoke from background intervals even when CRM is closed or Admin/Staff are not viewing CRM.
 * Never duplicates leads or modifies existing CRM lead records.
 */
export function runSmartOverdueScheduler(now: Date = new Date()): {
  classified: ClassifiedOverdueLead[];
  newAlertsSent: number;
  meta: OverdueEngineMeta;
} {
  let leads: CrmLeadLite[] = [];
  try {
    const rawLeads = localStorage.getItem('leads');
    leads = rawLeads ? (JSON.parse(rawLeads) as CrmLeadLite[]) : [];
  } catch {
    leads = [];
  }

  const erpState = loadErpState();
  const users = erpState.users || [];
  const adminUsers = users.filter((u) => u.role === 'Admin' || u.role === 'Owner');
  const classified = classifyOverdueLeads(leads, users, now);
  const meta = loadOverdueEngineMeta();
  const logs = loadOverdueLogs();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();

  const activeOverdueIds = new Set(classified.map((c) => c.leadId));
  let logsChanged = false;

  // Mark logs as Completed when lead is no longer overdue/active
  const updatedLogs = logs.map((log) => {
    if (log.completionStatus === 'Pending' && !activeOverdueIds.has(log.leadId)) {
      logsChanged = true;
      return { ...log, completionStatus: 'Completed' as const };
    }
    return log;
  });

  // Clean up trackers for completed leads so future overdue cycles start fresh
  for (const trackedId of Object.keys(meta.trackers)) {
    if (!activeOverdueIds.has(trackedId)) {
      delete meta.trackers[trackedId];
    }
  }

  const newNotifications: ErpNotification[] = [];
  let newAlertsSent = 0;

  for (const item of classified) {
    const dueMidnightMs = new Date(`${item.nextFollowUpDate}T00:00:00`).getTime();
    const cycleIndex = Math.max(0, Math.floor((nowMs - dueMidnightMs) / TWELVE_HOURS_MS));
    const cycleKey = `${item.nextFollowUpDate}:${item.level}:c${cycleIndex}`;
    const existingTracker = meta.trackers[item.leadId];

    // Prevent duplicate notifications within the same 12-hour reminder cycle
    if (existingTracker && existingTracker.lastCycleKey === cycleKey) {
      continue;
    }

    const nextAlertIso = new Date(nowMs + TWELVE_HOURS_MS).toISOString();
    meta.trackers[item.leadId] = {
      leadId: item.leadId,
      lastCycleKey: cycleKey,
      lastNotifiedAt: nowIso,
      nextAlertAt: nextAlertIso,
      lastLevel: item.level,
    };

    updatedLogs.unshift({
      id: `ov-log-${item.leadId}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      leadId: item.leadId,
      leadName: item.lead.name || `Lead ${item.lead.phone || item.leadId}`,
      phone: item.lead.phone || '',
      staffId: item.staffId,
      staffName: item.staffName,
      alertLevel: item.level,
      alertLevelLabel: item.levelLabel,
      notifiedAt: nowIso,
      deliveryStatus: 'Delivered',
      completionStatus: 'Pending',
    });
    logsChanged = true;
    newAlertsSent += 1;

    // Dispatch ERP notifications to responsible staff and/or Admin based on escalation level
    const recipientIds = new Set<string>();
    const matchedStaff = users.find((u) => u.id === item.staffId || u.name === item.staffName);
    if (matchedStaff) recipientIds.add(matchedStaff.id);

    if (item.level === 'escalated_2d' || item.level === 'critical_3d') {
      for (const adm of adminUsers) {
        recipientIds.add(adm.id);
      }
    }

    for (const recipientUserId of recipientIds) {
      newNotifications.push({
        id: `notif-ov-${item.leadId}-${recipientUserId}-${nowMs}`,
        firmId: erpState.activeFirmId,
        recipientUserId,
        title:
          item.level === 'critical_3d'
            ? `CRITICAL OVERDUE (${item.overdueDays}d): ${item.lead.name || item.leadId}`
            : item.level === 'escalated_2d'
              ? `2-Day Admin Escalation: ${item.lead.name || item.leadId}`
              : item.level === 'overdue_1d'
                ? `1-Day Overdue Reminder: ${item.lead.name || item.leadId}`
                : `Follow-up Due Today: ${item.lead.name || item.leadId}`,
        message: `Staff: ${item.staffName} • Customer: ${item.lead.name || 'Lead'} (${item.lead.phone || 'No phone'}) • Scheduled: ${item.nextFollowUpDate}`,
        createdAt: nowIso,
        read: false,
      });
    }
  }

  meta.lastRunAt = nowIso;
  meta.nextRunAt = new Date(nowMs + TWELVE_HOURS_MS).toISOString();

  try {
    localStorage.setItem(OVERDUE_ALERT_STATE_KEY, JSON.stringify(meta));
    if (logsChanged) {
      localStorage.setItem(OVERDUE_ALERT_LOGS_KEY, JSON.stringify(updatedLogs.slice(0, 300)));
    }
  } catch {
    // ignore storage errors
  }

  if (newNotifications.length > 0) {
    saveErpState({
      ...erpState,
      notifications: [...newNotifications, ...(erpState.notifications || [])].slice(0, 200),
    });
  }

  if (newAlertsSent > 0 || logsChanged) {
    window.dispatchEvent(new Event(OVERDUE_ALERT_EVENT));
  }

  return { classified, newAlertsSent, meta };
}

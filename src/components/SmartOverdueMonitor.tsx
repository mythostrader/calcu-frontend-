import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  History,
  RefreshCw,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { ErpUser } from '../lib/erpStore';
import {
  classifyOverdueLeads,
  loadOverdueEngineMeta,
  loadOverdueLogs,
  OVERDUE_ALERT_EVENT,
  runSmartOverdueScheduler,
  type ClassifiedOverdueLead,
  type CrmLeadLite,
  type OverdueNotificationLog,
  type OverdueSeverityLevel,
} from '../lib/smartOverdueEngine';

interface SmartOverdueMonitorProps {
  leads: CrmLeadLite[];
  allUsers: ErpUser[];
  isAdmin: boolean;
  onOpenLead: (leadId: string | number) => void;
  onCompleteFollowUp: (payload: {
    leadId: string | number;
    remarks: string;
    status: string;
    nextFollowUpDate: string;
    completedAtIso: string;
  }) => void;
  onReassignLead?: (leadId: string | number, user: ErpUser) => void;
}

const formatDateTime = (iso?: string) => {
  if (!iso) return 'Not yet run';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const SmartOverdueMonitor: React.FC<SmartOverdueMonitorProps> = ({
  leads,
  allUsers,
  isAdmin,
  onOpenLead,
  onCompleteFollowUp,
  onReassignLead,
}) => {
  const [subTab, setSubTab] = useState<'monitor' | 'history'>('monitor');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | OverdueSeverityLevel>('all');
  const [meta, setMeta] = useState(() => loadOverdueEngineMeta());
  const [logs, setLogs] = useState<OverdueNotificationLog[]>(() => loadOverdueLogs());

  // Follow-up completion modal state
  const [completingItem, setCompletingItem] = useState<ClassifiedOverdueLead | null>(null);
  const [completionRemarks, setCompletionRemarks] = useState<string>('');
  const [completionStatus, setCompletionStatus] = useState<string>('In Progress');
  const [completionNextDate, setCompletionNextDate] = useState<string>('');

  // Reassign modal state
  const [reassignItem, setReassignItem] = useState<ClassifiedOverdueLead | null>(null);
  const [reassignUserId, setReassignUserId] = useState<string>('');

  useEffect(() => {
    const refresh = () => {
      setMeta(loadOverdueEngineMeta());
      setLogs(loadOverdueLogs());
    };
    window.addEventListener(OVERDUE_ALERT_EVENT, refresh);
    return () => window.removeEventListener(OVERDUE_ALERT_EVENT, refresh);
  }, []);

  const classified = useMemo(
    () => classifyOverdueLeads(leads, allUsers),
    [leads, allUsers]
  );

  const usersWithLoad = useMemo(() => {
    return allUsers
      .map((u) => {
        const userLeads = leads.filter(
          (l) =>
            l &&
            l.status !== 'Closed' &&
            l.status !== 'Dead Lead' &&
            l.status !== 'Fake Lead' &&
            (l.owner_id === u.id ||
              (l.owner_name && l.owner_name.toLowerCase() === u.name.toLowerCase()) ||
              (l.ownerName && l.ownerName.toLowerCase() === u.name.toLowerCase()))
        );
        const overdueCount = classified.filter(
          (c) => c.staffId === u.id || c.staffName.toLowerCase() === u.name.toLowerCase()
        ).length;
        return {
          user: u,
          followUpCount: userLeads.length,
          overdueCount,
        };
      })
      .sort((a, b) => a.followUpCount - b.followUpCount || a.overdueCount - b.overdueCount);
  }, [allUsers, leads, classified]);

  const counts = useMemo(() => {
    const dueToday = classified.filter((c) => c.level === 'due_today').length;
    const day1 = classified.filter((c) => c.level === 'overdue_1d').length;
    const day2 = classified.filter((c) => c.level === 'escalated_2d').length;
    const critical3 = classified.filter((c) => c.level === 'critical_3d').length;
    const totalOverdue = day1 + day2 + critical3;
    return { totalOverdue, dueToday, day1, day2, critical3 };
  }, [classified]);

  const staffPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        staffId: string;
        staffName: string;
        dueToday: number;
        day1: number;
        day2: number;
        critical3: number;
        totalOverdue: number;
      }
    >();
    for (const u of allUsers) {
      map.set(u.id, {
        staffId: u.id,
        staffName: u.name,
        dueToday: 0,
        day1: 0,
        day2: 0,
        critical3: 0,
        totalOverdue: 0,
      });
    }
    for (const item of classified) {
      const cur = map.get(item.staffId) || {
        staffId: item.staffId,
        staffName: item.staffName,
        dueToday: 0,
        day1: 0,
        day2: 0,
        critical3: 0,
        totalOverdue: 0,
      };
      if (item.level === 'due_today') cur.dueToday += 1;
      else if (item.level === 'overdue_1d') {
        cur.day1 += 1;
        cur.totalOverdue += 1;
      } else if (item.level === 'escalated_2d') {
        cur.day2 += 1;
        cur.totalOverdue += 1;
      } else if (item.level === 'critical_3d') {
        cur.critical3 += 1;
        cur.totalOverdue += 1;
      }
      map.set(item.staffId, cur);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.critical3 - a.critical3 || b.totalOverdue - a.totalOverdue
    );
  }, [classified, allUsers]);

  const filteredLeads = useMemo(() => {
    return classified.filter((c) => {
      if (staffFilter !== 'all' && c.staffId !== staffFilter && c.staffName !== staffFilter) {
        return false;
      }
      if (levelFilter !== 'all' && c.level !== levelFilter) return false;
      return true;
    });
  }, [classified, staffFilter, levelFilter]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (staffFilter !== 'all' && l.staffId !== staffFilter && l.staffName !== staffFilter) {
        return false;
      }
      if (levelFilter !== 'all' && l.alertLevel !== levelFilter) return false;
      return true;
    });
  }, [logs, staffFilter, levelFilter]);

  const levelBadgeStyle = (level: OverdueSeverityLevel) => {
    switch (level) {
      case 'due_today':
        return { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' };
      case 'overdue_1d':
        return { bg: '#ffedd5', color: '#c2410c', border: '#fdba74' };
      case 'escalated_2d':
        return { bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5' };
      case 'critical_3d':
        return { bg: '#dc2626', color: '#ffffff', border: '#991b1b' };
    }
  };

  const handleRunManualCheck = () => {
    const res = runSmartOverdueScheduler(new Date());
    setMeta(res.meta);
    setLogs(loadOverdueLogs());
  };

  const openCompletionModal = (item: ClassifiedOverdueLead) => {
    setCompletingItem(item);
    setCompletionRemarks('');
    setCompletionStatus(item.lead.status || 'In Progress');
    setCompletionNextDate('');
  };

  const handleSubmitCompletion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingItem) return;
    onCompleteFollowUp({
      leadId: completingItem.lead.id,
      remarks: completionRemarks.trim() || 'Follow-up completed',
      status: completionStatus,
      nextFollowUpDate: completionNextDate,
      completedAtIso: new Date().toISOString(),
    });
    setCompletingItem(null);
    setTimeout(() => {
      const res = runSmartOverdueScheduler(new Date());
      setMeta(res.meta);
      setLogs(loadOverdueLogs());
    }, 80);
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* Scheduler Status & Controls Bar */}
      <div
        className="glass-card"
        style={{
          padding: '0.9rem 1.2rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', fontSize: '0.78rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, color: '#172b4d' }}>
            <Clock size={15} color="#4f46e5" />
            12-Hour Auto-Scheduler Active
          </span>
          <span style={{ color: '#475569' }}>
            Last Notification: <strong>{formatDateTime(meta.lastRunAt)}</strong>
          </span>
          <span style={{ color: '#475569' }}>
            Next Scheduled Alert: <strong>{formatDateTime(meta.nextRunAt)}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn"
            onClick={handleRunManualCheck}
            style={{
              background: '#eef2ff',
              color: '#4338ca',
              border: '1px solid #c7d2fe',
              padding: '0.4rem 0.8rem',
              fontSize: '0.76rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <RefreshCw size={14} />
            Run Alert Check Now
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setSubTab('monitor')}
            style={{
              background: subTab === 'monitor' ? '#4f46e5' : '#f8fafc',
              color: subTab === 'monitor' ? '#ffffff' : '#475569',
              border: '1px solid #cbd5e1',
              padding: '0.4rem 0.85rem',
              fontSize: '0.76rem',
              fontWeight: 700,
            }}
          >
            Overdue Monitor ({filteredLeads.length})
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setSubTab('history')}
            style={{
              background: subTab === 'history' ? '#4f46e5' : '#f8fafc',
              color: subTab === 'history' ? '#ffffff' : '#475569',
              border: '1px solid #cbd5e1',
              padding: '0.4rem 0.85rem',
              fontSize: '0.76rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <History size={14} />
            Notification History ({filteredLogs.length})
          </button>
        </div>
      </div>

      {/* 5 Admin Dashboard KPI Cards (Matching CRM Dashboard Pattern) */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))' }}>
        {[
          {
            label: 'Total Overdue Leads',
            value: counts.totalOverdue,
            iconBg: 'rgba(59, 130, 246, 0.1)',
            iconColor: '#3b82f6',
            Icon: Users,
            filter: 'all' as const,
          },
          {
            label: "Today's Pending",
            value: counts.dueToday,
            iconBg: 'rgba(245, 158, 11, 0.12)',
            iconColor: '#f59e0b',
            Icon: Calendar,
            filter: 'due_today' as const,
          },
          {
            label: '1-Day Overdue',
            value: counts.day1,
            iconBg: 'rgba(234, 88, 12, 0.1)',
            iconColor: '#ea580c',
            Icon: Clock,
            filter: 'overdue_1d' as const,
          },
          {
            label: '2-Day Escalation',
            value: counts.day2,
            iconBg: 'rgba(139, 92, 246, 0.1)',
            iconColor: '#8b5cf6',
            Icon: Bell,
            filter: 'escalated_2d' as const,
          },
          {
            label: '3+ Days Critical',
            value: counts.critical3,
            iconBg: 'rgba(220, 38, 38, 0.1)',
            iconColor: '#dc2626',
            Icon: AlertTriangle,
            filter: 'critical_3d' as const,
          },
        ].map((kpi) => {
          const KpiIcon = kpi.Icon;
          return (
            <div
              key={kpi.label}
              className="glass-card stat-box"
              onClick={() => {
                setLevelFilter(kpi.filter);
                setSubTab('monitor');
              }}
              style={{ cursor: 'pointer' }}
            >
              <div className="stat-content">
                <h3 style={{ whiteSpace: 'nowrap' }}>{kpi.label}</h3>
                <div className="value" style={{ color: '#0f172a' }}>
                  {kpi.value}
                </div>
              </div>
              <div
                className="stat-icon-wrapper"
                style={{ background: kpi.iconBg, color: kpi.iconColor }}
              >
                <KpiIcon size={22} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Staff-Wise Overdue Performance Strip */}
      <div className="glass-card section-card" style={{ padding: '1rem 1.2rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, fontSize: '0.9rem', color: '#172b4d' }}>
            <Users size={16} color="#4f46e5" />
            <span>Staff-Wise Overdue Performance</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="form-control"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', width: 'auto' }}
            >
              <option value="all">All Staff ({classified.length})</option>
              {staffPerformance.map((st) => (
                <option key={st.staffId} value={st.staffId}>
                  {st.staffName} ({st.totalOverdue} overdue)
                </option>
              ))}
            </select>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'all' | OverdueSeverityLevel)}
              className="form-control"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', width: 'auto' }}
            >
              <option value="all">All Alert Levels</option>
              <option value="due_today">Due Today (Day 0)</option>
              <option value="overdue_1d">1-Day Overdue</option>
              <option value="escalated_2d">2-Day Admin Escalation</option>
              <option value="critical_3d">3+ Days Critical Overdue</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.6rem' }}>
          {staffPerformance.map((st) => {
            const active = staffFilter === st.staffId;
            return (
              <div
                key={st.staffId}
                onClick={() => setStaffFilter(active ? 'all' : st.staffId)}
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '0.75rem',
                  border: active ? '1.5px solid #4f46e5' : '1px solid rgba(148, 163, 184, 0.3)',
                  background: active ? '#eef2ff' : '#f8fafc',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: '0.82rem', color: '#172b4d' }}>
                  <span>{st.staffName}</span>
                  <span style={{ color: st.totalOverdue > 0 ? '#dc2626' : '#059669', fontSize: '0.76rem' }}>
                    {st.totalOverdue} overdue
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.25rem' }}>
                  Today: <strong>{st.dueToday}</strong> • 1d: <strong>{st.day1}</strong> • 2d:{' '}
                  <strong style={{ color: '#b91c1c' }}>{st.day2}</strong> • 3+d:{' '}
                  <strong style={{ color: '#dc2626' }}>{st.critical3}</strong>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Monitor Table OR Notification History */}
      {subTab === 'monitor' ? (
        <div className="glass-card section-card" style={{ padding: '1rem 1.2rem' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="modern-table" style={{ width: '100%', fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>Staff Name</th>
                  <th>Customer &amp; Phone</th>
                  <th>Lead ID</th>
                  <th>Last Follow-up</th>
                  <th>Next Follow-up</th>
                  <th style={{ textAlign: 'center' }}>Overdue Days</th>
                  <th>Last Contact Remarks</th>
                  <th>Status</th>
                  <th>Alert Level</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      No pending or overdue leads match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((item) => {
                    const badge = levelBadgeStyle(item.level);
                    return (
                      <tr key={item.leadId}>
                        <td style={{ fontWeight: 700, color: '#4338ca' }}>{item.staffName}</td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#172b4d' }}>
                            {item.lead.name || 'Lead'}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {item.lead.phone || 'No phone'}
                          </div>
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#475569' }}>
                          {item.leadId}
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                          {item.lastFollowUpDate}
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 700 }}>
                          {item.nextFollowUpDate}
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 800, color: item.overdueDays > 0 ? '#dc2626' : '#d97706' }}>
                          {item.overdueDays === 0 ? 'Today' : `${item.overdueDays}d`}
                        </td>
                        <td style={{ maxWidth: '200px', fontSize: '0.74rem', color: '#475569' }}>
                          {item.lastRemarks}
                        </td>
                        <td>
                          <span style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                            {item.lead.status || 'New'}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                              padding: '0.15rem 0.5rem',
                              borderRadius: '999px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.levelLabel}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => openCompletionModal(item)}
                              style={{
                                background: '#059669',
                                color: '#fff',
                                padding: '0.3rem 0.6rem',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                              }}
                              title="Complete Follow-up"
                            >
                              <CheckCircle2 size={13} />
                              Complete
                            </button>
                            {isAdmin && onReassignLead && (
                              <button
                                type="button"
                                className="btn"
                                onClick={() => {
                                  setReassignItem(item);
                                  const lowestOther = usersWithLoad.find((u) => u.user.id !== item.staffId) || usersWithLoad[0];
                                  setReassignUserId(lowestOther?.user.id || allUsers[0]?.id || '');
                                }}
                                style={{
                                  background: '#eef2ff',
                                  color: '#4338ca',
                                  border: '1px solid #c7d2fe',
                                  padding: '0.3rem 0.5rem',
                                  fontSize: '0.72rem',
                                }}
                                title="Reassign Staff"
                              >
                                <UserCheck size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn"
                              onClick={() => onOpenLead(item.lead.id)}
                              style={{
                                background: '#f1f5f9',
                                color: '#334155',
                                border: '1px solid #cbd5e1',
                                padding: '0.3rem 0.5rem',
                                fontSize: '0.72rem',
                              }}
                              title="Open Lead Details"
                            >
                              <Eye size={13} />
                            </button>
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
      ) : (
        <div className="glass-card section-card" style={{ padding: '1rem 1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', fontWeight: 800, fontSize: '0.9rem', color: '#172b4d' }}>
            <Bell size={16} color="#4f46e5" />
            <span>Notification &amp; Escalation History ({filteredLogs.length})</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="modern-table" style={{ width: '100%', fontSize: '0.78rem' }}>
              <thead>
                <tr>
                  <th>Lead ID</th>
                  <th>Customer</th>
                  <th>Staff ID / Name</th>
                  <th>Alert Level</th>
                  <th>Notification Date &amp; Time</th>
                  <th>Delivery Status</th>
                  <th>Completion Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      No overdue notifications logged yet.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const badge = levelBadgeStyle(log.alertLevel);
                    return (
                      <tr key={log.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.72rem' }}>{log.leadId}</td>
                        <td>
                          <strong>{log.leadName}</strong>
                          {log.phone ? ` (${log.phone})` : ''}
                        </td>
                        <td>
                          <strong>{log.staffName}</strong>{' '}
                          <span style={{ color: '#64748b', fontSize: '0.7rem' }}>({log.staffId})</span>
                        </td>
                        <td>
                          <span
                            style={{
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                              padding: '0.15rem 0.5rem',
                              borderRadius: '999px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                            }}
                          >
                            {log.alertLevelLabel}
                          </span>
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.74rem' }}>
                          {formatDateTime(log.notifiedAt)}
                        </td>
                        <td>
                          <span style={{ color: '#059669', fontWeight: 700 }}>{log.deliveryStatus}</span>
                        </td>
                        <td>
                          <span
                            style={{
                              color: log.completionStatus === 'Completed' ? '#059669' : '#d97706',
                              fontWeight: 700,
                            }}
                          >
                            {log.completionStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Follow-up Completion Modal */}
      {completingItem && (
        <div className="modal-overlay" style={{ zIndex: 1200 }}>
          <div className="modal-content" style={{ maxWidth: '460px', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Complete Follow-up — {completingItem.lead.name}
              </h3>
              <button
                type="button"
                onClick={() => setCompletingItem(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitCompletion} style={{ display: 'grid', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                  Follow-up Remarks *
                </label>
                <textarea
                  required
                  rows={3}
                  className="form-control"
                  value={completionRemarks}
                  onChange={(e) => setCompletionRemarks(e.target.value)}
                  placeholder="Enter call/follow-up outcome and remarks..."
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                    Update Lead Status
                  </label>
                  <select
                    className="form-control"
                    value={completionStatus}
                    onChange={(e) => setCompletionStatus(e.target.value)}
                  >
                    <option value="Contacted">Contacted</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Requirement Received">Requirement Received</option>
                    <option value="Quote Sended">Quote Sended</option>
                    <option value="Closed">Closed</option>
                    <option value="Dead Lead">Dead Lead</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                    Next Follow-up Date (Optional)
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={completionNextDate}
                    onChange={(e) => setCompletionNextDate(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setCompletingItem(null)}
                  style={{ background: '#f1f5f9', color: '#475569' }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save &amp; Complete Follow-up
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reassign Staff Modal */}
      {reassignItem && onReassignLead && (
        <div className="modal-overlay" style={{ zIndex: 1200 }}>
          <div className="modal-content" style={{ maxWidth: '400px', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                Reassign Lead — {reassignItem.lead.name}
              </h3>
              <button
                type="button"
                onClick={() => setReassignItem(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <select
                className="form-control"
                value={reassignUserId}
                onChange={(e) => setReassignUserId(e.target.value)}
              >
                {usersWithLoad.map((entry, idx) => (
                  <option key={entry.user.id} value={entry.user.id}>
                    {entry.user.name} ({entry.user.role}) — {entry.followUpCount} follow-ups · {entry.overdueCount} overdue{idx === 0 ? ' ★ Lowest' : ''}
                  </option>
                ))}
              </select>
              <div style={{ display: 'grid', gap: '0.35rem', maxHeight: '180px', overflowY: 'auto' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>
                  Staff Follow-up Load (Lowest First):
                </div>
                {usersWithLoad.map((entry, idx) => {
                  const selected = reassignUserId === entry.user.id;
                  return (
                    <div
                      key={`load-${entry.user.id}`}
                      onClick={() => setReassignUserId(entry.user.id)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '0.5rem',
                        border: selected ? '1.5px solid #4f46e5' : '1px solid #e2e8f0',
                        background: selected ? '#eef2ff' : '#f8fafc',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                      }}
                    >
                      <span style={{ fontWeight: 700, color: '#172b4d' }}>
                        {entry.user.name}{' '}
                        <span style={{ fontWeight: 500, color: '#64748b' }}>({entry.user.role})</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        {idx === 0 && (
                          <span style={{ background: '#dcfce7', color: '#166534', padding: '0.1rem 0.4rem', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 700 }}>
                            Lowest
                          </span>
                        )}
                        <span style={{ fontWeight: 700, color: '#4338ca' }}>
                          {entry.followUpCount} follow-ups
                        </span>
                        <span style={{ color: entry.overdueCount > 0 ? '#dc2626' : '#059669', fontWeight: 600 }}>
                          ({entry.overdueCount} overdue)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setReassignItem(null)}
                  style={{ background: '#f1f5f9', color: '#475569' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const targetUser = allUsers.find((u) => u.id === reassignUserId);
                    if (targetUser) {
                      onReassignLead(reassignItem.lead.id, targetUser);
                    }
                    setReassignItem(null);
                  }}
                >
                  Confirm Reassign
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  MessageSquare,
  PhoneCall,
  Printer,
  TrendingUp,
  Users,
  AlertTriangle,
  Activity,
} from 'lucide-react';

const toIsoDate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getPresetRange = (preset, customFrom, customTo) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === 'all') return { from: '', to: '', label: 'All Time' };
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
    const diff = start.getDay() === 0 ? 6 : start.getDay() - 1;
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
    from: customFrom || '',
    to: customTo || '',
    label: `${customFrom || '...'} to ${customTo || '...'}`,
  };
};

const isArchivedStatus = (st) =>
  st === 'Closed' || st === 'Dead Lead' || st === 'Fake Lead';

export default function CrmTeamPerformance({
  leads = [],
  tasks = [],
  allUsers = [],
  currentUser,
  isAdmin = false,
  onSelectStaffFilter,
  mode = 'performance',
}) {
  const [preset, setPreset] = useState('all');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [customTo, setCustomTo] = useState(() => toIsoDate(new Date()));
  const [subView, setSubView] = useState('comparison'); // 'comparison' | 'charts' | 'activity'
  const [sortBy, setSortBy] = useState('leads'); // 'leads' | 'conversion' | 'calls' | 'activities'
  const [selectedUserId, setSelectedUserId] = useState('ALL');

  const dateRange = useMemo(
    () => getPresetRange(preset, customFrom, customTo),
    [preset, customFrom, customTo]
  );

  const matchesDate = (dateStr) => {
    if (!dateRange.from && !dateRange.to) return true;
    const d = String(dateStr || '').slice(0, 10);
    if (!d) return false;
    if (dateRange.from && d < dateRange.from) return false;
    if (dateRange.to && d > dateRange.to) return false;
    return true;
  };

  const todayIso = toIsoDate(new Date());

  const staffUsers = useMemo(() => {
    const base =
      allUsers.length > 0
        ? allUsers
        : [
            {
              id: currentUser?.id || 'user-admin-1',
              name: currentUser?.name || 'Owner / Admin',
              role: currentUser?.erpRole || currentUser?.role || 'Admin',
            },
          ];
    if (isAdmin) return base;
    return base.filter((u) => u.id === currentUser?.id);
  }, [allUsers, currentUser, isAdmin]);

  const effectiveStaffId = isAdmin ? selectedUserId : currentUser?.id || 'ALL';

  const staffMetrics = useMemo(() => {
    const rows = staffUsers.map((u) => {
      const userLeads = leads.filter(
        (l) => (l.owner_id || '') === u.id && matchesDate(l.startDate || l.date)
      );
      const totalLeads = userLeads.length;
      const activeLeads = userLeads.filter((l) => !isArchivedStatus(l.status));
      const converted = userLeads.filter((l) => l.status === 'Closed').length;
      const deadOrFake = userLeads.filter(
        (l) => l.status === 'Dead Lead' || l.status === 'Fake Lead'
      ).length;
      const validDenom = activeLeads.length + converted;
      const conversionPct = validDenom > 0 ? (converted / validDenom) * 100 : 0;

      let calls = 0;
      let whatsapp = 0;
      let notes = 0;
      let overdueFollowUps = 0;
      let dueTodayFollowUps = 0;
      let scoreSum = 0;

      for (const l of userLeads) {
        scoreSum += l.score !== undefined ? Number(l.score) || 0 : 50;
        if (!isArchivedStatus(l.status) && l.followUpDate) {
          const fDate = String(l.followUpDate).slice(0, 10);
          if (fDate < todayIso) overdueFollowUps += 1;
          else if (fDate === todayIso) dueTodayFollowUps += 1;
        }
        for (const h of l.history || []) {
          if (!matchesDate(h.date)) continue;
          if (h.type === 'call') calls += 1;
          else if (h.type === 'whatsapp') whatsapp += 1;
          else if (h.type === 'note') notes += 1;
        }
      }

      const userTasks = tasks.filter(
        (t) => (t.owner_id || '') === u.id && matchesDate(t.dueDate || t.createdAt)
      );
      const tasksCompleted = userTasks.filter((t) => t.completed || t.status === 'Completed').length;
      const tasksPending = Math.max(0, userTasks.length - tasksCompleted);
      const overdueTasks = userTasks.filter(
        (t) =>
          !t.completed &&
          t.status !== 'Completed' &&
          t.dueDate &&
          String(t.dueDate).slice(0, 10) < todayIso
      ).length;
      const unreadCount = userLeads.filter((l) => Boolean(l.isUnread)).length;

      return {
        user: u,
        totalLeads,
        activeCount: activeLeads.length,
        unreadCount,
        converted,
        deadOrFake,
        conversionPct,
        calls,
        whatsapp,
        notes,
        totalActivities: calls + whatsapp + notes,
        overdueFollowUps,
        dueTodayFollowUps,
        overdueTasks,
        avgScore: totalLeads > 0 ? Math.round(scoreSum / totalLeads) : 0,
        tasksCompleted,
        tasksPending,
      };
    });

    return [...rows].sort((a, b) => {
      if (sortBy === 'conversion') return b.conversionPct - a.conversionPct;
      if (sortBy === 'calls') return b.calls - a.calls;
      if (sortBy === 'activities') return b.totalActivities - a.totalActivities;
      return b.totalLeads - a.totalLeads;
    });
  }, [staffUsers, leads, tasks, dateRange, sortBy, todayIso]);

  const scopedMetrics = useMemo(() => {
    const rows =
      effectiveStaffId === 'ALL'
        ? staffMetrics
        : staffMetrics.filter((r) => r.user.id === effectiveStaffId);

    const activeExecs = rows.filter((r) => r.totalLeads > 0 || r.totalActivities > 0).length;
    const totalLeads = rows.reduce((s, r) => s + r.totalLeads, 0);
    const activeCount = rows.reduce((s, r) => s + r.activeCount, 0);
    const converted = rows.reduce((s, r) => s + r.converted, 0);
    const calls = rows.reduce((s, r) => s + r.calls, 0);
    const whatsapp = rows.reduce((s, r) => s + r.whatsapp, 0);
    const totalActivities = rows.reduce((s, r) => s + r.totalActivities, 0);
    const overdueFollowUps = rows.reduce((s, r) => s + r.overdueFollowUps, 0);
    const dueTodayFollowUps = rows.reduce((s, r) => s + r.dueTodayFollowUps, 0);
    const overdueTasks = rows.reduce((s, r) => s + r.overdueTasks, 0);
    const unreadCount = rows.reduce((s, r) => s + r.unreadCount, 0);
    const validDenom = activeCount + converted;
    const conversionPct = validDenom > 0 ? (converted / validDenom) * 100 : 0;
    const avgScore =
      totalLeads > 0
        ? Math.round(
            rows.reduce((s, r) => s + r.avgScore * r.totalLeads, 0) / totalLeads
          )
        : 0;

    return {
      activeExecs,
      totalExecs: rows.length,
      totalLeads,
      activeCount,
      unreadCount,
      converted,
      calls,
      whatsapp,
      totalActivities,
      overdueFollowUps,
      dueTodayFollowUps,
      overdueTasks,
      conversionPct,
      avgScore,
    };
  }, [staffMetrics, effectiveStaffId]);

  const sourceBreakdown = useMemo(() => {
    const scopedLeads = leads.filter(
      (l) =>
        (effectiveStaffId === 'ALL' || (l.owner_id || '') === effectiveStaffId) &&
        matchesDate(l.startDate || l.date)
    );
    const map = new Map();
    for (const l of scopedLeads) {
      const src = l.source || 'Other';
      const cur = map.get(src) || { source: src, total: 0, converted: 0 };
      cur.total += 1;
      if (l.status === 'Closed') cur.converted += 1;
      map.set(src, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [leads, effectiveStaffId, dateRange]);

  const recentActivities = useMemo(() => {
    const scopedLeads = leads.filter(
      (l) => effectiveStaffId === 'ALL' || (l.owner_id || '') === effectiveStaffId
    );
    const items = [];
    for (const l of scopedLeads) {
      for (const h of l.history || []) {
        if (!matchesDate(h.date)) continue;
        items.push({
          id: `${l.id}-${h.id}`,
          date: h.date || '',
          type: h.type || 'note',
          title: h.title || h.type || 'Activity',
          text: h.text || '',
          leadName: l.name,
          phone: l.phone,
          staffName: l.owner_name || 'Staff',
        });
      }
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
  }, [leads, effectiveStaffId, dateRange]);

  const handleExportCsv = () => {
    const headers = [
      'Staff Name',
      'Role',
      'Total Leads',
      'Active Pipeline',
      'Converted',
      'Dead/Fake',
      'Conversion %',
      'Calls',
      'WhatsApp',
      'Notes',
      'Total Activities',
      'Overdue Follow-ups',
      'Avg Lead Score',
      'Tasks Done',
      'Tasks Pending',
    ];
    const rows = staffMetrics.map((m) => [
      m.user.name,
      m.user.role,
      m.totalLeads,
      m.activeCount,
      m.converted,
      m.deadOrFake,
      `${m.conversionPct.toFixed(1)}%`,
      m.calls,
      m.whatsapp,
      m.notes,
      m.totalActivities,
      m.overdueFollowUps,
      m.avgScore,
      m.tasksCompleted,
      m.tasksPending,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CRM_Team_Performance_${preset}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Filter & Export Bar */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '1rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
            {[
              ['all', 'All Time'],
              ['today', 'Today'],
              ['yesterday', 'Yesterday'],
              ['this_week', 'This Week'],
              ['this_month', 'This Month'],
              ['prev_month', 'Previous Month'],
              ['custom', 'Custom Range'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: '8px',
                  border: preset === key ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  background: preset === key ? '#0f172a' : '#f8fafc',
                  color: preset === key ? '#ffffff' : '#334155',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
            {preset === 'custom' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginLeft: '0.35rem' }}>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  style={{
                    padding: '0.35rem 0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.75rem',
                  }}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>to</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  style={{
                    padding: '0.35rem 0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.75rem',
                  }}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
            {isAdmin && (
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                <option value="ALL">All Sales Team ({staffUsers.length})</option>
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                border: 'none',
                background: '#e11d48',
                color: '#ffffff',
                fontSize: '0.75rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Printer size={14} /> Export Team PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                border: 'none',
                background: '#059669',
                color: '#ffffff',
                fontSize: '0.75rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        {/* Sub-view Pills */}
        {mode === 'performance' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', paddingTop: '0.25rem' }}>
          {[
            ['comparison', 'Team Comparison'],
            ['charts', 'Charts & Funnels'],
            ['activity', `Activity Log (${recentActivities.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubView(key)}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: '999px',
                border: subView === key ? '1px solid #2563eb' : '1px solid #e2e8f0',
                background: subView === key ? '#2563eb' : '#ffffff',
                color: subView === key ? '#ffffff' : '#334155',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {[
          {
            label: 'Active Staff',
            value: scopedMetrics.activeExecs,
            sub: `Out of ${scopedMetrics.totalExecs} accounts`,
            color: '#2563eb',
            Icon: Users,
          },
          {
            label: 'Total CRM Leads',
            value: scopedMetrics.totalLeads,
            sub: `${scopedMetrics.activeCount} active pipeline`,
            color: '#6366f1',
            Icon: TrendingUp,
          },
          {
            label: 'Converted (Closed)',
            value: scopedMetrics.converted,
            sub: `${scopedMetrics.conversionPct.toFixed(1)}% conversion rate`,
            color: '#059669',
            Icon: CheckCircle2,
          },
          {
            label: 'Calls & WhatsApp',
            value: scopedMetrics.calls + scopedMetrics.whatsapp,
            sub: `${scopedMetrics.calls} calls · ${scopedMetrics.whatsapp} WA`,
            color: '#0284c7',
            Icon: PhoneCall,
          },
          {
            label: 'Overdue Follow-ups',
            value: scopedMetrics.overdueFollowUps,
            sub: 'Needs immediate follow-up',
            color: scopedMetrics.overdueFollowUps > 0 ? '#dc2626' : '#059669',
            Icon: AlertTriangle,
          },
          {
            label: 'Avg Lead Score',
            value: `${scopedMetrics.avgScore}/100`,
            sub: `${scopedMetrics.totalActivities} total logs`,
            color: '#7c3aed',
            Icon: Award,
          },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1rem 1.15rem',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#64748b',
              }}
            >
              <span>{card.label}</span>
              <card.Icon size={16} color={card.color} />
            </div>
            <div
              style={{
                fontSize: '1.5rem',
                fontWeight: 900,
                color: card.color,
                marginTop: '0.35rem',
                fontFamily: 'monospace',
              }}
            >
              {card.value}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.2rem' }}>
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* TELECALLING CONTROL PANEL (SEPARATE SIDEBAR SECTION) */}
      {mode === 'telecalling' && (
      <div
        style={{
          background: '#0f172a',
          borderRadius: '16px',
          border: '1px solid #1e293b',
          padding: '1.25rem',
          color: '#f8fafc',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 800, letterSpacing: '0.06em' }}>
            TELECALLING CONTROL PANEL
          </span>
          <span
            style={{
              padding: '0.2rem 0.6rem',
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#34d399',
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
            }}
          >
            LIVE
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '0.75rem',
            marginBottom: '1.15rem',
          }}
        >
          {[
            {
              label: 'Total leads',
              value: scopedMetrics.totalLeads,
              bg: 'rgba(37, 99, 235, 0.12)',
              border: 'rgba(59, 130, 246, 0.25)',
              color: '#60a5fa',
            },
            {
              label: 'Calls completed',
              value: scopedMetrics.calls,
              bg: 'rgba(16, 185, 129, 0.12)',
              border: 'rgba(16, 185, 129, 0.25)',
              color: '#34d399',
            },
            {
              label: 'Follow-ups pending',
              value: scopedMetrics.overdueFollowUps + scopedMetrics.dueTodayFollowUps,
              bg: 'rgba(245, 158, 11, 0.12)',
              border: 'rgba(245, 158, 11, 0.25)',
              color: '#fbbf24',
            },
            {
              label: 'Overdue',
              value: scopedMetrics.overdueTasks + scopedMetrics.overdueFollowUps,
              bg: 'rgba(239, 68, 68, 0.12)',
              border: 'rgba(239, 68, 68, 0.25)',
              color: '#f87171',
            },
          ].map((tile) => (
            <div
              key={tile.label}
              style={{
                background: tile.bg,
                border: `1px solid ${tile.border}`,
                borderRadius: '12px',
                padding: '0.85rem 1rem',
              }}
            >
              <div
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 900,
                  color: tile.color,
                  fontFamily: 'monospace',
                }}
              >
                {tile.value}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#cbd5e1', fontWeight: 600, marginTop: '0.15rem' }}>
                {tile.label}
              </div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.75rem', color: '#f1f5f9' }}>
          Employee performance
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {(effectiveStaffId === 'ALL'
            ? staffMetrics
            : staffMetrics.filter((r) => r.user.id === effectiveStaffId)
          ).map((m) => {
            const target = Math.max(m.totalLeads, 1);
            const pct = Math.min(100, Math.round((m.calls / target) * 100));
            return (
              <div key={m.user.id}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.76rem',
                    marginBottom: '0.3rem',
                  }}
                >
                  <span style={{ fontWeight: 700, color: '#f8fafc' }}>
                    {m.user.name}{' '}
                    <span style={{ color: '#94a3b8', fontWeight: 500, fontSize: '0.7rem' }}>
                      ({m.user.role})
                    </span>
                  </span>
                  <span style={{ fontFamily: 'monospace', color: '#cbd5e1', fontWeight: 700 }}>
                    {m.calls} / {m.totalLeads} calls ({m.unreadCount} unread)
                  </span>
                </div>
                <div
                  style={{
                    height: '8px',
                    width: '100%',
                    borderRadius: '999px',
                    background: '#1e293b',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${pct}%`,
                      borderRadius: '999px',
                      background: 'linear-gradient(90deg, #10b981, #22c55e)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* INDIVIDUAL STAFF CLIENT DETAILS (SEPARATED PER STAFF) */}
      {mode === 'telecalling' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {(effectiveStaffId === 'ALL'
            ? staffMetrics
            : staffMetrics.filter((r) => r.user.id === effectiveStaffId)
          ).map((m) => {
            const staffLeads = leads.filter((l) => (l.owner_id || '') === m.user.id);
            return (
              <div
                key={`clients-${m.user.id}`}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div
                  style={{
                    padding: '0.9rem 1.25rem',
                    borderBottom: '1px solid #e2e8f0',
                    background: '#f8fafc',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                      {m.user.name}
                    </span>
                    <span
                      style={{
                        padding: '0.15rem 0.55rem',
                        borderRadius: '999px',
                        background: m.user.role === 'Admin' ? '#dbeafe' : '#dcfce7',
                        color: m.user.role === 'Admin' ? '#1d4ed8' : '#15803d',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                      }}
                    >
                      {m.user.role}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', fontSize: '0.72rem', fontWeight: 700 }}>
                    <span style={{ padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8' }}>
                      Leads: {staffLeads.length}
                    </span>
                    <span style={{ padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#ecfdf5', color: '#059669' }}>
                      Calls: {m.calls}
                    </span>
                    {m.unreadCount > 0 && (
                      <span style={{ padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#fef2f2', color: '#dc2626' }}>
                        Unread: {m.unreadCount}
                      </span>
                    )}
                    {m.overdueFollowUps > 0 && (
                      <span style={{ padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#fff7ed', color: '#ea580c' }}>
                        Overdue: {m.overdueFollowUps}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                        <th style={{ padding: '0.65rem 1rem' }}>SL</th>
                        <th style={{ padding: '0.65rem 0.75rem' }}>Client Name</th>
                        <th style={{ padding: '0.65rem 0.75rem' }}>Mobile</th>
                        <th style={{ padding: '0.65rem 0.75rem' }}>Status</th>
                        <th style={{ padding: '0.65rem 0.75rem' }}>Follow-up</th>
                        <th style={{ padding: '0.65rem 0.75rem', textAlign: 'right' }}>Calls / WA</th>
                        <th style={{ padding: '0.65rem 1rem' }}>Latest Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {staffLeads.map((lead, idx) => {
                        const leadCalls = (lead.history || []).filter((h) => h.type === 'call').length;
                        const leadWa = (lead.history || []).filter((h) => h.type === 'whatsapp').length;
                        const fDate = lead.followUpDate ? String(lead.followUpDate).slice(0, 10) : '';
                        const isOverdue = !isArchivedStatus(lead.status) && Boolean(fDate) && fDate < todayIso;
                        const isDueToday = !isArchivedStatus(lead.status) && Boolean(fDate) && fDate === todayIso;
                        const lastNote =
                          (lead.history && lead.history[0]?.note) || lead.notes || '—';
                        return (
                          <tr key={lead.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.6rem 1rem', fontFamily: 'monospace', color: '#64748b' }}>
                              {idx + 1}
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700, color: '#0f172a' }}>
                              <span>{lead.name}</span>
                              {lead.isUnread && (
                                <span
                                  style={{
                                    marginLeft: '0.45rem',
                                    padding: '1px 7px',
                                    borderRadius: '999px',
                                    background: '#fee2e2',
                                    color: '#b91c1c',
                                    border: '1px solid #fca5a5',
                                    fontSize: '0.65rem',
                                    fontWeight: 800,
                                  }}
                                >
                                  UNREAD
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontFamily: 'monospace', color: '#334155', fontWeight: 600 }}>
                              {lead.phone}
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              <span
                                style={{
                                  padding: '0.15rem 0.55rem',
                                  borderRadius: '999px',
                                  background: '#eff6ff',
                                  color: '#1d4ed8',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                }}
                              >
                                {lead.status || 'New'}
                              </span>
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontFamily: 'monospace', fontSize: '0.74rem' }}>
                              <span style={{ color: isOverdue ? '#dc2626' : '#475569', fontWeight: isOverdue ? 800 : 500 }}>
                                {fDate || '—'}
                              </span>
                              {isOverdue && (
                                <span style={{ marginLeft: '0.4rem', color: '#dc2626', fontSize: '0.66rem', fontWeight: 800 }}>
                                  (Overdue)
                                </span>
                              )}
                              {isDueToday && (
                                <span style={{ marginLeft: '0.4rem', color: '#d97706', fontSize: '0.66rem', fontWeight: 800 }}>
                                  (Today)
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', color: '#334155' }}>
                              {leadCalls} / {leadWa}
                            </td>
                            <td style={{ padding: '0.6rem 1rem', color: '#64748b', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {lastNote}
                            </td>
                          </tr>
                        );
                      })}
                      {staffLeads.length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8' }}>
                            No clients assigned to {m.user.name}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-view 1: Team Comparison Leaderboard */}
      {mode === 'performance' && subView === 'comparison' && (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            overflow: 'hidden',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div
            style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                CRM Staff Performance Leaderboard ({dateRange.label})
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>
                Click any staff row to inspect their individual CRM leads & follow-ups.
              </p>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                padding: '0.4rem 0.7rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.75rem',
                fontWeight: 700,
                background: '#f8fafc',
                color: '#0f172a',
              }}
            >
              <option value="leads">Sort: Most Leads</option>
              <option value="conversion">Sort: Highest Conversion %</option>
              <option value="calls">Sort: Most Calls</option>
              <option value="activities">Sort: Most Activities</option>
            </select>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>#</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Staff Member</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Leads</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Active</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Unread</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Converted</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Conv %</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Calls</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>WhatsApp</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Overdue</th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'right' }}>Avg Score</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Tasks</th>
                </tr>
              </thead>
              <tbody>
                {staffMetrics.map((m, idx) => (
                  <tr
                    key={m.user.id}
                    onClick={() => {
                      if (isAdmin) {
                        setSelectedUserId(m.user.id);
                        onSelectStaffFilter?.(m.user.id);
                      }
                    }}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      cursor: isAdmin ? 'pointer' : 'default',
                      background:
                        effectiveStaffId === m.user.id ? '#eff6ff' : '#ffffff',
                    }}
                  >
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: '#64748b' }}>
                      {idx + 1}
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{m.user.name}</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{m.user.role}</div>
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 800 }}>
                      {m.totalLeads}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', color: '#2563eb', fontWeight: 700 }}>
                      {m.activeCount}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 800, color: m.unreadCount > 0 ? '#dc2626' : '#94a3b8' }}>
                      {m.unreadCount}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', color: '#059669', fontWeight: 800 }}>
                      {m.converted}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 800 }}>
                      <span
                        style={{
                          padding: '0.2rem 0.5rem',
                          borderRadius: '999px',
                          background: m.conversionPct >= 20 ? '#dcfce7' : '#f1f5f9',
                          color: m.conversionPct >= 20 ? '#15803d' : '#334155',
                          fontSize: '0.72rem',
                        }}
                      >
                        {m.conversionPct.toFixed(1)}%
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace' }}>
                      {m.calls}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', color: '#059669' }}>
                      {m.whatsapp}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 800, color: m.overdueFollowUps > 0 ? '#dc2626' : '#64748b' }}>
                      {m.overdueFollowUps}
                    </td>
                    <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#7c3aed' }}>
                      {m.avgScore}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'right', fontFamily: 'monospace', color: '#475569' }}>
                      {m.tasksCompleted}/{m.tasksCompleted + m.tasksPending}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-view 2: Charts & Funnels */}
      {mode === 'performance' && subView === 'charts' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '1rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1.25rem',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            }}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <BarChart3 size={16} color="#2563eb" /> Leads &amp; Conversions by Staff
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {staffMetrics.map((m) => {
                const maxLeads = Math.max(1, ...staffMetrics.map((x) => x.totalLeads));
                const pct = (m.totalLeads / maxLeads) * 100;
                return (
                  <div key={m.user.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                      <span style={{ color: '#0f172a' }}>{m.user.name}</span>
                      <span style={{ fontFamily: 'monospace', color: '#475569' }}>
                        {m.totalLeads} leads ({m.converted} closed · {m.conversionPct.toFixed(0)}%)
                      </span>
                    </div>
                    <div style={{ height: '10px', borderRadius: '999px', background: '#f1f5f9', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: 'linear-gradient(90deg, #4361ee, #7c3aed)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1.25rem',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            }}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <TrendingUp size={16} color="#059669" /> Lead Source Performance
            </h3>
            {sourceBreakdown.length === 0 ? (
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', padding: '1rem 0' }}>
                No leads recorded in this period.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {sourceBreakdown.map((src) => {
                  const maxSrc = Math.max(1, ...sourceBreakdown.map((x) => x.total));
                  const pct = (src.total / maxSrc) * 100;
                  return (
                    <div key={src.source}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                        <span style={{ color: '#0f172a' }}>{src.source}</span>
                        <span style={{ fontFamily: 'monospace', color: '#059669' }}>
                          {src.total} leads ({src.converted} converted)
                        </span>
                      </div>
                      <div style={{ height: '10px', borderRadius: '999px', background: '#f1f5f9', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            borderRadius: '999px',
                            background: 'linear-gradient(90deg, #10b981, #06b6d4)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-view 3: Activity Log */}
      {mode === 'performance' && subView === 'activity' && (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            overflow: 'hidden',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={16} color="#4361ee" />
            <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
              CRM Team Activity Log ({recentActivities.length})
            </h3>
          </div>
          {recentActivities.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>
              No activities logged in this period.
            </div>
          ) : (
            <div>
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  style={{
                    padding: '0.75rem 1.25rem',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    fontSize: '0.78rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>
                      {act.leadName}{' '}
                      <span style={{ fontWeight: 600, color: '#4361ee' }}>· {act.title}</span>
                    </div>
                    {act.text && (
                      <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.15rem' }}>
                        {act.text}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.72rem', color: '#64748b' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{act.staffName}</div>
                    <div style={{ fontFamily: 'monospace' }}>{act.date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

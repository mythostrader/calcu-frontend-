import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  MapPin,
  MoreVertical,
  PackageCheck,
  Pencil,
  Printer,
  RotateCcw,
  Search,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import {
  canUserAccessRecord,
  getActiveUser,
  loadErpState,
} from '../lib/erpStore';
import type { SavedSaleOrderRecord } from '../types/priceMaster';
import nationalLogoUrl from '../assets/national-logo.png';

const DELIVERY_TRACKING_STORAGE_KEY = 'nsdw_smart_delivery_tracking_v1';

export type AlertStageDay = 3 | 7 | 10 | 14;

export interface DeliveryAlertLog {
  id: string;
  stage: AlertStageDay;
  label: string;
  isFinal: boolean;
  orderAgeDays: number;
  triggeredDate: string;
}

export interface DeliveryHistoryEvent {
  id: string;
  date: string;
  type: 'alert' | 'delivered';
  title: string;
  details: string;
}

export interface DeliveryTrackingRecord {
  orderId: string;
  delivered: boolean;
  actualDeliveryDate?: string;
  archived?: boolean;
  archivedAt?: string;
  triggeredStages: AlertStageDay[];
  alerts: DeliveryAlertLog[];
  history: DeliveryHistoryEvent[];
}

type DeliveryFilterMode =
  | 'all'
  | 'today'
  | 'next_3_days'
  | 'next_5_days'
  | 'next_7_days'
  | 'next_10_days'
  | 'next_15_days'
  | 'day_3'
  | 'day_7'
  | 'day_10'
  | 'day_14'
  | 'overdue'
  | 'delivered';

type DeliveryVisualTone = 'green' | 'blue' | 'yellow' | 'orange' | 'red';

interface EnrichedDeliveryRow {
  order: SavedSaleOrderRecord;
  tracking: DeliveryTrackingRecord;
  orderAgeDays: number;
  dueDiffDays: number;
  isDelivered: boolean;
  isOverdue: boolean;
  isDueToday: boolean;
  isFinalAlert: boolean;
  lastAlertLabel: string;
  nextAlertLabel: string;
  statusLabel: string;
  tone: DeliveryVisualTone;
}

const ALERT_STAGES: { day: AlertStageDay; label: string; isFinal: boolean }[] = [
  { day: 3, label: 'First Alert (Day 3)', isFinal: false },
  { day: 7, label: 'Second Alert (Day 7)', isFinal: false },
  { day: 10, label: 'Third Alert (Day 10)', isFinal: false },
  { day: 14, label: 'FINAL ALERT (Day 14)', isFinal: true },
];

function toMidnightMs(dateStr?: string): number | null {
  if (!dateStr) return null;
  const clean = dateStr.slice(0, 10);
  const d = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diffDaysFromIso(fromIso: string, toIso: string): number {
  const a = toMidnightMs(fromIso);
  const b = toMidnightMs(toIso);
  if (a === null || b === null) return 0;
  return Math.round((b - a) / 86400000);
}

function loadDeliveryTracking(): Record<string, DeliveryTrackingRecord> {
  try {
    const raw = localStorage.getItem(DELIVERY_TRACKING_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DeliveryTrackingRecord>) : {};
  } catch {
    return {};
  }
}

export function isSaleOrderAdminVerified(order: SavedSaleOrderRecord): boolean {
  return order.advanceVerificationStatus === 'verified';
}

interface SmartDeliveryReportDashboardProps {
  orders: SavedSaleOrderRecord[];
  staffNames?: string[];
  onOpenFullDashboard?: () => void;
}

export const SmartDeliveryReportDashboard: React.FC<SmartDeliveryReportDashboardProps> = ({
  orders,
  staffNames = [],
  onOpenFullDashboard,
}) => {
  const todayIso = getTodayIso();
  const verifiedOrders = useMemo(
    () => (orders || []).filter(isSaleOrderAdminVerified),
    [orders]
  );
  const trackingMap = useMemo(() => loadDeliveryTracking(), [verifiedOrders]);
  const [reportTab, setReportTab] = useState<'dashboard' | 'center'>('dashboard');
  const [rcFrom, setRcFrom] = useState<string>(() => `${todayIso.slice(0, 7)}-01`);
  const [rcTo, setRcTo] = useState<string>(() => todayIso);
  const [rcSearch, setRcSearch] = useState<string>('');
  const [rcStatusFilter, setRcStatusFilter] = useState<'all' | 'active' | 'delivered'>('all');

  const analytics = useMemo(() => {
    const total = verifiedOrders.length;
    let delivered = 0;
    let onTimeDelivered = 0;
    let overdue = 0;
    let finalAlert = 0;
    let reminderPending = 0;
    let upcoming = 0;

    const staffMap = new Map<
      string,
      { name: string; total: number; delivered: number; pending: number; overdue: number; finalAlert: number }
    >();
    for (const s of staffNames) {
      if (s && !staffMap.has(s)) {
        staffMap.set(s, { name: s, total: 0, delivered: 0, pending: 0, overdue: 0, finalAlert: 0 });
      }
    }

    const locMap = new Map<
      string,
      { location: string; total: number; upcoming: number; finalAlert: number; overdue: number; delivered: number }
    >();

    for (const ord of verifiedOrders) {
      const tr = trackingMap[ord.id];
      const isDel = Boolean(tr?.delivered);
      const orderAgeDays = Math.max(0, diffDaysFromIso(ord.orderDate, todayIso));
      const dueDiffDays = diffDaysFromIso(todayIso, ord.dueDate);
      const isOvr = !isDel && Boolean(ord.dueDate) && dueDiffDays < 0;
      const isFin = !isDel && (orderAgeDays >= 14 || Boolean(tr?.triggeredStages?.includes(14)));
      const isRem = !isDel && !isOvr && !isFin && (dueDiffDays === 0 || (tr?.triggeredStages?.length || 0) > 0);

      if (isDel) {
        delivered += 1;
        if (!ord.dueDate || !tr?.actualDeliveryDate || tr.actualDeliveryDate <= ord.dueDate) {
          onTimeDelivered += 1;
        }
      } else if (isOvr) {
        overdue += 1;
      } else if (isFin) {
        finalAlert += 1;
      } else if (isRem) {
        reminderPending += 1;
      } else {
        upcoming += 1;
      }

      const staffName = (ord.salesRep || ord.owner_name || 'Unassigned').trim();
      const sCur = staffMap.get(staffName) || {
        name: staffName,
        total: 0,
        delivered: 0,
        pending: 0,
        overdue: 0,
        finalAlert: 0,
      };
      sCur.total += 1;
      if (isDel) sCur.delivered += 1;
      else sCur.pending += 1;
      if (isOvr) sCur.overdue += 1;
      if (isFin) sCur.finalAlert += 1;
      staffMap.set(staffName, sCur);

      const loc = (ord.location || 'Unspecified').trim();
      const lCur = locMap.get(loc) || {
        location: loc,
        total: 0,
        upcoming: 0,
        finalAlert: 0,
        overdue: 0,
        delivered: 0,
      };
      lCur.total += 1;
      if (isDel) lCur.delivered += 1;
      else if (isOvr) lCur.overdue += 1;
      else lCur.upcoming += 1;
      if (isFin) lCur.finalAlert += 1;
      locMap.set(loc, lCur);
    }

    return {
      total,
      delivered,
      onTimeDelivered,
      overdue,
      finalAlert,
      reminderPending,
      upcoming,
      completionRate: total > 0 ? Math.round((delivered / total) * 100) : 0,
      staffList: Array.from(staffMap.values()).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
      locationList: Array.from(locMap.values()).sort((a, b) => b.total - a.total),
    };
  }, [verifiedOrders, trackingMap, staffNames, todayIso]);

  const handleExportCsv = () => {
    const headers = [
      'SL No',
      'Sales Order Number',
      'Customer Name',
      'Phone',
      'Location',
      'Staff',
      'Order Date',
      'Due Date',
      'Status',
      'Actual Delivery Date',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(','),
      ...verifiedOrders.map((ord, i) => {
        const tr = trackingMap[ord.id];
        return [
          i + 1,
          ord.orderNo,
          ord.client,
          ord.phone,
          ord.location || '',
          ord.salesRep || ord.owner_name || '',
          ord.orderDate,
          ord.dueDate,
          tr?.delivered ? 'Delivered' : 'Pending',
          tr?.actualDeliveryDate || '',
        ]
          .map(esc)
          .join(',');
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart_delivery_report_${todayIso}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const rcRows = useMemo(() => {
    const q = rcSearch.trim().toLowerCase();
    return verifiedOrders
      .filter((ord) => {
        if (rcFrom && ord.orderDate && ord.orderDate < rcFrom) return false;
        if (rcTo && ord.orderDate && ord.orderDate > rcTo) return false;
        const isDel = Boolean(trackingMap[ord.id]?.delivered);
        if (rcStatusFilter === 'active' && isDel) return false;
        if (rcStatusFilter === 'delivered' && !isDel) return false;
        if (q) {
          const hay = `${ord.orderDate} ${ord.dueDate} ${ord.orderNo} ${ord.client} ${ord.location || ''} ${ord.salesRep || ord.owner_name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((ord) => {
        const tr = trackingMap[ord.id];
        const isDel = Boolean(tr?.delivered);
        const dueDiff = diffDaysFromIso(todayIso, ord.dueDate);
        const isOvr = !isDel && Boolean(ord.dueDate) && dueDiff < 0;
        const statusText = isDel
          ? `Delivered (${tr?.actualDeliveryDate || 'Done'})`
          : isOvr
            ? `Overdue (${Math.abs(dueDiff)}d)`
            : dueDiff === 0
              ? 'Due Today'
              : `Pending (${dueDiff}d left)`;
        return {
          ord,
          isDel,
          isOvr,
          statusText,
          amount: Number(ord.grandTotal) || 0,
        };
      });
  }, [verifiedOrders, trackingMap, rcFrom, rcTo, rcSearch, rcStatusFilter, todayIso]);

  const rcTotalAmount = useMemo(() => rcRows.reduce((s, r) => s + r.amount, 0), [rcRows]);
  const rcAvgAmount = rcRows.length > 0 ? rcTotalAmount / rcRows.length : 0;

  return (
    <div className="space-y-4">
      {/* 1. Report Dashboard | 2. Report Center Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 bg-white border border-slate-200/90 rounded-2xl p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setReportTab('dashboard')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              reportTab === 'dashboard'
                ? 'bg-[#172b4d] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>1. Report Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setReportTab('center')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              reportTab === 'center'
                ? 'bg-[#172b4d] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>2. Report Center</span>
          </button>
        </div>
      </div>

      {reportTab === 'dashboard' ? (
        <>
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#172b4d]">
              Overall Delivery &amp; Performance Report
            </h2>
            <p className="text-xs text-slate-500">
              Delivery completion, alert stages, staff performance, and location-wise comparison
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenFullDashboard && (
              <button
                type="button"
                onClick={onOpenFullDashboard}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-colors"
              >
                Open Smart Delivery Dashboard →
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Delivery CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
            <div className="text-[11px] font-bold text-indigo-700">Total Delivery Orders</div>
            <div className="text-2xl font-extrabold font-mono text-indigo-900 mt-1">{analytics.total}</div>
            <div className="text-[10px] text-indigo-600 mt-0.5">Linked Sales Orders</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <div className="text-[11px] font-bold text-emerald-700">Delivered Orders</div>
            <div className="text-2xl font-extrabold font-mono text-emerald-900 mt-1">{analytics.delivered}</div>
            <div className="text-[10px] text-emerald-600 mt-0.5">{analytics.onTimeDelivered} on-time</div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
            <div className="text-[11px] font-bold text-amber-700">Reminder Pending</div>
            <div className="text-2xl font-extrabold font-mono text-amber-900 mt-1">{analytics.reminderPending}</div>
            <div className="text-[10px] text-amber-600 mt-0.5">Day 3–10 active alerts</div>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/80">
            <div className="text-[11px] font-bold text-rose-700">Overdue / Final Alert</div>
            <div className="text-2xl font-extrabold font-mono text-rose-900 mt-1">
              {analytics.overdue + analytics.finalAlert}
            </div>
            <div className="text-[10px] text-rose-600 mt-0.5">
              {analytics.overdue} overdue • {analytics.finalAlert} final
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-cyan-50/70 border border-cyan-200/80">
            <div className="text-[11px] font-bold text-cyan-700">Completion Rate</div>
            <div className="text-2xl font-extrabold font-mono text-cyan-900 mt-1">{analytics.completionRate}%</div>
            <div className="text-[10px] text-cyan-600 mt-0.5">Delivered vs Total</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-3.5">
          <h3 className="text-sm font-extrabold text-[#172b4d]">Delivery Status &amp; Alert Breakdown</h3>
          <div className="space-y-3">
            {[
              { label: 'Delivered', count: analytics.delivered, bar: 'bg-emerald-500' },
              { label: 'Upcoming Delivery', count: analytics.upcoming, bar: 'bg-blue-500' },
              { label: 'Reminder Pending (Day 3–10)', count: analytics.reminderPending, bar: 'bg-amber-400' },
              { label: 'Final Alert (Day 14+)', count: analytics.finalAlert, bar: 'bg-orange-500' },
              { label: 'Overdue Delivery', count: analytics.overdue, bar: 'bg-rose-500' },
            ].map((item) => {
              const pct = analytics.total > 0 ? Math.round((item.count / analytics.total) * 100) : 0;
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{item.label}</span>
                    <span className="font-mono font-bold text-[#172b4d]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-3.5">
          <h3 className="text-sm font-extrabold text-[#172b4d]">Staff Delivery Performance Comparison</h3>
          <div className="space-y-2.5">
            {analytics.staffList.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">No staff delivery data yet.</div>
            ) : (
              analytics.staffList.map((st) => {
                const pct = st.total > 0 ? Math.round((st.delivered / st.total) * 100) : 0;
                return (
                  <div key={st.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                      <div>
                        <span className="font-extrabold text-[#172b4d]">{st.name}</span>
                        <span className="text-[11px] text-slate-500 ml-2">
                          {st.total} orders • {st.delivered} delivered • {st.pending} pending • {st.overdue} overdue
                        </span>
                      </div>
                      <span className="font-mono font-extrabold text-orange-600">{pct}% done</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-extrabold text-[#172b4d]">Location-Wise Delivery Summary</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-center">Total Orders</th>
                <th className="py-3 px-4 text-center">Upcoming</th>
                <th className="py-3 px-4 text-center">Final Alert</th>
                <th className="py-3 px-4 text-center">Overdue</th>
                <th className="py-3 px-4 text-center">Delivered</th>
                <th className="py-3 px-4 text-right">Completion %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.locationList.map((loc) => {
                const pct = loc.total > 0 ? Math.round((loc.delivered / loc.total) * 100) : 0;
                return (
                  <tr key={loc.location} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-[#172b4d]">{loc.location}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{loc.total}</td>
                    <td className="py-3 px-4 text-center font-mono text-blue-600 font-bold">{loc.upcoming}</td>
                    <td className="py-3 px-4 text-center font-mono text-orange-600 font-bold">{loc.finalAlert}</td>
                    <td className="py-3 px-4 text-center font-mono text-rose-600 font-bold">{loc.overdue}</td>
                    <td className="py-3 px-4 text-center font-mono text-emerald-600 font-bold">{loc.delivered}</td>
                    <td className="py-3 px-4 text-right font-mono font-extrabold text-indigo-600">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </>
      ) : (
        <div className="space-y-4">
          {/* Top Controls Bar (Matches Report Center) */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-500">Between</span>
              <input
                type="date"
                value={rcFrom}
                onChange={(e) => setRcFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
              />
              <span className="font-bold text-slate-500">To</span>
              <input
                type="date"
                value={rcTo}
                onChange={(e) => setRcTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
              />
              <span className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#172b4d]">
                National Steel Doors &amp; Windows
              </span>
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active Delivery' },
                    { id: 'delivered', label: 'Delivered' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setRcStatusFilter(pill.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      rcStatusFilter === pill.id
                        ? pill.id === 'delivered'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : pill.id === 'active'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-[#172b4d] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-colors"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {/* Printable Live Preview Card (Matches Report Center Live Preview) */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#172b4d]">
                  Smart Delivery Report — Live Preview
                </h3>
                <p className="text-[11px] text-slate-500">
                  Period: {rcFrom || 'All'} to {rcTo || 'All'} • {rcRows.length} entries
                </p>
              </div>
              <div className="text-sm font-extrabold font-mono text-[#172b4d]">
                Total: ₹{rcTotalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl p-5 space-y-4">
              {/* Company Letterhead */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[#172b4d]">
                <div className="flex items-center gap-3">
                  <img src={nationalLogoUrl} alt="National Logo" className="h-10 w-auto object-contain" />
                  <div>
                    <div className="text-sm font-extrabold text-[#172b4d]">
                      NATIONAL STEEL DOORS &amp; WINDOWS
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Delivery schedule, alerts, locations &amp; completion tracking
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-[#172b4d] tracking-wide">
                    SMART DELIVERY REPORT
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Generated: {todayIso}
                  </div>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rcSearch}
                  onChange={(e) => setRcSearch(e.target.value)}
                  placeholder="Search Delivery Report by Date, Order No, Customer, Location, Staff, or Status..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* 4 Summary Boxes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-lg font-extrabold font-mono text-[#172b4d]">{rcRows.length}</div>
                  <div className="text-[10px] text-slate-500 font-semibold">Total Records</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-lg font-extrabold font-mono text-[#172b4d]">
                    ₹{rcTotalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold">Total Order Value</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-lg font-extrabold font-mono text-[#172b4d]">
                    ₹{rcAvgAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold">Average / Record</div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-lg font-extrabold font-mono text-emerald-700">
                    {rcRows.filter((r) => r.isDel).length} / {rcRows.length}
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold">Delivered Orders</div>
                </div>
              </div>

              {/* Dark Navy Header Preview Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#172b4d] text-white text-[11px] font-bold">
                      <th className="py-2.5 px-3">Order Date</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3">Order No</th>
                      <th className="py-2.5 px-3">Customer / Location</th>
                      <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                      <th className="py-2.5 px-3 text-right">Delivery Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rcRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No delivery records found for this date range.
                        </td>
                      </tr>
                    ) : (
                      rcRows.map(({ ord, isDel, isOvr, statusText, amount }) => (
                        <tr key={`rc-${ord.id}`} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono text-slate-600">{ord.orderDate}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{ord.dueDate || '—'}</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">{ord.orderNo}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#172b4d]">
                            {ord.client}
                            {ord.location ? (
                              <span className="text-[11px] font-normal text-slate-500"> • {ord.location}</span>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold">
                            ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold">
                            <span className={isDel ? 'text-emerald-600' : isOvr ? 'text-rose-600' : 'text-blue-600'}>
                              {statusText}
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
        </div>
      )}
    </div>
  );
};

interface SmartDeliveryModuleProps {
  onClose?: () => void;
  onOpenSaleOrder?: (order: SavedSaleOrderRecord) => void;
}

export const SmartDeliveryModule: React.FC<SmartDeliveryModuleProps> = ({
  onClose,
  onOpenSaleOrder,
}) => {
  const { savedSaleOrders, saveSaleOrderToDb } = usePriceMaster();
  const [trackingMap, setTrackingMap] = useState<Record<string, DeliveryTrackingRecord>>(() =>
    loadDeliveryTracking()
  );

  const [filterMode, setFilterMode] = useState<DeliveryFilterMode>('all');
  const [customerSearch, setCustomerSearch] = useState<string>('');
  const [locationSearch, setLocationSearch] = useState<string>('');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [sortBy, setSortBy] = useState<'due_asc' | 'age_desc' | 'order_desc'>('due_asc');
  const [viewMode, setViewMode] = useState<'orders' | 'customers' | 'archive' | 'reports'>('orders');
  const [selectedHistoryOrderId, setSelectedHistoryOrderId] = useState<string | null>(null);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editDelivered, setEditDelivered] = useState<boolean>(false);
  const [editActualDeliveryDate, setEditActualDeliveryDate] = useState<string>('');
  const [editDueDate, setEditDueDate] = useState<string>('');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [openActionMenu, setOpenActionMenu] = useState<{
    orderId: string;
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);

  useEffect(() => {
    if (!openActionMenu) return;
    const handleClose = () => setOpenActionMenu(null);
    window.addEventListener('click', handleClose);
    window.addEventListener('scroll', handleClose, true);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('scroll', handleClose, true);
    };
  }, [openActionMenu]);

  const erpState = useMemo(() => loadErpState(), []);
  const activeUser = useMemo(() => getActiveUser(erpState), [erpState]);
  const isAdminOrOwner = activeUser.role === 'Admin' || activeUser.role === 'Owner';

  const verifiedSaleOrders = useMemo(
    () => (savedSaleOrders || []).filter(isSaleOrderAdminVerified),
    [savedSaleOrders]
  );

  const staffOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of erpState.users || []) {
      if (u.name) map.set(u.id, u.name);
    }
    for (const ord of verifiedSaleOrders) {
      const id = ord.owner_id || ord.salesRep || ord.owner_name;
      const label = ord.salesRep || ord.owner_name;
      if (id && label && !map.has(id)) map.set(id, label);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [erpState.users, verifiedSaleOrders]);

  const scopedSaleOrders = useMemo(() => {
    const list = verifiedSaleOrders;
    if (!isAdminOrOwner) {
      return list.filter(
        (ord) =>
          canUserAccessRecord(activeUser, ord.owner_id) ||
          (ord.salesRep && ord.salesRep.toLowerCase() === activeUser.name.toLowerCase()) ||
          (ord.owner_name && ord.owner_name.toLowerCase() === activeUser.name.toLowerCase())
      );
    }
    if (staffFilter !== 'all') {
      const selectedStaff = staffOptions.find((s) => s.id === staffFilter);
      return list.filter(
        (ord) =>
          ord.owner_id === staffFilter ||
          (selectedStaff &&
            ((ord.salesRep && ord.salesRep.toLowerCase() === selectedStaff.name.toLowerCase()) ||
              (ord.owner_name && ord.owner_name.toLowerCase() === selectedStaff.name.toLowerCase())))
      );
    }
    return list;
  }, [verifiedSaleOrders, isAdminOrOwner, activeUser, staffFilter, staffOptions]);

  const todayIso = getTodayIso();

  // Persist tracking records
  useEffect(() => {
    try {
      localStorage.setItem(DELIVERY_TRACKING_STORAGE_KEY, JSON.stringify(trackingMap));
    } catch {
      // ignore storage errors
    }
  }, [trackingMap]);

  // Automatically generate Day 3, Day 7, Day 10, and Day 14 alerts without duplicates
  // and stop scheduled alerts once an order is marked delivered.
  useEffect(() => {
    if (verifiedSaleOrders.length === 0) return;

    setTrackingMap((prev) => {
      let changed = false;
      const next = { ...prev };

      for (const order of verifiedSaleOrders) {
        const existing: DeliveryTrackingRecord = next[order.id] || {
          orderId: order.id,
          delivered: false,
          triggeredStages: [],
          alerts: [],
          history: [],
        };

        if (existing.delivered) continue;

        const orderAgeDays = Math.max(0, diffDaysFromIso(order.orderDate, todayIso));
        const newStages: AlertStageDay[] = [];
        const newAlerts: DeliveryAlertLog[] = [];
        const newHistory: DeliveryHistoryEvent[] = [];

        for (const stage of ALERT_STAGES) {
          if (orderAgeDays >= stage.day && !existing.triggeredStages.includes(stage.day)) {
            newStages.push(stage.day);
            newAlerts.push({
              id: `alert-${order.id}-d${stage.day}`,
              stage: stage.day,
              label: stage.label,
              isFinal: stage.isFinal,
              orderAgeDays,
              triggeredDate: todayIso,
            });
            newHistory.push({
              id: `hist-${order.id}-d${stage.day}`,
              date: todayIso,
              type: 'alert',
              title: stage.isFinal ? 'FINAL ALERT (Day 14)' : stage.label,
              details: `Automatic alert triggered on Order Age Day ${orderAgeDays} for ${order.orderNo} (${order.client}).`,
            });
          }
        }

        if (newStages.length > 0) {
          changed = true;
          next[order.id] = {
            ...existing,
            triggeredStages: [...existing.triggeredStages, ...newStages].sort((a, b) => a - b),
            alerts: [...existing.alerts, ...newAlerts],
            history: [...newHistory, ...existing.history],
          };
        }
      }

      return changed ? next : prev;
    });
  }, [verifiedSaleOrders, todayIso]);

  const enrichedRows: EnrichedDeliveryRow[] = useMemo(() => {
    return scopedSaleOrders.map((order) => {
      const tracking: DeliveryTrackingRecord = trackingMap[order.id] || {
        orderId: order.id,
        delivered: false,
        triggeredStages: [],
        alerts: [],
        history: [],
      };
      const isDelivered = Boolean(tracking.delivered);
      const orderAgeDays = Math.max(0, diffDaysFromIso(order.orderDate, todayIso));
      const dueDiffDays = diffDaysFromIso(todayIso, order.dueDate);
      const isOverdue = !isDelivered && Boolean(order.dueDate) && dueDiffDays < 0;
      const isDueToday = !isDelivered && Boolean(order.dueDate) && dueDiffDays === 0;
      const isFinalAlert =
        !isDelivered && (orderAgeDays >= 14 || tracking.triggeredStages.includes(14));

      const sortedStages = [...tracking.triggeredStages].sort((a, b) => a - b);
      const highestStage = sortedStages.length > 0 ? sortedStages[sortedStages.length - 1] : null;
      const lastStageMeta = highestStage
        ? ALERT_STAGES.find((s) => s.day === highestStage)
        : null;
      const lastAlertLabel = lastStageMeta ? lastStageMeta.label : 'No Alerts Yet';

      let nextAlertLabel = 'Stopped (Delivered)';
      if (!isDelivered) {
        const upcomingStage = ALERT_STAGES.find((s) => !tracking.triggeredStages.includes(s.day));
        if (upcomingStage) {
          const daysLeft = Math.max(0, upcomingStage.day - orderAgeDays);
          nextAlertLabel =
            daysLeft === 0
              ? `${upcomingStage.label} (Due)`
              : `${upcomingStage.label} in ${daysLeft}d`;
        } else {
          nextAlertLabel = 'All 4 Alerts Sent';
        }
      }

      let statusLabel = 'Upcoming Delivery';
      let tone: DeliveryVisualTone = 'blue';

      if (isDelivered) {
        statusLabel = `Delivered (${tracking.actualDeliveryDate || todayIso})`;
        tone = 'green';
      } else if (isOverdue) {
        statusLabel = `Overdue (${Math.abs(dueDiffDays)}d)`;
        tone = 'red';
      } else if (isFinalAlert || orderAgeDays >= 10) {
        statusLabel = isFinalAlert ? 'FINAL ALERT (Day 14+)' : 'Final Alert Approaching';
        tone = 'orange';
      } else if (isDueToday || sortedStages.length > 0) {
        statusLabel = isDueToday ? 'Due Today' : 'Reminder Pending';
        tone = 'yellow';
      }

      return {
        order,
        tracking,
        orderAgeDays,
        dueDiffDays,
        isDelivered,
        isOverdue,
        isDueToday,
        isFinalAlert,
        lastAlertLabel,
        nextAlertLabel,
        statusLabel,
        tone,
      };
    });
  }, [scopedSaleOrders, trackingMap, todayIso]);

  const activeEnrichedRows = useMemo(
    () => enrichedRows.filter((r) => !r.tracking.archived),
    [enrichedRows]
  );

  const archivedRows = useMemo(
    () => enrichedRows.filter((r) => Boolean(r.tracking.archived)),
    [enrichedRows]
  );

  const kpis = useMemo(() => {
    const total = enrichedRows.length;
    const delivered = enrichedRows.filter((r) => r.isDelivered).length;
    const overdue = activeEnrichedRows.filter((r) => r.isOverdue).length;
    const dueToday = activeEnrichedRows.filter((r) => r.isDueToday).length;
    const finalAlert = activeEnrichedRows.filter((r) => r.isFinalAlert).length;
    const upcoming = activeEnrichedRows.filter((r) => !r.isDelivered && r.dueDiffDays > 0).length;
    return { total, upcoming, dueToday, finalAlert, overdue, delivered };
  }, [enrichedRows, activeEnrichedRows]);

  const activeAlertsFeed = useMemo(() => {
    return activeEnrichedRows
      .filter((r) => !r.isDelivered && (r.tracking.triggeredStages.length > 0 || r.isOverdue))
      .sort((a, b) => b.orderAgeDays - a.orderAgeDays);
  }, [activeEnrichedRows]);

  const filteredRows = useMemo(() => {
    const custQ = customerSearch.trim().toLowerCase();
    const locQ = locationSearch.trim().toLowerCase();
    const ordQ = orderSearch.trim().toLowerCase();
    const baseList = viewMode === 'archive' ? archivedRows : activeEnrichedRows;

    return baseList
      .filter((r) => {
        if (custQ) {
          const matchCust =
            (r.order.client || '').toLowerCase().includes(custQ) ||
            (r.order.phone || '').toLowerCase().includes(custQ) ||
            (r.order.location || '').toLowerCase().includes(custQ);
          if (!matchCust) return false;
        }
        if (locQ) {
          if (!(r.order.location || '').toLowerCase().includes(locQ)) return false;
        }
        if (ordQ) {
          if (!(r.order.orderNo || '').toLowerCase().includes(ordQ)) return false;
        }
        if (dateFrom && r.order.dueDate && r.order.dueDate < dateFrom) return false;
        if (dateTo && r.order.dueDate && r.order.dueDate > dateTo) return false;

        switch (filterMode) {
          case 'today':
            return r.isDueToday;
          case 'next_3_days':
            return !r.isDelivered && r.dueDiffDays >= 0 && r.dueDiffDays <= 3;
          case 'next_5_days':
            return !r.isDelivered && r.dueDiffDays >= 0 && r.dueDiffDays <= 5;
          case 'next_7_days':
            return !r.isDelivered && r.dueDiffDays >= 0 && r.dueDiffDays <= 7;
          case 'next_10_days':
            return !r.isDelivered && r.dueDiffDays >= 0 && r.dueDiffDays <= 10;
          case 'next_15_days':
            return !r.isDelivered && r.dueDiffDays >= 0 && r.dueDiffDays <= 15;
          case 'day_3':
            return !r.isDelivered && r.orderAgeDays >= 3 && r.orderAgeDays < 7;
          case 'day_7':
            return !r.isDelivered && r.orderAgeDays >= 7 && r.orderAgeDays < 10;
          case 'day_10':
            return !r.isDelivered && r.orderAgeDays >= 10 && r.orderAgeDays < 14;
          case 'day_14':
            return r.isFinalAlert;
          case 'overdue':
            return r.isOverdue;
          case 'delivered':
            return r.isDelivered;
          default:
            return true;
        }
      })
      .sort((a, b) => {
        if (sortBy === 'age_desc') return b.orderAgeDays - a.orderAgeDays;
        if (sortBy === 'order_desc') return (b.order.orderNo || '').localeCompare(a.order.orderNo || '');
        // due_asc: non-delivered earliest due date first, delivered last
        if (a.isDelivered !== b.isDelivered) return a.isDelivered ? 1 : -1;
        return (a.order.dueDate || '').localeCompare(b.order.dueDate || '');
      });
  }, [activeEnrichedRows, archivedRows, viewMode, customerSearch, locationSearch, orderSearch, dateFrom, dateTo, filterMode, sortBy]);

  const customerSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        client: string;
        phone: string;
        location: string;
        total: number;
        delivered: number;
        overdue: number;
        finalAlerts: number;
        upcoming: number;
      }
    >();
    for (const r of filteredRows) {
      const key = (r.order.client || 'Walk-in Client').trim();
      const cur = map.get(key) || {
        client: key,
        phone: r.order.phone || '',
        location: r.order.location || '',
        total: 0,
        delivered: 0,
        overdue: 0,
        finalAlerts: 0,
        upcoming: 0,
      };
      cur.total += 1;
      if (r.isDelivered) cur.delivered += 1;
      else if (r.isOverdue) cur.overdue += 1;
      else cur.upcoming += 1;
      if (r.isFinalAlert) cur.finalAlerts += 1;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.overdue - a.overdue || b.total - a.total);
  }, [filteredRows]);

  const reportAnalytics = useMemo(() => {
    const all = enrichedRows;
    const total = all.length;
    const delivered = all.filter((r) => r.isDelivered).length;
    const onTimeDelivered = all.filter(
      (r) =>
        r.isDelivered &&
        (!r.order.dueDate ||
          !r.tracking.actualDeliveryDate ||
          r.tracking.actualDeliveryDate <= r.order.dueDate)
    ).length;
    const overdue = all.filter((r) => r.isOverdue).length;
    const finalAlert = all.filter((r) => r.isFinalAlert).length;
    const reminderPending = all.filter(
      (r) => !r.isDelivered && !r.isOverdue && !r.isFinalAlert && (r.isDueToday || r.tracking.triggeredStages.length > 0)
    ).length;
    const upcoming = all.filter((r) => r.tone === 'blue').length;
    const completionRate = total > 0 ? Math.round((delivered / total) * 100) : 0;

    // Staff-wise delivery comparison (include all ERP staff members)
    const staffMap = new Map<
      string,
      { name: string; total: number; delivered: number; pending: number; overdue: number; finalAlert: number }
    >();
    for (const s of staffOptions) {
      if (s.name && !staffMap.has(s.name)) {
        staffMap.set(s.name, {
          name: s.name,
          total: 0,
          delivered: 0,
          pending: 0,
          overdue: 0,
          finalAlert: 0,
        });
      }
    }
    for (const r of all) {
      const staffName = (r.order.salesRep || r.order.owner_name || 'Unassigned').trim();
      const cur = staffMap.get(staffName) || {
        name: staffName,
        total: 0,
        delivered: 0,
        pending: 0,
        overdue: 0,
        finalAlert: 0,
      };
      cur.total += 1;
      if (r.isDelivered) cur.delivered += 1;
      else cur.pending += 1;
      if (r.isOverdue) cur.overdue += 1;
      if (r.isFinalAlert) cur.finalAlert += 1;
      staffMap.set(staffName, cur);
    }
    const staffList = Array.from(staffMap.values()).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

    // Location-wise delivery summary
    const locMap = new Map<
      string,
      { location: string; total: number; upcoming: number; finalAlert: number; overdue: number; delivered: number }
    >();
    for (const r of all) {
      const loc = (r.order.location || 'Unspecified').trim();
      const cur = locMap.get(loc) || {
        location: loc,
        total: 0,
        upcoming: 0,
        finalAlert: 0,
        overdue: 0,
        delivered: 0,
      };
      cur.total += 1;
      if (r.isDelivered) cur.delivered += 1;
      else if (r.isOverdue) cur.overdue += 1;
      else cur.upcoming += 1;
      if (r.isFinalAlert) cur.finalAlert += 1;
      locMap.set(loc, cur);
    }
    const locationList = Array.from(locMap.values()).sort((a, b) => b.total - a.total);

    return {
      total,
      delivered,
      onTimeDelivered,
      overdue,
      finalAlert,
      reminderPending,
      upcoming,
      completionRate,
      staffList,
      locationList,
    };
  }, [enrichedRows, staffOptions]);

  const handleExportDeliveryCsv = () => {
    const headers = [
      'SL No',
      'Sales Order Number',
      'Customer Name',
      'Phone',
      'Location',
      'Staff',
      'Order Date',
      'Due Date',
      'Order Age (Days)',
      'Days Left / Overdue',
      'Last Alert',
      'Delivery Status',
      'Actual Delivery Date',
    ];
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.map(escapeCsv).join(','),
      ...enrichedRows.map((r, i) =>
        [
          i + 1,
          r.order.orderNo,
          r.order.client,
          r.order.phone,
          r.order.location,
          r.order.salesRep || r.order.owner_name || '',
          r.order.orderDate,
          r.order.dueDate,
          r.orderAgeDays,
          r.isDelivered
            ? 'Delivered'
            : r.dueDiffDays >= 0
              ? `${r.dueDiffDays}d left`
              : `${Math.abs(r.dueDiffDays)}d overdue`,
          r.lastAlertLabel,
          r.statusLabel,
          r.tracking.actualDeliveryDate || '',
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart_delivery_report_${todayIso}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleMarkDelivered = (order: SavedSaleOrderRecord) => {
    setTrackingMap((prev) => {
      const existing: DeliveryTrackingRecord = prev[order.id] || {
        orderId: order.id,
        delivered: false,
        triggeredStages: [],
        alerts: [],
        history: [],
      };
      // Prevent duplicate delivery completion entries
      if (existing.delivered) return prev;

      const deliveryDate = getTodayIso();
      const event: DeliveryHistoryEvent = {
        id: `delivered-${order.id}`,
        date: deliveryDate,
        type: 'delivered',
        title: 'Marked as Delivered',
        details: `Actual delivery recorded on ${deliveryDate} for ${order.orderNo} (${order.client}). All future scheduled reminders stopped.`,
      };

      return {
        ...prev,
        [order.id]: {
          ...existing,
          delivered: true,
          actualDeliveryDate: deliveryDate,
          archived: true,
          archivedAt: deliveryDate,
          history: [event, ...existing.history],
        },
      };
    });
  };

  const toneBadgeClass = (tone: DeliveryVisualTone) => {
    switch (tone) {
      case 'green':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'blue':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'yellow':
        return 'bg-amber-50 text-amber-700 border-amber-300';
      case 'orange':
        return 'bg-orange-50 text-orange-700 border-orange-300';
      case 'red':
        return 'bg-rose-50 text-rose-700 border-rose-300';
    }
  };

  const selectedHistoryRow = selectedHistoryOrderId
    ? enrichedRows.find((r) => r.order.id === selectedHistoryOrderId) || null
    : null;

  const editingRow = editingOrderId
    ? enrichedRows.find((r) => r.order.id === editingOrderId) || null
    : null;

  const openEditModal = (row: EnrichedDeliveryRow) => {
    setEditingOrderId(row.order.id);
    setEditDelivered(row.isDelivered);
    setEditActualDeliveryDate(row.tracking.actualDeliveryDate || todayIso);
    setEditDueDate(row.order.dueDate || todayIso);
  };

  const handleSaveEdit = () => {
    if (!editingRow) return;
    const ord = editingRow.order;

    // Update Due Date on the linked Sales Order if changed
    if (editDueDate && editDueDate !== ord.dueDate) {
      saveSaleOrderToDb({
        ...ord,
        dueDate: editDueDate,
      });
    }

    // Update Delivery Tracking status / date
    setTrackingMap((prev) => {
      const existing: DeliveryTrackingRecord = prev[ord.id] || {
        orderId: ord.id,
        delivered: false,
        triggeredStages: [],
        alerts: [],
        history: [],
      };
      const event: DeliveryHistoryEvent = {
        id: `edit-${ord.id}-${Date.now()}`,
        date: todayIso,
        type: editDelivered ? 'delivered' : 'alert',
        title: editDelivered ? 'Delivery Updated (Delivered)' : 'Delivery Updated (Pending)',
        details: `Due Date: ${editDueDate || ord.dueDate}${
          editDelivered ? ` • Actual Delivery: ${editActualDeliveryDate || todayIso}` : ' • Status reverted to Pending'
        }`,
      };
      return {
        ...prev,
        [ord.id]: {
          ...existing,
          delivered: editDelivered,
          actualDeliveryDate: editDelivered ? editActualDeliveryDate || todayIso : undefined,
          archived: editDelivered,
          archivedAt: editDelivered ? editActualDeliveryDate || todayIso : undefined,
          history: [event, ...existing.history],
        },
      };
    });

    setEditingOrderId(null);
  };

  const handleToggleArchive = (order: SavedSaleOrderRecord, archive: boolean) => {
    setTrackingMap((prev) => {
      const existing: DeliveryTrackingRecord = prev[order.id] || {
        orderId: order.id,
        delivered: false,
        triggeredStages: [],
        alerts: [],
        history: [],
      };
      const event: DeliveryHistoryEvent = {
        id: `archive-${order.id}-${Date.now()}`,
        date: todayIso,
        type: 'alert',
        title: archive ? 'Moved to Archive' : 'Restored from Archive',
        details: archive
          ? `${order.orderNo} (${order.client}) moved to Delivery Archive.`
          : `${order.orderNo} (${order.client}) restored to active Delivery Table.`,
      };
      return {
        ...prev,
        [order.id]: {
          ...existing,
          archived: archive,
          archivedAt: archive ? todayIso : undefined,
          history: [event, ...existing.history],
        },
      };
    });
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6fb] text-slate-900">
      {/* Left Sidebar (Lead Pro Enterprise Style) */}
      <aside className="w-60 shrink-0 bg-[#141928] text-slate-300 flex flex-col border-r border-slate-800/80 select-none">
        <div className="px-4 py-4 border-b border-slate-800/80 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-white leading-tight">Smart Delivery</div>
            <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              ERP ENTERPRISE
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <button
            type="button"
            onClick={() => setViewMode('orders')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              viewMode === 'orders'
                ? 'bg-slate-800/90 text-white border border-slate-700/80 shadow-xs'
                : 'text-slate-300 hover:bg-slate-800/50 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-indigo-400" />
              <span>Delivery Table</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300">
              {activeEnrichedRows.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('customers')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              viewMode === 'customers'
                ? 'bg-slate-800/90 text-white border border-slate-700/80 shadow-xs'
                : 'text-slate-300 hover:bg-slate-800/50 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-cyan-400" />
              <span>Customer Tracking</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300">
              {customerSummary.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('reports')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              viewMode === 'reports'
                ? 'bg-slate-800/90 text-white border border-slate-700/80 shadow-xs'
                : 'text-slate-300 hover:bg-slate-800/50 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <BarChart3 className="h-4 w-4 text-amber-400" />
              <span>Reports &amp; Analytics</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('archive')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              viewMode === 'archive'
                ? 'bg-slate-800/90 text-white border border-slate-700/80 shadow-xs'
                : 'text-slate-300 hover:bg-slate-800/50 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <PackageCheck className="h-4 w-4 text-emerald-400" />
              <span>Delivered / Archive</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
              {archivedRows.length}
            </span>
          </button>
        </nav>

        {onClose && (
          <div className="p-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors border border-slate-700/60"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to ERP</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#172b4d] tracking-tight">
              Smart Delivery Management System
            </h1>
            <p className="text-xs text-slate-500">
              Live linked to Sales Orders • Day 3, Day 7, Day 10 &amp; Day 14 FINAL ALERT schedule
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isAdminOrOwner ? (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                Staff View
              </span>
              <select
                value={staffFilter}
                onChange={(e) => setStaffFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#172b4d] focus:outline-none"
              >
                <option value="all">All Staff ({verifiedSaleOrders.length})</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
              Staff View: {activeUser.name}
            </span>
          )}
        </div>
      </div>

      {/* 6 KPI Cards, Alert Feed & Filters (hidden in Reports view to match Report Dashboard) */}
      {viewMode !== 'reports' && (
        <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Total Sales Orders',
            value: kpis.total,
            iconBg: 'bg-indigo-50 text-indigo-600',
            valColor: 'text-[#172b4d]',
            icon: Truck,
            filter: 'all' as DeliveryFilterMode,
          },
          {
            label: 'Upcoming Deliveries',
            value: kpis.upcoming,
            iconBg: 'bg-blue-50 text-blue-600',
            valColor: 'text-blue-600',
            icon: Calendar,
            filter: 'next_7_days' as DeliveryFilterMode,
          },
          {
            label: "Today's Due Orders",
            value: kpis.dueToday,
            iconBg: 'bg-amber-50 text-amber-600',
            valColor: 'text-amber-600',
            icon: Clock,
            filter: 'today' as DeliveryFilterMode,
          },
          {
            label: 'Final Alert Orders',
            value: kpis.finalAlert,
            iconBg: 'bg-orange-50 text-orange-600',
            valColor: 'text-orange-600',
            icon: Bell,
            filter: 'day_14' as DeliveryFilterMode,
          },
          {
            label: 'Overdue Deliveries',
            value: kpis.overdue,
            iconBg: 'bg-rose-50 text-rose-600',
            valColor: 'text-rose-600',
            icon: AlertTriangle,
            filter: 'overdue' as DeliveryFilterMode,
          },
          {
            label: 'Delivered Orders',
            value: kpis.delivered,
            iconBg: 'bg-emerald-50 text-emerald-600',
            valColor: 'text-emerald-600',
            icon: PackageCheck,
            filter: 'delivered' as DeliveryFilterMode,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                if (card.filter === 'delivered') {
                  setViewMode('archive');
                  setFilterMode('all');
                } else {
                  setViewMode('orders');
                  setFilterMode(card.filter);
                }
              }}
              className="text-left p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-slate-500">{card.label}</span>
                <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className={`text-2xl font-extrabold font-mono ${card.valColor}`}>{card.value}</div>
            </button>
          );
        })}
      </div>

      {/* Automatic Delivery Alert Feed */}
      {activeAlertsFeed.length > 0 && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-orange-500" />
              <h2 className="text-sm font-bold text-[#172b4d]">
                Active Delivery Alerts ({activeAlertsFeed.length})
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Auto-scheduled from Order Date (Day 3, 7, 10, 14) + Independent Due Date Overdue
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-52 overflow-y-auto pr-1">
            {activeAlertsFeed.map((row) => (
              <div
                key={`alert-card-${row.order.id}`}
                className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${toneBadgeClass(
                  row.tone
                )}`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono font-extrabold text-xs">{row.order.orderNo}</span>
                    <span className="text-xs font-bold truncate">• {row.order.client}</span>
                  </div>
                  <div className="text-[11px] opacity-90">
                    Order: {row.order.orderDate} ({row.orderAgeDays}d ago) • Due: {row.order.dueDate}
                  </div>
                  <div className="text-[11px] font-bold">
                    {row.isFinalAlert ? 'FINAL ALERT (Day 14+)' : row.lastAlertLabel}
                    {row.isOverdue ? ` • OVERDUE (${Math.abs(row.dueDiffDays)}d)` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleMarkDelivered(row.order)}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-colors shadow-xs"
                >
                  Delivered
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 items-center">
          <div className="relative">
            <Filter className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as DeliveryFilterMode)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-semibold focus:bg-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Filter: All Orders</option>
              <option value="today">Filter: Today</option>
              <option value="next_3_days">Filter: Next 3 Days</option>
              <option value="next_5_days">Filter: Next 5 Days</option>
              <option value="next_7_days">Filter: Next 7 Days</option>
              <option value="next_10_days">Filter: Next 10 Days</option>
              <option value="next_15_days">Filter: Next 15 Days</option>
              <option value="day_3">Filter: Day 3 Alerts</option>
              <option value="day_7">Filter: Day 7 Alerts</option>
              <option value="day_10">Filter: Day 10 Alerts</option>
              <option value="day_14">Filter: Day 14 Final Alerts</option>
              <option value="overdue">Filter: Overdue Orders</option>
              <option value="delivered">Filter: Delivered Orders</option>
            </select>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Customer Search..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="relative">
            <MapPin className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              placeholder="Location..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Sales Order Search (SO-...)"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-500 shrink-0">Due From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-500 shrink-0">Due To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'due_asc' | 'age_desc' | 'order_desc')}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-semibold focus:bg-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="due_asc">Sort: Earliest Due Date</option>
            <option value="age_desc">Sort: Highest Order Age</option>
            <option value="order_desc">Sort: Sales Order No</option>
          </select>
        </div>
      </div>
        </>
      )}

      {/* Main Content: Smart Delivery Table, Archive Table, Customer-Wise Tracking, or Reports */}
      {viewMode === 'reports' ? (
        <SmartDeliveryReportDashboard
          orders={scopedSaleOrders}
          staffNames={staffOptions.map((s) => s.name)}
        />
      ) : viewMode === 'orders' || viewMode === 'archive' ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3 text-center">SL No</th>
                  <th className="py-3 px-3">Sales Order Number</th>
                  <th className="py-3 px-3">Customer Name</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Order Date</th>
                  <th className="py-3 px-3">Due Date</th>
                  <th className="py-3 px-3 text-center">Order Age / Days Left</th>
                  <th className="py-3 px-3 text-center">Overdue Days</th>
                  <th className="py-3 px-3">Last Alert</th>
                  <th className="py-3 px-3">Next Alert</th>
                  <th className="py-3 px-3">Delivery Status</th>
                  <th className="py-3 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">
                      No Sales Orders match the current delivery filters.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => (
                    <tr key={row.order.id} className="hover:bg-slate-50/90 transition-colors">
                      <td className="py-3 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-3 font-mono font-bold text-indigo-600">
                        {onOpenSaleOrder ? (
                          <button
                            type="button"
                            onClick={() => onOpenSaleOrder(row.order)}
                            className="hover:underline"
                          >
                            {row.order.orderNo}
                          </button>
                        ) : (
                          row.order.orderNo
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[#172b4d]">{row.order.client}</div>
                        {row.order.phone && (
                          <div className="text-[10px] text-slate-500">{row.order.phone}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {row.order.location ? (
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <MapPin className="h-3 w-3 text-indigo-500 shrink-0" />
                            <span>{row.order.location}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600">{row.order.orderDate}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{row.order.dueDate}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold">
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                            {row.orderAgeDays}d
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              row.isDelivered
                                ? 'text-emerald-600'
                                : row.dueDiffDays < 0
                                  ? 'text-rose-600'
                                  : row.dueDiffDays === 0
                                    ? 'text-amber-600'
                                    : 'text-blue-600'
                            }`}
                          >
                            {row.isDelivered
                              ? 'Delivered'
                              : row.dueDiffDays > 0
                                ? `${row.dueDiffDays}d left`
                                : row.dueDiffDays === 0
                                  ? 'Due Today'
                                  : `${Math.abs(row.dueDiffDays)}d overdue`}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold">
                        {row.isOverdue ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px]">
                            {Math.abs(row.dueDiffDays)}d
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">0d</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[11px] font-semibold ${
                            row.isFinalAlert ? 'text-orange-600 font-extrabold' : 'text-slate-600'
                          }`}
                        >
                          {row.lastAlertLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-500">{row.nextAlertLabel}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${toneBadgeClass(
                            row.tone
                          )}`}
                        >
                          {row.statusLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {!row.isDelivered ? (
                            <button
                              type="button"
                              onClick={() => handleMarkDelivered(row.order)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors shadow-xs whitespace-nowrap cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Mark Delivered</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-bold whitespace-nowrap">
                              ✓ Done
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (openActionMenu?.orderId === row.order.id) {
                                setOpenActionMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              const openUpward = rect.bottom + 190 > window.innerHeight;
                              setOpenActionMenu({
                                orderId: row.order.id,
                                top: openUpward ? undefined : rect.bottom + 4,
                                bottom: openUpward ? window.innerHeight - rect.top + 4 : undefined,
                                right: Math.max(8, window.innerWidth - rect.right),
                              });
                            }}
                            title="More actions"
                            aria-label="More actions"
                            className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                          {openActionMenu?.orderId === row.order.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                position: 'fixed',
                                top: openActionMenu.top,
                                bottom: openActionMenu.bottom,
                                right: openActionMenu.right,
                              }}
                              className="w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-50 text-left"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenu(null);
                                  openEditModal(row);
                                }}
                                className="w-full px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Delivery
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenu(null);
                                  setSelectedHistoryOrderId(row.order.id);
                                }}
                                className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                              >
                                <History className="h-3.5 w-3.5" />
                                Delivery History
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenu(null);
                                  handleToggleArchive(row.order, viewMode !== 'archive');
                                }}
                                className="w-full px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                              >
                                {viewMode === 'archive' ? (
                                  <>
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Restore from Archive
                                  </>
                                ) : (
                                  <>
                                    <Archive className="h-3.5 w-3.5" />
                                    Move to Archive
                                  </>
                                )}
                              </button>
                              {onOpenSaleOrder && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenActionMenu(null);
                                    onOpenSaleOrder(row.order);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Open Sales Order
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {customerSummary.map((cust) => (
            <div
              key={cust.client}
              className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#172b4d]">{cust.client}</h3>
                  <p className="text-[11px] text-slate-500">
                    {cust.phone || 'No phone'} {cust.location ? `• ${cust.location}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerSearch(cust.client);
                    setViewMode('orders');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100"
                >
                  View Orders ({cust.total})
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-700">
                  <div className="font-mono font-bold text-sm">{cust.upcoming}</div>
                  <div>Upcoming</div>
                </div>
                <div className="p-2 rounded-lg bg-orange-50 border border-orange-200 text-orange-700">
                  <div className="font-mono font-bold text-sm">{cust.finalAlerts}</div>
                  <div>Final</div>
                </div>
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                  <div className="font-mono font-bold text-sm">{cust.overdue}</div>
                  <div>Overdue</div>
                </div>
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
                  <div className="font-mono font-bold text-sm">{cust.delivered}</div>
                  <div>Delivered</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Delivery Details Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#172b4d]">
                  Edit Delivery — {editingRow.order.orderNo}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {editingRow.order.client} • Order Date: {editingRow.order.orderDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrderId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Due Date (Expected Delivery)
                </label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Delivery Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditDelivered(false)}
                    className={`py-2 px-3 rounded-xl border font-bold transition-colors ${
                      !editDelivered
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Pending / Active
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditDelivered(true);
                      if (!editActualDeliveryDate) setEditActualDeliveryDate(todayIso);
                    }}
                    className={`py-2 px-3 rounded-xl border font-bold transition-colors ${
                      editDelivered
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Delivered
                  </button>
                </div>
              </div>
              {editDelivered && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Actual Delivery Date
                  </label>
                  <input
                    type="date"
                    value={editActualDeliveryDate}
                    onChange={(e) => setEditActualDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingOrderId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Delivery History Modal */}
      {selectedHistoryRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#172b4d]">
                  Delivery History — {selectedHistoryRow.order.orderNo}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {selectedHistoryRow.order.client} • Order: {selectedHistoryRow.order.orderDate} • Due:{' '}
                  {selectedHistoryRow.order.dueDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHistoryOrderId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto space-y-2.5 bg-slate-50/50">
              {selectedHistoryRow.tracking.history.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  No alerts or delivery events recorded yet for this Sales Order.
                </div>
              ) : (
                selectedHistoryRow.tracking.history.map((ev) => (
                  <div
                    key={ev.id}
                    className={`p-3 rounded-xl border text-xs ${
                      ev.type === 'delivered'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{ev.title}</span>
                      <span className="font-mono text-[10px] opacity-75">{ev.date}</span>
                    </div>
                    <p className="text-[11px] opacity-85 mt-1">{ev.details}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  );
};

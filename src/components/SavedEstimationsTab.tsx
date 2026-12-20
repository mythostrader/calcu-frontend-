import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Search,
  FileSpreadsheet,
  Copy,
  Trash2,
  Clock,
  Plus,
  Filter,
  TrendingUp,
  Layers,
  Award,
  RotateCcw,
  Calendar,
  ClipboardCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type { SavedEstimationRecord } from '../types/priceMaster';

interface SavedEstimationsTabProps {
  activeSavedEstimationId: string | null;
  onOpenEstimation: (rec: SavedEstimationRecord, asCopy?: boolean) => void;
  onCreateNewEstimation: () => void;
  onConvertToSaleOrder?: (rec: SavedEstimationRecord) => void;
}

const fmtINR = (val: number) =>
  val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const SavedEstimationsTab: React.FC<SavedEstimationsTabProps> = ({
  activeSavedEstimationId,
  onOpenEstimation,
  onCreateNewEstimation,
  onConvertToSaleOrder,
}) => {
  const { savedEstimations, savedSaleOrders, deleteEstimationFromDb, dbInfo } = usePriceMaster();
  const [searchQuery, setSearchQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d' | 'month' | 'custom'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [amountFilter, setAmountFilter] = useState<'all' | 'under50k' | '50k_150k' | 'above150k'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc' | 'amount_asc' | 'client_asc' | 'est_desc'>('newest');
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('NSDW_APP_THEME_V1') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    try {
      localStorage.setItem('NSDW_APP_THEME_V1', themeMode);
    } catch {
      // ignore
    }
  }, [themeMode]);

  const uniqueClients = useMemo(() => {
    const set = new Set<string>();
    for (const rec of savedEstimations) {
      const name = (rec.client || 'Walk-in Client').trim().toUpperCase();
      if (name) set.add(name);
    }
    return Array.from(set).sort();
  }, [savedEstimations]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    clientFilter !== 'ALL' ||
    dateFilter !== 'all' ||
    amountFilter !== 'all' ||
    sortBy !== 'newest';

  const resetAllFilters = () => {
    setSearchQuery('');
    setClientFilter('ALL');
    setDateFilter('all');
    setDateFrom('');
    setDateTo('');
    setAmountFilter('all');
    setSortBy('newest');
  };

  const filteredEstimations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().slice(0, 10);

    const list = savedEstimations.filter((e) => {
      if (q) {
        const matchesMeta =
          (e.estNo || '').toLowerCase().includes(q) ||
          (e.client || '').toLowerCase().includes(q) ||
          (e.phone || '').toLowerCase().includes(q) ||
          (e.location || '').toLowerCase().includes(q) ||
          (e.sales || '').toLowerCase().includes(q);
        const matchesItems = (e.items || []).some((it) => (it.name || '').toLowerCase().includes(q));
        if (!matchesMeta && !matchesItems) return false;
      }

      if (clientFilter !== 'ALL') {
        const normalized = (e.client || 'Walk-in Client').trim().toUpperCase();
        if (normalized !== clientFilter) return false;
      }

      if (dateFilter !== 'all') {
        const recDateStr = (e.date || (e.updatedAt || e.createdAt).slice(0, 10)).slice(0, 10);
        const recDate = new Date(`${recDateStr}T00:00:00`);
        if (dateFilter === 'today') {
          if (recDateStr !== todayStr) return false;
        } else if (dateFilter === '7d') {
          const cutoff = new Date(today);
          cutoff.setDate(cutoff.getDate() - 6);
          if (recDate < cutoff) return false;
        } else if (dateFilter === '30d') {
          const cutoff = new Date(today);
          cutoff.setDate(cutoff.getDate() - 29);
          if (recDate < cutoff) return false;
        } else if (dateFilter === 'month') {
          if (recDateStr.slice(0, 7) !== todayStr.slice(0, 7)) return false;
        } else if (dateFilter === 'custom') {
          if (dateFrom && recDateStr < dateFrom) return false;
          if (dateTo && recDateStr > dateTo) return false;
        }
      }

      if (amountFilter === 'under50k' && e.grandTotal >= 50000) return false;
      if (amountFilter === '50k_150k' && (e.grandTotal < 50000 || e.grandTotal > 150000)) return false;
      if (amountFilter === 'above150k' && e.grandTotal <= 150000) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      const aTs = a.updatedAt || a.createdAt || '';
      const bTs = b.updatedAt || b.createdAt || '';
      if (sortBy === 'newest') return bTs.localeCompare(aTs);
      if (sortBy === 'oldest') return aTs.localeCompare(bTs);
      if (sortBy === 'amount_desc') return b.grandTotal - a.grandTotal;
      if (sortBy === 'amount_asc') return a.grandTotal - b.grandTotal;
      if (sortBy === 'client_asc') return (a.client || '').localeCompare(b.client || '');
      if (sortBy === 'est_desc') return b.estNo.localeCompare(a.estNo, undefined, { numeric: true });
      return 0;
    });
  }, [savedEstimations, searchQuery, clientFilter, dateFilter, dateFrom, dateTo, amountFilter, sortBy]);

  const screener = useMemo(() => {
    let totalValue = 0;
    let totalQty = 0;
    let totalRows = 0;
    let topRecord: SavedEstimationRecord | null = null;
    for (const rec of filteredEstimations) {
      totalValue += Number(rec.grandTotal) || 0;
      totalQty += Number(rec.totalQty) || 0;
      totalRows += rec.items.length;
      if (!topRecord || rec.grandTotal > topRecord.grandTotal) {
        topRecord = rec;
      }
    }
    const avgValue = filteredEstimations.length > 0 ? totalValue / filteredEstimations.length : 0;
    return { totalValue, totalQty, totalRows, avgValue, topRecord };
  }, [filteredEstimations]);

  return (
    <div
      data-theme={themeMode}
      className="space-y-5 rounded-2xl p-1 transition-colors duration-200"
      style={{ background: 'var(--app-bg)', color: 'var(--text)' }}
    >
      {/* Header & Filter Card (Global Theme System) */}
      <div
        className="rounded-[14px] overflow-hidden transition-colors duration-200"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow)',
        }}
      >
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl text-white shrink-0"
              style={{ background: 'var(--primary)' }}
            >
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold m-0" style={{ color: 'var(--text)' }}>
                  Saved Estimations Database
                </h2>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold"
                  style={{
                    background: 'var(--secondary)',
                    color: 'var(--primary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {savedEstimations.length} Saved
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                  style={{
                    background: 'var(--surface-secondary)',
                    color: 'var(--success)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {dbInfo?.engine || 'Permanent Store'}
                </span>
              </div>
              <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
                Permanently stored on your Mac & browser across restarts and updates. Click any record to reopen, duplicate, print, or share.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search
                className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Est No., Client, Phone, Site..."
                className="w-full rounded-[9px] pl-9 pr-3 py-2 text-xs focus:outline-none"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              />
            </div>

            {/* Light / Dark Theme Switcher */}
            <button
              type="button"
              onClick={() => setThemeMode((m) => (m === 'light' ? 'dark' : 'light'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] text-xs font-bold transition-colors"
              style={{
                background: 'var(--surface-secondary)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
              }}
              title="Switch Light / Dark Theme"
            >
              {themeMode === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                  <span>Dark</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" style={{ color: 'var(--warning)' }} />
                  <span>Light</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onCreateNewEstimation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] text-white text-xs font-bold shadow-sm transition-all active:scale-95"
              style={{ background: 'var(--primary)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Estimation</span>
            </button>
          </div>
        </div>

        {/* Filter & Sort Controls */}
        <div
          className="px-5 py-3 flex flex-wrap items-center gap-2.5"
          style={{
            background: 'var(--surface-secondary)',
            borderTop: '1px solid var(--border)',
          }}
        >
          <div
            className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider mr-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <Filter className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
            <span>Filters</span>
          </div>

          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="rounded-[9px] px-3 py-1.5 text-xs font-semibold focus:outline-none"
            style={{
              background: 'var(--input-bg)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            }}
            title="Filter by Client"
          >
            <option value="ALL">All Clients ({uniqueClients.length})</option>
            {uniqueClients.map((client) => (
              <option key={client} value={client}>
                {client}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
            className="rounded-[9px] px-3 py-1.5 text-xs font-semibold focus:outline-none"
            style={{
              background: 'var(--input-bg)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            }}
            title="Filter by Date"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Date Range</option>
          </select>

          {dateFilter === 'custom' && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-[9px] px-2.5 py-1 text-xs focus:outline-none"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                to
              </span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-[9px] px-2.5 py-1 text-xs focus:outline-none"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              />
            </div>
          )}

          <select
            value={amountFilter}
            onChange={(e) => setAmountFilter(e.target.value as typeof amountFilter)}
            className="rounded-[9px] px-3 py-1.5 text-xs font-semibold focus:outline-none"
            style={{
              background: 'var(--input-bg)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            }}
            title="Filter by Amount"
          >
            <option value="all">All Amounts</option>
            <option value="under50k">Under ₹50,000</option>
            <option value="50k_150k">₹50,000 – ₹1,50,000</option>
            <option value="above150k">Above ₹1,50,000</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-[9px] px-3 py-1.5 text-xs font-semibold focus:outline-none"
            style={{
              background: 'var(--input-bg)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            }}
            title="Sort Estimations"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="amount_desc">Sort: Highest Amount</option>
            <option value="amount_asc">Sort: Lowest Amount</option>
            <option value="client_asc">Sort: Client A–Z</option>
            <option value="est_desc">Sort: Est No. (High → Low)</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] text-xs font-bold transition-colors"
              style={{
                background: 'var(--surface)',
                color: 'var(--danger)',
                border: '1px solid var(--danger)',
              }}
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Accent-Bar KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className="rounded-[14px] p-4"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderLeft: '4px solid var(--primary)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div
            className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Total Estimations</span>
            <FileSpreadsheet className="h-4 w-4" style={{ color: 'var(--primary)' }} />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono" style={{ color: 'var(--text)' }}>
              {filteredEstimations.length}
            </span>
            {hasActiveFilters && (
              <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                / {savedEstimations.length} total
              </span>
            )}
          </div>
          <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {hasActiveFilters ? 'Matching active filters' : 'All saved quotations'}
          </div>
        </div>

        <div
          className="rounded-[14px] p-4"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderLeft: '4px solid var(--success)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div
            className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Total Estimation Value</span>
            <TrendingUp className="h-4 w-4" style={{ color: 'var(--success)' }} />
          </div>
          <div
            className="mt-1.5 text-xl sm:text-2xl font-black font-mono truncate"
            style={{ color: 'var(--success)' }}
          >
            ₹{fmtINR(screener.totalValue)}
          </div>
          <div className="text-[11px] mt-0.5 font-mono" style={{ color: 'var(--text-muted)' }}>
            Avg: ₹{fmtINR(screener.avgValue)} / quote
          </div>
        </div>

        <div
          className="rounded-[14px] p-4"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderLeft: '4px solid var(--primary)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div
            className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Total Quantity / Items</span>
            <Layers className="h-4 w-4" style={{ color: 'var(--primary)' }} />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono" style={{ color: 'var(--primary)' }}>
              {screener.totalQty}
            </span>
            <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
              Units
            </span>
          </div>
          <div className="text-[11px] mt-0.5 font-mono" style={{ color: 'var(--text-muted)' }}>
            {screener.totalRows} line items across quotes
          </div>
        </div>

        <div
          className="rounded-[14px] p-4"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderLeft: '4px solid var(--warning)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div
            className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Highest Estimation</span>
            <Award className="h-4 w-4" style={{ color: 'var(--warning)' }} />
          </div>
          <div
            className="mt-1.5 text-xl sm:text-2xl font-black font-mono truncate"
            style={{ color: 'var(--warning)' }}
          >
            ₹{fmtINR(screener.topRecord?.grandTotal || 0)}
          </div>
          <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
            {screener.topRecord
              ? `${screener.topRecord.estNo} • ${screener.topRecord.client || 'Walk-in Client'}`
              : 'No records'}
          </div>
        </div>
      </div>

      {/* Estimations Grid */}
      {filteredEstimations.length === 0 ? (
        <div
          className="rounded-[14px] p-12 text-center space-y-3"
          style={{
            background: 'var(--surface)',
            border: '1px dashed var(--border)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <Database className="h-10 w-10 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <h3 className="text-base font-extrabold m-0" style={{ color: 'var(--text)' }}>
            {savedEstimations.length === 0
              ? 'No Saved Estimations in Database Yet'
              : 'No Matching Estimations Found'}
          </h3>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            Open <strong style={{ color: 'var(--primary)' }}>Estimation</strong>, enter Client Name & items, and click <strong style={{ color: 'var(--primary)' }}>Save</strong>.
          </p>
          <button
            type="button"
            onClick={onCreateNewEstimation}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[9px] text-white text-xs font-bold shadow-sm mt-2"
            style={{ background: 'var(--primary)' }}
          >
            <Plus className="h-4 w-4" />
            <span>New Estimation</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredEstimations.map((rec) => {
            const isActive = activeSavedEstimationId === rec.id;
            return (
              <div
                key={rec.id}
                className="rounded-[14px] p-4 sm:p-5 transition-all flex flex-col justify-between gap-3.5"
                style={{
                  background: isActive ? 'var(--secondary)' : 'var(--surface)',
                  border: isActive ? '1px solid var(--primary)' : '1px solid var(--border)',
                  boxShadow: 'var(--shadow)',
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md font-mono text-xs font-extrabold"
                          style={{
                            background: 'var(--secondary)',
                            color: 'var(--primary)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          {rec.estNo}
                        </span>
                        <span
                          className="text-sm font-extrabold uppercase truncate"
                          style={{ color: 'var(--text)' }}
                        >
                          {rec.client || 'Walk-in Client'}
                        </span>
                        {isActive && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white uppercase"
                            style={{ background: 'var(--primary)' }}
                          >
                            Open
                          </span>
                        )}
                      </div>
                      {(rec.phone || rec.location) && (
                        <div className="text-[11px] mt-1 truncate" style={{ color: 'var(--text-muted)' }}>
                          {[rec.phone, rec.location].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className="text-lg font-black font-mono"
                        style={{ color: 'var(--success)' }}
                      >
                        ₹{fmtINR(rec.grandTotal)}
                      </div>
                      <div className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                        {rec.items.length} items • {rec.totalQty} qty
                      </div>
                    </div>
                  </div>

                  {/* Quick preview of items */}
                  {rec.items && rec.items.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {rec.items.slice(0, 3).map((item, idx) => (
                        <span
                          key={item.id || idx}
                          className="px-2 py-0.5 rounded-md text-[10px] font-medium truncate max-w-[200px]"
                          style={{
                            background: 'var(--surface-secondary)',
                            color: 'var(--text)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          {item.name || 'Item'} ({item.qty})
                        </span>
                      ))}
                      {rec.items.length > 3 && (
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px]"
                          style={{
                            background: 'var(--surface-secondary)',
                            color: 'var(--text-muted)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          +{rec.items.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  <div
                    className="flex items-center gap-1.5 text-[10px] font-mono"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Clock className="h-3 w-3" />
                    <span>Est Date: {rec.date}</span>
                    <span>•</span>
                    <span>Saved: {new Date(rec.updatedAt).toLocaleDateString('en-IN')}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                  {onConvertToSaleOrder && (
                    <button
                      type="button"
                      onClick={() => onConvertToSaleOrder(rec)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-[9px] text-white text-xs font-extrabold shadow-xs transition-all active:scale-95"
                      style={{ background: 'var(--success)' }}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>
                        {savedSaleOrders.some(
                          (o) => o.sourceEstId === rec.id || (rec.estNo && o.sourceEstNo === rec.estNo)
                        )
                          ? 'Confirmed • Open Existing Sale Order'
                          : 'Confirm & Create Sales Order Bill'}
                      </span>
                    </button>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenEstimation(rec, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[9px] text-white text-xs font-bold shadow-xs transition-all active:scale-95"
                      style={{ background: 'var(--primary)' }}
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEstimation(rec, true)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-[9px] text-xs font-semibold transition-colors"
                      style={{
                        background: 'var(--surface-secondary)',
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                      }}
                      title="Clone into a new Estimation No."
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete saved estimation "${rec.estNo} ${rec.client}" from database?`)) {
                          deleteEstimationFromDb(rec.id);
                        }
                      }}
                      className="p-2 rounded-[9px] transition-colors"
                      style={{
                        background: 'var(--surface-secondary)',
                        color: 'var(--danger)',
                        border: '1px solid var(--border)',
                      }}
                      title="Delete from database"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

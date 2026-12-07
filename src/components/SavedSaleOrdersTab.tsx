import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Search,
  Copy,
  Trash2,
  Plus,
  Filter,
  Wallet,
  Calendar,
  TrendingUp,
  RotateCcw,
  FileSpreadsheet,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type { SavedSaleOrderRecord } from '../types/priceMaster';

interface SavedSaleOrdersTabProps {
  activeSaleOrderId: string | null;
  onOpenSaleOrder: (rec: SavedSaleOrderRecord, asCopy?: boolean) => void;
  onCreateNewSaleOrder: () => void;
  onConvertToTaxInvoice?: (rec: SavedSaleOrderRecord) => void;
}

const fmtINR = (val: number) =>
  Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const SavedSaleOrdersTab: React.FC<SavedSaleOrdersTabProps> = ({
  activeSaleOrderId,
  onOpenSaleOrder,
  onCreateNewSaleOrder,
  onConvertToTaxInvoice,
}) => {
  const { savedSaleOrders, deleteSaleOrderFromDb, dbInfo } = usePriceMaster();
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc' | 'balance_desc' | 'client_asc'>('newest');

  const uniquePaymentTypes = useMemo(() => {
    const set = new Set<string>();
    for (const o of savedSaleOrders) {
      if (o.paymentType) set.add(o.paymentType);
    }
    return Array.from(set).sort();
  }, [savedSaleOrders]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    paymentFilter !== 'ALL' ||
    statusFilter !== 'all' ||
    sortBy !== 'newest';

  const resetFilters = () => {
    setSearchQuery('');
    setPaymentFilter('ALL');
    setStatusFilter('all');
    setSortBy('newest');
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = savedSaleOrders.filter((o) => {
      if (q) {
        const matchesMeta =
          (o.orderNo || '').toLowerCase().includes(q) ||
          (o.client || '').toLowerCase().includes(q) ||
          (o.phone || '').toLowerCase().includes(q) ||
          (o.location || '').toLowerCase().includes(q) ||
          (o.sourceEstNo || '').toLowerCase().includes(q);
        const matchesItems = (o.items || []).some((it) => (it.name || '').toLowerCase().includes(q));
        if (!matchesMeta && !matchesItems) return false;
      }

      if (paymentFilter !== 'ALL' && o.paymentType !== paymentFilter) return false;
      if (statusFilter === 'pending' && (Number(o.balanceDue) || 0) <= 0) return false;
      if (statusFilter === 'paid' && (Number(o.balanceDue) || 0) > 0) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      const aTs = a.updatedAt || a.createdAt || '';
      const bTs = b.updatedAt || b.createdAt || '';
      if (sortBy === 'newest') return bTs.localeCompare(aTs);
      if (sortBy === 'oldest') return aTs.localeCompare(bTs);
      if (sortBy === 'amount_desc') return (Number(b.grandTotal) || 0) - (Number(a.grandTotal) || 0);
      if (sortBy === 'balance_desc') return (Number(b.balanceDue) || 0) - (Number(a.balanceDue) || 0);
      if (sortBy === 'client_asc') return (a.client || '').localeCompare(b.client || '');
      return 0;
    });
  }, [savedSaleOrders, searchQuery, paymentFilter, statusFilter, sortBy]);

  const stats = useMemo(() => {
    let totalValue = 0;
    let totalAdvance = 0;
    let totalBalance = 0;
    let totalQty = 0;
    for (const o of filteredOrders) {
      totalValue += Number(o.grandTotal) || 0;
      totalAdvance += Number(o.advancePaid) || 0;
      totalBalance += Number(o.balanceDue) || 0;
      totalQty += Number(o.totalQty) || 0;
    }
    return { totalValue, totalAdvance, totalBalance, totalQty };
  }, [filteredOrders]);

  return (
    <div className="space-y-6 text-[#172b4d] bg-[#f4f7fc] rounded-2xl p-1">
      {/* MAIN HEADER + FILTER BAR */}
      <div>
        <header className="bg-white border border-[#dce6f3] rounded-t-[15px] p-5 sm:p-[22px] flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-[52px] h-[52px] bg-[#1769e8] text-white grid place-items-center rounded-[13px] shrink-0 shadow-sm">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="m-0 text-xl sm:text-[22px] font-extrabold text-[#172b4d]">
                  Saved Sale Orders Database
                </h2>
                <span className="bg-[#eaf2ff] text-[#1769e8] px-3 py-1 rounded-full text-xs font-bold">
                  {savedSaleOrders.length} Orders
                </span>
                {dbInfo?.engine && (
                  <span className="bg-[#e8f7ef] text-[#078c59] px-3 py-1 rounded-full text-[11px] font-bold">
                    {dbInfo.engine}
                  </span>
                )}
              </div>
              <div className="text-[#718198] mt-1.5 text-[13px]">
                All confirmed Sale Order bills permanently stored. Click any bill to reopen, print, or share.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="h-4 w-4 text-[#718198] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SO No., Client, Phone, Ref Est..."
                className="w-full sm:min-w-[260px] pl-10 pr-3.5 py-2.5 border border-[#dce6f3] bg-white rounded-[10px] text-xs text-[#172b4d] placeholder-[#718198] focus:outline-none focus:border-[#1769e8]"
              />
            </div>

            <button
              type="button"
              onClick={onCreateNewSaleOrder}
              className="inline-flex items-center gap-1.5 border-0 rounded-[10px] px-4 py-2.5 font-bold text-xs bg-[#1769e8] hover:bg-[#0758ce] text-white cursor-pointer transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>New Sale Order</span>
            </button>
          </div>
        </header>

        {/* FILTER BAR */}
        <div className="flex flex-wrap gap-3 items-center bg-[#edf3fc] px-5 py-3.5 border-x border-b border-[#dce6f3] rounded-b-[15px]">
          <span className="inline-flex items-center gap-1.5 text-[#60738e] text-xs font-extrabold tracking-wider">
            <Filter className="h-3.5 w-3.5 text-[#1769e8]" />
            FILTERS
          </span>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3.5 py-2 border border-[#dce6f3] bg-white rounded-[10px] text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1769e8]"
          >
            <option value="ALL">All Payment Modes</option>
            {uniquePaymentTypes.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3.5 py-2 border border-[#dce6f3] bg-white rounded-[10px] text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1769e8]"
          >
            <option value="all">All Payment Status</option>
            <option value="pending">Balance Pending</option>
            <option value="paid">Fully Paid</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3.5 py-2 border border-[#dce6f3] bg-white rounded-[10px] text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1769e8]"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="amount_desc">Sort: Highest Amount</option>
            <option value="balance_desc">Sort: Highest Balance Due</option>
            <option value="client_asc">Sort: Client A–Z</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-[10px] bg-[#fff0f1] hover:bg-rose-100 text-[#dc3545] border border-[#ffd5da] text-xs font-bold transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI DASHBOARD */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[18px]">
        <div
          className="bg-white border border-[#dce6f3] border-l-[5px] border-l-[#1769e8] rounded-[15px] p-[22px]"
          style={{ boxShadow: '0 4px 14px rgba(30,60,100,.07)' }}
        >
          <div className="flex items-center justify-between text-[#718198] text-xs font-extrabold tracking-wide">
            <span>CONFIRMED ORDERS</span>
            <ClipboardCheck className="h-4 w-4 text-[#1769e8]" />
          </div>
          <div className="text-[27px] font-extrabold text-[#172b4d] mt-2.5 mb-1 font-mono">
            {filteredOrders.length}
            {hasActiveFilters && (
              <span className="text-xs font-normal text-[#718198] ml-2">
                / {savedSaleOrders.length}
              </span>
            )}
          </div>
          <div className="text-xs text-[#718198] font-mono">{stats.totalQty} total units</div>
        </div>

        <div
          className="bg-white border border-[#dce6f3] border-l-[5px] border-l-[#078c59] rounded-[15px] p-[22px]"
          style={{ boxShadow: '0 4px 14px rgba(30,60,100,.07)' }}
        >
          <div className="flex items-center justify-between text-[#718198] text-xs font-extrabold tracking-wide">
            <span>TOTAL ORDERS VALUE</span>
            <TrendingUp className="h-4 w-4 text-[#078c59]" />
          </div>
          <div className="text-[25px] font-extrabold text-[#078c59] mt-2.5 mb-1 font-mono truncate">
            ₹{fmtINR(stats.totalValue)}
          </div>
          <div className="text-xs text-[#718198]">Confirmed billing value</div>
        </div>

        <div
          className="bg-white border border-[#dce6f3] border-l-[5px] border-l-[#1769e8] rounded-[15px] p-[22px]"
          style={{ boxShadow: '0 4px 14px rgba(30,60,100,.07)' }}
        >
          <div className="flex items-center justify-between text-[#718198] text-xs font-extrabold tracking-wide">
            <span>ADVANCE RECEIVED</span>
            <Wallet className="h-4 w-4 text-[#1769e8]" />
          </div>
          <div className="text-[25px] font-extrabold text-[#1769e8] mt-2.5 mb-1 font-mono truncate">
            ₹{fmtINR(stats.totalAdvance)}
          </div>
          <div className="text-xs text-[#718198]">Collected so far</div>
        </div>

        <div
          className="bg-white border border-[#dce6f3] border-l-[5px] border-l-[#e5a000] rounded-[15px] p-[22px]"
          style={{ boxShadow: '0 4px 14px rgba(30,60,100,.07)' }}
        >
          <div className="flex items-center justify-between text-[#718198] text-xs font-extrabold tracking-wide">
            <span>BALANCE DUE</span>
            <Calendar className="h-4 w-4 text-[#e5a000]" />
          </div>
          <div className="text-[25px] font-extrabold text-[#ca8b00] mt-2.5 mb-1 font-mono truncate">
            ₹{fmtINR(stats.totalBalance)}
          </div>
          <div className="text-xs text-[#718198]">Pending collection</div>
        </div>
      </section>

      {/* ORDERS GRID */}
      {filteredOrders.length === 0 ? (
        <div
          className="bg-white border border-dashed border-[#dce6f3] rounded-[17px] p-12 text-center space-y-3"
          style={{ boxShadow: '0 4px 14px rgba(30,60,100,.07)' }}
        >
          <ClipboardCheck className="h-10 w-10 text-[#718198] mx-auto opacity-60" />
          <h3 className="text-base font-extrabold text-[#172b4d] m-0">
            {savedSaleOrders.length === 0
              ? 'No Saved Sale Orders Yet'
              : 'No Matching Sale Orders Found'}
          </h3>
          <p className="text-xs text-[#718198] max-w-md mx-auto">
            Confirm any Saved Estimation or create a bill in <strong className="text-[#1769e8]">Sale Order</strong> and click <strong className="text-[#1769e8]">SAVE ORDER</strong>.
          </p>
          <button
            type="button"
            onClick={onCreateNewSaleOrder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#1769e8] hover:bg-[#0758ce] text-white text-xs font-bold mt-2"
          >
            <Plus className="h-4 w-4" />
            <span>Create Sale Order</span>
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredOrders.map((ord) => {
            const isOpen = activeSaleOrderId === ord.id;
            const isPaid = (Number(ord.balanceDue) || 0) <= 0;
            const validItems = (ord.items || []).filter(
              (it) => (it.name || '').trim() || (Number(it.price) || 0) > 0
            );
            return (
              <article
                key={ord.id}
                className={`bg-white text-[#172b4d] rounded-[17px] p-6 transition-all flex flex-col justify-between ${
                  isOpen
                    ? 'border-2 border-[#1769e8]'
                    : 'border border-[#dce6f3] hover:border-[#a9c9f7]'
                }`}
                style={{ boxShadow: '0 4px 14px rgba(30,60,100,.07)' }}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex justify-between items-start gap-2.5">
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <span className="text-[#1769e8] bg-[#eaf2ff] px-2.5 py-1.5 rounded-[7px] text-[13px] font-extrabold font-mono">
                        {ord.orderNo}
                      </span>
                      <span className="text-[#172b4d] font-extrabold text-base uppercase truncate">
                        {ord.client || 'WALK-IN CLIENT'}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-[#078c59] text-[21px] font-extrabold whitespace-nowrap font-mono">
                        ₹{fmtINR(ord.grandTotal)}
                      </div>
                      <div className="text-[#ca8b00] text-xs font-bold font-mono mt-1">
                        Bal: ₹{fmtINR(ord.balanceDue)}
                      </div>
                    </div>
                  </div>

                  {(ord.phone || ord.location || ord.paymentType) && (
                    <div className="text-xs text-[#718198] mt-1.5 truncate">
                      {[ord.phone, ord.location, ord.paymentType].filter(Boolean).join(' · ')}
                    </div>
                  )}

                  {/* Status Pill */}
                  <div className="mt-4 mb-2 flex items-center gap-2">
                    <span
                      className={`inline-block px-3 py-1.5 rounded-[8px] text-xs font-extrabold ${
                        isPaid
                          ? 'bg-[#e8f7ef] text-[#078c59]'
                          : 'bg-[#fff7e6] text-[#ca8b00]'
                      }`}
                    >
                      {isPaid ? '✓ Paid' : 'Pending'}
                    </span>
                    {isOpen && (
                      <span className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-extrabold bg-[#eaf2ff] text-[#1769e8]">
                        OPEN
                      </span>
                    )}
                  </div>

                  {/* Product Tags */}
                  {validItems.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap my-3">
                      {validItems.slice(0, 3).map((item, idx) => (
                        <span
                          key={item.id || idx}
                          className="bg-[#f0f5fd] border border-[#dce7f5] text-[#314967] px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold truncate max-w-[210px]"
                        >
                          {item.name || 'Item'} ({item.qty})
                        </span>
                      ))}
                      {validItems.length > 3 && (
                        <span className="bg-[#f0f5fd] border border-[#dce7f5] text-[#314967] px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold">
                          +{validItems.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Date & Ref Info */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[#718198] text-xs my-4">
                    {ord.sourceEstNo && (
                      <span className="text-[#1769e8] font-bold">Ref: {ord.sourceEstNo} ·</span>
                    )}
                    <span>Order: {ord.orderDate}</span>
                    <span>·</span>
                    <span>Due: {ord.dueDate}</span>
                  </div>
                </div>

                <div>
                  <hr className="border-0 border-t border-[#dce6f3] mt-2 mb-4" />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSaleOrder(ord, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 border-0 rounded-[10px] py-2.5 px-3 font-bold text-xs bg-[#1769e8] hover:bg-[#0758ce] text-white cursor-pointer transition-colors"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Open Bill</span>
                    </button>
                    {onConvertToTaxInvoice && (
                      <button
                        type="button"
                        onClick={() => onConvertToTaxInvoice(ord)}
                        className="inline-flex items-center justify-center gap-1.5 border-0 rounded-[10px] py-2.5 px-3 font-bold text-xs bg-[#078c59] hover:bg-[#056f46] text-white cursor-pointer transition-colors"
                        title="Convert Sale Order to Tax Invoice"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        <span>Tax Invoice</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenSaleOrder(ord, true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-[10px] py-2.5 px-3 font-bold text-xs bg-[#f0f4fa] hover:bg-[#e2eaf6] text-[#172b4d] border border-[#dce6f3] cursor-pointer transition-colors"
                      title="Clone into a new Sale Order No."
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete Sale Order "${ord.orderNo} ${ord.client}"?`)) {
                          deleteSaleOrderFromDb(ord.id);
                        }
                      }}
                      className="inline-flex items-center justify-center rounded-[10px] py-2.5 px-3.5 bg-[#fff0f1] hover:bg-rose-100 text-[#dc3545] border border-[#ffd5da] cursor-pointer transition-colors"
                      title="Delete Sale Order"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};

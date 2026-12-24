import React, { useMemo, useState } from 'react';
import { Plus, Search, X, Trash2, Check } from 'lucide-react';
import { appendAuditLog, saveErpState } from '../lib/erpStore';
import type { ErpPurchaseExpense, ErpState } from '../lib/erpStore';
import { NumericInput } from './NumericInput';

const DEFAULT_EXPENSE_CATEGORIES = [
  'SALES STAFF REWARD',
  'MONTHLY',
  'Petrol',
  'Rent',
  'Salary',
  'Tea',
  'Transport',
];

interface ExpensesModuleProps {
  erpState: ErpState;
  onChangeErpState: (next: ErpState) => void;
  openAddExpenseTrigger?: number;
  onToast: (msg: string) => void;
}

const fmtINR = (val: number) =>
  (Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const ExpensesModule: React.FC<ExpensesModuleProps> = ({
  erpState,
  onChangeErpState,
  openAddExpenseTrigger,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'category' | 'items'>('category');
  const [catSearch, setCatSearch] = useState('');
  const [txSearch, setTxSearch] = useState('');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('MONTHLY');
  const [showAddModal, setShowAddModal] = useState(false);

  const [lastTrig, setLastTrig] = useState(openAddExpenseTrigger || 0);
  if ((openAddExpenseTrigger || 0) > lastTrig) {
    setLastTrig(openAddExpenseTrigger || 0);
    setShowAddModal(true);
  }

  const [form, setForm] = useState({
    category: 'MONTHLY',
    newCategoryName: '',
    partyName: '',
    paymentMode: 'Cash',
    date: new Date().toISOString().slice(0, 10),
    amount: '',
    paidAmount: '',
    notes: '',
  });

  const firmExpenses = useMemo(
    () =>
      (erpState.purchases || []).filter(
        (p) => p.firmId === erpState.activeFirmId && p.type === 'expense'
      ),
    [erpState.purchases, erpState.activeFirmId]
  );

  // Merge default categories + any custom categories + categories already present in saved expenses
  const allCategories = useMemo(() => {
    const set = new Set<string>([
      ...DEFAULT_EXPENSE_CATEGORIES,
      ...customCategories,
      ...firmExpenses.map((e) => e.category).filter(Boolean),
    ]);
    return Array.from(set);
  }, [customCategories, firmExpenses]);

  const categoryTotals = useMemo(() => {
    const map: Record<string, { total: number; balance: number; count: number }> = {};
    for (const c of allCategories) {
      map[c] = { total: 0, balance: 0, count: 0 };
    }
    for (const exp of firmExpenses) {
      const key = exp.category || 'MONTHLY';
      if (!map[key]) map[key] = { total: 0, balance: 0, count: 0 };
      map[key].total += Number(exp.totalAmount) || 0;
      map[key].balance += Math.max(0, Number(exp.balanceDue) || 0);
      map[key].count += 1;
    }
    return map;
  }, [allCategories, firmExpenses]);

  const currentCatStats = categoryTotals[selectedCategory] || { total: 0, balance: 0, count: 0 };

  const visibleExpenses = useMemo(() => {
    const base =
      activeTab === 'category'
        ? firmExpenses.filter((e) => (e.category || 'MONTHLY') === selectedCategory)
        : firmExpenses;
    const q = txSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (e) =>
        (e.partyName || '').toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q) ||
        (e.paymentMode || '').toLowerCase().includes(q) ||
        (e.date || '').includes(q) ||
        (e.notes || '').toLowerCase().includes(q)
    );
  }, [firmExpenses, activeTab, selectedCategory, txSearch]);

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(form.amount) || 0);
    if (total <= 0) {
      onToast('Enter an expense amount greater than 0.');
      return;
    }
    const chosenCat =
      form.category === '__NEW__'
        ? form.newCategoryName.trim() || 'MONTHLY'
        : form.category;

    if (form.category === '__NEW__' && form.newCategoryName.trim()) {
      setCustomCategories((prev) =>
        prev.includes(chosenCat) ? prev : [...prev, chosenCat]
      );
    }

    const paid =
      form.paidAmount === ''
        ? total
        : Math.min(total, Math.max(0, Number(form.paidAmount) || 0));

    const entry: ErpPurchaseExpense = {
      id: `exp-${Date.now()}`,
      firmId: erpState.activeFirmId,
      type: 'expense',
      partyName: form.partyName.trim(),
      phone: '',
      category: chosenCat,
      billNo: `EXP-${String(firmExpenses.length + 1).padStart(3, '0')}`,
      date: form.date,
      totalAmount: total,
      paidAmount: paid,
      balanceDue: Number((total - paid).toFixed(2)),
      paymentMode: form.paymentMode,
      notes: form.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    let next: ErpState = {
      ...erpState,
      purchases: [entry, ...(erpState.purchases || [])],
    };
    next = appendAuditLog(
      next,
      'Expenses',
      'Added Expense',
      `${chosenCat} (${form.paymentMode}) — ₹${fmtINR(total)}`
    );
    saveErpState(next);
    onChangeErpState(next);
    setSelectedCategory(chosenCat);
    setShowAddModal(false);
    setForm({
      category: chosenCat,
      newCategoryName: '',
      partyName: '',
      paymentMode: 'Cash',
      date: new Date().toISOString().slice(0, 10),
      amount: '',
      paidAmount: '',
      notes: '',
    });
    onToast(`Saved ${chosenCat} expense (₹${fmtINR(total)})!`);
  };

  const handleMarkPaid = (id: string) => {
    const targetExp = erpState.purchases.find((p) => p.id === id);
    let next: ErpState = {
      ...erpState,
      purchases: erpState.purchases.map((p) =>
        p.id === id ? { ...p, paidAmount: p.totalAmount, balanceDue: 0, paymentStatus: 'Paid' } : p
      ),
      rewardClaims: targetExp?.rewardClaimId
        ? (erpState.rewardClaims || []).map((c) =>
            c.id === targetExp.rewardClaimId ? { ...c, payment_status: 'Paid' } : c
          )
        : erpState.rewardClaims,
    };
    next = appendAuditLog(next, 'Expenses', 'Marked Paid', targetExp?.billNo || id);
    saveErpState(next);
    onChangeErpState(next);
    onToast('Expense marked as Paid!');
  };

  const handleDelete = (id: string) => {
    let next: ErpState = {
      ...erpState,
      purchases: erpState.purchases.filter((p) => p.id !== id),
    };
    next = appendAuditLog(next, 'Expenses', 'Deleted Expense', id);
    saveErpState(next);
    onChangeErpState(next);
    onToast('Expense deleted.');
  };

  const expenseTotals = useMemo(() => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisYear = String(now.getFullYear());
    let allTime = 0;
    let monthly = 0;
    let yearly = 0;
    let rewardExpenses = 0;
    for (const ex of firmExpenses) {
      const amt = Number(ex.totalAmount) || 0;
      const dt = (ex.date || ex.createdAt || '').slice(0, 10);
      allTime += amt;
      if (dt.startsWith(thisMonth)) monthly += amt;
      if (dt.startsWith(thisYear)) yearly += amt;
      if ((ex.category || '').toUpperCase() === 'SALES STAFF REWARD' || ex.rewardClaimId) {
        rewardExpenses += amt;
      }
    }
    return { allTime, monthly, yearly, rewardExpenses };
  }, [firmExpenses]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Expense Summary Strip (Includes Approved Sales Staff Rewards) */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-[10px] font-bold text-slate-500 uppercase">This Month Expenses</div>
          <div className="text-sm font-black font-mono text-slate-900 mt-0.5">
            ₹{fmtINR(expenseTotals.monthly)}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-[10px] font-bold text-slate-500 uppercase">This Year Expenses</div>
          <div className="text-sm font-black font-mono text-blue-700 mt-0.5">
            ₹{fmtINR(expenseTotals.yearly)}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-[10px] font-bold text-fuchsia-700 uppercase">Sales Staff Rewards</div>
          <div className="text-sm font-black font-mono text-fuchsia-700 mt-0.5">
            ₹{fmtINR(expenseTotals.rewardExpenses)}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-[10px] font-bold text-rose-700 uppercase">Total Company Expenses</div>
          <div className="text-sm font-black font-mono text-rose-700 mt-0.5">
            ₹{fmtINR(expenseTotals.allTime)}
          </div>
        </div>
      </div>

      {/* Top Tabs: CATEGORY | ITEMS */}
      <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-extrabold tracking-wide">
        <button
          type="button"
          onClick={() => setActiveTab('category')}
          className={`py-3 text-center border-b-2 transition-colors ${
            activeTab === 'category'
              ? 'border-[#1685ed] text-slate-900 bg-white'
              : 'border-transparent text-slate-400 hover:text-slate-700 bg-slate-50/50'
          }`}
        >
          CATEGORY
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('items')}
          className={`py-3 text-center border-b-2 transition-colors ${
            activeTab === 'items'
              ? 'border-[#1685ed] text-slate-900 bg-white'
              : 'border-transparent text-slate-400 hover:text-slate-700 bg-slate-50/50'
          }`}
        >
          ITEMS ({firmExpenses.length})
        </button>
      </div>

      {activeTab === 'category' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[460px]">
          {/* Left Pane: Categories */}
          <div className="lg:col-span-3 border-r border-slate-200 flex flex-col">
            <div className="p-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setForm((f) => ({ ...f, category: selectedCategory }));
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm shrink-0"
              >
                <Plus className="h-3.5 w-3.5" /> Add Expense
              </button>
            </div>

            <div className="grid grid-cols-2 px-4 py-2 bg-slate-50 border-b border-slate-200 text-[10.5px] font-bold text-slate-500 uppercase">
              <span>Category</span>
              <span className="text-right">Amount</span>
            </div>

            <div className="divide-y divide-slate-100 flex-1 overflow-y-auto">
              {allCategories
                .filter((c) => !catSearch.trim() || c.toLowerCase().includes(catSearch.trim().toLowerCase()))
                .map((cat) => {
                  const isSel = selectedCategory === cat;
                  const amt = categoryTotals[cat]?.total || 0;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between text-xs transition-colors ${
                        isSel
                          ? 'bg-[#dbeafe]/70 font-extrabold text-slate-900'
                          : 'hover:bg-slate-50 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="truncate pr-2">{cat}</span>
                      <span className="font-mono font-bold shrink-0">
                        {amt > 0 ? amt.toLocaleString('en-IN') : '0'}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Right Pane: Selected Category Detail */}
          <div className="lg:col-span-9 flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold text-slate-900">{selectedCategory}</div>
                <div className="text-[11px] text-slate-500">Indirect Expense</div>
              </div>
              <div className="text-right text-xs font-mono space-y-0.5">
                <div className="text-slate-700">
                  Total : <strong className="text-rose-600">₹ {fmtINR(currentCatStats.total)}</strong>
                </div>
                <div className="text-slate-700">
                  Balance : <strong className="text-rose-600">₹ {fmtINR(currentCatStats.balance)}</strong>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="relative w-64">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search expenses..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10.5px]">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Party</th>
                    <th className="px-4 py-2.5">Payment Type</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5 text-right">Balance</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                        No expenses in "{selectedCategory}" yet. Click "+ Add Expense" to record one.
                      </td>
                    </tr>
                  ) : (
                    visibleExpenses.map((exp, idx) => (
                      <tr
                        key={exp.id}
                        className={idx === 0 ? 'bg-[#dbeafe]/55 hover:bg-blue-50' : 'hover:bg-slate-50'}
                      >
                        <td className="px-4 py-2.5 font-mono font-bold text-slate-800">{exp.date}</td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {exp.partyName || exp.notes || ''}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{exp.paymentMode}</td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                          {exp.totalAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">
                          {exp.balanceDue > 0 ? exp.balanceDue.toLocaleString('en-IN') : '0'}
                        </td>
                        <td className="px-4 py-2.5 text-right space-x-1.5">
                          {exp.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() => handleMarkPaid(exp.id)}
                              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]"
                            >
                              <Check className="h-3 w-3" /> Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(exp.id)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* ITEMS TAB: All Expenses across all categories */
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search all expense items..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold"
            >
              <Plus className="h-3.5 w-3.5" /> Add Expense
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10.5px]">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Party / Notes</th>
                  <th className="px-4 py-2.5">Payment Type</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  visibleExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono">{exp.date}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{exp.category}</td>
                      <td className="px-4 py-2.5 text-slate-700">{exp.partyName || exp.notes || '—'}</td>
                      <td className="px-4 py-2.5">{exp.paymentMode}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold">₹{fmtINR(exp.totalAmount)}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-rose-600">₹{fmtINR(exp.balanceDue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ADD EXPENSE MODAL ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveExpense}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">Add Expense</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                >
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__NEW__">+ Add New Category...</option>
                </select>
              </div>

              {form.category === '__NEW__' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">New Category Name *</label>
                  <input
                    type="text"
                    required
                    value={form.newCategoryName}
                    onChange={(e) => setForm({ ...form, newCategoryName: e.target.value })}
                    placeholder="e.g. Electricity"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount (₹) *</label>
                <NumericInput
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Type</label>
                <select
                  value={form.paymentMode}
                  onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option>Cash</option>
                  <option>UPI / GPay</option>
                  <option>Bank Transfer</option>
                  <option>Cheque</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Party / Payee (Optional)</label>
                <input
                  type="text"
                  value={form.partyName}
                  onChange={(e) => setForm({ ...form, partyName: e.target.value })}
                  placeholder="e.g. Landlord / Staff"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Paid Amount (₹)</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={
                        Number(form.amount) > 0 &&
                        (form.paidAmount.trim() === '' ||
                          Number(form.paidAmount) >= Number(form.amount))
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          paidAmount: e.target.checked ? form.amount : '0',
                        })
                      }
                      className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                    />
                    <span>Paid</span>
                  </label>
                </div>
                <NumericInput
                  type="number"
                  min="0"
                  step="any"
                  value={form.paidAmount}
                  onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
                  placeholder="Full amount"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white font-extrabold shadow"
              >
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import type { CommercialTerms, QuotationLineItem } from '../types/quotation';
import { calculateCommercialTotals } from '../lib/calculator';import { NumericInput } from './NumericInput';

import {
  CreditCard,
  CheckCircle,
  FileCheck,
  Clock,
  Sliders,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

interface CommercialsSummaryProps {
  items: QuotationLineItem[];
  terms: CommercialTerms;
  onChangeTerms: (updated: CommercialTerms) => void;
}

export const CommercialsSummary: React.FC<CommercialsSummaryProps> = ({
  items,
  terms,
  onChangeTerms,
}) => {
  const {
    subtotal,
    totalQuantity,
    adjustmentPercentage,
    adjustmentType,
    adjustmentAmount,
    adjustedSubtotal,
    gstAmount,
    grandTotal,
    advancePercentage,
    balancePercentage,
    advanceAmount,
    balanceAmount,
  } = calculateCommercialTotals(items, terms);

  const presetAdjustments = [0, 5, 10, 15, 20, 25];
  const presetAdvanceSplits = [
    { adv: 60, bal: 40 },
    { adv: 50, bal: 50 },
    { adv: 70, bal: 30 },
    { adv: 80, bal: 20 },
    { adv: 100, bal: 0 },
  ];

  return (
    <div className="no-print space-y-6 mb-8 text-left">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Total Quote Percentage Adjustment Card */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-800">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                <Sliders className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white m-0">Total Quote Percentage</h3>
                <p className="text-[11px] text-slate-400">Discount or Markup adjustment on Total Quote</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Type Switcher: Discount vs Markup */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-900/90 border border-slate-800">
                <button
                  type="button"
                  onClick={() => onChangeTerms({ ...terms, adjustmentType: 'discount' })}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                    adjustmentType === 'discount'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>Discount (-)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeTerms({ ...terms, adjustmentType: 'markup' })}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                    adjustmentType === 'markup'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Markup / Margin (+)</span>
                </button>
              </div>

              {/* Quick Percentage Presets */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Quick Percentage Presets
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {presetAdjustments.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => onChangeTerms({ ...terms, adjustmentPercentage: pct })}
                      className={`py-1 rounded-lg text-xs font-bold transition-all border ${
                        adjustmentPercentage === pct
                          ? adjustmentType === 'discount'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 ring-1 ring-rose-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 ring-1 ring-emerald-500/30'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Range Slider & Exact Percentage Input */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Custom Percentage:</span>
                  <div className="flex items-center gap-1">
                    <NumericInput
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={adjustmentPercentage}
                      onChange={(e) =>
                        onChangeTerms({
                          ...terms,
                          adjustmentPercentage: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                        })
                      }
                      className="w-16 rounded-md bg-slate-900 px-2 py-0.5 text-center font-mono text-xs font-bold text-cyan-300 border border-slate-700 focus:border-cyan-500 focus:outline-none"
                    />
                    <span className="text-slate-400">%</span>
                  </div>
                </div>

                <input
                  type="range"
                  min="0"
                  max="50"
                  step="1"
                  value={adjustmentPercentage}
                  onChange={(e) =>
                    onChangeTerms({ ...terms, adjustmentPercentage: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Applied Impact Summary */}
              {adjustmentPercentage > 0 && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-300 font-medium">
                    Applied {adjustmentType === 'discount' ? 'Discount' : 'Markup'} ({adjustmentPercentage}%):
                  </span>
                  <span
                    className={`text-xs font-mono font-bold ${
                      adjustmentType === 'discount' ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {adjustmentType === 'discount' ? '-' : '+'}₹{adjustmentAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Net Line Item Subtotal:</span>
            <strong className="text-white font-mono">₹{adjustedSubtotal.toLocaleString('en-IN')}</strong>
          </div>
        </div>

        {/* GST & Payment Schedule Controls */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-800">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white m-0">Payment & Tax Options</h3>
                <p className="text-[11px] text-slate-400">GST calculation & advance schedule</p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Include GST Toggle */}
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/90 border border-slate-800 cursor-pointer">
                <span className="text-xs font-medium text-slate-200">Include GST ({terms.gstRate}%)</span>
                <input
                  type="checkbox"
                  checked={terms.includeGst}
                  onChange={(e) => onChangeTerms({ ...terms, includeGst: e.target.checked })}
                  className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500 h-4 w-4"
                />
              </label>

              {terms.includeGst && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">GST Rate:</span>
                    <span className="text-white font-mono font-bold">{terms.gstRate}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">GST Amount:</span>
                    <span className="text-cyan-400 font-mono font-bold">₹{gstAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}

              {/* Payment Split Options */}
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">Advance Payment Ratio:</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {advancePercentage}% / {balancePercentage}%
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {presetAdvanceSplits.map((preset) => (
                    <button
                      key={preset.adv}
                      type="button"
                      onClick={() =>
                        onChangeTerms({
                          ...terms,
                          advancePercentage: preset.adv,
                          balancePercentage: preset.bal,
                        })
                      }
                      className={`py-1 rounded text-[10px] font-bold transition-all border ${
                        advancePercentage === preset.adv
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 ring-1 ring-cyan-500/30'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {preset.adv}/{preset.bal}
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={advancePercentage}
                  onChange={(e) => {
                    const adv = parseInt(e.target.value, 10);
                    onChangeTerms({
                      ...terms,
                      advancePercentage: adv,
                      balancePercentage: 100 - adv,
                    });
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 mt-1"
                />
              </div>

              {/* Advance & Balance Breakdown Cards */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <CheckCircle className="h-3 w-3 text-cyan-400" />
                    <span>Advance ({advancePercentage}%)</span>
                  </div>
                  <div className="font-mono font-bold text-cyan-400 mt-1">
                    ₹{advanceAmount.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <Clock className="h-3 w-3 text-indigo-400" />
                    <span>Balance ({balancePercentage}%)</span>
                  </div>
                  <div className="font-mono font-bold text-indigo-400 mt-1">
                    ₹{balanceAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Total Units:</span>
            <strong className="text-white font-mono">{totalQuantity} Units</strong>
          </div>
        </div>

        {/* Grand Total Summary Box */}
        <div className="rounded-2xl p-6 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border border-indigo-500/40 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">
              Quotation Financial Summary
            </div>

            <div className="space-y-2 my-4">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Items Subtotal ({items.length} items):</span>
                <span className="font-mono text-white font-semibold">
                  ₹{subtotal.toLocaleString('en-IN')}
                </span>
              </div>

              {adjustmentPercentage > 0 && (
                <div className="flex justify-between text-xs text-slate-400">
                  <span>
                    Quote {adjustmentType === 'discount' ? 'Discount' : 'Markup'} ({adjustmentPercentage}%):
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      adjustmentType === 'discount' ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {adjustmentType === 'discount' ? '-' : '+'}₹{adjustmentAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {adjustmentPercentage > 0 && (
                <div className="flex justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/80">
                  <span>Adjusted Subtotal:</span>
                  <span className="font-mono text-slate-200 font-semibold">
                    ₹{adjustedSubtotal.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {terms.includeGst && (
                <div className="flex justify-between text-xs text-slate-400">
                  <span>GST ({terms.gstRate}%):</span>
                  <span className="font-mono text-cyan-400 font-semibold">
                    ₹{gstAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-indigo-900/80 flex items-baseline justify-between">
                <span className="text-sm font-extrabold text-white">Grand Total:</span>
                <span className="text-3xl font-black text-emerald-400 font-mono">
                  ₹{grandTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-indigo-900/40 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Advance Due:</span>
              <span className="font-mono font-bold text-cyan-400">₹{advanceAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Balance Due:</span>
              <span className="font-mono font-bold text-indigo-300">₹{balanceAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Terms & Conditions Block */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <FileCheck className="h-4 w-4 text-cyan-400" />
          Standard Terms & Conditions
        </h4>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-400 list-disc list-inside">
          <li>{advancePercentage}% advance along with confirmed order & approved production drawings.</li>
          <li>{balancePercentage}% balance before dispatch or upon site delivery.</li>
          <li>Civil works, plastering, and scaffolding to be provided by client.</li>
          <li>Unloading at site is client responsibility unless explicitly contracted.</li>
          <li>Warranty covers manufacturing defects for {terms.warrantyYears} years under standard usage.</li>
          <li>Quotations are valid for 30 days from date of issuance.</li>
        </ul>
      </div>
    </div>
  );
};


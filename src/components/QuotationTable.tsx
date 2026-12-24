import React, { useState } from 'react';
import type { QuotationLineItem } from '../types/quotation';
import {
  Edit2,
  Trash2,
  Copy,
  ChevronDown,
  ChevronUp,
  Info,
  Layers,
  Package,
  RotateCcw,
  FileText,
  FileSpreadsheet,
  Check,
  Bot,
} from 'lucide-react';

interface QuotationTableProps {
  items: QuotationLineItem[];
  onEditItem: (item: QuotationLineItem) => void;
  onDeleteItem: (id: string) => void;
  onDuplicateItem: (item: QuotationLineItem) => void;
  onResetItems?: () => void;
  onGenerateAiQuote?: (item?: QuotationLineItem) => void;
  onOpenNmf01Estimation?: () => void;
}

export const QuotationTable: React.FC<QuotationTableProps> = ({
  items,
  onEditItem,
  onDeleteItem,
  onDuplicateItem,
  onResetItems,
  onGenerateAiQuote,
  onOpenNmf01Estimation,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        success = true;
      }
    } catch (e) {
      console.warn('Clipboard API error, trying fallback', e);
    }
    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-999999px';
        textarea.style.top = '-999999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        success = document.execCommand('copy');
        textarea.remove();
      } catch (err) {
        console.error('Copy fallback failed', err);
      }
    }
    return success;
  };

  const copyItemText = async (item: QuotationLineItem) => {
    const sqft = item.breakdown?.pattaKambiSqft || ((item.width * item.height) / 929.0304);
    const lines: string[] = [];
    lines.push(`Item: ${item.title}`);
    lines.push(`Code: ${item.code} | Dimensions: ${item.width} × ${item.height} cm (${sqft.toFixed(2)} SQ.FT)`);
    lines.push(`Quantity: ${item.quantity} | Unit Price: ₹${item.unitPrice.toLocaleString('en-IN')}`);
    lines.push(`Total: ₹${item.totalPrice.toLocaleString('en-IN')}`);
    if (item.breakdown.fertechPoliEnabled && item.breakdown.fertechPoliTotal) {
      lines.push(`• Custom Polipipe: ${item.breakdown.fertechPoliShutters} Shutter(s), ${item.breakdown.fertechPoliRunningLength?.toFixed(1)} cm (+₹${item.breakdown.fertechPoliTotal.toLocaleString('en-IN')})`);
    }
    if (item.breakdown.ss304Enabled) {
      lines.push(`• SS304 Square Tube (+₹${item.breakdown.ss304Total.toLocaleString('en-IN')})`);
    }
    if (item.breakdown.extraGrillBreakdowns) {
      for (const g of item.breakdown.extraGrillBreakdowns) {
        lines.push(`• ${g.label} (+₹${g.total.toLocaleString('en-IN')})`);
      }
    }
    if (item.breakdown.pattaKambiEnabled && item.breakdown.pattaKambiCost) {
      lines.push(`• Patta Kambi: ${item.breakdown.pattaKambiCost.sqft} SQ.FT @ ₹${item.breakdown.pattaKambiCost.xValue}/sqft (+₹${item.breakdown.pattaKambiCost.amount})`);
    }

    const success = await copyTextToClipboard(lines.join('\n'));
    if (success) {
      setCopiedItemId(item.id);
      setTimeout(() => setCopiedItemId(null), 2000);
    }
  };

  const copyAllItemsText = async () => {
    const lines: string[] = [];
    lines.push(`*NATIONAL STEEL DOORS & WINDOWS - QUOTATION SUMMARY*`);
    lines.push(`Total Items: ${items.length}`);
    lines.push(`----------------------------------------`);
    items.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.title} (${item.code})`);
      lines.push(`   Size: ${item.width} × ${item.height} cm | Qty: ${item.quantity}`);
      lines.push(`   Unit: ₹${item.unitPrice.toLocaleString('en-IN')} | Total: ₹${item.totalPrice.toLocaleString('en-IN')}`);
      if (item.breakdown.fertechPoliEnabled && item.breakdown.fertechPoliTotal) {
        lines.push(`   • Custom Polipipe: ₹${item.breakdown.fertechPoliTotal.toLocaleString('en-IN')}`);
      }
      lines.push(``);
    });
    const grandTotal = items.reduce((sum, it) => sum + it.totalPrice, 0);
    lines.push(`----------------------------------------`);
    lines.push(`Grand Total: ₹${grandTotal.toLocaleString('en-IN')}`);

    const success = await copyTextToClipboard(lines.join('\n'));
    if (success) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  if (items.length === 0) {
    return (
      <div className="no-print glass-card rounded-2xl p-8 mb-8 text-center border border-dashed border-slate-800">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/80 text-slate-400 mb-3">
          <Package className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-300 m-0">No Quotation Items Configured</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          Use the configurator form above to add custom windows, ventilators, or door frames to this quotation.
        </p>
      </div>
    );
  }

  return (
    <div className="no-print glass-card rounded-2xl p-4 sm:p-6 mb-8 shadow-xl border border-slate-800">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white m-0">Quotation Line Items</h3>
            <p className="text-xs text-slate-400">
              {items.length} items configured • Expand any line to view detailed evaluation breakdown
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenNmf01Estimation && items.length > 0 && (
            <button
              type="button"
              onClick={onOpenNmf01Estimation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/60 bg-sky-950/70 hover:bg-sky-900/70 px-3 py-1.5 text-xs font-bold text-sky-300 hover:text-white transition-all shadow-sm active:scale-95"
              title="View and print these items inside the NMF01 Estimation sheet"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-sky-400" />
              <span>NMF01 Estimation</span>
            </button>
          )}

          {onGenerateAiQuote && items.length > 0 && (
            <button
              type="button"
              onClick={() => onGenerateAiQuote()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/60 bg-emerald-950/70 hover:bg-emerald-900/70 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:text-white transition-all shadow-sm active:scale-95"
              title="Generate professional customer quotation using ChatGPT (GPT-4.1)"
            >
              <Bot className="h-3.5 w-3.5 text-emerald-400" />
              <span>AI Quote</span>
            </button>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={copyAllItemsText}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all shadow-sm active:scale-95 ${copiedAll
                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                : 'bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-cyan-300 hover:text-white'
                }`}
              title="Copy entire quotation summary as formatted text"
            >
              {copiedAll ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied All!</span>
                </>
              ) : (
                <>
                  <FileText className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Copy All Text</span>
                </>
              )}
            </button>
          )}

          {onResetItems && items.length > 0 && (
            <button
              type="button"
              onClick={onResetItems}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-800 text-slate-300 hover:text-rose-300 px-3 py-1.5 text-xs font-semibold transition-all shadow-sm active:scale-95"
              title="Clear and reset all quotation items"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400 hover:text-rose-400" />
              <span>Reset Items</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Card Layout (Phone Screens) */}
      <div className="mt-4 space-y-3 block md:hidden">
        {items.map((item, index) => {
          const isExpanded = expandedId === item.id;
          const { breakdown } = item;
          return (
            <div key={item.id} className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-500 font-mono">#{index + 1}</span>
                    <h4 className="text-xs font-bold text-white m-0">{item.title}</h4>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-1">
                    <span className="capitalize">{item.category.replace('_', ' ')}</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                      {item.code}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-black text-emerald-400 font-mono">
                    ₹{item.totalPrice.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[9px] text-slate-400 font-mono">
                    {item.quantity} × ₹{item.unitPrice.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
                <div className="text-[11px] text-slate-300 font-mono">
                  Dim: <strong className="text-cyan-300">{item.width}×{item.height} cm</strong>
                  <span className="text-cyan-400 font-bold ml-1.5">
                    ({(item.breakdown?.pattaKambiSqft || (item.width * item.height) / 929.0304).toFixed(2)} SQ.FT)
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleExpand(item.id)}
                    className="px-2 py-1 rounded bg-slate-800 text-[10px] text-slate-300 hover:text-white font-semibold flex items-center gap-1"
                  >
                    <span>Details</span>
                    {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                  {onGenerateAiQuote && (
                    <button
                      onClick={() => onGenerateAiQuote(item)}
                      className="p-1 rounded bg-emerald-950/80 text-emerald-300 hover:text-white border border-emerald-700/60"
                      title="Generate ChatGPT Quote for this Item"
                    >
                      <Bot className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => copyItemText(item)}
                    className={`p-1 rounded transition-colors ${copiedItemId === item.id
                      ? 'bg-emerald-950 text-emerald-300'
                      : 'bg-slate-800 text-slate-300 hover:text-cyan-300'
                      }`}
                    title="Copy Item Text to Clipboard"
                  >
                    {copiedItemId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <FileText className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => onDuplicateItem(item)}
                    className="p-1 rounded bg-slate-800 text-slate-300 hover:text-cyan-300"
                    title="Duplicate"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onEditItem(item)}
                    className="p-1 rounded bg-slate-800 text-slate-300 hover:text-indigo-300"
                    title="Edit"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteItem(item.id)}
                    className="p-1 rounded bg-slate-800 text-slate-400 hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Mobile Expanded Breakdown Drawer */}
              {isExpanded && (
                <div className="mt-2 pt-2 border-t border-indigo-900/50 text-[10px] space-y-1.5 text-slate-300 font-mono">
                  <div className="flex justify-between">
                    <span>Matched Model:</span>
                    <span className="text-cyan-300 font-bold">{breakdown.matchedCatalogCode} (₹{breakdown.basePrice})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Height Adj ({breakdown.heightDiff > 0 ? '+' : ''}{breakdown.heightDiff}cm @ ₹{breakdown.heightAdjStepRate}/10cm):</span>
                    <span className={breakdown.heightAdjTotal >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                      {breakdown.heightAdjTotal >= 0 ? `+₹${breakdown.heightAdjTotal}` : `-₹${Math.abs(breakdown.heightAdjTotal)}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Width Adj ({breakdown.widthDiff > 0 ? '+' : ''}{breakdown.widthDiff}cm @ ₹{breakdown.widthAdjStepRate}/10cm):</span>
                    <span className={breakdown.widthAdjTotal >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                      {breakdown.widthAdjTotal >= 0 ? `+₹${breakdown.widthAdjTotal}` : `-₹${Math.abs(breakdown.widthAdjTotal)}`}
                    </span>
                  </div>
                  {breakdown.fertechPoliEnabled && (
                    <div className="flex justify-between text-cyan-300">
                      <span>Custom Polipipe ({breakdown.fertechPoliShutters} Shutter):</span>
                      <span>+₹{breakdown.fertechPoliTotal} ({breakdown.fertechPoliRunningLength} cm)</span>
                    </div>
                  )}
                  {breakdown.ss304Enabled && (
                    <div className="flex justify-between text-emerald-300">
                      <span>SS304 Square Tube:</span>
                      <span>+₹{breakdown.ss304Total} ({breakdown.ss304Rungs} Rungs)</span>
                    </div>
                  )}
                  {breakdown.extraGrillBreakdowns?.map((g) => (
                    <div key={g.key} className="flex justify-between text-emerald-300">
                      <span>{g.label}:</span>
                      <span>+₹{g.total} ({g.rungs} Rungs)</span>
                    </div>
                  ))}
                  {breakdown.pattaKambiEnabled && breakdown.pattaKambiCost && (
                    <div className="flex justify-between text-cyan-300">
                      <span>Patta Kambi ({breakdown.pattaKambiCost.sqft} SQ.FT @ ₹{breakdown.pattaKambiCost.xValue}):</span>
                      <span>+₹{breakdown.pattaKambiCost.amount}</span>
                    </div>
                  )}
                  {breakdown.accessoriesTotal > 0 && (
                    <div className="flex justify-between text-indigo-300">
                      <span>Accessories Total:</span>
                      <span>+₹{breakdown.accessoriesTotal} ({breakdown.accessoriesList.length} items)</span>
                    </div>
                  )}
                  <div className="flex justify-between text-fuchsia-300 pt-1 border-t border-slate-800 font-bold">
                    <span>Rule 11 Unit Price:</span>
                    <span>₹{breakdown.finalUnitPrice}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table Layout */}
      <div className="mt-4 hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase tracking-wider font-semibold">
              <th className="py-3 px-3 w-12 text-center">SL No</th>
              <th className="py-3 px-3">Product Description</th>
              <th className="py-3 px-3">Code & Specs</th>
              <th className="py-3 px-3 text-center">Dimensions (W x H)</th>
              <th className="py-3 px-3 text-center">Qty</th>
              <th className="py-3 px-3 text-right">Unit Price (₹)</th>
              <th className="py-3 px-3 text-right">Total Price (₹)</th>
              <th className="py-3 px-3 text-center w-28">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-sans">
            {items.map((item, index) => {
              const isExpanded = expandedId === item.id;
              const { breakdown } = item;

              return (
                <React.Fragment key={item.id}>
                  <tr
                    className={`transition-colors hover:bg-slate-900/50 ${isExpanded ? 'bg-slate-900/80' : ''
                      }`}
                  >
                    <td className="py-3 px-3 text-center font-mono font-semibold text-slate-400">
                      {String(index + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-white">{item.title}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="capitalize">{item.category.replace('_', ' ')}</span>
                        {item.shutterType === 'with_shutter' ? (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                            W02W With Shutter
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            W02 Without Shutter
                          </span>
                        )}
                        {item.fertechPoliEnabled && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-900/50 text-cyan-200 border border-cyan-700">
                            Custom Polipipe ({item.fertechPoliShutters || 1}S)
                          </span>
                        )}
                        {item.breakdown?.pattaKambiEnabled && item.breakdown?.pattaKambiCost && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-900/50 text-indigo-200 border border-indigo-700">
                            Patta Kambi (+₹{item.breakdown.pattaKambiCost.amount})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      <span className="text-cyan-300 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        {item.code}
                      </span>
                      {item.doorSection && (
                        <div className="text-[10px] text-slate-400 mt-1">
                          Sec: {item.doorSection} {item.withSill ? '(Sill)' : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-semibold text-slate-200">
                      <div>{item.width} × {item.height} cm</div>
                      <div className="text-[10px] text-cyan-400 font-bold">
                        {(item.breakdown?.pattaKambiSqft || (item.width * item.height) / 929.0304).toFixed(2)} SQ.FT
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-white font-mono">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-200">
                      ₹{item.unitPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-emerald-400 text-sm">
                      ₹{item.totalPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => toggleExpand(item.id)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
                          title="Toggle Detailed Breakdown"
                        >
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                        {onGenerateAiQuote && (
                          <button
                            onClick={() => onGenerateAiQuote(item)}
                            className="p-1.5 rounded-lg bg-emerald-950/80 text-emerald-300 hover:text-white hover:bg-emerald-900 border border-emerald-800/60"
                            title="Generate ChatGPT Quote for this Item"
                          >
                            <Bot className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => copyItemText(item)}
                          className={`p-1.5 rounded-lg transition-all ${copiedItemId === item.id
                            ? 'bg-emerald-950 text-emerald-300 ring-1 ring-emerald-500'
                            : 'bg-slate-800 text-slate-300 hover:text-cyan-300 hover:bg-slate-700'
                            }`}
                          title="Copy Item Text to Clipboard"
                        >
                          {copiedItemId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => onDuplicateItem(item)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-cyan-300 hover:bg-slate-700"
                          title="Duplicate Line Item"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onEditItem(item)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-indigo-300 hover:bg-slate-700"
                          title="Edit Line Item"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteItem(item.id)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40"
                          title="Delete Line Item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Expanded Breakdown Drawer Sub-Row */}
                  {isExpanded && (
                    <tr className="bg-slate-950/90 border-b border-indigo-950">
                      <td colSpan={8} className="p-4">
                        <div className="rounded-xl bg-slate-900/90 p-4 border border-indigo-900/40 text-xs text-left">
                          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
                            <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                              <Info className="h-4 w-4 text-cyan-400" />
                              Item Evaluation Pipeline Breakdown (Rule 11)
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              Raw Unrounded: ₹{Math.round(breakdown.rawUnitPrice)} → Rule 11 Unit: ₹{breakdown.finalUnitPrice}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-slate-300">
                            {/* Base Price */}
                            <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                              <div className="text-[10px] text-slate-400 font-semibold uppercase">1. Catalog Base</div>
                              <div className="font-bold text-white mt-1">
                                {breakdown.matchedCatalogCode} Base Price: ₹{breakdown.basePrice.toLocaleString('en-IN')}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Base Size: {breakdown.matchedBaseSize.width} × {breakdown.matchedBaseSize.height} cm
                              </div>
                              {breakdown.panelFormulaNote && (
                                <div className="text-[10px] text-cyan-400 font-mono mt-1">
                                  {breakdown.panelFormulaNote}
                                </div>
                              )}
                            </div>

                            {/* Adjustments */}
                            <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                              <div className="text-[10px] text-slate-400 font-semibold uppercase">2. Height & Width Δ</div>
                              <div className="mt-1 space-y-0.5">
                                <div className="flex justify-between">
                                  <span>Height Δ ({breakdown.heightDiff > 0 ? '+' : ''}{breakdown.heightDiff}cm @ ₹{breakdown.heightAdjStepRate}/10cm):</span>
                                  <strong className={breakdown.heightAdjTotal >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                                    ₹{breakdown.heightAdjTotal}
                                  </strong>
                                </div>
                                <div className="flex justify-between">
                                  <span>Width Δ ({breakdown.widthDiff > 0 ? '+' : ''}{breakdown.widthDiff}cm @ ₹{breakdown.widthAdjStepRate}/10cm):</span>
                                  <strong className={breakdown.widthAdjTotal >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                                    ₹{breakdown.widthAdjTotal}
                                  </strong>
                                </div>
                                {breakdown.doorFrameAdjTotal > 0 && (
                                  <div className="flex justify-between border-t border-slate-800 pt-1">
                                    <span>Door Sec Step:</span>
                                    <strong className="text-cyan-400">₹{breakdown.doorFrameAdjTotal}</strong>
                                  </div>
                                )}
                                {breakdown.priceIncreasePercentage > 0 && (
                                  <div className="flex justify-between border-t border-slate-800 pt-1">
                                    <span>Margin (+{breakdown.priceIncreasePercentage}%):</span>
                                    <strong className="text-emerald-400">+₹{breakdown.priceIncreaseAmount}</strong>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* SS304 Mesh */}
                            <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                              <div className="text-[10px] text-slate-400 font-semibold uppercase">3. SS304 Tube / Rod Grill</div>
                              {breakdown.ss304Enabled || (breakdown.extraGrillBreakdowns && breakdown.extraGrillBreakdowns.length > 0) ? (
                                <div className="mt-1 space-y-2">
                                  {breakdown.ss304Enabled && (
                                    <div className="space-y-0.5">
                                      <div className="text-[10px] font-bold text-emerald-300">SS304 Square Tube</div>
                                      <div className="flex justify-between">
                                        <span>Rungs Count:</span>
                                        <strong className="text-white">{breakdown.ss304Rungs} rungs</strong>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>Formula X:</span>
                                        <strong className="font-mono text-cyan-300">
                                          ({item.width}×{breakdown.ss304Rungs})/600 = {breakdown.ss304XValue.toFixed(2)}
                                        </strong>
                                      </div>
                                      <div className="flex justify-between border-t border-slate-800 pt-1">
                                        <span>Cost @ ₹{breakdown.ss304RateY}:</span>
                                        <strong className="text-emerald-400">₹{breakdown.ss304Total}</strong>
                                      </div>
                                    </div>
                                  )}
                                  {breakdown.extraGrillBreakdowns?.map((g) => (
                                    <div key={g.key} className="space-y-0.5 border-t border-slate-800/80 pt-1">
                                      <div className="text-[10px] font-bold text-emerald-300">{g.label}</div>
                                      <div className="flex justify-between">
                                        <span>Rungs Count:</span>
                                        <strong className="text-white">{g.rungs} rungs</strong>
                                      </div>
                                      <div className="flex justify-between">
                                        <span>Formula X:</span>
                                        <strong className="font-mono text-cyan-300">
                                          ({item.width}×{g.rungs})/600 = {g.xValue.toFixed(2)}
                                        </strong>
                                      </div>
                                      <div className="flex justify-between border-t border-slate-800 pt-1">
                                        <span>Cost @ ₹{g.rate}:</span>
                                        <strong className="text-emerald-400">₹{g.total}</strong>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-slate-500 italic mt-2">Not Included</div>
                              )}
                            </div>

                            {/* Accessories */}
                            <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                              <div className="text-[10px] text-slate-400 font-semibold uppercase">4. Accessories List</div>
                              {breakdown.accessoriesList.length > 0 ? (
                                <div className="mt-1 space-y-0.5">
                                  {breakdown.accessoriesList.map((acc) => (
                                    <div key={acc.id} className="flex justify-between text-[11px]">
                                      <span>{acc.name} ({acc.qty}×):</span>
                                      <strong className="text-indigo-300">₹{acc.total}</strong>
                                    </div>
                                  ))}
                                  <div className="flex justify-between border-t border-slate-800 pt-1 text-xs">
                                    <span>Acc Subtotal:</span>
                                    <strong className="text-white">₹{breakdown.accessoriesTotal}</strong>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-slate-500 italic mt-2">No Accessories</div>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

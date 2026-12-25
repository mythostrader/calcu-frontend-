import React, { useState } from 'react';
import {
  BookmarkCheck,
  Search,
  Package,
  Trash2,
  Edit2,
  Check,
  X,
  ArrowRight,
  History,
  Ruler,
  Plus,
  Clock,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type { SavedCustomProduct } from '../types/priceMaster';
import { NumericInput } from './NumericInput';

interface SavedProductsTabProps {
  onOpenProduct: (product: SavedCustomProduct, newSize?: { width: number; height: number }) => void;
  onCreateNewCustom: () => void;
  onAddToEstimation?: (product: SavedCustomProduct) => void;
}

export const SavedProductsTab: React.FC<SavedProductsTabProps> = ({
  onOpenProduct,
  onCreateNewCustom,
  onAddToEstimation,
}) => {
  const {
    savedCustomProducts,
    savedProductHistory,
    updateSavedProductPriceOrName,
    deleteSavedCustomProduct,
    clearSavedProductHistory,
  } = usePriceMaster();

  const [searchQuery, setSearchQuery] = useState('');
  const [subView, setSubView] = useState<'products' | 'history'>('products');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');

  // Optional per-card "Next Custom Size" quick inputs
  const [quickSizes, setQuickSizes] = useState<Record<string, { w: string; h: string }>>({});

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const filteredProducts = savedCustomProducts.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.productName.toLowerCase().includes(q) ||
      p.frameSize.toLowerCase().includes(q) ||
      `${p.width}x${p.height}`.includes(q)
    );
  });

  const getEnabledStepsBadges = (p: SavedCustomProduct): string[] => {
    const c = p.config;
    const badges: string[] = [`${c.frameSize}`];
    if (c.boxLengths && c.boxLengths.length > 0) badges.push(`Box (${c.boxLengths.length})`);
    if (c.grillRungs > 0 || (c.customGrillPieces && c.customGrillPieces.length > 0)) badges.push('Grill');
    if (c.shutterEnabled) badges.push('Shutter');
    if (c.beedingEnabled) badges.push('Beeding');
    if (c.screwsEnabled) badges.push('Screws');
    if (c.beeding12mmEnabled) badges.push('12mm Beeding');
    if (c.pipeEnabled) badges.push(c.pipeCategory || 'Pipe');
    if (c.hookAndStopperEnabled) badges.push('Hook/Stopper');
    if (c.hingesEnabled) badges.push('Hinges');
    if (c.holeEnabled) badges.push('Holes');
    if (c.labourEnabled) badges.push('Labour');
    if (c.pattaEnabled) badges.push('Patta');
    if (c.costingPercentage && c.costingPercentage > 0) badges.push(`+${c.costingPercentage}% Costing`);
    return badges;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 p-5 border border-amber-600/40 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 shadow-lg shadow-amber-500/20">
              <BookmarkCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-white m-0">Saved Custom Products</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-950 text-amber-300 border border-amber-700/60">
                  {savedCustomProducts.length} Saved
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 m-0">
                Click any saved product to open all 13 custom measurement steps — or enter a new Width × Height directly to calculate the next custom measurement for the same product.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubView('products')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${subView === 'products'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
            >
              <Package className="h-3.5 w-3.5" />
              <span>Products ({savedCustomProducts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${subView === 'history'
                ? 'bg-cyan-600 text-white shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Price History ({savedProductHistory.length})</span>
            </button>

            <button
              type="button"
              onClick={onCreateNewCustom}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white text-xs font-bold shadow transition-all active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Custom Product</span>
            </button>
          </div>
        </div>
      </div>

      {subView === 'products' ? (
        <div className="space-y-4">
          {/* Search Bar */}
          {savedCustomProducts.length > 0 && (
            <div className="relative max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved product name, section (4x3, 5x3), or size..."
                className="w-full rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
          )}

          {/* Product Cards Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/70 border border-dashed border-slate-700 p-12 text-center space-y-3">
              <BookmarkCheck className="h-10 w-10 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-200 m-0">
                {savedCustomProducts.length === 0
                  ? 'No Saved Custom Products Yet'
                  : 'No Matching Products Found'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Open <strong className="text-cyan-300">ST-A Custom Mode</strong>, configure your 13 custom measurement steps, type a <strong className="text-amber-300">Product Name</strong> inside the Final Calculated Price card, and click <strong className="text-amber-300">Save Product</strong>.
              </p>
              <button
                type="button"
                onClick={onCreateNewCustom}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-bold shadow mt-2"
              >
                <Plus className="h-4 w-4" />
                <span>Go to ST-A Custom Mode</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const isEditing = editingId === product.id;
                const qSize = quickSizes[product.id] || {
                  w: String(product.width),
                  h: String(product.height),
                };
                const badges = getEnabledStepsBadges(product);

                return (
                  <div
                    key={product.id}
                    className="tint-violet rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/60 shadow-xl p-4 flex flex-col justify-between gap-3.5 transition-all"
                  >
                    {/* Card Top: Product Name, Section & Actions */}
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-800/60 text-cyan-400 shrink-0 mt-0.5">
                            <Package className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="w-full px-2.5 py-1 rounded-lg bg-slate-950 border border-amber-500 text-sm font-bold text-white focus:outline-none"
                              />
                            ) : (
                              <h3 className="text-sm font-black text-white tracking-tight truncate m-0">
                                {product.productName}
                              </h3>
                            )}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 mt-0.5">
                              <span>
                                Section <strong className="text-cyan-300">{product.frameSize}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Saved Size: <strong className="text-white">{product.width} × {product.height} cm</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Edit / Delete Icons */}
                        <div className="flex items-center gap-1 shrink-0">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const pVal = parseFloat(editPrice);
                                  updateSavedProductPriceOrName(
                                    product.id,
                                    {
                                      productName: editName,
                                      savedFinalPrice:
                                        Number.isFinite(pVal) && pVal > 0 ? pVal : product.savedFinalPrice,
                                    },
                                    'User'
                                  );
                                  setEditingId(null);
                                }}
                                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
                                title="Save changes"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                                title="Cancel"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(product.id);
                                  setEditName(product.productName);
                                  setEditPrice(String(product.savedFinalPrice));
                                }}
                                className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 transition-colors"
                                title="Rename or edit saved price"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete saved product "${product.productName}"?`)) {
                                    deleteSavedCustomProduct(product.id, 'User');
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-rose-950 text-slate-400 hover:text-rose-400 transition-colors"
                                title="Delete saved product"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Saved Final Price Highlight */}
                      <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-800/50 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider font-bold text-emerald-300">
                            Saved Final Price
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono mt-0.5">
                            <Clock className="h-3 w-3" />
                            <span>{formatDate(product.updatedAt)}</span>
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="flex items-center gap-1 font-mono">
                            <span className="text-emerald-400 font-bold">₹</span>
                            <NumericInput
                              type="number"
                              step="any"
                              min={1}
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-24 px-2 py-1 rounded bg-slate-950 border border-emerald-500 text-right font-mono font-bold text-emerald-300 text-sm focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div className="text-xl font-black font-mono text-emerald-400">
                            ₹{product.savedFinalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        )}
                      </div>

                      {/* Included 13-Step Summary Pills */}
                      <div className="flex flex-wrap gap-1">
                        {badges.map((b, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-300"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Area: Open Exact OR Open with Next Custom Measurement */}
                    <div className="pt-3 border-t border-slate-800 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow transition-all active:scale-95"
                        >
                          <span>Open All 13 Steps ({product.width}×{product.height} cm)</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        {onAddToEstimation && (
                          <button
                            type="button"
                            onClick={() => onAddToEstimation(product)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow transition-all active:scale-95 shrink-0"
                            title="Add this product directly to NMF01 Estimation sheet"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Estimation</span>
                          </button>
                        )}
                      </div>

                      {/* Direct Next Custom Measurement Input */}
                      <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-cyan-300">
                          <Ruler className="h-3 w-3" />
                          <span>Or Use Same Product for Next Custom Size:</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <NumericInput
                            type="number"
                            min={1}
                            value={qSize.w}
                            onChange={(e) =>
                              setQuickSizes((prev) => ({
                                ...prev,
                                [product.id]: { ...qSize, w: e.target.value },
                              }))
                            }
                            placeholder="W"
                            className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-bold focus:outline-none focus:border-cyan-400 text-center"
                          />
                          <span className="text-slate-500">×</span>
                          <NumericInput
                            type="number"
                            min={1}
                            value={qSize.h}
                            onChange={(e) =>
                              setQuickSizes((prev) => ({
                                ...prev,
                                [product.id]: { ...qSize, h: e.target.value },
                              }))
                            }
                            placeholder="H"
                            className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-bold focus:outline-none focus:border-cyan-400 text-center"
                          />
                          <span className="text-[10px] text-slate-400">cm</span>
                          <button
                            type="button"
                            onClick={() => {
                              const newW = parseFloat(qSize.w);
                              const newH = parseFloat(qSize.h);
                              if (Number.isFinite(newW) && Number.isFinite(newH) && newW > 0 && newH > 0) {
                                onOpenProduct(product, { width: newW, height: newH });
                              } else {
                                onOpenProduct(product);
                              }
                            }}
                            className="ml-auto px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-sans font-bold text-[11px] transition-colors"
                          >
                            Calculate New Size
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Separate Product Price History View */
        <div className="tint-amber rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <History className="h-4 w-4 text-cyan-400" />
              Saved Product Price History ({savedProductHistory.length})
            </span>
            {savedProductHistory.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Clear saved product price history log? Saved products will NOT be deleted.')) {
                    clearSavedProductHistory();
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/60 text-xs font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>

          {savedProductHistory.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-xs text-slate-500">
              No saved product history recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Product Name</th>
                    <th className="py-2.5 px-3">Section & Size</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3 text-right">Previous Price</th>
                    <th className="py-2.5 px-3 text-right">New Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {savedProductHistory.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-900/40">
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-400">
                        {formatDate(entry.updatedAt)}
                      </td>
                      <td className="py-2 px-3 font-bold text-white">{entry.productName}</td>
                      <td className="py-2 px-3 font-mono text-slate-300">
                        {entry.frameSize} • {entry.dimensions}
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${entry.action === 'created'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                            : entry.action === 'updated'
                              ? 'bg-amber-950 text-amber-300 border border-amber-700/60'
                              : 'bg-rose-950 text-rose-300 border border-rose-700/60'
                            }`}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-400">
                        {entry.previousPrice !== null
                          ? `₹${entry.previousPrice.toLocaleString('en-IN')}`
                          : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">
                        {entry.newPrice !== null
                          ? `₹${entry.newPrice.toLocaleString('en-IN')}`
                          : 'Deleted'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

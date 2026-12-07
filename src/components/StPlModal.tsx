import React, { useState } from 'react';
import { X, Search, Check, BookOpen, Layers, ShieldCheck } from 'lucide-react';
import {
  W02_CATALOG,
  W02W_CATALOG,
  DOOR_FRAME_BASE_CATALOG,
  ACCESSORIES_CATALOG,
  WITH_SHUTTER_WIDTH_ADJ_FULL,
  WITHOUT_SHUTTER_WIDTH_ADJ_FULL,
  WITH_SHUTTER_HEIGHT_ADJ_FULL,
  WITHOUT_SHUTTER_HEIGHT_ADJ_FULL,
  RUNGS_MAP,
} from '../data/pricing';
import type { ProductCategory, ShutterType } from '../types/quotation';

interface StPlModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct?: (product: {
    category: ProductCategory;
    code: string;
    width: number;
    height: number;
    shutterType: ShutterType;
    panelCount: number;
    doorSection?: string;
    withSill?: boolean;
    title: string;
  }) => void;
}

export const StPlModal: React.FC<StPlModalProps> = ({ isOpen, onClose, onSelectProduct }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | '1c' | '2c' | '3c' | '4c' | 'v' | 'd' | 'acc' | 'tables'>('all');
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  if (!isOpen) return null;

  const window1C = W02_CATALOG.filter((i) => i.code === 'W1').map((w1) => {
    const w1With = W02W_CATALOG.find((w) => w.code === 'W1' && w.height === w1.height);
    return {
      size: `${w1.width} × ${w1.height}`,
      width: w1.width,
      height: w1.height,
      withoutShutter: w1.price,
      withShutter: w1With ? w1With.price : 0,
      code: 'W1',
      panelCount: 1,
      category: 'window' as ProductCategory,
      name: 'Single Panel Window (1C)',
    };
  });

  const window2C = W02_CATALOG.filter((i) => i.code === 'W2').map((w2) => {
    const w2With = W02W_CATALOG.find((w) => w.code === 'W2' && w.height === w2.height);
    return {
      size: `${w2.width} × ${w2.height}`,
      width: w2.width,
      height: w2.height,
      withoutShutter: w2.price,
      withShutter: w2With ? w2With.price : 0,
      code: 'W2',
      panelCount: 2,
      category: 'window' as ProductCategory,
      name: 'Double Panel Window (2C)',
    };
  });

  const window3C = W02_CATALOG.filter((i) => i.code === 'W3').map((w3) => {
    const w3With = W02W_CATALOG.find((w) => w.code === 'W3' && w.height === w3.height);
    return {
      size: `${w3.width} × ${w3.height}`,
      width: w3.width,
      height: w3.height,
      withoutShutter: w3.price,
      withShutter: w3With ? w3With.price : 0,
      code: 'W3',
      panelCount: 3,
      category: 'window' as ProductCategory,
      name: 'Triple Panel Window (3C)',
    };
  });

  const window4C = W02_CATALOG.filter((i) => i.code === 'W4').map((w4) => {
    const w4With = W02W_CATALOG.find((w) => w.code === 'W4' && w.height === w4.height);
    return {
      size: `${w4.width} × ${w4.height}`,
      width: w4.width,
      height: w4.height,
      withoutShutter: w4.price,
      withShutter: w4With ? w4With.price : 0,
      code: 'W4',
      panelCount: 4,
      category: 'window' as ProductCategory,
      name: 'Four Panel Window (4C)',
    };
  });

  const ventilators = [
    { code: 'V1', name: 'Single Panel Ventilator', size: '60 × 45', width: 60, height: 45, withoutShutter: 1570, withShutter: 1970 },
    { code: 'V2', name: 'Double Panel Ventilator', size: '60 × 45', width: 60, height: 45, withoutShutter: 2510, withShutter: 2890 },
    { code: 'V2', name: 'Double Panel Ventilator', size: '70 × 50', width: 70, height: 50, withoutShutter: 2750, withShutter: 3090 },
    { code: 'VF', name: 'Ventilator with Fan Provision', size: '60 × 45', width: 60, height: 45, withoutShutter: 1970, withShutter: 2320 },
    { code: 'VF', name: 'Ventilator with Fan Provision', size: '70 × 50', width: 70, height: 50, withoutShutter: 2020, withShutter: 2400 },
  ];

  const doorFramesGrouped = DOOR_FRAME_BASE_CATALOG.reduce((acc, item) => {
    const key = `${item.width}x${item.height}_${item.section}`;
    if (!acc[key]) {
      acc[key] = {
        code: item.code,
        name: item.fullName.replace(' (With Sill)', '').replace(/ \(\d+".*?\)/, ''),
        size: `${item.width} × ${item.height}`,
        width: item.width,
        height: item.height,
        section: item.section,
        withoutSillPrice: null as number | null,
        withSillPrice: null as number | null,
      };
    }
    if (item.withSill) acc[key].withSillPrice = item.price;
    else acc[key].withoutSillPrice = item.price;
    return acc;
  }, {} as Record<string, { code: string; name: string; size: string; width: number; height: number; section: string; withoutSillPrice: number | null; withSillPrice: number | null }>);

  const doorFrames = Object.values(doorFramesGrouped);

  const handleSelect = (
    category: ProductCategory,
    code: string,
    width: number,
    height: number,
    shutterType: ShutterType,
    panelCount: number,
    title: string,
    doorSection?: string,
    withSill?: boolean
  ) => {
    if (onSelectProduct) {
      onSelectProduct({
        category,
        code,
        width,
        height,
        shutterType,
        panelCount,
        doorSection,
        withSill,
        title,
      });
      setCopiedNotification(`Loaded ${title} (${width}x${height} cm) into Configurator!`);
      setTimeout(() => setCopiedNotification(null), 3000);
      onClose();
    }
  };

  const matchesSearch = (str: string) => {
    if (!searchTerm) return true;
    return str.toLowerCase().includes(searchTerm.toLowerCase());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl shadow-cyan-950/40 my-8 overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-slate-950/90 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-md shadow-indigo-500/20">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">ST-PL – Complete Price List</h2>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 ring-1 ring-inset ring-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  Stored Permanently
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official Baseline Catalog • 29 Master Products • Rule 11 Compliant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by size or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-48 sm:w-64 rounded-lg border border-slate-700 bg-slate-800/80 py-1.5 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex overflow-x-auto border-b border-slate-800 bg-slate-950/50 px-6 py-2 gap-2 scrollbar-none">
          {[
            { id: 'all', label: 'All 29 Products' },
            { id: '1c', label: '1C (Single Panel)' },
            { id: '2c', label: '2C (Double Panel)' },
            { id: '3c', label: '3C (Triple Panel)' },
            { id: '4c', label: '4C (Four Panel)' },
            { id: 'v', label: 'Ventilators' },
            { id: 'd', label: 'Door Frames' },
            { id: 'acc', label: 'Accessories' },
            { id: 'tables', label: 'ST-TABLES (9 Sets)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notification Toast */}
        {copiedNotification && (
          <div className="bg-emerald-950/90 border-b border-emerald-800/50 px-6 py-2 text-xs font-semibold text-emerald-300 flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-400" />
            <span>{copiedNotification}</span>
          </div>
        )}

        {/* Modal Body / Tables */}
        <div className="max-h-[65vh] overflow-y-auto p-6 space-y-8">
          {/* Section 1: WINDOWS 1C */}
          {(activeTab === 'all' || activeTab === '1c') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-cyan-500" />
                  1. Windows (1C) – Single Panel (Width: 60 cm)
                </h3>
                <span className="text-xs text-slate-400 font-mono">6 Standard Sizes</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Size (cm)</th>
                      <th className="px-4 py-3">Without Shutter (₹)</th>
                      <th className="px-4 py-3">With Shutter (₹)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {window1C
                      .filter((row) => matchesSearch(row.size) || matchesSearch('1c') || matchesSearch('w1'))
                      .map((row) => (
                        <tr key={`1c-${row.size}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-medium text-white">{row.size}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">₹{row.withoutShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-cyan-400">₹{row.withShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              onClick={() => handleSelect('window', 'W1', row.width, row.height, 'without_shutter', 1, row.name)}
                              className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                              Load (No Shutter)
                            </button>
                            <button
                              onClick={() => handleSelect('window', 'W1', row.width, row.height, 'with_shutter', 1, row.name)}
                              className="rounded bg-cyan-600/30 px-2 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-600 hover:text-white"
                            >
                              Load (With Shutter)
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 2: WINDOWS 2C */}
          {(activeTab === 'all' || activeTab === '2c') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-500" />
                  2. Windows (2C) – Double Panel (Width: 100 cm)
                </h3>
                <span className="text-xs text-slate-400 font-mono">6 Standard Sizes</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Size (cm)</th>
                      <th className="px-4 py-3">Without Shutter (₹)</th>
                      <th className="px-4 py-3">With Shutter (₹)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {window2C
                      .filter((row) => matchesSearch(row.size) || matchesSearch('2c') || matchesSearch('w2'))
                      .map((row) => (
                        <tr key={`2c-${row.size}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-medium text-white">{row.size}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">₹{row.withoutShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-indigo-400">₹{row.withShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              onClick={() => handleSelect('window', 'W2', row.width, row.height, 'without_shutter', 2, row.name)}
                              className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                              Load (No Shutter)
                            </button>
                            <button
                              onClick={() => handleSelect('window', 'W2', row.width, row.height, 'with_shutter', 2, row.name)}
                              className="rounded bg-indigo-600/30 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-600 hover:text-white"
                            >
                              Load (With Shutter)
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 3: WINDOWS 3C */}
          {(activeTab === 'all' || activeTab === '3c') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-fuchsia-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-fuchsia-500" />
                  3. Windows (3C) – Triple Panel (Width: 150 cm)
                </h3>
                <span className="text-xs text-slate-400 font-mono">6 Standard Sizes</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Size (cm)</th>
                      <th className="px-4 py-3">Without Shutter (₹)</th>
                      <th className="px-4 py-3">With Shutter (₹)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {window3C
                      .filter((row) => matchesSearch(row.size) || matchesSearch('3c') || matchesSearch('w3'))
                      .map((row) => (
                        <tr key={`3c-${row.size}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-medium text-white">{row.size}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">₹{row.withoutShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-fuchsia-400">₹{row.withShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              onClick={() => handleSelect('window', 'W3', row.width, row.height, 'without_shutter', 3, row.name)}
                              className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                              Load (No Shutter)
                            </button>
                            <button
                              onClick={() => handleSelect('window', 'W3', row.width, row.height, 'with_shutter', 3, row.name)}
                              className="rounded bg-fuchsia-600/30 px-2 py-1 text-[11px] font-medium text-fuchsia-300 hover:bg-fuchsia-600 hover:text-white"
                            >
                              Load (With Shutter)
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 4: WINDOWS 4C */}
          {(activeTab === 'all' || activeTab === '4c') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-amber-500" />
                  4. Windows (4C) – Four Panel (Width: 200 cm)
                </h3>
                <span className="text-xs text-slate-400 font-mono">6 Standard Sizes</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Size (cm)</th>
                      <th className="px-4 py-3">Without Shutter (₹)</th>
                      <th className="px-4 py-3">With Shutter (₹)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {window4C
                      .filter((row) => matchesSearch(row.size) || matchesSearch('4c') || matchesSearch('w4'))
                      .map((row) => (
                        <tr key={`4c-${row.size}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-medium text-white">{row.size}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">₹{row.withoutShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-amber-400">₹{row.withShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              onClick={() => handleSelect('window', 'W4', row.width, row.height, 'without_shutter', 4, row.name)}
                              className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                              Load (No Shutter)
                            </button>
                            <button
                              onClick={() => handleSelect('window', 'W4', row.width, row.height, 'with_shutter', 4, row.name)}
                              className="rounded bg-amber-600/30 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-600 hover:text-white"
                            >
                              Load (With Shutter)
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 5: VENTILATORS */}
          {(activeTab === 'all' || activeTab === 'v') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-emerald-500" />
                  5. Ventilators
                </h3>
                <span className="text-xs text-slate-400 font-mono">5 Standard Sizes</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Size (cm)</th>
                      <th className="px-4 py-3">Without Shutter (₹)</th>
                      <th className="px-4 py-3">With Shutter (₹)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {ventilators
                      .filter((v) => matchesSearch(v.code) || matchesSearch(v.name) || matchesSearch(v.size))
                      .map((v, idx) => (
                        <tr key={`v-${idx}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="px-4 py-2.5 font-semibold text-white">
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-emerald-400 mr-2">{v.code}</span>
                            {v.name}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">{v.size}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">₹{v.withoutShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-emerald-400">₹{v.withShutter.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              onClick={() => handleSelect('ventilator', v.code, v.width, v.height, 'without_shutter', 1, v.name)}
                              className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                              Load (No Shutter)
                            </button>
                            <button
                              onClick={() => handleSelect('ventilator', v.code, v.width, v.height, 'with_shutter', 1, v.name)}
                              className="rounded bg-emerald-600/30 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-600 hover:text-white"
                            >
                              Load (With Shutter)
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 6: DOOR FRAME PRICES */}
          {(activeTab === 'all' || activeTab === 'd') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-violet-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-violet-500" />
                  6. ST-DFP — Door Frames Master Price List
                </h3>
                <span className="text-xs text-slate-400 font-mono">24 Master Products</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-3 py-3 text-center">#</th>
                      <th className="px-4 py-3">Product Description</th>
                      <th className="px-4 py-3">Size (cm)</th>
                      <th className="px-4 py-3">Frame Section</th>
                      <th className="px-4 py-3">Without Sill (₹)</th>
                      <th className="px-4 py-3">With Sill (₹)</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {doorFrames
                      .filter((df) => matchesSearch(df.code) || matchesSearch(df.name) || matchesSearch(df.size) || matchesSearch(df.section))
                      .map((df, idx) => (
                        <tr key={`df-${idx}`} className="hover:bg-slate-800/50 transition-colors">
                          <td className="px-3 py-2.5 text-center font-mono font-semibold text-slate-400">{idx + 1}</td>
                          <td className="px-4 py-2.5 font-semibold text-white">
                            <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-violet-400 mr-2">{df.code}</span>
                            {df.name}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-300">{df.size}</td>
                          <td className="px-4 py-2.5 font-mono text-cyan-300 font-bold">{df.section}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-300 font-semibold">
                            {df.withoutSillPrice ? `₹${df.withoutSillPrice.toLocaleString('en-IN')}` : '–'}
                          </td>
                          <td className="px-4 py-2.5 font-mono font-bold text-violet-300">
                            {df.withSillPrice ? `₹${df.withSillPrice.toLocaleString('en-IN')}` : '–'}
                          </td>
                          <td className="px-4 py-2.5 text-right space-x-1.5">
                            {df.withoutSillPrice && (
                              <button
                                onClick={() =>
                                  handleSelect(
                                    'door_frame',
                                    df.code,
                                    df.width,
                                    df.height,
                                    'without_shutter',
                                    1,
                                    `${df.name} (${df.section})`,
                                    df.section,
                                    false
                                  )
                                }
                                className="rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                              >
                                Load (No Sill)
                              </button>
                            )}
                            {df.withSillPrice && (
                              <button
                                onClick={() =>
                                  handleSelect(
                                    'door_frame',
                                    df.code,
                                    df.width,
                                    df.height,
                                    'without_shutter',
                                    1,
                                    `${df.name} (${df.section} With Sill)`,
                                    df.section,
                                    true
                                  )
                                }
                                className="rounded bg-violet-600/30 px-2 py-1 text-[11px] font-medium text-violet-300 hover:bg-violet-600 hover:text-white"
                              >
                                Load (With Sill)
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 7: ACCESSORIES */}
          {(activeTab === 'all' || activeTab === 'acc') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-sm font-bold text-pink-400 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-4 w-4 text-pink-500" />
                  7. Accessories & Partitions
                </h3>
                <span className="text-xs text-slate-400 font-mono">5 Standard Accessories</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Accessory Name</th>
                      <th className="px-4 py-3">Unit</th>
                      <th className="px-4 py-3">Price (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {ACCESSORIES_CATALOG.filter((acc) => matchesSearch(acc.name)).map((acc) => (
                      <tr key={acc.id} className="hover:bg-slate-800/50 transition-colors">
                        <td className="px-4 py-2.5 font-medium text-white">{acc.name}</td>
                        <td className="px-4 py-2.5 text-slate-400 font-mono">{acc.unit}</td>
                        <td className="px-4 py-2.5 font-mono font-bold text-pink-400">₹{acc.pricePerUnit} / {acc.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 8: ST-TABLES COMPLETE SET (Adjustment & Rungs) */}
          {(activeTab === 'all' || activeTab === 'tables') && (
            <div className="space-y-6 border-t border-slate-800/80 pt-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-base font-bold text-amber-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="h-5 w-5 text-amber-400" />
                  ST-TABLES – Complete Table Set (9 Master Tables)
                </h3>
                <span className="text-xs text-slate-400 font-mono">Wholesale (WS) & Retail (RT)</span>
              </div>

              {/* Grid Layout for Width Adjustment Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1. Width Increase Table (With Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                    1. Width Increase Table (With Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Height (cm)</th>
                          <th className="px-3 py-2 text-cyan-400">WS (₹)</th>
                          <th className="px-3 py-2 text-indigo-400">RT (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {WITH_SHUTTER_WIDTH_ADJ_FULL
                          .filter((r) => matchesSearch(r.height.toString()) || matchesSearch('width') || matchesSearch('increase'))
                          .map((r) => (
                            <tr key={`winc-ws-${r.height}`} className="hover:bg-slate-800/50">
                              <td className="px-3 py-1.5 font-mono font-medium text-white">{r.height}</td>
                              <td className="px-3 py-1.5 font-mono text-cyan-300">₹{r.increaseWS}</td>
                              <td className="px-3 py-1.5 font-mono text-indigo-300">₹{r.increaseRT}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Width Reduce Table (With Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                    2. Width Reduce Table (With Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Height (cm)</th>
                          <th className="px-3 py-2 text-cyan-400">WS (₹)</th>
                          <th className="px-3 py-2 text-indigo-400">RT (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {WITH_SHUTTER_WIDTH_ADJ_FULL
                          .filter((r) => matchesSearch(r.height.toString()) || matchesSearch('width') || matchesSearch('reduce'))
                          .map((r) => (
                            <tr key={`wred-ws-${r.height}`} className="hover:bg-slate-800/50">
                              <td className="px-3 py-1.5 font-mono font-medium text-white">{r.height}</td>
                              <td className="px-3 py-1.5 font-mono text-cyan-300">₹{r.reduceWS}</td>
                              <td className="px-3 py-1.5 font-mono text-indigo-300">₹{r.reduceRT}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Width Increase Table (Without Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    3. Width Increase Table (Without Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Width (cm)</th>
                          <th className="px-3 py-2 text-emerald-400">WS (₹)</th>
                          <th className="px-3 py-2 text-teal-400">RT (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {WITHOUT_SHUTTER_WIDTH_ADJ_FULL
                          .filter((r) => matchesSearch(r.height.toString()) || matchesSearch('width') || matchesSearch('increase'))
                          .map((r) => (
                            <tr key={`winc-wos-${r.height}`} className="hover:bg-slate-800/50">
                              <td className="px-3 py-1.5 font-mono font-medium text-white">{r.height}</td>
                              <td className="px-3 py-1.5 font-mono text-emerald-300">₹{r.increaseWS}</td>
                              <td className="px-3 py-1.5 font-mono text-teal-300">₹{r.increaseRT}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. Width Reduce Table (Without Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    4. Width Reduce Table (Without Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Width (cm)</th>
                          <th className="px-3 py-2 text-emerald-400">WS (₹)</th>
                          <th className="px-3 py-2 text-teal-400">RT (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {WITHOUT_SHUTTER_WIDTH_ADJ_FULL
                          .filter((r) => matchesSearch(r.height.toString()) || matchesSearch('width') || matchesSearch('reduce'))
                          .map((r) => (
                            <tr key={`wred-wos-${r.height}`} className="hover:bg-slate-800/50">
                              <td className="px-3 py-1.5 font-mono font-medium text-white">{r.height}</td>
                              <td className="px-3 py-1.5 font-mono text-emerald-300">₹{r.reduceWS}</td>
                              <td className="px-3 py-1.5 font-mono text-teal-300">₹{r.reduceRT}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Grid Layout for Height Adjustment Tables (5-8) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 5. Height Increase Table (With Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-fuchsia-400 uppercase tracking-wider">
                    5. Height Increase (With Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Product</th>
                          <th className="px-3 py-2 text-fuchsia-400">WS</th>
                          <th className="px-3 py-2 text-pink-400">RT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {Object.entries(WITH_SHUTTER_HEIGHT_ADJ_FULL).map(([code, val]) => (
                          <tr key={`hinc-ws-${code}`} className="hover:bg-slate-800/50">
                            <td className="px-3 py-1.5 font-mono font-bold text-white">{code}</td>
                            <td className="px-3 py-1.5 font-mono text-fuchsia-300">₹{val.increaseWS}</td>
                            <td className="px-3 py-1.5 font-mono text-pink-300">₹{val.increaseRT}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 6. Height Reduce Table (With Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-fuchsia-400 uppercase tracking-wider">
                    6. Height Reduce (With Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Product</th>
                          <th className="px-3 py-2 text-fuchsia-400">WS</th>
                          <th className="px-3 py-2 text-pink-400">RT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {Object.entries(WITH_SHUTTER_HEIGHT_ADJ_FULL).map(([code, val]) => (
                          <tr key={`hred-ws-${code}`} className="hover:bg-slate-800/50">
                            <td className="px-3 py-1.5 font-mono font-bold text-white">{code}</td>
                            <td className="px-3 py-1.5 font-mono text-fuchsia-300">₹{val.reduceWS}</td>
                            <td className="px-3 py-1.5 font-mono text-pink-300">₹{val.reduceRT}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 7. Height Increase Table (Without Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                    7. Height Increase (No Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Height</th>
                          <th className="px-3 py-2 text-purple-400">WS</th>
                          <th className="px-3 py-2 text-violet-400">RT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {Object.entries(WITHOUT_SHUTTER_HEIGHT_ADJ_FULL).map(([code, val]) => (
                          <tr key={`hinc-wos-${code}`} className="hover:bg-slate-800/50">
                            <td className="px-3 py-1.5 font-mono font-bold text-white">{code}</td>
                            <td className="px-3 py-1.5 font-mono text-purple-300">₹{val.increaseWS}</td>
                            <td className="px-3 py-1.5 font-mono text-violet-300">₹{val.increaseRT}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 8. Height Reduce Table (Without Shutter) */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                    8. Height Reduce (No Shutter)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                        <tr>
                          <th className="px-3 py-2">Height</th>
                          <th className="px-3 py-2 text-purple-400">WS</th>
                          <th className="px-3 py-2 text-violet-400">RT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {Object.entries(WITHOUT_SHUTTER_HEIGHT_ADJ_FULL).map(([code, val]) => (
                          <tr key={`hred-wos-${code}`} className="hover:bg-slate-800/50">
                            <td className="px-3 py-1.5 font-mono font-bold text-white">{code}</td>
                            <td className="px-3 py-1.5 font-mono text-purple-300">₹{val.reduceWS}</td>
                            <td className="px-3 py-1.5 font-mono text-violet-300">₹{val.reduceRT}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Table 9: RUNGS TABLE (SS304) */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                  9. Rungs Table (Based on Height – for SS304 Mesh)
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800 font-semibold">
                      <tr>
                        <th className="px-4 py-2.5">Height (cm)</th>
                        <th className="px-4 py-2.5 text-amber-400">Rungs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {Object.entries(RUNGS_MAP)
                        .filter(([h]) => matchesSearch(h) || matchesSearch('rung') || matchesSearch('ss304'))
                        .map(([height, rungs]) => (
                          <tr key={`rung-${height}`} className="hover:bg-slate-800/50">
                            <td className="px-4 py-2 font-mono font-medium text-white">{height} cm</td>
                            <td className="px-4 py-2 font-mono font-bold text-amber-400">{rungs} rungs</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Status Metadata Block */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Code</span>
                <span className="font-mono font-bold text-cyan-400">ST-PL</span>
              </div>
              <div className="border-l border-slate-800 pl-4">
                <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Name</span>
                <span className="text-white font-medium">Complete Price List (With & Without Shutter)</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Total Products</span>
                <span className="font-mono font-bold text-emerald-400">29 Master Items</span>
              </div>
              <div className="border-l border-slate-800 pl-4">
                <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Database Status</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                  <Check className="h-3 w-3" /> Stored Permanently
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-800 bg-slate-950/90 px-6 py-3 flex items-center justify-between text-xs text-slate-400">
          <span>Click any product's "Load" button to auto-populate it directly into your live quotation.</span>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-1.5 font-medium text-slate-200 hover:bg-slate-700 hover:text-white"
          >
            Close Price List
          </button>
        </div>
      </div>
    </div>
  );
};

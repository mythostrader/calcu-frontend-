import React, { useState } from 'react';
import { X, Check, Sliders, Plus, Trash2, AlertTriangle, Eye, Layers } from 'lucide-react';
import type { ColumnPartitionConfig } from '../types/quotation';
import { NumericInput } from './NumericInput';

interface PartitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  series: string;
  width: number;
  height: number;
  columnsCount: number;
  rate: number;
  currentColumns: ColumnPartitionConfig[];
  onApply: (configuredColumns: ColumnPartitionConfig[]) => void;
}

export const PartitionConfigModal: React.FC<PartitionModalProps> = ({
  isOpen,
  onClose,
  series,
  width,
  height,
  columnsCount,
  rate,
  currentColumns,
  onApply,
}) => {
  if (!isOpen) return null;

  const frameDeduction = 12.70; // 2.5" x 2 outside profile
  const clearancePerShutter = 0.40; // 2mm per side = 0.40cm
  const cols = Math.max(1, columnsCount);

  // Helper to initialize columns
  const getInitialColumns = (): ColumnPartitionConfig[] => {
    if (currentColumns && currentColumns.length === cols) {
      return JSON.parse(JSON.stringify(currentColumns));
    }
    const generated: ColumnPartitionConfig[] = [];
    for (let i = 0; i < cols; i++) {
      const name = cols === 1
        ? 'Single Column'
        : cols === 2
        ? (i === 0 ? 'Left Column' : 'Right Column')
        : (i === 0 ? 'Left Column' : i === 1 ? 'Centre Column' : 'Right Column');

      generated.push({
        id: `col-${i + 1}`,
        name,
        hasPartition: true,
        sections: [
          {
            id: `col-${i + 1}-s1`,
            name: 'Upper Section',
            rawHeightCm: 50,
            calculatedHeightCm: Math.max(0, 50 - frameDeduction - clearancePerShutter),
            shutterType: 'opening',
          },
          {
            id: `col-${i + 1}-s2`,
            name: 'Lower Section',
            rawHeightCm: Math.max(0, height - 50),
            calculatedHeightCm: Math.max(0, height - 50 - frameDeduction - clearancePerShutter),
            shutterType: 'opening',
          },
        ],
      });
    }
    return generated;
  };

  const [columns, setColumns] = useState<ColumnPartitionConfig[]>(getInitialColumns);

  // Inside frame & shutter width calculation per FP01
  const insideWidth = Math.max(0, width - frameDeduction);
  const totalWidthClearance = cols * clearancePerShutter;
  const eachShutterWidth = Math.max(0, (insideWidth - totalWidthClearance) / cols);

  // Compute live breakdown for each individual shutter section
  const detailedSections: Array<{
    columnName: string;
    sectionName: string;
    shutterType: 'opening' | 'fixed_glass';
    widthCm: number;
    rawHeightCm: number;
    calculatedHeightCm: number;
    vLength: number;
    hLength: number;
    totalLength: number;
  }> = [];

  let totalOpeningV = 0;
  let totalOpeningH = 0;
  let totalFixedV = 0;
  let totalFixedH = 0;
  let totalInternalPartitionCount = 0;

  // Validation warnings & Width allocation
  const validationWarnings: string[] = [];

  const availableNetWidth = Math.max(0, insideWidth - totalWidthClearance);
  const totalAllocatedWidth = columns.reduce((acc, col) => {
    const colW = col.customWidthCm !== undefined && col.customWidthCm > 0
      ? col.customWidthCm
      : eachShutterWidth;
    return acc + colW;
  }, 0);
  const widthDiff = Math.round((availableNetWidth - totalAllocatedWidth) * 100) / 100;

  if (Math.abs(widthDiff) > 0.5) {
    validationWarnings.push(
      `Sum of column shutter widths (${totalAllocatedWidth.toFixed(2)} cm) differs from available net width (${availableNetWidth.toFixed(2)} cm) by ${Math.abs(widthDiff).toFixed(2)} cm.`
    );
  }

  columns.forEach((col) => {
    const colWidth = col.customWidthCm !== undefined && col.customWidthCm > 0
      ? col.customWidthCm
      : eachShutterWidth;

    if (!col.hasPartition || col.sections.length <= 1) {
      const finalH = Math.max(0, height - frameDeduction - clearancePerShutter);
      const vLen = 2 * finalH;
      const hLen = 2 * colWidth;
      totalOpeningV += vLen;
      totalOpeningH += hLen;
      detailedSections.push({
        columnName: col.name,
        sectionName: 'Full Height Shutter',
        shutterType: 'opening',
        widthCm: colWidth,
        rawHeightCm: height,
        calculatedHeightCm: finalH,
        vLength: vLen,
        hLength: hLen,
        totalLength: vLen + hLen,
      });
    } else {
      totalInternalPartitionCount += (col.sections.length - 1);
      const sumRaw = col.sections.reduce((acc, s) => acc + s.rawHeightCm, 0);
      if (Math.abs(sumRaw - height) > 0.5) {
        validationWarnings.push(`${col.name}: Sum of section heights (${sumRaw} cm) does not match total window height (${height} cm).`);
      }

      col.sections.forEach((sec) => {
        const finalH = Math.max(0, sec.rawHeightCm - frameDeduction - clearancePerShutter);
        const vLen = 2 * finalH;
        const hLen = 2 * colWidth;
        const sType = sec.shutterType || 'opening';

        if (sType === 'opening') {
          totalOpeningV += vLen;
          totalOpeningH += hLen;
        } else {
          totalFixedV += vLen;
          totalFixedH += hLen;
        }

        detailedSections.push({
          columnName: col.name,
          sectionName: sec.name,
          shutterType: sType,
          widthCm: colWidth,
          rawHeightCm: sec.rawHeightCm,
          calculatedHeightCm: finalH,
          vLength: vLen,
          hLength: hLen,
          totalLength: vLen + hLen,
        });
      });
    }
  });

  const totalRunningLength = Math.round((totalOpeningV + totalOpeningH + totalFixedV + totalFixedH) * 100) / 100;
  const fertechPoliCost = Math.round(((totalRunningLength / 600) * rate) * 100) / 100;

  // Handlers
  const handleToggleColumnPartition = (colIdx: number) => {
    setColumns((prev) => {
      const updated = [...prev];
      const target = updated[colIdx];
      const willHavePartition = !target.hasPartition;
      updated[colIdx] = {
        ...target,
        hasPartition: willHavePartition,
        sections: willHavePartition
          ? [
              {
                id: `col-${colIdx + 1}-s1`,
                name: 'Upper Section',
                rawHeightCm: 50,
                calculatedHeightCm: Math.max(0, 50 - frameDeduction - clearancePerShutter),
                shutterType: 'opening',
              },
              {
                id: `col-${colIdx + 1}-s2`,
                name: 'Lower Section',
                rawHeightCm: Math.max(0, height - 50),
                calculatedHeightCm: Math.max(0, height - 50 - frameDeduction - clearancePerShutter),
                shutterType: 'opening',
              },
            ]
          : [
              {
                id: `col-${colIdx + 1}-full`,
                name: 'Full Height Shutter',
                rawHeightCm: height,
                calculatedHeightCm: Math.max(0, height - frameDeduction - clearancePerShutter),
                shutterType: 'opening',
              },
            ],
      };
      return updated;
    });
  };

  const handleUpdateSectionHeight = (colIdx: number, secIdx: number, newRawVal: number) => {
    setColumns((prev) => {
      const updated = [...prev];
      const col = { ...updated[colIdx] };
      const secs = [...col.sections];
      const sec = { ...secs[secIdx] };
      sec.rawHeightCm = newRawVal;
      sec.calculatedHeightCm = Math.max(0, newRawVal - frameDeduction - clearancePerShutter);
      secs[secIdx] = sec;

      // Auto-balance remaining section if 2 sections
      if (secs.length === 2) {
        const otherIdx = secIdx === 0 ? 1 : 0;
        const otherVal = Math.max(0, height - newRawVal);
        secs[otherIdx] = {
          ...secs[otherIdx],
          rawHeightCm: otherVal,
          calculatedHeightCm: Math.max(0, otherVal - frameDeduction - clearancePerShutter),
        };
      }

      col.sections = secs;
      updated[colIdx] = col;
      return updated;
    });
  };

  const handleToggleShutterType = (colIdx: number, secIdx: number) => {
    setColumns((prev) => {
      const updated = [...prev];
      const col = { ...updated[colIdx] };
      const secs = [...col.sections];
      const current = secs[secIdx].shutterType || 'opening';
      secs[secIdx] = { ...secs[secIdx], shutterType: current === 'opening' ? 'fixed_glass' : 'opening' };
      col.sections = secs;
      updated[colIdx] = col;
      return updated;
    });
  };

  const handleAddPartitionToColumn = (colIdx: number) => {
    setColumns((prev) => {
      const updated = [...prev];
      const col = { ...updated[colIdx] };
      col.hasPartition = true;
      const count = col.sections.length + 1;
      const defaultHeight = Math.max(30, Math.floor(height / (count || 1)));
      col.sections = [
        ...col.sections,
        {
          id: `col-${colIdx + 1}-s${Date.now()}`,
          name: `Section ${count}`,
          rawHeightCm: defaultHeight,
          calculatedHeightCm: Math.max(0, defaultHeight - frameDeduction - clearancePerShutter),
          shutterType: 'opening',
        },
      ];
      updated[colIdx] = col;
      return updated;
    });
  };

  const handleRemoveSection = (colIdx: number, secId: string) => {
    setColumns((prev) => {
      const updated = [...prev];
      const col = { ...updated[colIdx] };
      col.sections = col.sections.filter((s) => s.id !== secId);
      if (col.sections.length <= 1) {
        col.sections[0] = {
          ...col.sections[0],
          name: 'Full Height Shutter',
          rawHeightCm: height,
          calculatedHeightCm: Math.max(0, height - frameDeduction - clearancePerShutter),
        };
        col.hasPartition = false;
      }
      updated[colIdx] = col;
      return updated;
    });
  };

  const handleColumnWidthChange = (colIdx: number, newWidth: number) => {
    setColumns((prev) => {
      const updated = [...prev];
      updated[colIdx] = {
        ...updated[colIdx],
        customWidthCm: Math.max(0, newWidth),
      };
      return updated;
    });
  };

  const handleResetEqualWidths = () => {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        customWidthCm: undefined,
      }))
    );
  };

  const handleAutoBalanceRemaining = (targetColIdx: number) => {
    setColumns((prev) => {
      const otherSum = prev.reduce((sum, col, idx) => {
        if (idx === targetColIdx) return sum;
        return sum + (col.customWidthCm !== undefined && col.customWidthCm > 0 ? col.customWidthCm : eachShutterWidth);
      }, 0);
      const rem = Math.max(0, availableNetWidth - otherSum);
      const updated = [...prev];
      updated[targetColIdx] = {
        ...updated[targetColIdx],
        customWidthCm: Math.round(rem * 100) / 100,
      };
      return updated;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl max-h-[95vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 m-0">
                <span>Multiple Partition Configuration</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                  ST-A • FP01
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {series} ({width} × {height} cm) • {cols} Columns • Custom Shutter Widths & Partition Heights
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* Validation Banner if warnings exist */}
          {validationWarnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold">Measurement Validation Notice:</span>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-200/90 font-mono">
                  {validationWarnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* SECTION 6: Dynamic Visual Layout Preview */}
          <div className="bg-slate-950/90 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5 text-cyan-400 uppercase tracking-wider font-bold">
                <Eye className="h-4 w-4" />
                <span>Interactive Window & Partition Preview ({cols} Columns)</span>
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded bg-cyan-500/30 border border-cyan-400"></span>
                  Opening Shutter
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded bg-indigo-500/30 border border-indigo-400"></span>
                  Fixed Glass
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-0.5 w-3 bg-amber-400"></span>
                  Horizontal Partition
                </span>
              </div>
            </div>

            {/* Custom Width Access Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2 px-3 bg-slate-900/90 rounded-lg border border-slate-800 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span>Window: <strong className="text-white">{width} cm</strong></span>
                <span className="hidden sm:inline text-slate-600">•</span>
                <span>Inside: <strong className="text-cyan-300">{insideWidth.toFixed(2)} cm</strong></span>
                <span className="hidden sm:inline text-slate-600">•</span>
                <span>Clearance ({cols}×0.4): <strong className="text-amber-300">{totalWidthClearance.toFixed(2)} cm</strong></span>
                <span className="hidden sm:inline text-slate-600">•</span>
                <span>Net Available: <strong className="text-emerald-400">{availableNetWidth.toFixed(2)} cm</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  Math.abs(widthDiff) <= 0.1
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : 'bg-amber-950 text-amber-300 border border-amber-800'
                }`}>
                  Sum: {totalAllocatedWidth.toFixed(2)} cm {Math.abs(widthDiff) > 0.1 ? `(Diff: ${(widthDiff > 0 ? '+' : '')}${widthDiff.toFixed(2)} cm)` : '✓ Balanced'}
                </span>
                <button
                  type="button"
                  onClick={handleResetEqualWidths}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] border border-slate-700 transition-colors"
                  title="Reset all column widths to equal split"
                >
                  ⚡ Equalize Widths ({eachShutterWidth.toFixed(2)} cm)
                </button>
              </div>
            </div>

            {/* Visual Elevation Graphic with Proportional Widths and Custom Width Access */}
            <div className="flex flex-col md:flex-row gap-3 p-3 bg-slate-900/80 rounded-lg border border-slate-800">
              {columns.map((col, cIdx) => {
                const colWidth = col.customWidthCm !== undefined && col.customWidthCm > 0
                  ? col.customWidthCm
                  : eachShutterWidth;
                return (
                  <div
                    key={col.id}
                    style={{ flex: `${Math.max(10, colWidth)} 1 0%` }}
                    className="flex flex-col border-2 border-slate-700 rounded-lg p-2 bg-slate-950/60 relative transition-all"
                  >
                    <div className="text-[11px] font-bold text-slate-300 mb-1.5 flex justify-between items-center gap-1">
                      <span className="truncate">{col.name}</span>
                      <div className="flex items-center gap-1 bg-slate-900/95 px-1.5 py-0.5 rounded border border-cyan-800/60 shrink-0 shadow-sm">
                        <span className="text-[10px] text-cyan-400 font-mono font-bold">W:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="5"
                          value={col.customWidthCm !== undefined ? col.customWidthCm : Number(eachShutterWidth.toFixed(2))}
                          onChange={(e) => handleColumnWidthChange(cIdx, parseFloat(e.target.value) || 0)}
                          className="w-16 px-1 py-0.2 text-[10px] font-mono text-cyan-300 bg-slate-950 border border-slate-700 rounded text-right focus:outline-none focus:border-cyan-400 font-bold"
                          title="Custom shutter width for this column (click to edit)"
                        />
                        <span className="text-[9px] text-slate-400 font-mono">cm</span>
                      </div>
                    </div>

                    <div className="h-40 flex flex-col w-full border border-slate-700 rounded overflow-hidden">
                      {col.sections.map((sec, sIdx) => {
                        const pct = (sec.rawHeightCm / height) * 100;
                        const isFixed = sec.shutterType === 'fixed_glass';
                        return (
                          <div
                            key={sec.id}
                            style={{ height: `${pct}%` }}
                            className={`flex flex-col items-center justify-center p-1 relative text-[10px] font-mono transition-colors ${
                              sIdx > 0 ? 'border-t-2 border-amber-400' : ''
                            } ${
                              isFixed
                                ? 'bg-indigo-950/40 text-indigo-200'
                                : 'bg-cyan-950/40 text-cyan-200'
                            }`}
                          >
                            <span className="font-bold text-[10px] truncate">{sec.name}</span>
                            <span className="text-[9px] opacity-80">{sec.rawHeightCm} cm</span>
                            <span className="text-[8px] opacity-60 uppercase">({isFixed ? 'Fixed' : 'Opening'})</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 5: Dynamic Partition Builder per Column */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {columns.map((col, colIdx) => {
              const colWidth = col.customWidthCm !== undefined && col.customWidthCm > 0
                ? col.customWidthCm
                : eachShutterWidth;

              return (
                <div
                  key={col.id}
                  className="rounded-xl bg-slate-950/95 border border-slate-800 p-4 space-y-3.5 shadow-lg flex flex-col justify-between"
                >
                  {/* Column Head with Custom Width Input */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                    <div>
                      <h3 className="text-sm font-bold text-white m-0">{col.name}</h3>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-[10px] text-slate-400 font-mono">Width:</span>
                        <div className="flex items-center gap-1 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700">
                          <NumericInput
                            type="number"
                            step="0.01"
                            min="5"
                            value={col.customWidthCm !== undefined ? col.customWidthCm : Number(colWidth.toFixed(2))}
                            onChange={(e) => handleColumnWidthChange(colIdx, parseFloat(e.target.value) || 0)}
                            className="w-16 px-1 py-0.5 text-[11px] font-mono font-bold text-cyan-300 bg-slate-950 border border-slate-700 rounded text-right focus:outline-none focus:border-cyan-400"
                            title="Edit shutter width for this column"
                          />
                          <span className="text-[10px] text-slate-400 font-mono">cm</span>
                        </div>
                        {Math.abs(widthDiff) > 0.05 && (
                          <button
                            type="button"
                            onClick={() => handleAutoBalanceRemaining(colIdx)}
                            className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 font-mono"
                            title="Auto-balance this column to take remaining available width"
                          >
                            Balance
                          </button>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleColumnPartition(colIdx)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border transition-all ${
                        col.hasPartition
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {col.hasPartition ? 'PARTITION: YES' : 'PARTITION: NO'}
                    </button>
                  </div>

                {/* Section Heights & Partition Levels */}
                {col.hasPartition ? (
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                      <span>Partitions: {col.sections.length - 1} | Shutters: {col.sections.length}</span>
                      <button
                        type="button"
                        onClick={() => handleAddPartitionToColumn(colIdx)}
                        className="text-[10px] text-cyan-300 hover:text-white flex items-center gap-1 font-mono bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800"
                      >
                        <Plus className="h-3 w-3" /> + Add Partition
                      </button>
                    </div>

                    <div className="space-y-2">
                      {col.sections.map((sec, secIdx) => (
                        <div
                          key={sec.id}
                          className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-200">{sec.name}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleShutterType(colIdx, secIdx)}
                                className={`text-[9px] px-1.5 py-0.5 rounded font-mono border ${
                                  sec.shutterType === 'fixed_glass'
                                    ? 'bg-indigo-950 text-indigo-300 border-indigo-700'
                                    : 'bg-cyan-950 text-cyan-300 border-cyan-700'
                                }`}
                              >
                                {sec.shutterType === 'fixed_glass' ? 'Fixed' : 'Opening'}
                              </button>
                              {col.sections.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSection(colIdx, sec.id)}
                                  className="text-rose-400 hover:text-rose-300 p-0.5"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex-1 flex items-center gap-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
                              <span className="text-[10px] text-slate-400 font-mono">Raw:</span>
                              <NumericInput
                                type="number"
                                step="0.1"
                                value={sec.rawHeightCm}
                                onChange={(e) =>
                                  handleUpdateSectionHeight(colIdx, secIdx, Number(e.target.value))
                                }
                                className="w-full bg-transparent text-cyan-300 font-mono font-bold text-xs focus:outline-none"
                              />
                              <span className="text-[10px] text-slate-400 font-mono">cm</span>
                            </div>
                          </div>

                          <div className="text-[9px] text-slate-400 font-mono flex justify-between">
                            <span>Net Height:</span>
                            <strong className="text-white">
                              {Math.max(0, sec.rawHeightCm - frameDeduction - clearancePerShutter).toFixed(2)} cm
                            </strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-slate-900/40 border border-dashed border-slate-800 text-center flex-1 flex flex-col items-center justify-center">
                    <p className="text-xs text-slate-400 m-0">Single Full-Height Shutter</p>
                    <span className="text-[11px] text-cyan-400 font-mono mt-1 font-bold">
                      Net Height: {(height - frameDeduction - clearancePerShutter).toFixed(2)} cm
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddPartitionToColumn(colIdx)}
                      className="mt-3 text-[10px] text-cyan-300 hover:text-white bg-cyan-950/60 px-2 py-1 rounded border border-cyan-800 font-mono flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> + Add Partition Level
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          </div>

          {/* SECTION 8 & 9: Complete FP01 Costing & Audit Summary Screen */}
          <div className="rounded-xl bg-slate-950 p-4 border border-cyan-900/40 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5 m-0">
                <Layers className="h-4 w-4" />
                <span>FP01 Complete Material Costing Report</span>
              </h4>
              <span className="text-[11px] font-mono font-bold text-emerald-400 px-2.5 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                {detailedSections.length} Calculated Shutter Sections
              </span>
            </div>

            {/* Individual Shutter Dimensions & Running Length Matrix */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                    <th className="py-2 px-2">Column & Shutter</th>
                    <th className="py-2 px-2 text-center">Type</th>
                    <th className="py-2 px-2 text-center">Calculated (W × H)</th>
                    <th className="py-2 px-2 text-right">Verticals (2 × H)</th>
                    <th className="py-2 px-2 text-right">Horizontals (2 × W)</th>
                    <th className="py-2 px-2 text-right">Total Running Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {detailedSections.map((sec, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40">
                      <td className="py-2 px-2">
                        <span className="text-white font-bold">{sec.columnName}</span>
                        <span className="text-slate-400 text-[10px] block">{sec.sectionName}</span>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                          sec.shutterType === 'fixed_glass'
                            ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                            : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                        }`}>
                          {sec.shutterType === 'fixed_glass' ? 'Fixed' : 'Opening'}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center text-slate-200">
                        {sec.widthCm.toFixed(2)} × {sec.calculatedHeightCm.toFixed(2)} cm
                      </td>
                      <td className="py-2 px-2 text-right text-slate-300 font-bold">
                        {sec.vLength.toFixed(2)} cm
                      </td>
                      <td className="py-2 px-2 text-right text-slate-300 font-bold">
                        {sec.hLength.toFixed(2)} cm
                      </td>
                      <td className="py-2 px-2 text-right text-cyan-400 font-bold">
                        {sec.totalLength.toFixed(2)} cm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Separate Itemized Costing Disclosures */}
            <div className="pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-semibold">Opening Shutters ({detailedSections.filter(s => s.shutterType === 'opening').length})</span>
                <span className="text-sm font-bold text-white">{(totalOpeningV + totalOpeningH).toFixed(2)} cm</span>
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-semibold">Fixed Glass Sections ({detailedSections.filter(s => s.shutterType === 'fixed_glass').length})</span>
                <span className="text-sm font-bold text-white">{(totalFixedV + totalFixedH).toFixed(2)} cm</span>
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-semibold">Internal Partitions</span>
                <span className="text-sm font-bold text-amber-400">{totalInternalPartitionCount} Internal Bars</span>
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-lg border border-emerald-500/30">
                <span className="text-[10px] text-slate-400 block font-semibold">FERTECH POLI COST</span>
                <span className="text-base font-black text-emerald-400">₹{fertechPoliCost.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-slate-950/80">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <div className="flex items-center gap-3">
            <div className="text-right font-mono text-xs hidden sm:block">
              <span className="text-slate-400">Total Length: </span>
              <strong className="text-cyan-300 font-bold">{totalRunningLength.toFixed(2)} cm </strong>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400"> Total Cost: </span>
              <strong className="text-emerald-400 font-bold">₹{fertechPoliCost.toFixed(2)}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                onApply(columns);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-fuchsia-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/30 active:scale-95 transition-all"
            >
              <Check className="h-4 w-4" />
              <span>Apply Configuration</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

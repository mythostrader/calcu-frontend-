import React, { useState, useEffect } from 'react';
import { Delete, Check, X, Calculator } from 'lucide-react';

interface NumpadModalProps {
  isOpen: boolean;
  title: string;
  initialValue: number;
  unit?: string;
  min?: number;
  max?: number;
  steps?: number[];
  onApply: (value: number) => void;
  onClose: () => void;
}

export const NumpadModal: React.FC<NumpadModalProps> = ({
  isOpen,
  title,
  initialValue,
  unit = 'cm',
  min = 0,
  max = 99999,
  steps = [-10, -5, 5, 10],
  onApply,
  onClose,
}) => {
  const [valStr, setValStr] = useState<string>(String(initialValue));

  useEffect(() => {
    setValStr(String(initialValue));
  }, [initialValue, isOpen]);

  if (!isOpen) return null;

  const handleKeyPress = (digit: string) => {
    setValStr((prev) => {
      if (prev === '0') return digit;
      if (prev.length >= 4) return prev;
      return prev + digit;
    });
  };

  const handleDelete = () => {
    setValStr((prev) => {
      if (prev.length <= 1) return '0';
      return prev.slice(0, -1);
    });
  };

  const handleClear = () => {
    setValStr('0');
  };

  const handleStep = (delta: number) => {
    const curr = Number(valStr) || 0;
    const next = Math.min(max, Math.max(min, curr + delta));
    setValStr(String(next));
  };

  const handleConfirm = () => {
    const num = Number(valStr);
    const clamped = Math.min(max, Math.max(min, isNaN(num) ? initialValue : num));
    onApply(clamped);
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 transition-all animate-in fade-in duration-200">
      <div className="w-full max-w-xs bg-slate-900 border border-slate-700/80 rounded-3xl p-5 shadow-2xl space-y-4 text-center">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-400">
              <Calculator className="h-4 w-4" />
            </div>
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">{title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Display Screen */}
        <div className="bg-slate-950 rounded-2xl p-3.5 border border-slate-800 flex items-baseline justify-center gap-1.5 shadow-inner">
          <span className="text-3xl font-black text-white font-mono tracking-tight">{valStr}</span>
          <span className="text-sm font-semibold text-cyan-400 font-mono">{unit}</span>
        </div>

        {/* Quick Adjustment Steps */}
        <div className="grid grid-cols-4 gap-1.5">
          {steps.map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => handleStep(step)}
              className="py-1.5 rounded-xl bg-slate-800/80 text-[11px] font-mono font-semibold text-slate-300 hover:bg-slate-700 hover:text-cyan-300 border border-slate-700/60 active:scale-95 transition-all"
            >
              {step > 0 ? `+${step}` : step}
            </button>
          ))}
        </div>

        {/* PIN Pad / Lock Screen Numpad Matrix */}
        <div className="grid grid-cols-3 gap-2 py-1">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeyPress(digit)}
              className="h-12 rounded-2xl bg-slate-800/60 text-lg font-bold font-mono text-white hover:bg-cyan-600 hover:text-white border border-slate-700/40 active:scale-95 shadow-sm transition-all"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleClear}
            className="h-12 rounded-2xl bg-slate-800/40 text-xs font-semibold text-rose-400 hover:bg-rose-950/60 border border-slate-800 active:scale-95 transition-all"
          >
            Clear
          </button>

          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="h-12 rounded-2xl bg-slate-800/60 text-lg font-bold font-mono text-white hover:bg-cyan-600 hover:text-white border border-slate-700/40 active:scale-95 shadow-sm transition-all"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="h-12 rounded-2xl bg-slate-800/40 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-800 flex items-center justify-center active:scale-95 transition-all"
            title="Delete character"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-fuchsia-600 text-xs font-bold text-white shadow-lg shadow-indigo-500/30 hover:opacity-95 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <Check className="h-4 w-4" />
          <span>Apply {title}</span>
        </button>
      </div>
    </div>
  );
};

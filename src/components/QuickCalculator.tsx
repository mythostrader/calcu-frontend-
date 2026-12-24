import React, { useState } from 'react';
import {
  Calculator,
  Check,
  Copy,
  Delete,
  Maximize2,
  Minimize2,
  StickyNote,
  X,
} from 'lucide-react';

interface QuickCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToNotepad?: (line: string) => void;
}

/** Safely evaluate a basic arithmetic expression containing only digits, operators, decimals, parentheses, and %. */
function evaluateArithmetic(expr: string): number | null {
  const normalized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
    .trim();

  if (!normalized || !/^[0-9+\-*/().\s]+$/.test(normalized)) {
    return null;
  }
  try {
    const result = Function(`"use strict"; return (${normalized});`)();
    if (typeof result !== 'number' || !Number.isFinite(result)) return null;
    return Math.round(result * 10000) / 10000;
  } catch {
    return null;
  }
}

export const QuickCalculator: React.FC<QuickCalculatorProps> = ({
  isOpen,
  onClose,
  onSendToNotepad,
}) => {
  const [expr, setExpr] = useState<string>('');
  const [minimized, setMinimized] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [history, setHistory] = useState<string[]>([]);

  if (!isOpen) return null;

  const liveResult = evaluateArithmetic(expr);

  const appendToken = (token: string) => {
    setExpr((prev) => {
      if (prev === 'Error') return token;
      return prev + token;
    });
  };

  const handleEquals = () => {
    const val = evaluateArithmetic(expr);
    if (val === null) return;
    const formatted = String(val);
    setHistory((prev) => [`${expr} = ${formatted}`, ...prev].slice(0, 5));
    setExpr(formatted);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleEquals();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setExpr('');
    }
  };

  const copyValue = liveResult !== null ? String(liveResult) : expr;

  const buttons: { label: string; value?: string; action?: () => void; style: string; span?: string }[] = [
    { label: 'C', action: () => setExpr(''), style: 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30' },
    { label: '⌫', action: () => setExpr((p) => (p === 'Error' ? '' : p.slice(0, -1))), style: 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700' },
    { label: '%', value: '%', style: 'bg-slate-800 text-cyan-300 border-slate-700 hover:bg-slate-700' },
    { label: '÷', value: '/', style: 'bg-indigo-600/25 text-indigo-300 border-indigo-500/40 hover:bg-indigo-600/40' },
    { label: '7', value: '7', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '8', value: '8', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '9', value: '9', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '×', value: '*', style: 'bg-indigo-600/25 text-indigo-300 border-indigo-500/40 hover:bg-indigo-600/40' },
    { label: '4', value: '4', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '5', value: '5', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '6', value: '6', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '−', value: '-', style: 'bg-indigo-600/25 text-indigo-300 border-indigo-500/40 hover:bg-indigo-600/40' },
    { label: '1', value: '1', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '2', value: '2', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '3', value: '3', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '+', value: '+', style: 'bg-indigo-600/25 text-indigo-300 border-indigo-500/40 hover:bg-indigo-600/40' },
    { label: '0', value: '0', span: 'col-span-2', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '.', value: '.', style: 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800' },
    { label: '=', action: handleEquals, style: 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-500' },
  ];

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[300px] sm:w-[320px] rounded-2xl bg-slate-950 border border-cyan-500/40 shadow-2xl shadow-black/60 overflow-hidden">
      <div className="px-3.5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs">
          <Calculator className="h-4 w-4 text-cyan-400" />
          <span>Calculator</span>
        </div>
        <div className="flex items-center gap-1">
          {onSendToNotepad && expr.trim() && (
            <button
              type="button"
              onClick={() => {
                const line =
                  liveResult !== null && String(liveResult) !== expr.trim()
                    ? `${expr.trim()} = ${liveResult}`
                    : expr.trim();
                onSendToNotepad(line);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-amber-300 transition-colors"
              title="Send to Quick Notepad"
            >
              <StickyNote className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!copyValue) return;
              navigator.clipboard?.writeText(copyValue);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            disabled={!copyValue}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-cyan-300 disabled:opacity-40 transition-colors"
            title="Copy result"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMinimized((prev) => !prev)}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            title={minimized ? 'Expand Calculator' : 'Minimize Calculator'}
          >
            {minimized ? (
              <Maximize2 className="h-3.5 w-3.5" />
            ) : (
              <Minimize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            title="Close Calculator"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="p-3 space-y-2.5">
          {history.length > 0 && (
            <div className="max-h-14 overflow-y-auto space-y-0.5 text-right text-[10px] font-mono text-slate-500 px-1">
              {history.map((h, i) => (
                <div
                  key={`${h}-${i}`}
                  onClick={() => setExpr(h.split('=')[0].trim())}
                  className="cursor-pointer hover:text-slate-300 truncate"
                  title="Click to reuse expression"
                >
                  {h}
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl bg-slate-900 border border-slate-700/80 p-2.5 space-y-1">
            <input
              type="text"
              value={expr}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '' || /^[0-9+\-*/().%\s×÷−]*$/.test(v)) {
                  setExpr(v);
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder="0"
              className="w-full bg-transparent text-right text-base font-mono font-bold text-white focus:outline-none placeholder:text-slate-600"
            />
            <div className="text-right text-xs font-mono font-bold text-emerald-400 min-h-[16px]">
              {liveResult !== null && String(liveResult) !== expr.trim()
                ? `= ${liveResult.toLocaleString('en-IN')}`
                : ''}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {buttons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => (btn.action ? btn.action() : btn.value && appendToken(btn.value))}
                className={`${btn.span ?? ''} py-2.5 rounded-xl border text-sm font-bold font-mono transition-colors flex items-center justify-center ${btn.style}`}
              >
                {btn.label === '⌫' ? <Delete className="h-4 w-4" /> : btn.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

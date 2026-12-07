import React from 'react';
import {
  Calculator,
  Printer,
  RotateCcw,
  Sparkles,
  Layers,
  FileText,
  BookOpen,
  Scale,
  Settings,
  Lock,
  Unlock,
  Bot,
} from 'lucide-react';

interface HeaderProps {
  itemCount: number;
  grandTotal: number;
  showClientDetails?: boolean;
  onToggleClientDetails?: () => void;
  onNewQuotation: () => void;
  onLoadSample: () => void;
  onOpenStPlModal?: () => void;
  onOpenSettings?: () => void;
  onOpenChatGptPlugin?: () => void;
  onFocusAskAi?: () => void;
  isLocked?: boolean;
  onPrint: () => void;
  activeMode?: 'erp_dashboard' | 'erp_settings' | 'standard' | 'custom' | 'saved' | 'estimation' | 'saved_estimations' | 'sale_order' | 'saved_sale_orders';
  onChangeMode?: (mode: 'erp_dashboard' | 'erp_settings' | 'standard' | 'custom' | 'saved' | 'estimation' | 'saved_estimations' | 'sale_order' | 'saved_sale_orders') => void;
}

export const Header: React.FC<HeaderProps> = ({
  itemCount,
  grandTotal,
  showClientDetails,
  onToggleClientDetails,
  onNewQuotation,
  onLoadSample,
  onOpenStPlModal,
  onOpenSettings,
  onOpenChatGptPlugin,
  onFocusAskAi,
  isLocked = true,
  onPrint,
  activeMode = 'standard',
  onChangeMode,
}) => {
  return (
    <header className="no-print glass-panel sticky top-0 z-40 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md px-4 py-3.5 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-fuchsia-600 shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
            <Calculator className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white m-0">
                National Steel Doors & Windows Calculator
              </h1>
              <span className="inline-flex items-center rounded-full bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-400 ring-1 ring-inset ring-cyan-500/30">
                Enterprise Edition
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Steel Doors & Windows Quotation Engine • Rule 11 Compliant
            </p>
          </div>
        </div>

        {/* Real-time Summary Pill */}
        <div className="hidden md:flex items-center gap-4 rounded-xl bg-slate-900/90 px-4 py-2 ring-1 ring-slate-800">
          <div className="flex items-center gap-2 border-r border-slate-800 pr-4">
            <Layers className="h-4 w-4 text-cyan-400" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Total Items</div>
              <div className="text-sm font-bold text-white">{itemCount} Items</div>
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Grand Total</div>
            <div className="text-sm font-bold text-emerald-400 font-mono">
              ₹{grandTotal.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onFocusAskAi && (
            <button
              onClick={onFocusAskAi}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600/90 via-purple-600/90 to-cyan-600/90 hover:from-indigo-500 hover:to-cyan-500 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-500/20 ring-1 ring-indigo-400/50 transition-all active:scale-95"
              title="Ask Gemini AI to solve math word problems step by step"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-200" />
              <span>Ask AI</span>
            </button>
          )}

          {onOpenChatGptPlugin && (
            <button
              onClick={onOpenChatGptPlugin}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600/90 to-teal-600/90 hover:from-emerald-500 hover:to-teal-500 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-500/20 ring-1 ring-emerald-400/50 transition-all active:scale-95"
              title="Open ChatGPT AI Quotation Plugin (GPT-4.1)"
            >
              <Bot className="h-3.5 w-3.5 text-emerald-100" />
              <span>ChatGPT Plugin</span>
            </button>
          )}

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all shadow-sm ring-1 ${
                isLocked
                  ? 'bg-slate-900/90 text-cyan-300 hover:text-white hover:bg-slate-800 ring-slate-700'
                  : 'bg-emerald-950/80 text-emerald-300 hover:text-white hover:bg-emerald-900 ring-emerald-700/60 shadow-emerald-500/10'
              }`}
              title="Open Enterprise Fixed Price Master Settings"
            >
              <Settings className="h-3.5 w-3.5 text-cyan-400" />
              <span>Settings</span>
              {isLocked ? (
                <Lock className="h-3 w-3 text-amber-400 ml-0.5" />
              ) : (
                <Unlock className="h-3 w-3 text-emerald-400 ml-0.5" />
              )}
            </button>
          )}

          {onChangeMode && (
            <button
              onClick={() => onChangeMode(activeMode === 'standard' ? 'custom' : 'standard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all shadow-sm ring-1 ${
                activeMode === 'custom'
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white ring-cyan-400 shadow-cyan-500/20'
                  : 'bg-indigo-950/70 text-indigo-300 hover:text-white hover:bg-indigo-900/80 ring-indigo-700/60'
              }`}
              title={activeMode === 'standard' ? 'Switch to ST-A Custom Frame Mode' : 'Switch to Standard Catalog Mode'}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>{activeMode === 'standard' ? 'Custom Mode' : 'Catalog Mode'}</span>
            </button>
          )}

          {onOpenStPlModal && (
            <button
              onClick={onOpenStPlModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-950/60 px-3 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-900/60 hover:text-white transition-all ring-1 ring-cyan-700/50 shadow-sm"
              title="Open Complete ST-PL Master Price List"
            >
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              <span>ST-PL Price List</span>
            </button>
          )}

          {onToggleClientDetails && (
            <button
              onClick={onToggleClientDetails}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ring-1 ${
                showClientDetails
                  ? 'bg-indigo-600/30 text-indigo-300 ring-indigo-500/50'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 ring-slate-700'
              }`}
              title="Toggle Client & Quotation Metadata Card"
            >
              <FileText className="h-3.5 w-3.5 text-indigo-400" />
              <span>{showClientDetails ? 'Hide Client Info' : 'Client Info'}</span>
            </button>
          )}

          <button
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-all ring-1 ring-slate-700"
            title="Load sample quote items"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Load Demo Data</span>
          </button>

          <button
            onClick={onNewQuotation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-all ring-1 ring-slate-700"
            title="Reset form and line items"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
            <span>Reset</span>
          </button>

          <button
            onClick={onPrint}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 hover:from-cyan-400 hover:to-indigo-500 active:scale-95 transition-all"
          >
            <Printer className="h-4 w-4" />
            <span>Print A4 / Export PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
};

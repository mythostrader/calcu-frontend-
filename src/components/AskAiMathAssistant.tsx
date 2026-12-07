import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Trash2,
  History,
  Calculator,
  KeyRound,
  Eye,
  EyeOff,
  ExternalLink,
  RefreshCw,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type { QuotationLineItem } from '../types/quotation';
import {
  solveMathWordProblem,
  getGeminiKeySource,
  getSavedLocalGeminiApiKey,
  saveLocalGeminiApiKey,
  clearLocalGeminiApiKey,
  type GeminiMathResponse,
  type GeminiModelId,
  type GeminiKeySource,
} from '../lib/geminiService';

interface HistoryEntry {
  id: string;
  question: string;
  result: GeminiMathResponse;
  timestamp: string;
}

interface AskAiMathAssistantProps {
  focusTrigger?: number;
  onAddItem?: (item: Omit<QuotationLineItem, 'id'>) => void;
}

const EXAMPLE_PROBLEMS = [
  'PRICE 200X155',
  'W3 150x140 without shutter',
  'Price of 2 windows 150x140 with SS304 and Patta Kambi',
  'Door frame 100x210 6x4 with sill',
];

export const AskAiMathAssistant: React.FC<AskAiMathAssistantProps> = ({
  focusTrigger = 0,
  onAddItem,
}) => {
  const { rates } = usePriceMaster();
  const [question, setQuestion] = useState<string>('');
  const [model, setModel] = useState<GeminiModelId>('gemini-4-argon');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStatus, setLoadingStatus] = useState<string>('Solving...');
  const [result, setResult] = useState<GeminiMathResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [addedToQuote, setAddedToQuote] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  // API Key setup state (uses .env VITE_GEMINI_API_KEY first, with instant UI fallback)
  const [keySource, setKeySource] = useState<GeminiKeySource>(() => getGeminiKeySource());
  const [localKeyInput, setLocalKeyInput] = useState<string>(() => getSavedLocalGeminiApiKey());
  const [showKeyText, setShowKeyText] = useState<boolean>(false);
  const [showKeySetup, setShowKeySetup] = useState<boolean>(() => getGeminiKeySource() === 'none');
  const [keySavedToast, setKeySavedToast] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Focus & scroll into view when triggered from Header / Bottom Nav
  useEffect(() => {
    if (focusTrigger > 0) {
      setIsExpanded(true);
      containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        inputRef.current?.focus();
      }, 250);
    }
  }, [focusTrigger]);

  const handleSaveKey = () => {
    saveLocalGeminiApiKey(localKeyInput);
    const updatedSource = getGeminiKeySource();
    setKeySource(updatedSource);
    setError(null);
    if (updatedSource !== 'none') {
      setKeySavedToast(true);
      setShowKeySetup(false);
      setTimeout(() => setKeySavedToast(false), 2000);
    }
  };

  const handleClearLocalKey = () => {
    clearLocalGeminiApiKey();
    setLocalKeyInput('');
    const updatedSource = getGeminiKeySource();
    setKeySource(updatedSource);
    if (updatedSource === 'none') {
      setShowKeySetup(true);
    }
  };

  const handleSolve = async (customPrompt?: string) => {
    const q = (customPrompt ?? question).trim();
    if (!q) {
      setError('Please type a math word problem first.');
      inputRef.current?.focus();
      return;
    }

    if (customPrompt) {
      setQuestion(customPrompt);
    }

    // If user typed a key in the box without clicking Save first, save it automatically
    if (keySource === 'none' && localKeyInput.trim()) {
      saveLocalGeminiApiKey(localKeyInput);
      setKeySource(getGeminiKeySource());
      setShowKeySetup(false);
    }

    if (getGeminiKeySource() === 'none') {
      setShowKeySetup(true);
      setError('Enter your Gemini API key below (or set VITE_GEMINI_API_KEY in .env) to solve.');
      setTimeout(() => keyInputRef.current?.focus(), 100);
      return;
    }

    setError(null);
    setAddedToQuote(false);
    setIsLoading(true);
    setLoadingStatus(`Solving with ${model}...`);
    setIsExpanded(true);

    try {
      const solution = await solveMathWordProblem(
        q,
        model,
        localKeyInput.trim() || undefined,
        (status) => setLoadingStatus(status),
        rates
      );
      setResult(solution);
      setHistory((prev) => [
        {
          id: `math-${Date.now()}`,
          question: q,
          result: solution,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev.slice(0, 9),
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach Gemini API.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSolve();
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.rawText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = result.rawText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      id="ask-ai-section"
      ref={containerRef}
      className="no-print mb-6 rounded-2xl bg-gradient-to-br from-slate-900/95 via-indigo-950/40 to-slate-900/95 border border-indigo-500/35 shadow-xl shadow-indigo-950/30 overflow-hidden"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-950/60 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 shadow-md shadow-indigo-500/25">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-white m-0">Ask AI — Gemini Math Solver</h2>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/40 text-indigo-300 font-mono text-[10px] font-bold">
                @google/genai
              </span>

              {keySource === 'env' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold">
                  <CheckCircle2 className="h-3 w-3" />
                  .env Key Active
                </span>
              ) : keySource === 'local' ? (
                <button
                  type="button"
                  onClick={() => setShowKeySetup(!showKeySetup)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold transition-colors"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  API Key Connected
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowKeySetup(!showKeySetup)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] font-semibold transition-colors"
                >
                  <KeyRound className="h-3 w-3" />
                  Setup Gemini API Key
                </button>
              )}

              {keySavedToast && (
                <span className="text-[10px] font-bold text-emerald-400">Saved!</span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 m-0">
              Type any math word problem, area/sq.ft conversion, GST, or fabrication calculation for a step-by-step Gemini answer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value as GeminiModelId)}
            aria-label="Select Gemini Model"
            className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-[11px] font-mono font-bold text-cyan-300 focus:outline-none focus:border-indigo-400"
          >
            <option value="gemini-4-argon">gemini-4-argon (Fast Reasoning)</option>
            <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fastest)</option>
            <option value="gemini-4-hydrogen">gemini-4-hydrogen (Balanced)</option>
            <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Lightweight)</option>
            <option value="gemini-4-neon">gemini-4-neon (Frontier)</option>
          </select>

          {keySource !== 'env' && (
            <button
              type="button"
              onClick={() => setShowKeySetup(!showKeySetup)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                showKeySetup
                  ? 'bg-amber-950/70 text-amber-200 border-amber-500/60'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
              }`}
              title="Configure Gemini API Key"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">API Key</span>
            </button>
          )}

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                showHistory
                  ? 'bg-indigo-900/60 text-indigo-200 border-indigo-500/60'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>History ({history.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white border border-slate-800 transition-colors"
            title={isExpanded ? 'Collapse Ask AI' : 'Expand Ask AI'}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Body */}
      {isExpanded && (
        <div className="p-4 space-y-3.5">
          {/* Interactive API Key Setup Drawer (shown when .env key isn't set or user opens API Key) */}
          {showKeySetup && keySource !== 'env' && (
            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-600/50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <KeyRound className="h-4 w-4" />
                  <span>Quick Setup: Enter Gemini API Key (or set VITE_GEMINI_API_KEY in .env)</span>
                </div>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 underline"
                >
                  <span>Get Free Gemini API Key</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 flex items-center">
                  <input
                    ref={keyInputRef}
                    type={showKeyText ? 'text' : 'password'}
                    value={localKeyInput}
                    onChange={(e) => setLocalKeyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveKey();
                      }
                    }}
                    placeholder="Paste your Gemini API key here (AIza...)"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-cyan-400 pl-3 pr-9 py-2 text-xs text-white font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyText(!showKeyText)}
                    className="absolute right-2.5 text-slate-400 hover:text-white"
                    title={showKeyText ? 'Hide key' : 'Show key'}
                  >
                    {showKeyText ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveKey}
                    disabled={!localKeyInput.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save & Activate</span>
                  </button>

                  {keySource === 'local' && (
                    <button
                      type="button"
                      onClick={handleClearLocalKey}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-xs font-semibold text-rose-300 border border-rose-800/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 m-0">
                Or paste <code className="px-1 py-0.5 rounded bg-slate-900 text-emerald-300 font-mono">VITE_GEMINI_API_KEY=AIza...</code> into{' '}
                <code className="px-1 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono">.env</code> and restart <code className="font-mono text-slate-300">npm run dev</code>.
              </p>
            </div>
          )}

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Calculator className="h-4 w-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder='Ask AI a math word problem... e.g. "Find sq.ft & cost of 3 windows (150×140 cm) at ₹50/sq.ft + 18% GST"'
                className="w-full rounded-xl bg-slate-950/90 border border-slate-700/90 focus:border-indigo-400 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-indigo-500/25 active:scale-95 transition-all shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{loadingStatus}</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Ask AI</span>
                </>
              )}
            </button>
          </form>

          {/* Example Word Problem Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
              Try Example:
            </span>
            {EXAMPLE_PROBLEMS.map((example, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isLoading}
                onClick={() => void handleSolve(example)}
                className="text-left px-2.5 py-1 rounded-lg bg-slate-950/70 hover:bg-indigo-950/70 border border-slate-800 hover:border-indigo-500/50 text-[11px] text-slate-300 hover:text-cyan-200 transition-colors truncate max-w-full sm:max-w-[340px]"
                title={example}
              >
                {example}
              </button>
            ))}
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 flex flex-wrap items-center justify-between gap-2.5 text-xs text-rose-200">
              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-rose-300">Gemini Request Error</div>
                  <div>{error}</div>
                </div>
              </div>
              {question.trim() && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleSolve()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-900/80 hover:bg-rose-800 text-white font-bold text-xs border border-rose-600/70 transition-colors shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* History Drawer */}
          {showHistory && history.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Recent AI Math Solutions
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    setShowHistory(false);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {history.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setQuestion(entry.question);
                      setResult(entry.result);
                      setError(null);
                      setShowHistory(false);
                    }}
                    className="w-full text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-between gap-3 transition-colors"
                  >
                    <span className="text-xs text-slate-200 truncate">{entry.question}</span>
                    <span className="text-[11px] font-mono font-bold text-emerald-400 shrink-0">
                      {entry.result.finalAnswer}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step-by-Step Solution Result */}
          {result && (
            <div className="rounded-xl bg-slate-950/90 border border-indigo-500/40 overflow-hidden shadow-inner">
              {/* Result Header & Final Answer */}
              <div className="p-3.5 bg-gradient-to-r from-indigo-950/80 via-slate-900 to-cyan-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    Gemini Step-by-Step Solution ({result.model}
                    {result.fallbackUsed ? ` • auto-switched from ${result.requestedModel}` : ''})
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 m-0">{result.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-950/90 border border-emerald-500/60 text-right">
                    <div className="text-[9px] uppercase tracking-wider text-emerald-300 font-bold">
                      Final Answer
                    </div>
                    <div className="text-sm sm:text-base font-black font-mono text-emerald-400">
                      {result.finalAnswer}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-cyan-300 border border-slate-700 transition-colors"
                    title="Copy step-by-step solution"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 transition-colors"
                    title="Clear result"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Verified Rule 11 Calculator Price Strip (when grounded with live catalog engine) */}
              {result.verifiedQuote && (
                <div className="px-3.5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-600/60 text-emerald-300 text-[10px] font-bold">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Rule 11 Verified
                    </span>

                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-200">
                      <strong className="text-cyan-300">{result.verifiedQuote.code}</strong> ({result.verifiedQuote.width}×{result.verifiedQuote.height} cm • {result.verifiedQuote.primaryBreakdown.pattaKambiSqft.toFixed(2)} SQ.FT)
                    </span>

                    <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-700/60 font-mono text-[11px] text-cyan-200 font-bold">
                      {result.verifiedQuote.category === 'door_frame'
                        ? `${result.verifiedQuote.doorSection}: `
                        : result.verifiedQuote.primaryShutterType === 'with_shutter'
                          ? 'W02W (With Shutter): '
                          : 'W02 (Without Shutter): '}
                      ₹{result.verifiedQuote.primaryBreakdown.totalPrice.toLocaleString('en-IN')}
                    </span>

                    {result.verifiedQuote.alternateBreakdown && (
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono text-[11px] text-slate-300">
                        {result.verifiedQuote.primaryShutterType === 'with_shutter'
                          ? 'W02 (Without Shutter): '
                          : 'W02W (With Shutter): '}
                        <strong className="text-white">
                          ₹{result.verifiedQuote.alternateBreakdown.totalPrice.toLocaleString('en-IN')}
                        </strong>
                      </span>
                    )}
                  </div>

                  {onAddItem && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddItem(result.verifiedQuote!.lineItemDraft);
                        setAddedToQuote(true);
                        setTimeout(() => setAddedToQuote(false), 2500);
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                        addedToQuote
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow'
                      }`}
                    >
                      {addedToQuote ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Added to Quote!</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to Quote</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Numbered Steps */}
              <div className="p-3.5 space-y-2.5">
                {result.steps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/90 flex items-start gap-3"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 border border-indigo-400/50 text-indigo-300 font-mono text-xs font-bold mt-0.5">
                      {step.stepNumber}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{step.title}</span>
                        {step.formula && (
                          <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-800/60 text-cyan-300 font-mono text-[11px]">
                            {step.formula}
                          </span>
                        )}
                      </div>
                      {step.calculation && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 font-semibold overflow-x-auto">
                          {step.calculation}
                        </div>
                      )}
                      <p className="text-xs text-slate-300 leading-relaxed m-0 whitespace-pre-wrap">
                        {step.explanation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

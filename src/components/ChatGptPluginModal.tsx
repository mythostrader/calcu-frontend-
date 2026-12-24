import React, { useState, useEffect } from 'react';
import {
  X,
  Bot,
  Sparkles,
  Key,
  Eye,
  EyeOff,
  Copy,
  Check,
  Send,
  Loader2,
  Code2,
  Trash2,
  FileText,
  Layers,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import type { QuotationLineItem, QuotationMeta, CommercialTerms } from '../types/quotation';
import {
  getSavedOpenAIApiKey,
  saveOpenAIApiKey,
  clearOpenAIApiKey,
  getSavedOpenAIModel,
  saveOpenAIModel,
  generateQuote,
  generateFullQuotation,
  buildSingleItemPrompt,
  buildFullQuotationPrompt,
  type OpenAIModelId,
  type QuoteStyleFormat,
} from '../lib/openaiPlugin';
import { calculateCommercialTotals } from '../lib/calculator';
import { NumericInput } from './NumericInput';

interface ChatGptPluginModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: QuotationLineItem[];
  meta: QuotationMeta;
  terms: CommercialTerms;
  initialItem?: QuotationLineItem | null;
}

export const ChatGptPluginModal: React.FC<ChatGptPluginModalProps> = ({
  isOpen,
  onClose,
  items,
  meta,
  terms,
  initialItem = null,
}) => {
  const [apiKey, setApiKey] = useState<string>(() => getSavedOpenAIApiKey());
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [keySavedToast, setKeySavedToast] = useState<boolean>(false);
  const [showApiSettings, setShowApiSettings] = useState<boolean>(() => !getSavedOpenAIApiKey());
  const [modelId, setModelId] = useState<OpenAIModelId>(() => getSavedOpenAIModel());

  const [mode, setMode] = useState<'single' | 'full'>('full');
  const [styleFormat, setStyleFormat] = useState<QuoteStyleFormat>('professional');
  const [extraInstructions, setExtraInstructions] = useState<string>('');

  // Single-item fields matching generate_quote(model, width, height, price)
  const [productName, setProductName] = useState<string>('Steel Window');
  const [itemModel, setItemModel] = useState<string>('W2');
  const [itemWidth, setItemWidth] = useState<number>(100);
  const [itemHeight, setItemHeight] = useState<number>(135);
  const [itemPrice, setItemPrice] = useState<number>(8500);
  const [itemQty, setItemQty] = useState<number>(1);

  // Generation state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedOutput, setGeneratedOutput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedOutput, setCopiedOutput] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [showPythonSnippet, setShowPythonSnippet] = useState<boolean>(false);

  // Load initial item or defaults whenever modal opens
  useEffect(() => {
    if (!isOpen) return;

    const savedKey = getSavedOpenAIApiKey();
    setApiKey(savedKey);
    if (!savedKey) setShowApiSettings(true);
    setErrorMessage(null);

    if (initialItem) {
      setMode('single');
      setProductName(
        initialItem.category === 'door_frame'
          ? 'Steel Door Frame'
          : initialItem.category === 'ventilator'
            ? 'Steel Ventilator'
            : 'Steel Window'
      );
      setItemModel(initialItem.code);
      setItemWidth(initialItem.width);
      setItemHeight(initialItem.height);
      setItemPrice(initialItem.totalPrice);
      setItemQty(initialItem.quantity);
    } else if (items.length > 0) {
      setMode('full');
      const first = items[0];
      setProductName(
        first.category === 'door_frame'
          ? 'Steel Door Frame'
          : first.category === 'ventilator'
            ? 'Steel Ventilator'
            : 'Steel Window'
      );
      setItemModel(first.code);
      setItemWidth(first.width);
      setItemHeight(first.height);
      setItemPrice(first.totalPrice);
      setItemQty(first.quantity);
    } else {
      setMode('single');
    }
  }, [isOpen, initialItem, items]);

  if (!isOpen) return null;

  const { grandTotal } = calculateCommercialTotals(items, terms);
  const hasSavedKey = Boolean(getSavedOpenAIApiKey());

  const handleSaveKey = () => {
    saveOpenAIApiKey(apiKey);
    saveOpenAIModel(modelId);
    setKeySavedToast(true);
    setErrorMessage(null);
    if (apiKey.trim()) {
      setShowApiSettings(false);
    }
    setTimeout(() => setKeySavedToast(false), 2000);
  };

  const handleClearKey = () => {
    clearOpenAIApiKey();
    setApiKey('');
    setShowApiSettings(true);
  };

  const handleLoadItemIntoSingle = (item: QuotationLineItem) => {
    setProductName(
      item.category === 'door_frame'
        ? 'Steel Door Frame'
        : item.category === 'ventilator'
          ? 'Steel Ventilator'
          : 'Steel Window'
    );
    setItemModel(item.code);
    setItemWidth(item.width);
    setItemHeight(item.height);
    setItemPrice(item.totalPrice);
    setItemQty(item.quantity);
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    const activeKey = apiKey.trim() || getSavedOpenAIApiKey();
    if (!activeKey) {
      setShowApiSettings(true);
      setErrorMessage('Please enter and save your OpenAI API key (sk-...) to generate quotations.');
      return;
    }

    // Persist latest key & model
    saveOpenAIApiKey(activeKey);
    saveOpenAIModel(modelId);

    setIsGenerating(true);
    try {
      if (mode === 'full' && items.length > 0) {
        const res = await generateFullQuotation(
          {
            meta,
            items,
            terms,
            style: styleFormat,
            extraInstructions,
          },
          activeKey,
          modelId
        );
        setGeneratedOutput(res.outputText);
      } else {
        const res = await generateQuote(
          {
            product: productName,
            model: itemModel,
            width: itemWidth,
            height: itemHeight,
            price: itemPrice,
            quantity: itemQty,
            style: styleFormat,
            extraInstructions,
          },
          activeKey,
          modelId
        );
        setGeneratedOutput(res.outputText);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to OpenAI API.';
      setErrorMessage(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyOutput = async () => {
    if (!generatedOutput) return;
    try {
      await navigator.clipboard.writeText(generatedOutput);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = generatedOutput;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 2000);
    }
  };

  const handleWhatsAppShare = () => {
    if (!generatedOutput) return;
    const phone = (meta.clientPhone || '').replace(/[^\d]/g, '');
    const encoded = encodeURIComponent(generatedOutput);
    const url = phone
      ? `https://wa.me/${phone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const pythonSnippet = `from openai import OpenAI

client = OpenAI(api_key="YOUR_OPENAI_API_KEY")

def generate_quote(model, width, height, price):

    prompt = f"""
    Product: ${productName}
    Model: {model}
    Size: {width}cm x {height}cm
    Price: ₹{price}

    Create a professional customer quotation.
    """

    response = client.responses.create(
        model="${modelId}",
        input=prompt
    )

    return response.output_text

# Current Calculator Values:
quote = generate_quote("${itemModel}", ${itemWidth}, ${itemHeight}, ${itemPrice})
print(quote)`;

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(pythonSnippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const previewPrompt =
    mode === 'full' && items.length > 0
      ? buildFullQuotationPrompt({ meta, items, terms, style: styleFormat, extraInstructions })
      : buildSingleItemPrompt({
          product: productName,
          model: itemModel,
          width: itemWidth,
          height: itemHeight,
          price: itemPrice,
          quantity: itemQty,
          style: styleFormat,
          extraInstructions,
        });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-emerald-700/50 shadow-2xl shadow-emerald-950/40 overflow-hidden my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-slate-950 via-emerald-950/40 to-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-300/30">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  ChatGPT Quotation Plugin
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                  {modelId}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                OpenAI Responses API • Generate customer-ready steel window & door quotations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowApiSettings(!showApiSettings)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                hasSavedKey
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60 hover:bg-emerald-900/60'
                  : 'bg-amber-950/60 text-amber-300 border-amber-700/60 hover:bg-amber-900/60'
              }`}
            >
              <Key className="h-3.5 w-3.5" />
              <span>{hasSavedKey ? 'API Key Connected' : 'Setup API Key'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPythonSnippet(!showPythonSnippet)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                showPythonSnippet
                  ? 'bg-cyan-900/60 text-cyan-200 border-cyan-500/60'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
              title="Toggle Python OpenAI SDK Snippet"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Python Code</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
              aria-label="Close ChatGPT Plugin"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* OpenAI API Key Configuration Drawer */}
          {showApiSettings && (
            <div className="p-4 rounded-xl bg-slate-950/90 border border-emerald-800/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <Key className="h-4 w-4" />
                  <span>OpenAI API Configuration (Saved locally in your browser)</span>
                </div>
                {keySavedToast && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    OpenAI API Key
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-proj-..."
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 pl-3 pr-10 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-2.5 text-slate-400 hover:text-white"
                      title={showApiKey ? 'Hide API key' : 'Show API key'}
                    >
                      {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    OpenAI Model
                  </label>
                  <select
                    value={modelId}
                    onChange={(e) => {
                      const val = e.target.value as OpenAIModelId;
                      setModelId(val);
                      saveOpenAIModel(val);
                    }}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-emerald-500"
                  >
                    <option value="gpt-4.1">gpt-4.1 (Recommended)</option>
                    <option value="gpt-4.1-mini">gpt-4.1-mini (Fast & Low Cost)</option>
                    <option value="gpt-4o">gpt-4o</option>
                    <option value="gpt-4o-mini">gpt-4o-mini</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  Calls <code className="text-slate-300">https://api.openai.com/v1/responses</code> directly from your browser. Key is stored only on this device.
                </span>
                <div className="flex items-center gap-2">
                  {hasSavedKey && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-950/60 text-rose-300 border border-rose-800/60 hover:bg-rose-900/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear Key</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveKey}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save API Settings</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Optional Python Snippet Drawer */}
          {showPythonSnippet && (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Code2 className="h-4 w-4" />
                  Python OpenAI SDK Equivalent (`generate_quote`)
                </span>
                <button
                  type="button"
                  onClick={handleCopyPython}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 border border-slate-700"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy Python'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-slate-900/90 text-[11px] font-mono text-emerald-300 overflow-x-auto border border-slate-800">
                {pythonSnippet}
              </pre>
            </div>
          )}

          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('full')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                mode === 'full'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Full Quotation ({items.length} Items • ₹{grandTotal.toLocaleString('en-IN')})</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                mode === 'single'
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Quick Item (`generate_quote`)</span>
            </button>
          </div>

          {/* Mode-Specific Inputs */}
          {mode === 'single' ? (
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
              {items.length > 0 && (
                <div>
                  <span className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1.5">
                    Quick Fill from Current Quotation Items:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLoadItemIntoSingle(item)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/60 text-[11px] font-mono text-slate-200 transition-colors"
                      >
                        {item.code} ({item.width}×{item.height}cm) • ₹{item.totalPrice.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1">Product</label>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1">Model</label>
                  <input
                    type="text"
                    value={itemModel}
                    onChange={(e) => setItemModel(e.target.value)}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1">Width (cm)</label>
                  <NumericInput
                    type="number"
                    min={1}
                    value={itemWidth}
                    onChange={(e) => setItemWidth(Number(e.target.value) || 0)}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1">Height (cm)</label>
                  <NumericInput
                    type="number"
                    min={1}
                    value={itemHeight}
                    onChange={(e) => setItemHeight(Number(e.target.value) || 0)}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1">Price (₹)</label>
                  <NumericInput
                    type="number"
                    min={0}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(Number(e.target.value) || 0)}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-400 font-mono font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200">
                  Client: <strong className="text-cyan-300">{meta.clientName || 'Walk-in Customer'}</strong> ({meta.estimationNo})
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {items.length} Items • Grand Total: ₹{grandTotal.toLocaleString('en-IN')}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="text-xs text-amber-400">
                  No items in your quotation table yet. Add items in the calculator or switch to Quick Item mode.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {items.map((item) => (
                    <span
                      key={item.id}
                      className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300"
                    >
                      {item.code}: {item.width}×{item.height}cm ×{item.quantity} (₹{item.totalPrice.toLocaleString('en-IN')})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Style & Extra Instructions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                Quotation Format / Tone
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'professional', label: 'Formal Quotation' },
                    { id: 'whatsapp', label: 'WhatsApp Message' },
                    { id: 'email', label: 'Email Proposal' },
                    { id: 'short', label: 'Short Summary' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStyleFormat(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      styleFormat === opt.id
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/70'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                Custom Prompt Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={extraInstructions}
                onChange={(e) => setExtraInstructions(e.target.value)}
                placeholder="e.g. Mention 10-year warranty, delivery in 15 days, or add Malayalam greeting..."
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>
          </div>

          {/* Primary Generate Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <details className="text-[11px] text-slate-400">
              <summary className="cursor-pointer hover:text-cyan-300 font-semibold">
                Inspect exact prompt sent to {modelId}
              </summary>
              <pre className="mt-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-300 whitespace-pre-wrap max-w-xl">
                {previewPrompt}
              </pre>
            </details>

            <button
              type="button"
              disabled={isGenerating || (mode === 'full' && items.length === 0)}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/20 active:scale-95 transition-all ml-auto"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating with {modelId}...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Generate Customer Quotation</span>
                </>
              )}
            </button>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 flex items-start gap-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-rose-300">OpenAI Request Failed</div>
                <div>{errorMessage}</div>
              </div>
            </div>
          )}

          {/* Output Area */}
          {generatedOutput && (
            <div className="rounded-xl bg-slate-950 border border-emerald-700/50 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-emerald-950/30 border-b border-slate-800">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Generated Customer Quotation (Editable)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700"
                    title="Regenerate quotation"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Regenerate</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyOutput}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 text-cyan-300 text-xs font-semibold border border-cyan-700/70"
                  >
                    {copiedOutput ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedOutput ? 'Copied!' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm"
                  >
                    <Send className="h-3 w-3" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={12}
                value={generatedOutput}
                onChange={(e) => setGeneratedOutput(e.target.value)}
                className="w-full bg-slate-950 p-4 text-xs sm:text-sm text-slate-100 font-sans leading-relaxed focus:outline-none resize-y"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Palette,
  X,
  Check,
  Shield,
  Sliders,
  FileText,
  Monitor,
  Plus,
  RotateCcw,
  Trash2,
  Eye,
  Sparkles,
} from 'lucide-react';
import {
  BUILTIN_ESTIMATION_THEMES,
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_OPTIONS,
  getAllEstimationThemes,
  resolveEstimationTheme,
} from '../lib/estimationThemes';
import type {
  EstimationTheme,
  EstimationThemePreferences,
  PdfOrientation,
} from '../lib/estimationThemes';

interface EstimationThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: EstimationThemePreferences;
  onChangePrefs: (next: EstimationThemePreferences) => void;
  onOpenPdfPreview?: () => void;
}

const ThemeThumbnail: React.FC<{ theme: EstimationTheme }> = ({ theme }) => (
  <div
    className="rounded-lg overflow-hidden border shadow-inner select-none"
    style={{
      backgroundColor: theme.pageBg,
      borderColor: theme.borderColor,
      fontFamily: theme.fontFamily,
    }}
  >
    {/* Mini Header */}
    <div
      className="px-2.5 py-1.5 flex items-center justify-between border-b"
      style={{
        backgroundColor: theme.headerBg,
        color: theme.headerText,
        borderColor: theme.borderColor,
      }}
    >
      <div className="flex items-center gap-1">
        <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: theme.primary }} />
        <span className="text-[8px] font-extrabold tracking-tight">ESTIMATION</span>
      </div>
      <span className="text-[7px] font-bold opacity-85">NATIONAL STEEL</span>
    </div>

    {/* Mini Body */}
    <div className="p-2 space-y-1.5">
      <div
        className="rounded px-1.5 py-1 border flex justify-between"
        style={{ backgroundColor: theme.cardBg, borderColor: theme.borderColor }}
      >
        <div className="h-1.5 w-14 rounded-full" style={{ backgroundColor: theme.textColor, opacity: 0.7 }} />
        <div className="h-1.5 w-8 rounded-full" style={{ backgroundColor: theme.mutedText, opacity: 0.6 }} />
      </div>

      {/* Mini Table */}
      <div
        className="rounded overflow-hidden border"
        style={{ borderColor: theme.borderColor, backgroundColor: theme.cardBg }}
      >
        <div
          className="px-1.5 py-1 flex justify-between"
          style={{ backgroundColor: theme.tableHeaderBg, color: theme.tableHeaderText }}
        >
          <span className="text-[6px] font-bold">PRODUCT</span>
          <span className="text-[6px] font-bold">TOTAL</span>
        </div>
        <div className="px-1.5 py-1 flex justify-between" style={{ backgroundColor: theme.cardBg }}>
          <div className="h-1 w-16 rounded-full" style={{ backgroundColor: theme.textColor, opacity: 0.5 }} />
          <div className="h-1 w-7 rounded-full" style={{ backgroundColor: theme.textColor, opacity: 0.7 }} />
        </div>
        <div className="px-1.5 py-1 flex justify-between" style={{ backgroundColor: theme.tableStripeBg }}>
          <div className="h-1 w-12 rounded-full" style={{ backgroundColor: theme.textColor, opacity: 0.5 }} />
          <div className="h-1 w-7 rounded-full" style={{ backgroundColor: theme.textColor, opacity: 0.7 }} />
        </div>
      </div>

      {/* Mini Grand Total */}
      <div className="flex justify-end">
        <div
          className="rounded px-2 py-1 border text-right"
          style={{
            backgroundColor: theme.grandTotalBg,
            borderColor: theme.borderColor,
          }}
        >
          <div className="text-[5px] font-bold uppercase" style={{ color: theme.grandTotalLabel }}>
            GRAND TOTAL
          </div>
          <div className="text-[8px] font-black font-mono leading-tight" style={{ color: theme.grandTotalText }}>
            ₹89,000
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const EstimationThemeModal: React.FC<EstimationThemeModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onChangePrefs,
  onOpenPdfPreview,
}) => {
  const [activeTab, setActiveTab] = useState<'app' | 'pdf' | 'custom'>('app');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState('');

  // Custom Theme Editor state (initialized from current App theme)
  const baseCustom = resolveEstimationTheme(prefs.appThemeId, prefs);
  const [customName, setCustomName] = useState('My Custom Theme');
  const [customDraft, setCustomDraft] = useState<EstimationTheme>({
    ...baseCustom,
    id: `custom-${Date.now()}`,
    name: 'My Custom Theme',
    category: 'Custom',
    isProtected: false,
    isCustom: true,
  });
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);

  const allThemes = useMemo(() => getAllEstimationThemes(prefs), [prefs]);

  const filteredThemes = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allThemes.filter((t) => {
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allThemes, categoryFilter, searchText]);

  if (!isOpen) return null;

  const activeAppTheme = resolveEstimationTheme(prefs.appThemeId, prefs);
  const activePdfTheme = resolveEstimationTheme(prefs.pdfThemeId, prefs);

  const applyTheme = (themeId: string, target: 'app' | 'pdf' | 'both') => {
    onChangePrefs({
      ...prefs,
      appThemeId: target === 'app' || target === 'both' ? themeId : prefs.appThemeId,
      pdfThemeId: target === 'pdf' || target === 'both' ? themeId : prefs.pdfThemeId,
    });
  };

  const setOrientation = (pdfOrientation: PdfOrientation) => {
    onChangePrefs({ ...prefs, pdfOrientation });
  };

  const handleSaveCustomTheme = (applyTo: 'app' | 'pdf' | 'both') => {
    const cleanName = customName.trim() || `Custom Theme ${prefs.customThemes.length + 1}`;
    const newTheme: EstimationTheme = {
      ...customDraft,
      id: `custom-${Date.now()}`,
      name: cleanName,
      category: 'Custom',
      isProtected: false,
      isCustom: true,
    };
    const nextCustomThemes = [newTheme, ...prefs.customThemes];
    onChangePrefs({
      ...prefs,
      customThemes: nextCustomThemes,
      appThemeId: applyTo === 'app' || applyTo === 'both' ? newTheme.id : prefs.appThemeId,
      pdfThemeId: applyTo === 'pdf' || applyTo === 'both' ? newTheme.id : prefs.pdfThemeId,
    });
    setCustomFeedback(`Saved "${cleanName}" and applied to ${applyTo === 'both' ? 'App UI & PDF' : applyTo.toUpperCase()}!`);
    window.setTimeout(() => setCustomFeedback(null), 3500);
  };

  const handleDeleteCustomTheme = (themeId: string) => {
    const target = prefs.customThemes.find((t) => t.id === themeId);
    if (!target || target.isProtected) return;
    if (!window.confirm(`Delete custom theme "${target.name}"?`)) return;
    onChangePrefs({
      ...prefs,
      customThemes: prefs.customThemes.filter((t) => t.id !== themeId),
      appThemeId: prefs.appThemeId === themeId ? 'nmf01' : prefs.appThemeId,
      pdfThemeId: prefs.pdfThemeId === themeId ? 'nmf01' : prefs.pdfThemeId,
    });
  };

  const handleResetToDefault = () => {
    onChangePrefs({
      ...prefs,
      appThemeId: 'nmf01',
      pdfThemeId: 'nmf01',
      pdfOrientation: 'portrait',
    });
    const nmf01 = BUILTIN_ESTIMATION_THEMES[0];
    setCustomDraft({
      ...nmf01,
      id: `custom-${Date.now()}`,
      name: 'My Custom Theme',
      category: 'Custom',
      isProtected: false,
      isCustom: true,
    });
    setCustomFeedback('Reset App UI & PDF themes back to protected NMF01 default.');
    window.setTimeout(() => setCustomFeedback(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-5">
      <div className="bg-slate-900 text-slate-100 border border-slate-700/80 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-sky-500 text-white shadow-lg">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white m-0">
                Estimation Theme Gallery & Customizer
              </h2>
              <p className="text-[11px] text-slate-400 m-0">
                App UI: <strong className="text-sky-300">{activeAppTheme.name}</strong> • PDF:{' '}
                <strong className="text-emerald-300">{activePdfTheme.name}</strong> (
                {prefs.pdfOrientation === 'landscape' ? 'A4 Landscape' : 'A4 Portrait'})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenPdfPreview && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPdfPreview();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Live PDF Preview</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700"
              title="Reset App UI & PDF themes to NMF01 default"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="px-5 py-2.5 bg-slate-950/50 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('app')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'app'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>A. Application UI Theme ({allThemes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pdf')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'pdf'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>B. PDF Estimation Theme ({allThemes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'custom'
                  ? 'bg-violet-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Custom Theme Editor</span>
            </button>
          </div>

          {activeTab === 'pdf' && (
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                  prefs.pdfOrientation === 'portrait'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                A4 Portrait
              </button>
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                  prefs.pdfOrientation === 'landscape'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                A4 Landscape
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab !== 'custom' ? (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'Protected', 'Corporate', 'Luxury', 'Modern', 'Dark', 'Minimal', 'Custom'].map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                          categoryFilter === cat
                            ? 'bg-sky-500/20 text-sky-300 border-sky-500/50'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>

                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search 22+ themes..."
                  className="w-full sm:w-56 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              {/* Theme Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredThemes.map((theme) => {
                  const isAppSelected = prefs.appThemeId === theme.id;
                  const isPdfSelected = prefs.pdfThemeId === theme.id;
                  const isCurrentTargetSelected = activeTab === 'app' ? isAppSelected : isPdfSelected;

                  return (
                    <div
                      key={theme.id}
                      className={`rounded-xl p-3 border transition-all flex flex-col justify-between gap-2.5 ${
                        isCurrentTargetSelected
                          ? 'bg-slate-800/90 border-sky-400 ring-2 ring-sky-500/30 shadow-lg'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate flex items-center gap-1">
                              {theme.isProtected && (
                                <Shield className="h-3 w-3 text-amber-400 shrink-0" />
                              )}
                              <span>{theme.name}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 border border-slate-800">
                                {theme.category}
                              </span>
                              {isAppSelected && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">
                                  Active UI
                                </span>
                              )}
                              {isPdfSelected && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  Active PDF
                                </span>
                              )}
                            </div>
                          </div>

                          {theme.isCustom && !theme.isProtected && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomTheme(theme.id)}
                              className="p-1 rounded hover:bg-rose-950 text-rose-400 shrink-0"
                              title="Delete custom theme"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <ThemeThumbnail theme={theme} />
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => applyTheme(theme.id, activeTab)}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                            isCurrentTargetSelected
                              ? 'bg-emerald-600 text-white'
                              : activeTab === 'app'
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                          }`}
                        >
                          {isCurrentTargetSelected && <Check className="h-3 w-3" />}
                          <span>
                            {isCurrentTargetSelected
                              ? 'Selected'
                              : activeTab === 'app'
                                ? 'Select UI Theme'
                                : 'Select PDF Theme'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyTheme(theme.id, 'both')}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700"
                          title="Apply to both Application UI and PDF"
                        >
                          Both
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* CUSTOM THEME EDITOR */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-4 bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2 m-0">
                    <Sparkles className="h-4 w-4 text-violet-400" />
                    <span>Create Custom Theme</span>
                  </h3>
                  <span className="text-[10px] text-slate-400">Saved permanently (separate from estimation records)</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Custom Theme Name</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. National Steel Gold"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-violet-400"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'primary', label: 'Primary Colour' },
                      { key: 'secondary', label: 'Secondary Colour' },
                      { key: 'headerBg', label: 'Header Colour' },
                      { key: 'headerText', label: 'Header Text' },
                      { key: 'textColor', label: 'Text Colour' },
                      { key: 'tableHeaderBg', label: 'Table Colour' },
                      { key: 'tableHeaderText', label: 'Table Header Text' },
                      { key: 'borderColor', label: 'Border Colour' },
                      { key: 'grandTotalBg', label: 'Grand Total BG' },
                      { key: 'grandTotalText', label: 'Grand Total Text' },
                      { key: 'pageBg', label: 'Page Background' },
                      { key: 'cardBg', label: 'Card Background' },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">{item.label}</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={customDraft[item.key]}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({ ...prev, [item.key]: e.target.value }))
                          }
                          className="h-6 w-8 rounded border border-slate-700 bg-transparent cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={customDraft[item.key]}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({ ...prev, [item.key]: e.target.value }))
                          }
                          className="w-full px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono text-[10px] text-slate-200 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Font Family</label>
                    <select
                      value={customDraft.fontFamily}
                      onChange={(e) => setCustomDraft((prev) => ({ ...prev, fontFamily: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                    >
                      {FONT_FAMILY_OPTIONS.map((f) => (
                        <option key={f.label} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Base Font Size</label>
                    <select
                      value={customDraft.fontSize}
                      onChange={(e) =>
                        setCustomDraft((prev) => ({ ...prev, fontSize: Number(e.target.value) || 12 }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                    >
                      {FONT_SIZE_OPTIONS.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}px {sz === 12 ? '(Standard)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {customFeedback && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/80 border border-emerald-600/60 text-emerald-300 text-xs font-bold flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{customFeedback}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveCustomTheme('both')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-extrabold shadow"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Save & Apply to Both</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveCustomTheme('app')}
                    className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                  >
                    Save for App UI
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveCustomTheme('pdf')}
                    className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    Save for PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleResetToDefault}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Theme</span>
                  </button>
                </div>
              </div>

              {/* Live Custom Preview */}
              <div className="lg:col-span-5 space-y-3">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Live Custom Theme Preview
                </div>
                <div
                  className="rounded-xl overflow-hidden border shadow-xl"
                  style={{
                    backgroundColor: customDraft.pageBg,
                    borderColor: customDraft.borderColor,
                    color: customDraft.textColor,
                    fontFamily: customDraft.fontFamily,
                    fontSize: `${customDraft.fontSize}px`,
                  }}
                >
                  <div
                    className="p-4 border-b flex items-center justify-between"
                    style={{
                      backgroundColor: customDraft.headerBg,
                      color: customDraft.headerText,
                      borderColor: customDraft.borderColor,
                    }}
                  >
                    <div>
                      <div className="font-extrabold text-base">Estimation</div>
                      <div className="text-[11px] opacity-80">Estimation No.: NMF 09</div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-xs">NATIONAL STEEL DOORS & WINDOWS</div>
                      <div className="text-[10px] opacity-80">Date: 2026-12-04</div>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div
                      className="rounded-lg p-3 border text-xs grid grid-cols-2 gap-2"
                      style={{ backgroundColor: customDraft.cardBg, borderColor: customDraft.borderColor }}
                    >
                      <div>
                        <span className="block text-[10px]" style={{ color: customDraft.mutedText }}>
                          Client Name
                        </span>
                        <strong>SHAFAN WAYANAD</strong>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px]" style={{ color: customDraft.mutedText }}>
                          Estimation No.
                        </span>
                        <strong className="font-mono">NMF 09</strong>
                      </div>
                    </div>

                    <div
                      className="rounded-lg overflow-hidden border"
                      style={{ borderColor: customDraft.borderColor, backgroundColor: customDraft.cardBg }}
                    >
                      <div
                        className="px-3 py-2 text-[11px] font-bold flex justify-between"
                        style={{
                          backgroundColor: customDraft.tableHeaderBg,
                          color: customDraft.tableHeaderText,
                        }}
                      >
                        <span>Product Name</span>
                        <span>Total (₹)</span>
                      </div>
                      <div
                        className="px-3 py-2 text-xs flex justify-between border-t"
                        style={{ borderColor: customDraft.borderColor }}
                      >
                        <span>W3 (4"×2½") – Triple Panel Window</span>
                        <strong className="font-mono">33,345.00</strong>
                      </div>
                      <div
                        className="px-3 py-2 text-xs flex justify-between border-t"
                        style={{
                          backgroundColor: customDraft.tableStripeBg,
                          borderColor: customDraft.borderColor,
                        }}
                      >
                        <span>D1 (4"×2½") – Door Frame Without Sill</span>
                        <strong className="font-mono">5,890.00</strong>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <div
                        className="rounded-lg p-3 border min-w-[160px] text-right"
                        style={{
                          backgroundColor: customDraft.grandTotalBg,
                          borderColor: customDraft.borderColor,
                        }}
                      >
                        <div
                          className="text-[10px] font-bold uppercase"
                          style={{ color: customDraft.grandTotalLabel }}
                        >
                          GRAND TOTAL
                        </div>
                        <div
                          className="text-lg font-black font-mono"
                          style={{ color: customDraft.grandTotalText }}
                        >
                          ₹ 89,000.00
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

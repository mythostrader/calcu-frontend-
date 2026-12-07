import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, CheckCircle2, X } from 'lucide-react';
import {
  SHORTCUT_DEFINITIONS,
  SHORTCUTS_EVENT,
  createDefaultShortcutsConfig,
  eventToComboString,
  formatComboForDisplay,
  loadShortcutsConfig,
  saveShortcutsConfig,
} from '../lib/shortcuts';
import type { ShortcutActionId, ShortcutsConfig } from '../lib/shortcuts';

interface ShortcutSettingsPanelProps {
  variant?: 'light' | 'dark';
  onToast?: (msg: string) => void;
}

export const ShortcutSettingsPanel: React.FC<ShortcutSettingsPanelProps> = ({
  variant = 'light',
  onToast,
}) => {
  const [cfg, setCfg] = useState<ShortcutsConfig>(() => loadShortcutsConfig());
  const [recordingId, setRecordingId] = useState<ShortcutActionId | null>(null);

  useEffect(() => {
    const sync = () => setCfg(loadShortcutsConfig());
    window.addEventListener(SHORTCUTS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SHORTCUTS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!recordingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingId(null);
        return;
      }
      const combo = eventToComboString(e);
      if (!combo) return;

      const next: ShortcutsConfig = {
        ...cfg,
        bindings: {
          ...cfg.bindings,
          [recordingId]: combo,
        },
      };
      setCfg(next);
      saveShortcutsConfig(next);
      setRecordingId(null);
      onToast?.(`Shortcut updated to ${formatComboForDisplay(combo)}`);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recordingId, cfg, onToast]);

  const handleToggleEnabled = (enabled: boolean) => {
    const next = { ...cfg, enabled };
    setCfg(next);
    saveShortcutsConfig(next);
    onToast?.(enabled ? 'Keyboard shortcuts enabled!' : 'Keyboard shortcuts paused.');
  };

  const handleClear = (id: ShortcutActionId) => {
    const next: ShortcutsConfig = {
      ...cfg,
      bindings: { ...cfg.bindings, [id]: '' },
    };
    setCfg(next);
    saveShortcutsConfig(next);
  };

  const handleResetDefaults = () => {
    const defaults = createDefaultShortcutsConfig();
    setCfg(defaults);
    saveShortcutsConfig(defaults);
    setRecordingId(null);
    onToast?.('All shortcut keys reset to defaults!');
  };

  const groups = ['Calculator Actions', 'Panels & Partitions', 'Feature Toggles', 'Navigation'] as const;
  const isDark = variant === 'dark';

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div
        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
          isDark
            ? 'bg-slate-900/90 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`h-9 w-9 rounded-lg flex items-center justify-center ${
              isDark ? 'bg-cyan-500/20 text-cyan-300' : 'bg-blue-50 text-blue-600'
            }`}
          >
            <Keyboard className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold">Keyboard Shortcut Settings</div>
            <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Click any key pill and press your desired shortcut (Esc to cancel). Saved automatically.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={cfg.enabled}
              onChange={(e) => handleToggleEnabled(e.target.checked)}
              className="h-4 w-4 accent-blue-600 rounded cursor-pointer"
            />
            <span>Enable Shortcuts</span>
          </label>
          <button
            type="button"
            onClick={handleResetDefaults}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              isDark
                ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Groups */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map((grp) => (
          <div
            key={grp}
            className={`rounded-xl border p-4 space-y-2 ${
              isDark
                ? 'bg-slate-900/70 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div
              className={`text-xs font-extrabold uppercase tracking-wider pb-1.5 border-b ${
                isDark
                  ? 'text-cyan-400 border-slate-800'
                  : 'text-blue-700 border-slate-100'
              }`}
            >
              {grp}
            </div>
            <div className="divide-y divide-slate-200/15">
              {SHORTCUT_DEFINITIONS.filter((d) => d.group === grp).map((def) => {
                const isRecording = recordingId === def.id;
                const combo = cfg.bindings[def.id] || '';
                return (
                  <div
                    key={def.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className={isDark ? 'text-slate-200 font-medium' : 'text-slate-700 font-medium'}>
                      {def.label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRecordingId(isRecording ? null : def.id)}
                        className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-bold border transition-all min-w-[84px] text-center ${
                          isRecording
                            ? 'bg-amber-500 text-slate-950 border-amber-400 animate-pulse'
                            : isDark
                              ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-cyan-300'
                              : 'bg-slate-100 hover:bg-blue-50 border-slate-300 text-slate-800'
                        }`}
                        title="Click to record a new shortcut key"
                      >
                        {isRecording ? 'Press keys...' : formatComboForDisplay(combo)}
                      </button>
                      {combo && !isRecording && (
                        <button
                          type="button"
                          onClick={() => handleClear(def.id)}
                          title="Clear shortcut"
                          className={`p-1 rounded ${
                            isDark
                              ? 'text-slate-500 hover:text-rose-400'
                              : 'text-slate-400 hover:text-rose-600'
                          }`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {!cfg.enabled && (
        <div className="text-xs font-semibold text-amber-500 flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4" /> Shortcuts are currently paused. Check "Enable Shortcuts" above to activate.
        </div>
      )}
    </div>
  );
};

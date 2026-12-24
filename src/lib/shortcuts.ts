export const SHORTCUTS_STORAGE_KEY = 'NSDW_SHORTCUTS_V1';
export const SHORTCUTS_EVENT = 'nsdw-shortcuts-updated';

export type ShortcutActionId =
  | 'addToQuote'
  | 'saveAndNew'
  | 'copyPriceText'
  | 'focusWidth'
  | 'focusHeight'
  | 'swapDimensions'
  | 'focusQty'
  | 'panel1'
  | 'panel2'
  | 'panel3'
  | 'panel4'
  | 'panel5'
  | 'variantStandard'
  | 'variantA'
  | 'variantB'
  | 'variantC'
  | 'variantD'
  | 'toggleShutter'
  | 'togglePattaKambi'
  | 'toggleFertech'
  | 'navDashboard'
  | 'navStandard'
  | 'navQuotation'
  | 'navSaleOrder'
  | 'navSettings';

export interface ShortcutDefinition {
  id: ShortcutActionId;
  group: 'Calculator Actions' | 'Panels & Partitions' | 'Feature Toggles' | 'Navigation';
  label: string;
  defaultCombo: string;
}

export interface ShortcutsConfig {
  enabled: boolean;
  bindings: Record<ShortcutActionId, string>;
}

export const SHORTCUT_DEFINITIONS: ShortcutDefinition[] = [
  // Calculator Actions
  { id: 'addToQuote', group: 'Calculator Actions', label: 'Add to Quote', defaultCombo: 'Mod+Enter' },
  { id: 'saveAndNew', group: 'Calculator Actions', label: 'Save & New Item', defaultCombo: 'Alt+Enter' },
  { id: 'copyPriceText', group: 'Calculator Actions', label: 'Copy Price Breakdown Text', defaultCombo: 'Alt+C' },
  { id: 'focusWidth', group: 'Calculator Actions', label: 'Focus Width (cm) Input', defaultCombo: 'Alt+W' },
  { id: 'focusHeight', group: 'Calculator Actions', label: 'Focus Height (cm) Input', defaultCombo: 'Alt+H' },
  { id: 'swapDimensions', group: 'Calculator Actions', label: 'Swap Width ↔ Height (Ulta)', defaultCombo: 'Alt+X' },
  { id: 'focusQty', group: 'Calculator Actions', label: 'Focus Line Item Quantity', defaultCombo: 'Alt+Q' },

  // Panels & Partitions
  { id: 'panel1', group: 'Panels & Partitions', label: 'Select 1 Panel (W1 / FW1)', defaultCombo: 'Alt+1' },
  { id: 'panel2', group: 'Panels & Partitions', label: 'Select 2 Panel (W2 / FW2)', defaultCombo: 'Alt+2' },
  { id: 'panel3', group: 'Panels & Partitions', label: 'Select 3 Panel (W3 / FW3)', defaultCombo: 'Alt+3' },
  { id: 'panel4', group: 'Panels & Partitions', label: 'Select 4 Panel (W4 / FW4)', defaultCombo: 'Alt+4' },
  { id: 'panel5', group: 'Panels & Partitions', label: 'Select 5 Panel (W5 / FW5)', defaultCombo: 'Alt+5' },
  { id: 'variantStandard', group: 'Panels & Partitions', label: 'Partition: Standard (None)', defaultCombo: 'Alt+0' },
  { id: 'variantA', group: 'Panels & Partitions', label: 'Partition: A (Upper)', defaultCombo: 'Alt+A' },
  { id: 'variantB', group: 'Panels & Partitions', label: 'Partition: B (Bottom)', defaultCombo: 'Alt+B' },
  { id: 'variantC', group: 'Panels & Partitions', label: 'Partition: C (Middle)', defaultCombo: 'Alt+M' },
  { id: 'variantD', group: 'Panels & Partitions', label: 'Partition: D (Middle Long)', defaultCombo: 'Alt+L' },

  // Feature Toggles
  { id: 'toggleShutter', group: 'Feature Toggles', label: 'Toggle Shutter (W02 ↔ W02W)', defaultCombo: 'Alt+S' },
  { id: 'togglePattaKambi', group: 'Feature Toggles', label: 'Toggle Patta Kambi', defaultCombo: 'Alt+P' },
  { id: 'toggleFertech', group: 'Feature Toggles', label: 'Toggle Custom Polipipe', defaultCombo: 'Alt+F' },

  // Navigation
  { id: 'navDashboard', group: 'Navigation', label: 'Go to ERP Dashboard', defaultCombo: 'Alt+D' },
  { id: 'navStandard', group: 'Navigation', label: 'Go to Standard Catalog Mode', defaultCombo: 'Alt+G' },
  { id: 'navQuotation', group: 'Navigation', label: 'Go to Quotation Sheet', defaultCombo: 'Alt+E' },
  { id: 'navSaleOrder', group: 'Navigation', label: 'Go to Sale Order Bill', defaultCombo: 'Alt+O' },
  { id: 'navSettings', group: 'Navigation', label: 'Go to ERP Settings', defaultCombo: 'Alt+,' },
];

export const createDefaultShortcutsConfig = (): ShortcutsConfig => {
  const bindings = {} as Record<ShortcutActionId, string>;
  for (const def of SHORTCUT_DEFINITIONS) {
    bindings[def.id] = def.defaultCombo;
  }
  return { enabled: true, bindings };
};

export const loadShortcutsConfig = (): ShortcutsConfig => {
  const defaults = createDefaultShortcutsConfig();
  try {
    const raw = localStorage.getItem(SHORTCUTS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ShortcutsConfig>;
    return {
      enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : true,
      bindings: {
        ...defaults.bindings,
        ...(parsed.bindings || {}),
      },
    };
  } catch {
    return defaults;
  }
};

export const saveShortcutsConfig = (cfg: ShortcutsConfig): void => {
  try {
    localStorage.setItem(SHORTCUTS_STORAGE_KEY, JSON.stringify(cfg));
    window.dispatchEvent(new CustomEvent(SHORTCUTS_EVENT));
  } catch {
    // ignore
  }
};

/**
 * Normalize a KeyboardEvent into a portable combo string (e.g. "Mod+Enter", "Alt+3", "F2").
 * Uses e.code for Alt+letter/digit on macOS so Option+A still records cleanly as "Alt+A" instead of "å".
 */
export const eventToComboString = (e: KeyboardEvent): string | null => {
  const ignoredKeys = new Set(['Control', 'Shift', 'Alt', 'Meta']);
  if (ignoredKeys.has(e.key)) return null;

  const parts: string[] = [];
  if (e.metaKey || e.ctrlKey) parts.push('Mod');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');

  if (!e.key) return null;
  const code = e.code || '';
  let keyName = e.key;
  if (code.startsWith('Key') && code.length === 4) {
    keyName = code.slice(3).toUpperCase();
  } else if (code.startsWith('Digit') && code.length === 6) {
    keyName = code.slice(5);
  } else if (code === 'Comma') {
    keyName = ',';
  } else if (code === 'Period') {
    keyName = '.';
  } else if (e.key === ' ') {
    keyName = 'Space';
  } else if (keyName.length === 1) {
    keyName = keyName.toUpperCase();
  }

  parts.push(keyName);
  return parts.join('+');
};

export const matchesShortcut = (e: KeyboardEvent, combo: string): boolean => {
  if (!combo) return false;
  const pressed = eventToComboString(e);
  if (!pressed) return false;
  return pressed.toLowerCase() === combo.toLowerCase();
};

export const formatComboForDisplay = (combo: string): string => {
  if (!combo) return 'Unset';
  const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent);
  return combo
    .replace(/\bMod\b/g, isMac ? '⌘' : 'Ctrl')
    .replace(/\bAlt\b/g, isMac ? '⌥' : 'Alt')
    .replace(/\bShift\b/g, isMac ? '⇧' : 'Shift');
};

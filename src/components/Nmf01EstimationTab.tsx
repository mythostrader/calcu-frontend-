import React, { useRef, useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  Save,
  Eye,
  Download,
  Printer,
  Share2,
  BookmarkCheck,
  Image as ImageIcon,
  FileText,
  X,
  Check,
  RotateCcw,
  RefreshCw,
  Sliders,
  Database,
  Copy,
  AlertTriangle,
  Edit2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Palette,
  ArrowLeft,
} from 'lucide-react';
import { EstimationThemeModal } from './EstimationThemeModal';
import { syncCrmLeadStatusOnEstimation } from '../lib/erpStore';
import {
  ESTIMATION_THEME_EVENT,
  getAllEstimationThemes,
  loadEstimationThemePreferences,
  resolveEstimationTheme,
  saveEstimationThemePreferences,
} from '../lib/estimationThemes';
import type {
  EstimationTheme,
  EstimationThemePreferences,
  PdfOrientation,
} from '../lib/estimationThemes';
import { usePriceMaster } from '../context/PriceMasterContext';
import {
  loadWhatsAppApiConfig,
  isWhatsAppApiReady,
  normalizeWhatsAppPhone,
  sendQuotationPdfViaWhatsAppApi,
} from '../lib/whatsappApi';
import {
  exportExactPrintDomToVectorPdf,
  generateThemedQuotationPdfBytes,
} from '../lib/quotationPdfExport';
import {
  ERP_UPDATE_EVENT,
  canUserAccessRecord,
  getActiveFirmSettings,
  getActiveUser,
  isAdminUser,
  loadErpState,
} from '../lib/erpStore';
import type {
  SavedCustomProduct,
  FixedPriceMasterState,
  SavedEstimationRecord,
} from '../types/priceMaster';
import type { ProductCategory, QuotationLineItem, QuotationMeta, ShutterType } from '../types/quotation';
import { calculateItemPrice, formatStandardCatalogProductTitle, generateWindowName } from '../lib/calculator';
import { W02W_CATALOG, DOOR_FRAME_BASE_CATALOG } from '../data/pricing';
import { NumericInput } from './NumericInput';

export interface Nmf01RowAccessory {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface Nmf01Row {
  id: string;
  sourceItemId?: string;
  catalogCode?: string;
  catalogCategory?: ProductCategory;
  shutterType?: ShutterType;
  panelCount?: number;
  doorSection?: string;
  withSill?: boolean;
  name: string;
  width: number;
  height: number;
  qty: number;
  price: number;
  basePrice?: number;
  marginPct?: number;
  marginAmount?: number;
  accessoriesNote?: string;
  accessoriesList?: Nmf01RowAccessory[];
}

export interface Nmf01Draft {
  estNo: string;
  client: string;
  phone: string;
  location: string;
  sales: string;
  date: string;
  termsTitle: string;
  termsItems?: string[];
  discount: number;
  discountAmount: number;
  roundOff: boolean;
  description: string;
  imageDataUrl?: string;
  imageName?: string;
  documentName?: string;
  items: Nmf01Row[];
}

export const NMF01_DRAFT_STORAGE_KEY = 'NMF01_DRAFT';
export const NMF01_TERMS_PRESETS_KEY = 'NMF01_TERMS_PRESETS_V1';

export const DEFAULT_NMF01_TERMS: Record<string, string[]> = {
  'T01 - Terms & Conditions': [
    'Material Specification\nAll fabrication work will be carried out using 16 Gauge (120 GSM) Tata GI Sheets.',
    'Advance Payment\nA 60% advance payment of the total order value is required upon order confirmation, with the balance payable before dispatch.',
    'Frame Specification\nStandard window frames will be fabricated using 4" × 2½" sections unless otherwise specified.',
    'Glass Beading\n10 mm L-shaped Tata GI (16 Gauge) glass beading will be used for secure and neat glass fitting.',
    'Hinges\nAll hinges will be premium quality stainless steel, properly welded at both top and bottom for maximum durability.',
    'Modifications & Extra Scope\nAny additional work, modifications, or deviations from the agreed scope will be charged additionally upon client approval.',
    'Validity\nThis quotation is valid for a period of 7 days from the date of issue.',
  ],
  'T02 - Custom Fabrication Terms': [
    'Material Specification - Custom section & 16 Gauge (120 GSM) GI Sheets as approved.',
    'Advance Payment - 60% advance with order confirmation, 40% before dispatch.',
    'Transportation & Unloading charges extra as actuals unless specified.',
    'Project Timeline: Completion within 15-20 working days from receipt of advance.',
    'Quote valid for 7 days from issue date.',
  ],
};

export function loadCustomTermsPresets(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(NMF01_TERMS_PRESETS_KEY);
    if (!raw) return { ...DEFAULT_NMF01_TERMS };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_NMF01_TERMS,
        ...parsed,
      };
    }
  } catch {
    // fallback
  }
  return { ...DEFAULT_NMF01_TERMS };
}

export function saveCustomTermsPresets(presets: Record<string, string[]>): void {
  try {
    localStorage.setItem(NMF01_TERMS_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore
  }
}

export function cleanAccessoryDisplayName(name: string): string {
  return name
    .replace(/\s*@\s*₹[^)]+/gi, '')
    .replace(/\s*\(₹[\d,]+(?:\.\d+)?\)/gi, '')
    .replace(/\s*\(\d+\s*rungs?\)/gi, '')
    .replace(/\s*\(\d+(?:\.\d+)?\s*sq\.?ft\)/gi, '')
    .replace(/\s*×\s*1(?=\s*(?:•|$))/g, '')
    .trim();
}

export function formatSingleAccessoryLabel(acc: Nmf01RowAccessory): string {
  const cleanName = cleanAccessoryDisplayName(acc.name);
  const isGrillOrProfileAddon =
    acc.id === 'ss304_mesh' ||
    acc.id.startsWith('grill_') ||
    acc.id === 'fertech_poli' ||
    acc.id === 'patta_kambi';
  if (isGrillOrProfileAddon || acc.qty <= 1) {
    return cleanName;
  }
  return `${cleanName} × ${acc.qty}`;
}

export function formatAccessoriesNote(list?: Nmf01RowAccessory[]): string {
  if (!list || list.length === 0) return '';
  return list
    .filter((a) => a.qty > 0)
    .map((a) => formatSingleAccessoryLabel(a))
    .join(' • ');
}

export function createEmptyNmf01Row(overrides?: Partial<Omit<Nmf01Row, 'id'>>): Nmf01Row {
  return {
    id: `nmf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceItemId: overrides?.sourceItemId,
    catalogCode: overrides?.catalogCode,
    catalogCategory: overrides?.catalogCategory,
    shutterType: overrides?.shutterType,
    panelCount: overrides?.panelCount,
    doorSection: overrides?.doorSection,
    withSill: overrides?.withSill,
    name: overrides?.name ?? '',
    width: overrides?.width ?? 0,
    height: overrides?.height ?? 0,
    qty: overrides?.qty ?? 1,
    price: overrides?.price ?? 0,
    basePrice: overrides?.basePrice,
    marginPct: overrides?.marginPct,
    marginAmount: overrides?.marginAmount,
    accessoriesNote: overrides?.accessoriesNote,
    accessoriesList: overrides?.accessoriesList,
  };
}

/**
 * Merges a repeated item (same name, width, height, unit price & accessories)
 * by increasing its quantity instead of creating a duplicate row.
 */
export function mergeOrAppendNmf01Row(
  existingItems: Nmf01Row[],
  incoming: Nmf01Row
): { items: Nmf01Row[]; merged: boolean; newQty: number } {
  const isOnlyBlankRow =
    existingItems.length === 1 &&
    !existingItems[0].name.trim() &&
    existingItems[0].width === 0 &&
    existingItems[0].height === 0 &&
    existingItems[0].price === 0;

  if (isOnlyBlankRow) {
    return { items: [incoming], merged: false, newQty: Number(incoming.qty) || 1 };
  }

  const norm = (s?: string) => (s || '').trim().toLowerCase();
  const incName = norm(incoming.name);
  const incAcc = norm(incoming.accessoriesNote);
  const incW = Number(incoming.width) || 0;
  const incH = Number(incoming.height) || 0;
  const incP = Number(incoming.price) || 0;
  const incQty = Number(incoming.qty) || 1;

  if (incName) {
    const matchIdx = existingItems.findIndex(
      (r) =>
        norm(r.name) === incName &&
        (Number(r.width) || 0) === incW &&
        (Number(r.height) || 0) === incH &&
        Math.abs((Number(r.price) || 0) - incP) < 0.01 &&
        norm(r.accessoriesNote) === incAcc
    );

    if (matchIdx !== -1) {
      const updatedQty = (Number(existingItems[matchIdx].qty) || 0) + incQty;
      const nextItems = existingItems.map((r, idx) =>
        idx === matchIdx ? { ...r, qty: updatedQty } : r
      );
      return { items: nextItems, merged: true, newQty: updatedQty };
    }
  }

  return { items: [...existingItems, incoming], merged: false, newQty: incQty };
}

export function quotationItemToNmf01Row(item: QuotationLineItem): Nmf01Row {
  const alreadyHasCode = item.title.toUpperCase().includes(item.code.toUpperCase());
  const accList: Nmf01RowAccessory[] = [];

  if (item.breakdown?.accessoriesList && item.breakdown.accessoriesList.length > 0) {
    for (const acc of item.breakdown.accessoriesList) {
      accList.push({
        id: acc.id,
        name: acc.name,
        qty: acc.qty,
        unitPrice: acc.unitPrice,
        total: acc.total,
      });
    }
  }
  if (item.breakdown?.ss304Enabled && item.breakdown.ss304Total > 0) {
    accList.push({
      id: 'ss304_mesh',
      name: 'SS304 Square Tube',
      qty: 1,
      unitPrice: item.breakdown.ss304Total,
      total: item.breakdown.ss304Total,
    });
  }
  if (item.breakdown?.extraGrillBreakdowns && item.breakdown.extraGrillBreakdowns.length > 0) {
    for (const g of item.breakdown.extraGrillBreakdowns) {
      if (g.total > 0) {
        accList.push({
          id: `grill_${g.key}`,
          name: g.label,
          qty: 1,
          unitPrice: g.total,
          total: g.total,
        });
      }
    }
  }
  if (item.breakdown?.fertechPoliEnabled && (item.breakdown.fertechPoliTotal || 0) > 0) {
    const fTotal = item.breakdown.fertechPoliTotal || 0;
    accList.push({
      id: 'fertech_poli',
      name: `Custom Polipipe (${item.breakdown.fertechPoliShutters || 1} Shutter)`,
      qty: 1,
      unitPrice: fTotal,
      total: fTotal,
    });
  }
  if (item.breakdown?.pattaKambiEnabled && (item.breakdown.pattaKambiAmount || 0) > 0) {
    const pkAmt = item.breakdown.pattaKambiAmount || 0;
    accList.push({
      id: 'patta_kambi',
      name: 'Patta Kambi',
      qty: 1,
      unitPrice: pkAmt,
      total: pkAmt,
    });
  }

  const accessoriesNote = formatAccessoriesNote(accList);
  const marginPct = Number(item.breakdown?.priceIncreasePercentage || 0);
  const marginAmount = Number((item.breakdown?.priceIncreaseAmount || 0).toFixed(2));
  const basePrice = Number(Math.max(0, item.unitPrice - marginAmount).toFixed(2));

  return {
    id: `nmf-q-${item.id}`,
    sourceItemId: item.id,
    catalogCode: item.code,
    catalogCategory: item.category,
    shutterType: item.shutterType,
    panelCount: item.panelCount,
    doorSection: item.doorSection,
    withSill: item.withSill,
    name:
      alreadyHasCode || item.category === 'custom' || item.code === 'CUSTOM'
        ? item.title
        : `${item.title} (${item.code})`,
    width: item.width,
    height: item.height,
    qty: item.quantity,
    price: Number(item.unitPrice.toFixed(2)),
    basePrice,
    marginPct,
    marginAmount,
    accessoriesNote: accessoriesNote || undefined,
    accessoriesList: accList.length > 0 ? accList : undefined,
  };
}

export function createDefaultNmf01Draft(): Nmf01Draft {
  const presets = loadCustomTermsPresets();
  const defaultTitle = 'T01 - Terms & Conditions';
  const currentUserName = getActiveUser(loadErpState()).name || '';
  return {
    estNo: 'NMF 01',
    client: '',
    phone: '',
    location: '',
    sales: currentUserName,
    date: new Date().toISOString().slice(0, 10),
    termsTitle: defaultTitle,
    termsItems: [...(presets[defaultTitle] || DEFAULT_NMF01_TERMS[defaultTitle])],
    discount: 0,
    discountAmount: 0,
    roundOff: true,
    description: '',
    items: [createEmptyNmf01Row()],
  };
}

export function loadNmf01Draft(): Nmf01Draft {
  try {
    const raw = localStorage.getItem(NMF01_DRAFT_STORAGE_KEY);
    if (!raw) return createDefaultNmf01Draft();
    const parsed = JSON.parse(raw);
    const items: Nmf01Row[] = Array.isArray(parsed.items) && parsed.items.length > 0
      ? parsed.items.map((item: Partial<Nmf01Row>, idx: number) => ({
        id: item.id || `nmf-loaded-${idx}-${Date.now()}`,
        sourceItemId: item.sourceItemId,
        catalogCode: item.catalogCode,
        catalogCategory: item.catalogCategory,
        shutterType: item.shutterType,
        panelCount: item.panelCount,
        doorSection: item.doorSection,
        withSill: item.withSill,
        name: String(item.name ?? ''),
        width: Number(item.width) || 0,
        height: Number(item.height) || 0,
        qty: Number(item.qty ?? 1) || 0,
        price: Number(item.price) || 0,
        basePrice: item.basePrice !== undefined ? Number(item.basePrice) : undefined,
        marginPct: item.marginPct !== undefined ? Number(item.marginPct) : undefined,
        marginAmount: item.marginAmount !== undefined ? Number(item.marginAmount) : undefined,
        accessoriesNote: item.accessoriesNote,
        accessoriesList: Array.isArray(item.accessoriesList) ? item.accessoriesList : undefined,
      }))
      : [createEmptyNmf01Row()];

    const normalizedEstNo =
      !parsed.estNo || /^NMF01-0+\d+$/i.test(String(parsed.estNo).trim())
        ? 'NMF 01'
        : String(parsed.estNo);

    const termsTitle = parsed.termsTitle || 'T01 - Terms & Conditions';
    const presets = loadCustomTermsPresets();
    const termsItems = Array.isArray(parsed.termsItems)
      ? parsed.termsItems.map((t: unknown) => String(t ?? ''))
      : [...(presets[termsTitle] || DEFAULT_NMF01_TERMS[termsTitle] || DEFAULT_NMF01_TERMS['T01 - Terms & Conditions'])];

    return {
      estNo: normalizedEstNo,
      client: parsed.client || '',
      phone: parsed.phone || '',
      location: parsed.location || '',
      sales: parsed.sales || '',
      date: parsed.date || new Date().toISOString().slice(0, 10),
      termsTitle,
      termsItems,
      discount: Number(parsed.discount) || 0,
      discountAmount: Number(parsed.discountAmount) || 0,
      roundOff: parsed.roundOff !== undefined ? Boolean(parsed.roundOff) : true,
      description: parsed.description || '',
      imageDataUrl: parsed.imageDataUrl,
      imageName: parsed.imageName,
      documentName: parsed.documentName,
      items,
    };
  } catch {
    return createDefaultNmf01Draft();
  }
}

export function saveNmf01Draft(draft: Nmf01Draft): void {
  try {
    localStorage.setItem(NMF01_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch (err) {
    console.warn('Could not save NMF01 draft to localStorage:', err);
  }
}

export function computeNmf01Totals(draft: Nmf01Draft) {
  let subtotal = 0;
  let totalQty = 0;
  for (const row of draft.items) {
    const q = Number(row.qty) || 0;
    const p = Number(row.price) || 0;
    subtotal += q * p;
    totalQty += q;
  }
  const percentDiscount = (subtotal * (Number(draft.discount) || 0)) / 100;
  const fixedDiscount = Number(draft.discountAmount) || 0;
  // Discount (%) and Discount (₹) are linked representations of the same discount
  const totalDiscount = fixedDiscount > 0 ? fixedDiscount : percentDiscount;
  let grandTotal = Math.max(0, subtotal - totalDiscount);
  if (draft.roundOff) {
    grandTotal = Math.round(grandTotal);
  }
  return {
    totalQty,
    subtotal,
    percentDiscount,
    fixedDiscount,
    totalDiscount,
    grandTotal,
  };
}

const fmtINR = (val: number) =>
  val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const EMPTY_ACCESSORIES = {
  boxPartition: 0,
  splitPartition: 0,
  louverDesign: 0,
  checkDesign: 0,
  simpleDesign: 0,
};

interface StandardCatalogPreset {
  code: string;
  label: string;
  category: ProductCategory;
  panelCount: number;
  width: number;
  height: number;
  shutterType: ShutterType;
  doorSection?: string;
  withSill?: boolean;
}

export const STANDARD_CATALOG_PRESETS: StandardCatalogPreset[] = [
  { code: 'W1', label: generateWindowName('W1'), category: 'window', panelCount: 1, width: 60, height: 140, shutterType: 'with_shutter' },
  { code: 'W1A', label: generateWindowName('W1A'), category: 'window', panelCount: 1, width: 60, height: 140, shutterType: 'with_shutter' },
  { code: 'W1B', label: generateWindowName('W1B'), category: 'window', panelCount: 1, width: 60, height: 140, shutterType: 'with_shutter' },
  { code: 'W2', label: generateWindowName('W2'), category: 'window', panelCount: 2, width: 100, height: 140, shutterType: 'with_shutter' },
  { code: 'W2A', label: generateWindowName('W2A'), category: 'window', panelCount: 2, width: 100, height: 140, shutterType: 'with_shutter' },
  { code: 'W2B', label: generateWindowName('W2B'), category: 'window', panelCount: 2, width: 100, height: 140, shutterType: 'with_shutter' },
  { code: 'W2C', label: generateWindowName('W2C'), category: 'window', panelCount: 2, width: 100, height: 140, shutterType: 'with_shutter' },
  { code: 'W3', label: generateWindowName('W3'), category: 'window', panelCount: 3, width: 150, height: 140, shutterType: 'with_shutter' },
  { code: 'W3A', label: generateWindowName('W3A'), category: 'window', panelCount: 3, width: 150, height: 140, shutterType: 'with_shutter' },
  { code: 'W3B', label: generateWindowName('W3B'), category: 'window', panelCount: 3, width: 150, height: 140, shutterType: 'with_shutter' },
  { code: 'W3C', label: generateWindowName('W3C'), category: 'window', panelCount: 3, width: 150, height: 140, shutterType: 'with_shutter' },
  { code: 'W3D', label: generateWindowName('W3D'), category: 'window', panelCount: 3, width: 150, height: 140, shutterType: 'with_shutter' },
  { code: 'W4', label: generateWindowName('W4'), category: 'window', panelCount: 4, width: 200, height: 140, shutterType: 'with_shutter' },
  { code: 'W4A', label: generateWindowName('W4A'), category: 'window', panelCount: 4, width: 200, height: 140, shutterType: 'with_shutter' },
  { code: 'W4B', label: generateWindowName('W4B'), category: 'window', panelCount: 4, width: 200, height: 140, shutterType: 'with_shutter' },
  { code: 'W4C', label: generateWindowName('W4C'), category: 'window', panelCount: 4, width: 200, height: 140, shutterType: 'with_shutter' },
  { code: 'W4D', label: generateWindowName('W4D'), category: 'window', panelCount: 4, width: 200, height: 140, shutterType: 'with_shutter' },
  { code: 'W5', label: generateWindowName('W5'), category: 'window', panelCount: 5, width: 250, height: 140, shutterType: 'with_shutter' },
  { code: 'W5A', label: generateWindowName('W5A'), category: 'window', panelCount: 5, width: 250, height: 140, shutterType: 'with_shutter' },
  { code: 'W5B', label: generateWindowName('W5B'), category: 'window', panelCount: 5, width: 250, height: 140, shutterType: 'with_shutter' },
  { code: 'W5C', label: generateWindowName('W5C'), category: 'window', panelCount: 5, width: 250, height: 140, shutterType: 'with_shutter' },
  { code: 'W5D', label: generateWindowName('W5D'), category: 'window', panelCount: 5, width: 250, height: 140, shutterType: 'with_shutter' },
  { code: 'W6', label: generateWindowName('W6'), category: 'window', panelCount: 6, width: 300, height: 140, shutterType: 'with_shutter' },
  { code: 'W7', label: generateWindowName('W7'), category: 'window', panelCount: 7, width: 350, height: 140, shutterType: 'with_shutter' },
  { code: 'W8', label: generateWindowName('W8'), category: 'window', panelCount: 8, width: 400, height: 140, shutterType: 'with_shutter' },
  { code: 'W9', label: generateWindowName('W9'), category: 'window', panelCount: 9, width: 450, height: 140, shutterType: 'with_shutter' },
  { code: 'W10', label: generateWindowName('W10'), category: 'window', panelCount: 10, width: 500, height: 140, shutterType: 'with_shutter' },
  { code: 'KW2', label: 'KW2 (4"×2½") – Double Panel Kitchen Window With Shutters', category: 'kitchen_window', panelCount: 2, width: 100, height: 100, shutterType: 'with_shutter' },
  { code: 'KW3', label: 'KW3 (4"×2½") – Triple Panel Kitchen Window With Shutters', category: 'kitchen_window', panelCount: 3, width: 150, height: 100, shutterType: 'with_shutter' },
  { code: 'FW3', label: 'FW3 (4"×2½") – Triple Panel French Window With Shutters', category: 'french_window', panelCount: 3, width: 150, height: 210, shutterType: 'with_shutter' },
  { code: 'V1', label: 'V1 (4"×2½") – Single Panel Ventilator With Shutter', category: 'ventilator', panelCount: 1, width: 60, height: 45, shutterType: 'with_shutter' },
  { code: 'V2', label: 'V2 (4"×2½") – Double Panel Ventilator With Shutter', category: 'ventilator', panelCount: 2, width: 70, height: 50, shutterType: 'with_shutter' },
  { code: 'VF', label: 'VF (4"×2½") – Ventilator with Fan Provision With Shutter', category: 'ventilator', panelCount: 1, width: 60, height: 45, shutterType: 'with_shutter' },
  { code: 'D1', label: 'D1 (4"×2½") – Door Frame Without Sill', category: 'door_frame', panelCount: 1, width: 100, height: 210, shutterType: 'without_shutter', doorSection: '4"x2½"', withSill: false },
  { code: 'DS', label: 'DS (4"×2½") – Door Frame With Sill', category: 'door_frame', panelCount: 1, width: 100, height: 210, shutterType: 'without_shutter', doorSection: '4"x2½"', withSill: true },
  { code: 'MD', label: 'MD (6"×4") – Main Door Frame Without Sill', category: 'door_frame', panelCount: 1, width: 110, height: 210, shutterType: 'without_shutter', doorSection: '6"x4"', withSill: false },
];

export function computeCatalogRowPricing(
  params: {
    category: ProductCategory;
    code: string;
    panelCount: number;
    width: number;
    height: number;
    shutterType: ShutterType;
    doorSection?: string;
    withSill?: boolean;
    priceIncreasePercentage?: number;
  },
  rates: FixedPriceMasterState
): { basePrice: number; finalPrice: number; marginAmount: number } {
  const pct =
    params.priceIncreasePercentage && params.priceIncreasePercentage > 0
      ? Math.min(99.99, params.priceIncreasePercentage)
      : 0;
  const breakdown = calculateItemPrice({
    category: params.category,
    code: params.code,
    panelCount: params.panelCount,
    width: Math.max(10, params.width),
    height: Math.max(10, params.height),
    shutterType: params.shutterType,
    doorSection: params.doorSection,
    withSill: params.withSill,
    ss304Enabled: false,
    ss304Rate: rates.ss304Rate || 150,
    accessories: EMPTY_ACCESSORIES,
    quantity: 1,
    priceIncreasePercentage: pct,
    priceMaster: rates,
  });
  const finalPrice = Number(breakdown.finalUnitPrice.toFixed(2));
  const baseBreakdown =
    pct > 0
      ? calculateItemPrice({
          category: params.category,
          code: params.code,
          panelCount: params.panelCount,
          width: Math.max(10, params.width),
          height: Math.max(10, params.height),
          shutterType: params.shutterType,
          doorSection: params.doorSection,
          withSill: params.withSill,
          ss304Enabled: false,
          ss304Rate: rates.ss304Rate || 150,
          accessories: EMPTY_ACCESSORIES,
          quantity: 1,
          priceIncreasePercentage: 0,
          priceMaster: rates,
        })
      : breakdown;
  const basePrice = Number(baseBreakdown.finalUnitPrice.toFixed(2));
  const marginAmount = Number(Math.max(0, finalPrice - basePrice).toFixed(2));
  return { basePrice, finalPrice, marginAmount };
}

function getEffectiveRowMarginPct(row?: {
  marginPct?: number;
  basePrice?: number;
  price?: number;
}): number {
  if (!row) return 0;
  if (row.marginPct !== undefined && Number(row.marginPct) > 0) {
    return Math.min(99.99, Number(row.marginPct));
  }
  const base = Number(row.basePrice) || 0;
  const sell = Number(row.price) || 0;
  if (base > 0 && sell > base) {
    return Math.min(99.99, Number((((sell - base) / sell) * 100).toFixed(2)));
  }
  return 0;
}

function computeCatalogRowPrice(
  params: {
    category: ProductCategory;
    code: string;
    panelCount: number;
    width: number;
    height: number;
    shutterType: ShutterType;
    doorSection?: string;
    withSill?: boolean;
    priceIncreasePercentage?: number;
  },
  rates: FixedPriceMasterState
): number {
  return computeCatalogRowPricing(params, rates).finalPrice;
}

function matchStandardCatalogByInput(rawInput: string): StandardCatalogPreset | null {
  const q = rawInput.trim().toUpperCase();
  if (!q) return null;

  // 1. Exact code match (e.g. "W3", "W2", "D1", "V1")
  const exact = STANDARD_CATALOG_PRESETS.find((p) => p.code.toUpperCase() === q);
  if (exact) return exact;

  // 2. Datalist label match or code prefix (including W1A..W10D & FW1A..FW10D partition variants)
  const codePrefixMatch = q.match(/^(KW\d+|FW\d+[A-D]?|W\d+[A-D]?|V1|V2|VF|D1|DS|MD)\b/);
  if (codePrefixMatch) {
    const matchedCode = codePrefixMatch[1];
    const dimMatch = q.match(/(\d+(?:\.\d+)?)\s*[X×]\s*(\d+(?:\.\d+)?)/);
    const preset = STANDARD_CATALOG_PRESETS.find((p) => p.code === matchedCode);
    if (preset) {
      if (dimMatch) {
        return {
          ...preset,
          width: parseFloat(dimMatch[1]) || preset.width,
          height: parseFloat(dimMatch[2]) || preset.height,
        };
      }
      return preset;
    }
    // Dynamic W1..W10+ & FW1..FW10+ partition variant (A–D) support, e.g., W3C, FW3D
    const wVariantMatch = matchedCode.match(/^(FW|W)(\d+)([A-D]?)$/);
    if (wVariantMatch) {
      const prefix = wVariantMatch[1];
      const n = Math.max(1, parseInt(wVariantMatch[2], 10));
      const variant = wVariantMatch[3] || '';
      const fullCode = `${prefix}${n}${variant}`;
      const isFrench = prefix === 'FW';
      const defaultW = n <= 4 ? ([60, 100, 150, 200][n - 1] ?? 150) : 200 + (n - 4) * 50;
      const defaultH = isFrench ? 180 : 140;
      return {
        code: fullCode,
        label: generateWindowName(fullCode),
        category: isFrench ? 'french_window' : 'window',
        panelCount: n,
        width: dimMatch ? parseFloat(dimMatch[1]) || defaultW : defaultW,
        height: dimMatch ? parseFloat(dimMatch[2]) || defaultH : defaultH,
        shutterType: 'with_shutter',
      };
    }
  }

  return null;
}

export function getNextEstimationNumberFromList(list: SavedEstimationRecord[]): string {
  let maxNum = 0;
  for (const est of list) {
    const m = est.estNo.match(/^NMF\s+(\d+)$/i) || est.estNo.match(/^NMF(\d+)$/i);
    if (m) {
      maxNum = Math.max(maxNum, parseInt(m[1], 10));
    } else {
      const legacy = est.estNo.match(/^NMF01-(\d+)$/i);
      if (legacy) {
        maxNum = Math.max(maxNum, parseInt(legacy[1], 10));
      }
    }
  }
  const next = maxNum + 1;
  return `NMF ${String(next).padStart(2, '0')}`;
}

export function savedEstimationToNmf01Draft(
  rec: SavedEstimationRecord,
  list: SavedEstimationRecord[],
  asCopy = false
): Nmf01Draft {
  const presets = loadCustomTermsPresets();
  const termsTitle = rec.termsTitle || 'T01 - Terms & Conditions';
  return {
    estNo: asCopy ? getNextEstimationNumberFromList(list) : rec.estNo,
    client: rec.client,
    phone: rec.phone,
    location: rec.location,
    sales: rec.sales,
    date: asCopy ? new Date().toISOString().slice(0, 10) : rec.date,
    termsTitle,
    termsItems:
      Array.isArray(rec.termsItems) && rec.termsItems.length > 0
        ? [...rec.termsItems]
        : [...(presets[termsTitle] || DEFAULT_NMF01_TERMS[termsTitle] || DEFAULT_NMF01_TERMS['T01 - Terms & Conditions'])],
    discount: rec.discount || 0,
    discountAmount: rec.discountAmount || 0,
    roundOff: rec.roundOff ?? true,
    description: rec.description || '',
    imageDataUrl: rec.imageDataUrl,
    imageName: rec.imageName,
    documentName: rec.documentName,
    items: JSON.parse(JSON.stringify(rec.items || [])),
  };
}

interface Nmf01EstimationTabProps {
  draft: Nmf01Draft;
  onChangeDraft: (updater: Nmf01Draft | ((prev: Nmf01Draft) => Nmf01Draft)) => void;
  onPrint: () => void;
  standardItems?: QuotationLineItem[];
  standardMeta?: QuotationMeta;
  onSwitchToStandardMode?: () => void;
  onAfterSaveResetQuote?: () => void;
  activeSavedEstimationId?: string | null;
  onChangeActiveSavedEstimationId?: (id: string | null) => void;
  onOpenSavedEstimationsTab?: () => void;
  onEditRowInStandardCatalog?: (row: Nmf01Row) => void;
  onBackToCrm?: () => void;
  /** Optional isolated save handler (e.g. for Freelancer Portal) */
  onCustomSaveEstimation?: (payload: {
    id?: string;
    draft: Nmf01Draft;
    totals: {
      totalQty: number;
      totalItemDiscount: number;
      subtotal: number;
      orderDiscAmt: number;
      roundOffDiff: number;
      grandTotal: number;
    };
  }) => { nextEstNo?: string };
}

export const Nmf01EstimationTab: React.FC<Nmf01EstimationTabProps> = ({
  draft,
  onChangeDraft,
  onPrint,
  standardItems = [],
  standardMeta,
  onSwitchToStandardMode,
  onAfterSaveResetQuote,
  activeSavedEstimationId: controlledSavedId,
  onChangeActiveSavedEstimationId,
  onOpenSavedEstimationsTab,
  onEditRowInStandardCatalog,
  onBackToCrm,
  onCustomSaveEstimation,
}) => {
  const {
    savedCustomProducts,
    rates,
    savedEstimations,
    saveEstimationToDb,
  } = usePriceMaster();
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const clientChoiceRef = useRef<HTMLDivElement | null>(null);
  const [grillOrientation, setGrillOrientation] = useState<'horizontally' | 'vertically'>('horizontally');
  const [clientChoiceError, setClientChoiceError] = useState<boolean>(false);
  const [clientSuggestOpen, setClientSuggestOpen] = useState<boolean>(false);

  const descText = draft.description || '';
  const hasNoneChoice = descText.includes('Client Choice: None of the above.');
  const hasGrillChoice = descText.includes('The grill fabrication project uses ') || hasNoneChoice;
  const hasSquareGrill =
    descText.includes('Square Rod installed') ||
    descText.includes('Square Pipe installed') ||
    descText.includes('SS 304 Square Pipe installed');
  const hasCuttingChoice = descText.includes('Cutting Type:');
  const isClientChoiceComplete = hasGrillChoice && (!hasSquareGrill || hasCuttingChoice);

  const validateClientChoiceBeforeSave = (): boolean => {
    const validItems = (draft.items || []).filter(
      (r) => r.name.trim().length > 0 || (Number(r.unitPrice) || 0) > 0
    );
    if (validItems.length === 0) {
      showToast('Add at least one product item before saving the Estimation!');
      return false;
    }
    if (isClientChoiceComplete) {
      setClientChoiceError(false);
      return true;
    }
    setClientChoiceError(true);
    showToast(
      hasSquareGrill && !hasCuttingChoice
        ? 'Please select Cutting Type (Square / Diamond Cutting) for Square items!'
        : 'Please select Client Choice (Grill) before saving!'
    );
    clientChoiceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  };
  const [selectedSavedId, setSelectedSavedId] = useState<string>('');
  const [selectedCatalogCode, setSelectedCatalogCode] = useState<string>('');
  const [catalogShutterType, setCatalogShutterType] = useState<ShutterType>('with_shutter');
  const [toast, setToast] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [internalSavedId, setInternalSavedId] = useState<string | null>(null);
  const activeSavedEstimationId =
    controlledSavedId !== undefined ? controlledSavedId : internalSavedId;
  const setActiveSavedEstimationId = (id: string | null) => {
    setInternalSavedId(id);
    onChangeActiveSavedEstimationId?.(id);
  };
  const [duplicateEstConfirm, setDuplicateEstConfirm] = useState<SavedEstimationRecord | null>(null);
  const [termsPresets, setTermsPresets] = useState<Record<string, string[]>>(() => loadCustomTermsPresets());
  const [isEditingTerms, setIsEditingTerms] = useState<boolean>(true);
  const [showAddTermsPreset, setShowAddTermsPreset] = useState<boolean>(false);
  const [newTermsPresetName, setNewTermsPresetName] = useState<string>('');
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);
  const [themePrefs, setThemePrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );

  const handleUpdateThemePrefs = (next: EstimationThemePreferences) => {
    setThemePrefs(next);
    saveEstimationThemePreferences(next);
  };

  const allThemes = getAllEstimationThemes(themePrefs);
  const appTheme = resolveEstimationTheme(themePrefs.appThemeId, themePrefs);
  const pdfTheme = resolveEstimationTheme(themePrefs.pdfThemeId, themePrefs);

  const appThemeVars = {
    '--nmf-primary': appTheme.primary,
    '--nmf-secondary': appTheme.secondary,
    '--nmf-page-bg': appTheme.pageBg,
    '--nmf-card-bg': appTheme.cardBg,
    '--nmf-header-bg': appTheme.headerBg,
    '--nmf-header-text': appTheme.headerText,
    '--nmf-text': appTheme.textColor,
    '--nmf-muted': appTheme.mutedText,
    '--nmf-input-bg': appTheme.inputBg,
    '--nmf-table-header-bg': appTheme.tableHeaderBg,
    '--nmf-table-header-text': appTheme.tableHeaderText,
    '--nmf-border': appTheme.borderColor,
    '--nmf-grand-bg': appTheme.grandTotalBg,
    '--nmf-grand-text': appTheme.grandTotalText,
    '--nmf-grand-label': appTheme.grandTotalLabel,
    '--nmf-font': appTheme.fontFamily,
    '--nmf-font-size': `${appTheme.fontSize}px`,
  } as React.CSSProperties;
  const [draggedRowIndex, setDraggedRowIndex] = useState<number | null>(null);
  const [dragOverRowIndex, setDragOverRowIndex] = useState<number | null>(null);

  // Auto-fill Sales Representative with the currently logged-in user's name
  useEffect(() => {
    const syncLoggedInSalesRep = () => {
      const activeUserName = getActiveUser(loadErpState()).name || '';
      if (!activeUserName) return;
      if (!activeSavedEstimationId || !draft.sales.trim()) {
        if (draft.sales !== activeUserName) {
          onChangeDraft((prev) => ({ ...prev, sales: activeUserName }));
        }
      }
    };
    syncLoggedInSalesRep();
    window.addEventListener(ERP_UPDATE_EVENT, syncLoggedInSalesRep);
    return () => window.removeEventListener(ERP_UPDATE_EVENT, syncLoggedInSalesRep);
  }, [activeSavedEstimationId]);

  const totals = computeNmf01Totals(draft);
  const termsList =
    draft.termsItems && draft.termsItems.length > 0
      ? draft.termsItems
      : termsPresets[draft.termsTitle] || DEFAULT_NMF01_TERMS['T01 - Terms & Conditions'];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const updateField = <K extends keyof Nmf01Draft>(key: K, value: Nmf01Draft[K]) => {
    onChangeDraft((prev) => ({ ...prev, [key]: value }));
  };

  const getNextTermsCodePrefix = () => {
    let maxNum = 2;
    for (const key of Object.keys(termsPresets)) {
      const m = key.match(/^T(\d+)/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    }
    return `T${String(maxNum + 1).padStart(2, '0')} - `;
  };

  const handleCreateTermsPreset = () => {
    const cleanName = newTermsPresetName.trim();
    if (!cleanName) {
      showToast('Please enter a name for the new Terms & Conditions preset.');
      return;
    }
    if (termsPresets[cleanName]) {
      showToast(`"${cleanName}" already exists. Choose a different name.`);
      return;
    }
    const starterItems =
      termsList.filter((t) => t.trim().length > 0).length > 0
        ? [...termsList.filter((t) => t.trim().length > 0)]
        : [''];
    const updatedPresets = {
      ...termsPresets,
      [cleanName]: starterItems,
    };
    setTermsPresets(updatedPresets);
    saveCustomTermsPresets(updatedPresets);
    onChangeDraft((prev) => ({
      ...prev,
      termsTitle: cleanName,
      termsItems: starterItems,
    }));
    setNewTermsPresetName('');
    setShowAddTermsPreset(false);
    setIsEditingTerms(true);
    showToast(`Added new Terms preset: "${cleanName}"!`);
  };

  const handleDeleteTermsPreset = (presetTitle: string) => {
    if (DEFAULT_NMF01_TERMS[presetTitle]) {
      showToast('Default T01 / T02 presets cannot be deleted (use Reset instead).');
      return;
    }
    if (!window.confirm(`Delete custom Terms preset "${presetTitle}"?`)) return;
    const updatedPresets = { ...termsPresets };
    delete updatedPresets[presetTitle];
    setTermsPresets(updatedPresets);
    saveCustomTermsPresets(updatedPresets);
    const fallbackTitle = 'T01 - Terms & Conditions';
    const fallbackItems = [...(updatedPresets[fallbackTitle] || DEFAULT_NMF01_TERMS[fallbackTitle])];
    onChangeDraft((prev) => ({
      ...prev,
      termsTitle: fallbackTitle,
      termsItems: fallbackItems,
    }));
    showToast(`Deleted custom Terms preset "${presetTitle}".`);
  };

  const appendOrReplaceBlankRow = (newRow: Nmf01Row) => {
    onChangeDraft((prev) => {
      const { items } = mergeOrAppendNmf01Row(prev.items, newRow);
      return { ...prev, items };
    });
  };

  const handleAddRow = (overrides?: Partial<Omit<Nmf01Row, 'id'>>) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyNmf01Row(overrides)],
    }));
  };

  const handleAddCatalogPreset = (preset: StandardCatalogPreset, shutter: ShutterType) => {
    const effectiveShutter = preset.category === 'door_frame' ? 'without_shutter' : shutter;
    const unitPrice = computeCatalogRowPrice(
      {
        category: preset.category,
        code: preset.code,
        panelCount: preset.panelCount,
        width: preset.width,
        height: preset.height,
        shutterType: effectiveShutter,
        doorSection: preset.doorSection,
        withSill: preset.withSill,
      },
      rates
    );

    const formattedName = formatStandardCatalogProductTitle({
      category: preset.category,
      code: preset.code,
      panelCount: preset.panelCount,
      shutterType: effectiveShutter,
      doorSection: preset.doorSection,
      withSill: preset.withSill,
    });

    appendOrReplaceBlankRow(
      createEmptyNmf01Row({
        catalogCode: preset.code,
        catalogCategory: preset.category,
        shutterType: effectiveShutter,
        panelCount: preset.panelCount,
        doorSection: preset.doorSection,
        withSill: preset.withSill,
        name: formattedName,
        width: preset.width,
        height: preset.height,
        qty: 1,
        price: unitPrice,
      })
    );
    showToast(`Added ${preset.code} (${preset.width}×${preset.height} cm) @ ₹${fmtINR(unitPrice)}!`);
  };

  const handleSyncFromStandardQuote = () => {
    if (standardItems.length === 0) {
      showToast('No items currently in Standard Catalog Quote. Add items there first!');
      return;
    }

    onChangeDraft((prev) => {
      // Keep any manual custom rows that didn't come from Standard Catalog, and refresh all Standard Catalog rows
      const manualRows = prev.items.filter(
        (r) => !r.sourceItemId && (r.name.trim() || r.price > 0)
      );
      const syncedRows = standardItems.map(quotationItemToNmf01Row);
      return {
        ...prev,
        client: prev.client || standardMeta?.clientName || '',
        phone: prev.phone || standardMeta?.clientPhone || '',
        location: prev.location || standardMeta?.projectLocation || '',
        sales: prev.sales || standardMeta?.salesPerson || '',
        items: [...syncedRows, ...manualRows],
      };
    });
    showToast(`Synced ${standardItems.length} item(s) from Standard Catalog Mode!`);
  };

  const handleAddSavedProduct = (product: SavedCustomProduct) => {
    appendOrReplaceBlankRow(
      createEmptyNmf01Row({
        name: `${product.productName} (${product.frameSize})`,
        width: product.width,
        height: product.height,
        qty: 1,
        price: Number(product.savedFinalPrice.toFixed(2)),
      })
    );
    showToast(`Added "${product.productName}" (₹${fmtINR(product.savedFinalPrice)}) to Estimation!`);
  };

  const handleUpdateRow = (id: string, patch: Partial<Nmf01Row>) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  // Swap any two rows in-place (e.g. SL 1 <-> SL 3, SL 5 <-> SL 6)
  const handleSwapRows = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= draft.items.length ||
      toIndex >= draft.items.length
    ) {
      return;
    }
    onChangeDraft((prev) => {
      const next = [...prev.items];
      const temp = next[fromIndex];
      next[fromIndex] = next[toIndex];
      next[toIndex] = temp;
      return { ...prev, items: next };
    });
    showToast(`Swapped SL No. ${fromIndex + 1} ↔ SL No. ${toIndex + 1}`);
  };

  // Change the item in a specific fixed row (e.g. keep SL No. 2 constant, switch to any Catalog or Saved item)
  const handleReplaceRowItem = (rowId: string, selection: string, slNumber: number) => {
    if (!selection) return;

    if (selection.startsWith('catalog:')) {
      const code = selection.slice('catalog:'.length);
      const preset = STANDARD_CATALOG_PRESETS.find((p) => p.code === code);
      if (!preset) return;
      const existing = draft.items.find((r) => r.id === rowId);
      const currentShutter: ShutterType =
        preset.category === 'door_frame'
          ? 'without_shutter'
          : existing?.shutterType || catalogShutterType;

      const preservedMarginPct = getEffectiveRowMarginPct(existing);
      const pricing = computeCatalogRowPricing(
        {
          category: preset.category,
          code: preset.code,
          panelCount: preset.panelCount,
          width: preset.width,
          height: preset.height,
          shutterType: currentShutter,
          doorSection: preset.doorSection,
          withSill: preset.withSill,
          priceIncreasePercentage: preservedMarginPct,
        },
        rates
      );
      const unitPrice = pricing.finalPrice;

      const formattedName = formatStandardCatalogProductTitle({
        category: preset.category,
        code: preset.code,
        panelCount: preset.panelCount,
        shutterType: currentShutter,
        doorSection: preset.doorSection,
        withSill: preset.withSill,
      });

      handleUpdateRow(rowId, {
        sourceItemId: undefined,
        catalogCode: preset.code,
        catalogCategory: preset.category,
        shutterType: currentShutter,
        panelCount: preset.panelCount,
        doorSection: preset.doorSection,
        withSill: preset.withSill,
        name: formattedName,
        width: preset.width,
        height: preset.height,
        basePrice: pricing.basePrice,
        marginPct: preservedMarginPct > 0 ? preservedMarginPct : undefined,
        marginAmount: pricing.marginAmount > 0 ? pricing.marginAmount : undefined,
        price: unitPrice,
      });
      showToast(`SL No. ${slNumber} changed to ${preset.code} (₹${fmtINR(unitPrice)})`);
      return;
    }

    if (selection.startsWith('saved:')) {
      const savedId = selection.slice('saved:'.length);
      const savedProd = savedCustomProducts.find((p) => p.id === savedId);
      if (!savedProd) return;
      handleUpdateRow(rowId, {
        sourceItemId: undefined,
        catalogCode: undefined,
        catalogCategory: undefined,
        name: `${savedProd.productName} (${savedProd.frameSize})`,
        width: savedProd.width,
        height: savedProd.height,
        price: Number(savedProd.savedFinalPrice.toFixed(2)),
      });
      showToast(`SL No. ${slNumber} changed to "${savedProd.productName}" (₹${fmtINR(savedProd.savedFinalPrice)})`);
      return;
    }

    if (selection === 'custom:clear') {
      handleUpdateRow(rowId, {
        sourceItemId: undefined,
        catalogCode: undefined,
        catalogCategory: undefined,
        name: '',
        width: 0,
        height: 0,
        price: 0,
      });
      showToast(`Cleared SL No. ${slNumber} for custom entry.`);
    }
  };

  const handleAddRowAccessory = (rowId: string, accKey: string, slNumber: number) => {
    if (!accKey) return;
    const row = draft.items.find((r) => r.id === rowId);
    if (!row) return;

    let newAcc: Nmf01RowAccessory | null = null;
    if (accKey === 'boxPartition') {
      const lenInput = window.prompt('Enter Box Partition Length in CM (₹12 / cm):', '80');
      if (lenInput === null) return;
      const cm = Math.max(1, parseFloat(lenInput) || 80);
      const ratePerCm = 12;
      const total = Math.round(cm * ratePerCm);
      newAcc = {
        id: `boxPartition_${cm}_${Date.now()}`,
        name: `Box Partition (${cm}cm)`,
        qty: 1,
        unitPrice: total,
        total,
      };
    } else if (accKey === 'splitPartition') {
      const unitPrice = rates.accessories?.splitPartition ?? 400;
      newAcc = { id: `split_${Date.now()}`, name: 'Split Partition', qty: 1, unitPrice, total: unitPrice };
    } else if (accKey === 'louverDesign') {
      const unitPrice = rates.accessories?.louverDesign ?? 550;
      newAcc = { id: `louver_${Date.now()}`, name: 'Louver Design', qty: 1, unitPrice, total: unitPrice };
    } else if (accKey === 'checkDesign') {
      const unitPrice = rates.accessories?.checkDesign ?? 450;
      newAcc = { id: `check_${Date.now()}`, name: 'Check Design', qty: 1, unitPrice, total: unitPrice };
    } else if (accKey === 'simpleDesign') {
      const unitPrice = rates.accessories?.simpleDesign ?? 200;
      newAcc = { id: `simple_${Date.now()}`, name: 'Simple Design', qty: 1, unitPrice, total: unitPrice };
    }

    if (!newAcc) return;

    const currentList = row.accessoriesList ? [...row.accessoriesList] : [];
    const existingIdx = currentList.findIndex(
      (a) => a.name.toLowerCase() === newAcc!.name.toLowerCase()
    );
    if (existingIdx >= 0) {
      const target = currentList[existingIdx];
      currentList[existingIdx] = {
        ...target,
        qty: target.qty + 1,
        total: (target.qty + 1) * target.unitPrice,
      };
    } else {
      currentList.push(newAcc);
    }

    const updatedPrice = Number(((Number(row.price) || 0) + newAcc.total).toFixed(2));
    handleUpdateRow(rowId, {
      accessoriesList: currentList,
      accessoriesNote: formatAccessoriesNote(currentList),
      price: updatedPrice,
    });
    showToast(`SL No. ${slNumber}: Added ${newAcc.name} (+₹${newAcc.total})`);
  };

  const handleRemoveRowAccessory = (rowId: string, accIndex: number, slNumber: number) => {
    const row = draft.items.find((r) => r.id === rowId);
    if (!row || !row.accessoriesList) return;
    const removed = row.accessoriesList[accIndex];
    if (!removed) return;
    const nextList = row.accessoriesList.filter((_, idx) => idx !== accIndex);
    const nextPrice = Math.max(0, Number(((Number(row.price) || 0) - removed.total).toFixed(2)));
    handleUpdateRow(rowId, {
      accessoriesList: nextList.length > 0 ? nextList : undefined,
      accessoriesNote: formatAccessoriesNote(nextList) || undefined,
      price: nextPrice,
    });
    showToast(`SL No. ${slNumber}: Removed ${removed.name} (-₹${removed.total})`);
  };

  const handleDimensionChange = (id: string, field: 'width' | 'height', value: number) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.id !== id) return row;
        const nextWidth = field === 'width' ? value : row.width;
        const nextHeight = field === 'height' ? value : row.height;
        // If row is linked to a Standard Catalog item and dimensions are positive, live-recalculate Rule 11 price + preserve row margin % & accessories
        if (row.catalogCode && row.catalogCategory && nextWidth > 0 && nextHeight > 0) {
          const preservedMarginPct = getEffectiveRowMarginPct(row);
          const pricing = computeCatalogRowPricing(
            {
              category: row.catalogCategory,
              code: row.catalogCode,
              panelCount: row.panelCount || 1,
              width: nextWidth,
              height: nextHeight,
              shutterType: row.shutterType || 'with_shutter',
              doorSection: row.doorSection,
              withSill: row.withSill,
              priceIncreasePercentage: preservedMarginPct,
            },
            rates
          );
          const accTotal = (row.accessoriesList || []).reduce((s, a) => s + (a.total || 0), 0);
          return {
            ...row,
            width: nextWidth,
            height: nextHeight,
            basePrice: Number((pricing.basePrice + accTotal).toFixed(2)),
            marginPct: preservedMarginPct > 0 ? preservedMarginPct : undefined,
            marginAmount: pricing.marginAmount > 0 ? pricing.marginAmount : undefined,
            price: Number((pricing.finalPrice + accTotal).toFixed(2)),
          };
        }
        return {
          ...row,
          width: nextWidth,
          height: nextHeight,
        };
      }),
    }));
  };

  const handleToggleRowShutterType = (id: string) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.id !== id || !row.catalogCode || !row.catalogCategory || row.catalogCategory === 'door_frame') {
          return row;
        }
        const nextShutter: ShutterType =
          row.shutterType === 'with_shutter' ? 'without_shutter' : 'with_shutter';
        const preservedMarginPct = getEffectiveRowMarginPct(row);
        const pricing = computeCatalogRowPricing(
          {
            category: row.catalogCategory,
            code: row.catalogCode,
            panelCount: row.panelCount || 1,
            width: row.width || 100,
            height: row.height || 140,
            shutterType: nextShutter,
            doorSection: row.doorSection,
            withSill: row.withSill,
            priceIncreasePercentage: preservedMarginPct,
          },
          rates
        );
        const accTotal = (row.accessoriesList || []).reduce((s, a) => s + (a.total || 0), 0);
        const updatedName = formatStandardCatalogProductTitle({
          category: row.catalogCategory,
          code: row.catalogCode,
          panelCount: row.panelCount || 1,
          shutterType: nextShutter,
          doorSection: row.doorSection,
          withSill: row.withSill,
        });
        return {
          ...row,
          name: updatedName,
          shutterType: nextShutter,
          basePrice: Number((pricing.basePrice + accTotal).toFixed(2)),
          marginPct: preservedMarginPct > 0 ? preservedMarginPct : undefined,
          marginAmount: pricing.marginAmount > 0 ? pricing.marginAmount : undefined,
          price: Number((pricing.finalPrice + accTotal).toFixed(2)),
        };
      }),
    }));
  };

  const handleProductNameChange = (id: string, value: string) => {
    // 1. Check Saved Custom Products match first
    const matchedSaved = savedCustomProducts.find(
      (p) =>
        p.productName.toLowerCase() === value.trim().toLowerCase() ||
        `${p.productName} (${p.frameSize})`.toLowerCase() === value.trim().toLowerCase()
    );
    if (matchedSaved) {
      handleUpdateRow(id, {
        catalogCode: undefined,
        catalogCategory: undefined,
        name: value,
        width: matchedSaved.width,
        height: matchedSaved.height,
        price: Number(matchedSaved.savedFinalPrice.toFixed(2)),
      });
      return;
    }

    // 2. Check Standard Catalog code match (e.g. "W3", "W2", "D1", "V1", or "W3 160x150")
    const matchedCatalog = matchStandardCatalogByInput(value);
    if (matchedCatalog) {
      const existingRow = draft.items.find((r) => r.id === id);
      const useWidth =
        /\d+\s*[x×]\s*\d+/i.test(value)
          ? matchedCatalog.width
          : existingRow && existingRow.width > 0 && !existingRow.catalogCode
            ? existingRow.width
            : matchedCatalog.width;
      const useHeight =
        /\d+\s*[x×]\s*\d+/i.test(value)
          ? matchedCatalog.height
          : existingRow && existingRow.height > 0 && !existingRow.catalogCode
            ? existingRow.height
            : matchedCatalog.height;

      const preservedMarginPct = getEffectiveRowMarginPct(existingRow);
      const pricing = computeCatalogRowPricing(
        {
          category: matchedCatalog.category,
          code: matchedCatalog.code,
          panelCount: matchedCatalog.panelCount,
          width: useWidth,
          height: useHeight,
          shutterType: matchedCatalog.shutterType,
          doorSection: matchedCatalog.doorSection,
          withSill: matchedCatalog.withSill,
          priceIncreasePercentage: preservedMarginPct,
        },
        rates
      );
      const unitPrice = pricing.finalPrice;

      handleUpdateRow(id, {
        catalogCode: matchedCatalog.code,
        catalogCategory: matchedCatalog.category,
        shutterType: matchedCatalog.shutterType,
        panelCount: matchedCatalog.panelCount,
        doorSection: matchedCatalog.doorSection,
        withSill: matchedCatalog.withSill,
        name: value,
        width: useWidth,
        basePrice: pricing.basePrice,
        marginPct: preservedMarginPct > 0 ? preservedMarginPct : undefined,
        marginAmount: pricing.marginAmount > 0 ? pricing.marginAmount : undefined,
        height: useHeight,
        price: unitPrice,
      });
      return;
    }

    handleUpdateRow(id, { name: value });
  };

  const handleDeleteRow = (id: string) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.filter((r) => r.id !== id),
    }));
  };

  const handleSaveDraft = () => {
    if (!validateClientChoiceBeforeSave()) return;
    saveNmf01Draft(draft);
    const crmUpdated = syncCrmLeadStatusOnEstimation(draft.phone, draft.estNo);
    showToast(
      crmUpdated > 0
        ? 'Estimation Draft Saved! CRM status updated: New → Quote Sended.'
        : 'Estimation Draft Saved Successfully!'
    );
  };

  const getNextEstimationNumber = (list: SavedEstimationRecord[] = savedEstimations): string => {
    return getNextEstimationNumberFromList(list);
  };

  // Auto-advance fresh unsaved Estimation No. when savedEstimations hydrates from disk DB
  useEffect(() => {
    if (
      !activeSavedEstimationId &&
      !draft.client.trim() &&
      savedEstimations.length > 0 &&
      (draft.estNo === 'NMF 01' || draft.estNo === 'NMF01-001')
    ) {
      const nextNo = getNextEstimationNumber(savedEstimations);
      if (nextNo !== draft.estNo) {
        onChangeDraft((prev) => ({ ...prev, estNo: nextNo }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedEstimations.length]);

  const handleSaveToDatabase = (forceMode?: 'update' | 'new') => {
    if (!validateClientChoiceBeforeSave()) return;
    const cleanEstNo = draft.estNo.trim() || getNextEstimationNumber();
    const cleanClient = draft.client.trim() || 'Walk-in Client';
    const existingByNo = savedEstimations.find(
      (e) => e.estNo.trim().toLowerCase() === cleanEstNo.toLowerCase()
    );

    if (!forceMode && existingByNo && activeSavedEstimationId !== existingByNo.id) {
      setDuplicateEstConfirm(existingByNo);
      return;
    }

    const targetId =
      forceMode === 'new'
        ? undefined
        : forceMode === 'update' && existingByNo
          ? existingByNo.id
          : activeSavedEstimationId || undefined;

    const finalEstNo =
      forceMode === 'new' && existingByNo
        ? getNextEstimationNumber()
        : cleanEstNo;

    const savedPayload: Nmf01Draft = {
      ...draft,
      estNo: finalEstNo,
      client: draft.client.trim() ? draft.client : cleanClient,
    };

    if (onCustomSaveEstimation) {
      const customRes = onCustomSaveEstimation({
        id: targetId,
        draft: savedPayload,
        totals,
      });
      const refreshedDraft: Nmf01Draft = {
        ...createDefaultNmf01Draft(),
        estNo: customRes?.nextEstNo || savedPayload.estNo,
      };
      onChangeDraft(refreshedDraft);
      onAfterSaveResetQuote?.();
      setActiveSavedEstimationId(null);
      setDuplicateEstConfirm(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Saved Freelancer Estimation ${savedPayload.estNo}!`);
      return;
    }

    const res = saveEstimationToDb({
      id: targetId,
      estNo: savedPayload.estNo,
      client: savedPayload.client,
      phone: savedPayload.phone,
      location: savedPayload.location,
      sales: savedPayload.sales,
      date: savedPayload.date,
      termsTitle: savedPayload.termsTitle,
      termsItems: [...termsList],
      discount: savedPayload.discount,
      discountAmount: savedPayload.discountAmount,
      roundOff: savedPayload.roundOff,
      description: savedPayload.description,
      imageDataUrl: savedPayload.imageDataUrl,
      imageName: savedPayload.imageName,
      documentName: savedPayload.documentName,
      items: savedPayload.items,
      totalQty: totals.totalQty,
      subtotal: Number(totals.subtotal.toFixed(2)),
      grandTotal: Number(totals.grandTotal.toFixed(2)),
    });

    syncCrmLeadStatusOnEstimation(savedPayload.phone, savedPayload.estNo);

    // Build updated list so next Estimation No. increments cleanly (NMF 01 -> NMF 02 -> NMF 03...)
    const updatedList =
      res.action === 'updated'
        ? [res.estimation, ...savedEstimations.filter((e) => e.id !== res.estimation.id)]
        : [res.estimation, ...savedEstimations];
    const nextEstNo = getNextEstimationNumber(updatedList);

    // Every save refreshes the Estimation sheet & quote cleanly for the next customer
    const refreshedDraft: Nmf01Draft = {
      ...createDefaultNmf01Draft(),
      estNo: nextEstNo,
    };

    onChangeDraft(refreshedDraft);
    saveNmf01Draft(refreshedDraft);
    onAfterSaveResetQuote?.();
    setActiveSavedEstimationId(null);
    setDuplicateEstConfirm(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    showToast(
      res.action === 'updated'
        ? `Updated ${res.estimation.estNo} ${res.estimation.client} (₹${fmtINR(res.estimation.grandTotal)})! Page refreshed for ${nextEstNo}.`
        : `Saved ${res.estimation.estNo} ${res.estimation.client} (₹${fmtINR(res.estimation.grandTotal)})! Page refreshed for ${nextEstNo}.`
    );
  };

  const handleResetEstimation = () => {
    if (window.confirm('Clear current sheet and start a fresh NMF01 Estimation? (Saved records in Database will NOT be deleted.)')) {
      const fresh = {
        ...createDefaultNmf01Draft(),
        estNo: getNextEstimationNumber(),
      };
      onChangeDraft(fresh);
      saveNmf01Draft(fresh);
      setActiveSavedEstimationId(null);
      setDuplicateEstConfirm(null);
      showToast(`Started fresh Estimation ${fresh.estNo}.`);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onChangeDraft((prev) => ({
        ...prev,
        imageDataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        imageName: file.name,
      }));
      showToast(`Attached image: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateField('documentName', file.name);
    showToast(`Attached document: ${file.name}`);
  };

  const buildQuotationPdfBytes = async (pdfFileName = 'Estimation.pdf') => {
    // 1. Primary: Exact 100% vector Chromium Print-to-PDF directly from the Print Sheet DOM
    const exactVectorPdf = await exportExactPrintDomToVectorPdf({
      elementId: 'nmf01-print-sheet-root',
      fileName: pdfFileName,
      orientation: themePrefs.pdfOrientation,
      backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
    });
    if (exactVectorPdf) return exactVectorPdf;

    // 2. Fallback: High-DPI canvas-to-PDF renderer when running without local server
    const validRows = draft.items
      .filter((r) => r.name.trim() || r.price > 0)
      .map((r, idx) => {
        const accText =
          r.accessoriesList && r.accessoriesList.length > 0
            ? formatAccessoriesNote(r.accessoriesList)
            : cleanAccessoryDisplayName(r.accessoriesNote || '');
        const qty = Number(r.qty) || 0;
        const unitPrice = Number(r.price) || 0;
        return {
          slNo: idx + 1,
          name: r.name || 'Item',
          accessories: accText || undefined,
          width: Number(r.width) || 0,
          height: Number(r.height) || 0,
          qty,
          unitPrice,
          total: qty * unitPrice,
        };
      });

    return generateThemedQuotationPdfBytes({
      estNo: draft.estNo || 'NMF 01',
      date: draft.date,
      client: draft.client || '—',
      phone: draft.phone || '',
      location: draft.location || '',
      sales: draft.sales || '',
      items: validRows,
      subtotal: totals.subtotal,
      discountPercent: Number(draft.discount) || 0,
      percentDiscountAmount: draft.discount > 0 ? totals.totalDiscount : 0,
      fixedDiscountAmount: draft.discount > 0 ? 0 : totals.totalDiscount,
      roundOffDiff: Number((totals.grandTotal - (totals.subtotal - totals.totalDiscount)).toFixed(2)),
      grandTotal: totals.grandTotal,
      totalQty: totals.totalQty,
      termsTitle: draft.termsTitle || 'Terms & Conditions',
      termsItems: termsList.filter((t) => t.trim().length > 0),
      description: draft.description || '',
      imageDataUrl: draft.imageDataUrl || null,
      orientation: themePrefs.pdfOrientation,
      theme: pdfTheme,
    });
  };

  const handleDownloadPdfDirect = async () => {
    if (isDownloadingPdf) return;
    const safeFileBase = `${draft.estNo || 'NMF_01'}_${draft.client || 'Client'}`
      .replace(/[^a-zA-Z0-9._ -]+/g, '_')
      .trim()
      .replace(/\s+/g, '_');
    const pdfFileName = `${safeFileBase}.pdf`;

    setIsDownloadingPdf(true);
    try {
      // In Mac Desktop App (Electron), save A4 PDF directly to ~/Downloads without opening print dialog
      const win = window as unknown as {
        appPdf?: {
          exportQuotationPdf: (
            fileName: string
          ) => Promise<{ ok: boolean; pdfPath?: string; fileName?: string; error?: string }>;
        };
      };

      if (win.appPdf?.exportQuotationPdf) {
        const res = await win.appPdf.exportQuotationPdf(safeFileBase);
        if (res?.ok) {
          showToast(`Saved ${res.fileName || pdfFileName} directly to Downloads!`);
          return;
        }
      }

      // In Web Browser: generate exact print-identical vector PDF & trigger direct file download (no printer dialog)
      const pdfBytes = await buildQuotationPdfBytes(pdfFileName);
      const safeBytes = new Uint8Array(pdfBytes);
      const blob = new Blob([safeBytes.buffer], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = pdfFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      showToast(`Downloaded ${pdfFileName} directly!`);
    } catch {
      showToast('Could not generate PDF file. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleShareWhatsApp = async () => {
    if (isSendingWhatsApp) return;

    const waCfg = loadWhatsAppApiConfig();
    const waPhone = normalizeWhatsAppPhone(draft.phone, waCfg.defaultCountryCode);
    const safeFileBase = `${draft.estNo || 'NMF_01'}_${draft.client || 'Client'}`
      .replace(/[^a-zA-Z0-9._ -]+/g, '_')
      .trim()
      .replace(/\s+/g, '_');
    const pdfFileName = `${safeFileBase}.pdf`;

    const caption = `NATIONAL STEEL DOORS & WINDOWS — ${draft.estNo || 'NMF 01'} | Client: ${draft.client || 'Walk-in Client'
      } | Grand Total: ₹${fmtINR(totals.grandTotal)}`;

    // 1. AUTOMATIC WHATSAPP BUSINESS CLOUD API PDF DELIVERY (when configured & enabled in Settings -> WhatsApp API)
    if (isWhatsAppApiReady(waCfg)) {
      if (!waPhone) {
        showToast('Please enter Client Contact Phone Number to auto-send PDF via WhatsApp API.');
        return;
      }
      setIsSendingWhatsApp(true);
      try {
        const pdfBytes = await buildQuotationPdfBytes();
        const apiRes = await sendQuotationPdfViaWhatsAppApi({
          config: waCfg,
          toPhone: waPhone,
          fileName: pdfFileName,
          caption,
          pdfBytes,
        });
        if (apiRes.ok) {
          showToast(`PDF (${pdfFileName}) sent automatically to +${waPhone} via WhatsApp API!`);
        } else {
          showToast(`WhatsApp API error: ${apiRes.error || 'Failed to send PDF'}`);
        }
      } finally {
        setIsSendingWhatsApp(false);
      }
      return;
    }

    // 2. FALLBACK WHEN WHATSAPP API IS NOT CONFIGURED YET:
    // Generate/download PDF + open direct client WhatsApp chat
    const itemLines = draft.items
      .filter((r) => r.name.trim() || r.price > 0)
      .map((r, idx) => {
        const line = `${idx + 1}. ${r.name || 'Item'} (${r.width}×${r.height} cm) × ${r.qty} = ₹${fmtINR(
          (Number(r.qty) || 0) * (Number(r.price) || 0)
        )}`;
        const accText =
          r.accessoriesList && r.accessoriesList.length > 0
            ? formatAccessoriesNote(r.accessoriesList)
            : cleanAccessoryDisplayName(r.accessoriesNote || '');
        const accLine = accText ? `\n   Accessories: ${accText}` : '';
        return `${line}${accLine}`;
      });

    const lines = [
      `*NATIONAL STEEL DOORS & WINDOWS*`,
      `Estimation: ${draft.estNo || 'NMF 01'}`,
      draft.client ? `Client: ${draft.client}` : null,
      draft.phone ? `Phone: ${draft.phone}` : null,
      draft.location ? `Site: ${draft.location}` : null,
      `Date: ${draft.date}`,
      itemLines.length > 0 ? `\n*Items:*\n${itemLines.join('\n')}` : null,
      `\nSubtotal: ₹${fmtINR(totals.subtotal)}`,
      totals.totalDiscount > 0 ? `Discount: -₹${fmtINR(totals.totalDiscount)}` : null,
      `*Grand Total: ₹${fmtINR(totals.grandTotal)}*`,
      `\nThank you for your enquiry.`,
    ].filter(Boolean);

    const waUrl = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`
      : `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;

    // In Mac Desktop App (Electron), auto-generate the A4 PDF to ~/Downloads and reveal it ready to attach
    const win = window as unknown as {
      appPdf?: {
        exportQuotationPdf: (
          fileName: string
        ) => Promise<{ ok: boolean; pdfPath?: string; fileName?: string; error?: string }>;
      };
    };

    if (win.appPdf?.exportQuotationPdf) {
      const res = await win.appPdf.exportQuotationPdf(safeFileBase);
      window.open(waUrl, '_blank');
      showToast(
        res?.ok
          ? `Saved ${res.fileName} to Downloads & opened WhatsApp. Enable Settings → WhatsApp API for 1-click auto-send!`
          : `Opened WhatsApp! Enable Settings → WhatsApp API for 1-click auto PDF sending.`
      );
      return;
    }

    // In Web Browser: download the generated PDF immediately + open client's direct WhatsApp chat
    try {
      const pdfBytes = await buildQuotationPdfBytes();
      const safeBytes = new Uint8Array(pdfBytes);
      const blob = new Blob([safeBytes.buffer], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = pdfFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    } catch {
      // ignore download errors
    }

    window.open(waUrl, '_blank');
    showToast(
      waPhone
        ? `Downloaded ${pdfFileName} & opened WhatsApp (+${waPhone}). Add API token in Settings → WhatsApp API for automatic PDF send!`
        : `Downloaded ${pdfFileName} & opened WhatsApp. Add API token in Settings → WhatsApp API for automatic PDF send!`
    );
  };

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toast && (
        <div className="rounded-xl bg-emerald-950/90 border border-emerald-500/60 px-4 py-2.5 text-xs font-semibold text-emerald-200 flex items-center gap-2 shadow-lg">
          <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Main NMF01 Sheet Container (Multi-Theme Enabled, preserves original NMF01 by default) */}
      <div
        className="nmf-themed-sheet rounded-2xl bg-[#f4f5f7] text-[#172b4d] shadow-2xl border border-slate-300/60 overflow-hidden transition-colors"
        data-custom-theme={appTheme.id !== 'nmf01' ? 'true' : 'false'}
        style={appThemeVars}
      >
        {/* Top Bar matching NMF01 Header */}
        <div className="nmf-header-bar bg-white px-5 sm:px-7 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: appTheme.primary }}
            >
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#172b4d] m-0 leading-tight">Estimation</h2>
              <span className="nmf-header-sub text-[11px] font-semibold text-slate-500">
                NMF01 Format • Connected to Standard Catalog Mode & Saved Products
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-right mr-1">
              <div className="nmf-company-title text-sm sm:text-base font-extrabold tracking-wide text-[#172b4d]">
                NATIONAL STEEL DOORS & WINDOWS
              </div>
              <div className="nmf-header-sub text-[11px] font-mono text-slate-500">
                {draft.estNo || 'NMF 01'} • {draft.date}
                {activeSavedEstimationId && (
                  <span className="ml-1.5 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold">
                    DB Linked
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetEstimation}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold transition-colors"
              title="Start a fresh estimation"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
            {onBackToCrm && (
              <button
                type="button"
                onClick={onBackToCrm}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e2235] hover:bg-[#363c57] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                title="Back to CRM"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to CRM</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* CLIENT DETAILS (6-Column Responsive Grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm">
            <div>
              <label className="block text-xs font-bold text-[#172b4d] mb-1.5">
                Estimation No. *
              </label>
              <input
                type="text"
                value={draft.estNo}
                onChange={(e) => updateField('estNo', e.target.value)}
                className="w-full px-3 py-2.5 rounded-md border border-[#ccd1d9] text-sm bg-white text-[#172b4d] focus:outline-none focus:border-[#1685ed] focus:ring-1 focus:ring-[#1685ed]"
              />
            </div>

            <div className="relative">
              <label className="block text-xs font-bold text-[#172b4d] mb-1.5">
                Client Name *
              </label>
              <input
                type="text"
                value={draft.client}
                onFocus={() => setClientSuggestOpen(true)}
                onBlur={() => window.setTimeout(() => setClientSuggestOpen(false), 180)}
                onChange={(e) => {
                  updateField('client', e.target.value);
                  setClientSuggestOpen(true);
                }}
                placeholder={(() => {
                  if (onCustomSaveEstimation) return 'Enter client name';
                  const u = getActiveUser(loadErpState());
                  return u.role === 'Admin' || u.role === 'Owner'
                    ? 'Enter client or choose saved dealer...'
                    : 'Enter client name';
                })()}
                className="w-full px-3 py-2.5 rounded-md border border-[#ccd1d9] text-sm bg-white text-[#172b4d] placeholder-slate-400 focus:outline-none focus:border-[#1685ed] focus:ring-1 focus:ring-[#1685ed]"
              />
              {!onCustomSaveEstimation && clientSuggestOpen && (() => {
                const st = loadErpState();
                const activeErpUser = getActiveUser(st);
                const isAdminOrOwner =
                  activeErpUser.role === 'Admin' || activeErpUser.role === 'Owner';
                const firmParties = (st.parties || []).filter((p) => {
                  if (p.firmId && p.firmId !== st.activeFirmId) return false;
                  if (!isAdminOrOwner) {
                    if (p.type === 'dealer' || p.type === 'wholesale') return false;
                    return canUserAccessRecord(activeErpUser, p.owner_id);
                  }
                  return true;
                });
                const q = (draft.client || '').trim().toLowerCase();
                const sorted = [...firmParties].sort((a, b) => {
                  const rank = (t: string) => (t === 'dealer' ? 0 : t === 'wholesale' ? 1 : t === 'customer' ? 2 : 3);
                  return rank(a.type) - rank(b.type);
                });
                const matches = q
                  ? sorted.filter(
                      (p) =>
                        p.name.toLowerCase().includes(q) ||
                        (p.phone || '').toLowerCase().includes(q) ||
                        p.type.toLowerCase().includes(q)
                    )
                  : sorted;
                if (matches.length === 0) return null;
                return (
                  <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-56 overflow-y-auto rounded-xl bg-white border border-[#1685ed]/40 shadow-xl divide-y divide-slate-100">
                    {matches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const digits = (p.phone || '').replace(/\D/g, '').slice(-10);
                          onChangeDraft((prev) => ({
                            ...prev,
                            client: p.name,
                            phone: digits ? `+91 ${digits}` : prev.phone,
                            location: p.address || prev.location,
                          }));
                          setClientSuggestOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                          <div className="text-[10px] font-mono text-slate-500 truncate">
                            {p.phone || 'No phone'}{p.address ? ` · ${p.address}` : ''}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${
                            p.type === 'dealer'
                              ? 'bg-indigo-50 text-indigo-700'
                              : p.type === 'wholesale'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {p.type}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div>
              {(() => {
                const withoutPrefix = (draft.phone || '').replace(/^\s*\+91\s*/, '');
                const rawDigits = withoutPrefix.replace(/\D/g, '');
                const local10 =
                  rawDigits.length > 10 && rawDigits.startsWith('91')
                    ? rawDigits.slice(2, 12)
                    : rawDigits.slice(0, 10);

                return (
                  <>
                    <label className="flex items-center justify-between text-xs font-bold text-[#172b4d] mb-1.5">
                      <span>Phone Number</span>
                      {local10.length > 0 && (
                        <span
                          className={`text-[10px] font-bold font-mono ${local10.length === 10 ? 'text-emerald-600' : 'text-amber-500'
                            }`}
                        >
                          {local10.length}/10
                        </span>
                      )}
                    </label>
                    <div className="flex items-center rounded-md border border-[#ccd1d9] bg-white focus-within:border-[#1685ed] focus-within:ring-1 focus-within:ring-[#1685ed] overflow-hidden">
                      <span className="px-2.5 py-2.5 text-xs font-bold text-[#172b4d] bg-slate-50 border-r border-[#ccd1d9] select-none shrink-0">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        value={local10}
                        onChange={(e) => {
                          let digits = e.target.value.replace(/^\s*\+91\s*/, '').replace(/\D/g, '');
                          if (digits.length > 10 && digits.startsWith('91')) {
                            digits = digits.slice(2);
                          }
                          digits = digits.slice(0, 10);
                          updateField('phone', digits ? `+91 ${digits}` : '');
                        }}
                        placeholder="9876543210"
                        maxLength={10}
                        className="min-w-0 flex-1 px-2.5 py-2.5 text-sm bg-white text-[#172b4d] placeholder-slate-400 focus:outline-none font-mono tracking-normal"
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172b4d] mb-1.5">
                Project / Site Location
              </label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="Project location"
                className="w-full px-3 py-2.5 rounded-md border border-[#ccd1d9] text-sm bg-white text-[#172b4d] placeholder-slate-400 focus:outline-none focus:border-[#1685ed] focus:ring-1 focus:ring-[#1685ed]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172b4d] mb-1.5">
                Sales Representative
              </label>
              {(() => {
                const canEditSalesRep = isAdminUser(getActiveUser(loadErpState()));
                return (
                  <input
                    type="text"
                    value={draft.sales}
                    readOnly={!canEditSalesRep}
                    disabled={!canEditSalesRep}
                    title={canEditSalesRep ? undefined : 'Only Admin can change Sales Representative'}
                    onChange={(e) => {
                      if (!canEditSalesRep) return;
                      updateField('sales', e.target.value);
                    }}
                    placeholder="Sales representative"
                    className={`w-full px-3 py-2.5 rounded-md border text-sm focus:outline-none ${
                      canEditSalesRep
                        ? 'border-[#ccd1d9] bg-white text-[#172b4d] placeholder-slate-400 focus:border-[#1685ed] focus:ring-1 focus:ring-[#1685ed]'
                        : 'border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed'
                    }`}
                  />
                );
              })()}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172b4d] mb-1.5">
                Estimation Date
              </label>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="w-full px-3 py-2.5 rounded-md border border-[#ccd1d9] text-sm bg-white text-[#172b4d] focus:outline-none focus:border-[#1685ed] focus:ring-1 focus:ring-[#1685ed]"
              />
            </div>
          </div>

          {/* PRODUCT TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            {/* Datalist suggesting both Standard Catalog codes (W1..W10, D1...) and Saved Custom Products */}
            <datalist id="nmf01-saved-products-list">
              {STANDARD_CATALOG_PRESETS.map((p) => (
                <option key={p.code} value={p.label} />
              ))}
              {W02W_CATALOG.map((item, idx) => (
                <option
                  key={`cat-${item.code}-${item.width}-${item.height}-${idx}`}
                  value={`${item.code} ${item.width}x${item.height}`}
                >
                  {item.fullName} • ₹{item.price.toLocaleString('en-IN')}
                </option>
              ))}
              {DOOR_FRAME_BASE_CATALOG.slice(0, 12).map((d, idx) => (
                <option
                  key={`door-${d.code}-${d.width}-${d.section}-${idx}`}
                  value={`${d.code} ${d.width}x${d.height}`}
                >
                  {d.fullName} • ₹{d.price.toLocaleString('en-IN')}
                </option>
              ))}
              {savedCustomProducts.map((p) => (
                <option key={p.id} value={`${p.productName} (${p.frameSize})`}>
                  Saved Custom • {p.width}×{p.height} cm • ₹{fmtINR(p.savedFinalPrice)}
                </option>
              ))}
            </datalist>

            <table className="w-full border-collapse min-w-[850px] text-sm">
              <thead>
                <tr className="bg-[#f8f9fa] text-[#172b4d] text-xs font-bold">
                  <th className="border border-slate-200 px-2 py-2.5 w-28 text-center">SL No. / Swap</th>
                  <th className="border border-slate-200 px-3 py-2.5 text-left min-w-[260px]">Product Name</th>
                  <th className="border border-slate-200 px-2.5 py-2.5 w-28 text-center">Width (CM)</th>
                  <th className="border border-slate-200 px-2.5 py-2.5 w-28 text-center">Height (CM)</th>
                  <th className="border border-slate-200 px-2.5 py-2.5 w-20 text-center">Qty</th>
                  <th className="border border-slate-200 px-2.5 py-2.5 w-32 text-center">Unit Price (₹)</th>
                  <th className="border border-slate-200 px-3 py-2.5 w-32 text-right">Total (₹)</th>
                  <th className="border border-slate-200 px-2 py-2.5 w-20 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {draft.items.map((row, index) => {
                  const lineTotal = (Number(row.qty) || 0) * (Number(row.price) || 0);
                  const isDragOver = dragOverRowIndex === index && draggedRowIndex !== index;
                  return (
                    <tr
                      key={row.id}
                      draggable
                      onDragStart={() => setDraggedRowIndex(index)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverRowIndex !== index) setDragOverRowIndex(index);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedRowIndex !== null && draggedRowIndex !== index) {
                          handleSwapRows(draggedRowIndex, index);
                        }
                        setDraggedRowIndex(null);
                        setDragOverRowIndex(null);
                      }}
                      onDragEnd={() => {
                        setDraggedRowIndex(null);
                        setDragOverRowIndex(null);
                      }}
                      className={`transition-colors ${isDragOver
                        ? 'bg-blue-100/80 ring-2 ring-inset ring-[#1685ed]'
                        : 'hover:bg-blue-50/40'
                        }`}
                    >
                      <td className="border border-slate-200 px-1.5 py-2 text-center font-semibold text-[#172b4d] font-mono text-xs">
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-[#1685ed] p-0.5"
                            title="Drag onto another row to swap SL No."
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>

                          <select
                            value={index}
                            onChange={(e) => handleSwapRows(index, parseInt(e.target.value, 10))}
                            className="w-11 px-1 py-0.5 rounded border border-slate-300 bg-slate-50 hover:border-[#1685ed] text-center font-mono font-bold text-xs text-[#172b4d] focus:outline-none focus:border-[#1685ed] cursor-pointer"
                            title={`Swap SL No. ${index + 1} with another SL No.`}
                          >
                            {draft.items.map((_, targetIdx) => (
                              <option key={targetIdx} value={targetIdx}>
                                {targetIdx + 1}
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-col">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleSwapRows(index, index - 1)}
                              className="text-slate-500 hover:text-[#1685ed] disabled:opacity-25 leading-none p-0.5"
                              title="Move Up"
                            >
                              <ArrowUp className="h-2.5 w-2.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === draft.items.length - 1}
                              onClick={() => handleSwapRows(index, index + 1)}
                              className="text-slate-500 hover:text-[#1685ed] disabled:opacity-25 leading-none p-0.5"
                              title="Move Down"
                            >
                              <ArrowDown className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5">
                        <div className="space-y-1">
                          <input
                            type="text"
                            list="nmf01-saved-products-list"
                            value={row.name}
                            onChange={(e) => handleProductNameChange(row.id, e.target.value)}
                            placeholder="Type W1, W2, W3, D1 or pick saved product"
                            className="w-full px-2 py-1 text-left text-sm text-[#172b4d] placeholder-slate-400 bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none font-medium"
                          />
                          <div className="flex flex-wrap items-center gap-1.5 px-2 text-[10px] font-mono">
                            {row.catalogCode && (
                              <span className="px-1.5 py-0.2 rounded bg-blue-50 text-[#1685ed] border border-blue-200 font-bold">
                                Catalog: {row.catalogCode}
                              </span>
                            )}
                            {row.catalogCode && row.catalogCategory !== 'door_frame' && (
                              <button
                                type="button"
                                onClick={() => handleToggleRowShutterType(row.id)}
                                className="px-1.5 py-0.2 rounded bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-[#1685ed] border border-slate-200 font-semibold transition-colors"
                                title="Click to toggle With Shutter / Without Shutter and recalculate Rule 11 price"
                              >
                                {row.shutterType === 'without_shutter' ? 'W02 Without Shutter' : 'W02W With Shutter'}
                              </button>
                            )}
                            {row.sourceItemId && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                Quote Synced
                              </span>
                            )}
                            <select
                              value=""
                              onChange={(e) => {
                                handleReplaceRowItem(row.id, e.target.value, index + 1);
                              }}
                              className="px-1.5 py-0.2 rounded bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#1685ed] border border-slate-200 font-sans font-semibold text-[10px] focus:outline-none focus:border-[#1685ed] cursor-pointer"
                              title={`Change item at SL No. ${index + 1} without moving row position`}
                            >
                              <option value="">Change Item ▾</option>
                              <optgroup label="Standard Catalog Items">
                                {STANDARD_CATALOG_PRESETS.map((p) => (
                                  <option key={p.code} value={`catalog:${p.code}`}>
                                    {p.code} ({p.width}×{p.height} cm) — {p.label.split('–')[1]?.trim() || p.label}
                                  </option>
                                ))}
                              </optgroup>
                              {savedCustomProducts.length > 0 && (
                                <optgroup label="Saved Custom Products">
                                  {savedCustomProducts.map((sp) => (
                                    <option key={sp.id} value={`saved:${sp.id}`}>
                                      {sp.productName} ({sp.frameSize} • ₹{fmtINR(sp.savedFinalPrice)})
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              <optgroup label="Manual Row">
                                <option value="custom:clear">Clear Row (Manual Custom Entry)</option>
                              </optgroup>
                            </select>

                            <select
                              value=""
                              onChange={(e) => {
                                handleAddRowAccessory(row.id, e.target.value, index + 1);
                              }}
                              className="px-1.5 py-0.2 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-sans font-bold text-[10px] focus:outline-none focus:border-amber-500 cursor-pointer"
                              title={`Add Accessory to SL No. ${index + 1} (auto-updates price & specially mentions it)`}
                            >
                              <option value="">+ Accessory ▾</option>
                              <option value="boxPartition">Box Partition (₹12/cm)</option>
                              <option value="splitPartition">Split Partition (+₹{rates.accessories?.splitPartition ?? 400})</option>
                              <option value="louverDesign">Louver Design (+₹{rates.accessories?.louverDesign ?? 550})</option>
                              <option value="checkDesign">Check Design (+₹{rates.accessories?.checkDesign ?? 450})</option>
                              <option value="simpleDesign">Simple Design (+₹{rates.accessories?.simpleDesign ?? 200})</option>
                            </select>
                          </div>

                          {/* Accessories Specially Mentioned Strip */}
                          {((row.accessoriesList && row.accessoriesList.length > 0) || row.accessoriesNote) && (
                            <div className="mx-2 mt-1 px-2 py-1 rounded-md bg-amber-50/90 border border-amber-200 flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="font-bold text-amber-900">Accessories:</span>
                              {row.accessoriesList && row.accessoriesList.length > 0 ? (
                                row.accessoriesList.map((acc, accIdx) => (
                                  <span
                                    key={acc.id || accIdx}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-amber-300 text-amber-950 font-semibold text-[10px]"
                                  >
                                    <span>
                                      {formatSingleAccessoryLabel(acc)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveRowAccessory(row.id, accIdx, index + 1)}
                                      className="text-rose-500 hover:text-rose-700 font-bold leading-none ml-0.5"
                                      title="Remove accessory and deduct from price"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))
                              ) : (
                                <span className="text-amber-900 font-medium">
                                  {cleanAccessoryDisplayName(row.accessoriesNote || '')}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={row.width}
                          onChange={(e) =>
                            handleDimensionChange(row.id, 'width', Math.max(0, parseFloat(e.target.value) || 0))
                          }
                          className="w-full px-2 py-1.5 text-center font-mono text-sm text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={row.height}
                          onChange={(e) =>
                            handleDimensionChange(row.id, 'height', Math.max(0, parseFloat(e.target.value) || 0))
                          }
                          className="w-full px-2 py-1.5 text-center font-mono text-sm text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5">
                        <NumericInput
                          type="number"
                          min={0}
                          step={1}
                          value={row.qty}
                          onChange={(e) =>
                            handleUpdateRow(row.id, { qty: Math.max(0, parseFloat(e.target.value) || 0) })
                          }
                          className="w-full px-2 py-1.5 text-center font-mono font-bold text-sm text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={row.price}
                          onChange={(e) =>
                            handleUpdateRow(row.id, { price: Math.max(0, parseFloat(e.target.value) || 0) })
                          }
                          className="w-full px-2 py-1.5 text-center font-mono font-semibold text-sm text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right font-mono font-bold text-[#172b4d]">
                        {fmtINR(lineTotal)}
                      </td>
                      <td className="border border-slate-200 px-1.5 py-1.5 text-center">
                        <div className="inline-flex items-center justify-center gap-1">
                          {onEditRowInStandardCatalog && (
                            <button
                              type="button"
                              onClick={() => onEditRowInStandardCatalog(row)}
                              className="p-1.5 rounded-md text-blue-600 hover:bg-blue-50 hover:text-blue-800 transition-colors"
                              title="Edit in Standard Catalog"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            className="p-1.5 rounded-md text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                            title="Delete row"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {draft.items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="border border-slate-200 py-8 text-center text-slate-400 text-xs">
                      No product rows yet. Click <strong>+ ADD ROW</strong>, pick a Standard Catalog product, or click <strong>Sync Standard Quote</strong>.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-[#f8f9fa] font-bold text-[#172b4d]">
                  <th colSpan={4} className="border border-slate-200 px-3 py-2.5 text-right text-xs uppercase tracking-wider">
                    TOTAL
                  </th>
                  <th className="border border-slate-200 px-2.5 py-2.5 text-center font-mono">
                    {totals.totalQty}
                  </th>
                  <th className="border border-slate-200 px-2.5 py-2.5" />
                  <th className="border border-slate-200 px-3 py-2.5 text-right font-mono text-base">
                    ₹{fmtINR(totals.subtotal)}
                  </th>
                  <th className="border border-slate-200 px-2 py-2.5" />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* ADD ROW + QUICK INSERT FROM STANDARD CATALOG & SAVED PRODUCTS */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAddRow()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border-2 border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold tracking-wide transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>+ ADD ROW</span>
              </button>

              {/* Standard Catalog Quick Picker */}
              <div className="flex flex-wrap items-center gap-2 bg-white px-3 py-2 rounded-xl border border-blue-200 shadow-sm">
                <Sliders className="h-4 w-4 text-[#1685ed] shrink-0" />
                <span className="text-xs font-bold text-[#172b4d]">Standard Catalog:</span>
                <select
                  value={catalogShutterType}
                  onChange={(e) => setCatalogShutterType(e.target.value as ShutterType)}
                  className="px-2 py-1 rounded-md border border-slate-300 bg-slate-50 text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                >
                  <option value="with_shutter">W02W (With Shutter)</option>
                  <option value="without_shutter">W02 (Without Shutter)</option>
                </select>
                <select
                  value={selectedCatalogCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSelectedCatalogCode(code);
                    const found = STANDARD_CATALOG_PRESETS.find((p) => p.code === code);
                    if (found) {
                      handleAddCatalogPreset(found, catalogShutterType);
                      setSelectedCatalogCode('');
                    }
                  }}
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                >
                  <option value="">-- Add W1..W10, D1... --</option>
                  {STANDARD_CATALOG_PRESETS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label} ({p.width}×{p.height} cm)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {savedCustomProducts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 bg-white px-3 py-2 rounded-xl border border-amber-300 shadow-sm">
                <BookmarkCheck className="h-4 w-4 text-amber-600 shrink-0" />
                <span className="text-xs font-bold text-slate-700">Saved Products:</span>
                <select
                  value={selectedSavedId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedSavedId(id);
                    const found = savedCustomProducts.find((p) => p.id === id);
                    if (found) {
                      handleAddSavedProduct(found);
                      setSelectedSavedId('');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                >
                  <option value="">-- Pick Saved Product to Insert --</option>
                  {savedCustomProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName} ({p.frameSize} • {p.width}×{p.height} cm) — ₹{fmtINR(p.savedFinalPrice)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* BOTTOM 3-COLUMN SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* TERMS & CONDITIONS (Editable) */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#172b4d] m-0">Terms & Conditions</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const updatedPresets = {
                        ...termsPresets,
                        [draft.termsTitle]: termsList.filter((t) => t.trim().length > 0),
                      };
                      setTermsPresets(updatedPresets);
                      saveCustomTermsPresets(updatedPresets);
                      showToast(`Saved "${draft.termsTitle}" defaults for future estimations!`);
                    }}
                    className="px-2 py-1 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold transition-colors"
                    title="Save edited lines as default for this Terms preset"
                  >
                    Save Preset
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingTerms((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold transition-colors ${isEditingTerms
                      ? 'border-[#1685ed] bg-[#eaf3ff] text-[#1685ed]'
                      : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    title={isEditingTerms ? 'Switch to read view' : 'Edit Terms & Conditions'}
                  >
                    <Edit2 className="h-3 w-3" />
                    <span>{isEditingTerms ? 'Editing' : 'Edit'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={draft.termsTitle}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    const nextItems = [
                      ...(termsPresets[nextTitle] || DEFAULT_NMF01_TERMS[nextTitle] || []),
                    ];
                    onChangeDraft((prev) => ({
                      ...prev,
                      termsTitle: nextTitle,
                      termsItems: nextItems,
                    }));
                  }}
                  className="flex-1 min-w-0 px-3 py-2 rounded-md border border-[#ccd1d9] text-xs font-semibold bg-white text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                >
                  {Object.keys(termsPresets).map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!showAddTermsPreset) {
                      setNewTermsPresetName(getNextTermsCodePrefix());
                    }
                    setShowAddTermsPreset((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md border border-[#1685ed] bg-[#eaf3ff] hover:bg-[#d8eaff] text-[#1685ed] text-xs font-bold transition-colors shrink-0"
                  title="Add a new Terms & Conditions option (T03, T04, ...)"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
                {!DEFAULT_NMF01_TERMS[draft.termsTitle] ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteTermsPreset(draft.termsTitle)}
                    className="p-2 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors shrink-0"
                    title={`Delete custom preset "${draft.termsTitle}"`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const factoryItems = [
                        ...(DEFAULT_NMF01_TERMS[draft.termsTitle] ||
                          DEFAULT_NMF01_TERMS['T01 - Terms & Conditions']),
                      ];
                      const updatedPresets = {
                        ...termsPresets,
                        [draft.termsTitle]: factoryItems,
                      };
                      setTermsPresets(updatedPresets);
                      saveCustomTermsPresets(updatedPresets);
                      updateField('termsItems', factoryItems);
                      showToast(`Reset "${draft.termsTitle}" to default terms.`);
                    }}
                    className="p-2 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition-colors shrink-0"
                    title="Reset to default terms"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {showAddTermsPreset && (
                <div className="p-2.5 rounded-lg bg-sky-50/80 border border-sky-200 space-y-2">
                  <label className="block text-[11px] font-bold text-[#172b4d]">
                    New Terms & Conditions Preset Name
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newTermsPresetName}
                      onChange={(e) => setNewTermsPresetName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateTermsPreset();
                        } else if (e.key === 'Escape') {
                          setShowAddTermsPreset(false);
                        }
                      }}
                      placeholder="e.g. T03 - Commercial Project Terms"
                      autoFocus
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-sky-300 bg-white text-xs text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                    />
                    <button
                      type="button"
                      onClick={handleCreateTermsPreset}
                      className="px-3 py-1.5 rounded-md bg-[#1685ed] hover:bg-[#0d6ec9] text-white text-xs font-bold transition-colors shrink-0"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddTermsPreset(false)}
                      className="px-2 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold transition-colors shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {isEditingTerms ? (
                <div className="space-y-2">
                  {termsList.map((term, i) => {
                    const isFrameSpecTerm =
                      /frame specification/i.test(term) || /\d+"\s*[×x]\s*[\d½.]+"\s*sections/i.test(term);
                    const frameSectionPills = [
                      '3" × 2½"',
                      '4" × 2½"',
                      '4" × 3"',
                      '5" × 3"',
                      '6" × 3"',
                      '6" × 4"',
                      '7" × 3"',
                      '7" × 4"',
                      '8" × 3"',
                      '8" × 4"',
                      '9" × 3"',
                      '9" × 4"',
                      '10" × 4"',
                    ];
                    return (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="text-xs font-mono font-bold text-slate-500 pt-2 w-5 shrink-0">
                        {i + 1}.
                      </span>
                      <div className="flex-1 space-y-1.5">
                        <textarea
                          rows={3}
                          value={term}
                          onChange={(e) => {
                            const next = [...termsList];
                            next[i] = e.target.value;
                            updateField('termsItems', next);
                            const updatedPresets = {
                              ...termsPresets,
                              [draft.termsTitle]: next,
                            };
                            setTermsPresets(updatedPresets);
                            saveCustomTermsPresets(updatedPresets);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:border-[#1685ed] text-xs text-slate-800 bg-slate-50/50 focus:bg-white leading-relaxed focus:outline-none resize-y"
                        />
                        {isFrameSpecTerm && (
                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Choose Frame Section Size:
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {frameSectionPills.map((sec) => {
                                const isActive = term.includes(sec);
                                return (
                                  <button
                                    key={sec}
                                    type="button"
                                    onClick={() => {
                                      const sectionRegex = /\d+"\s*[×x]\s*[\d½.]+"/i;
                                      const updatedTerm = sectionRegex.test(term)
                                        ? term.replace(sectionRegex, sec)
                                        : `${term.trim()} (${sec})`;
                                      const next = [...termsList];
                                      next[i] = updatedTerm;
                                      updateField('termsItems', next);
                                      const updatedPresets = {
                                        ...termsPresets,
                                        [draft.termsTitle]: next,
                                      };
                                      setTermsPresets(updatedPresets);
                                      saveCustomTermsPresets(updatedPresets);
                                    }}
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors ${
                                      isActive
                                        ? 'bg-[#1685ed] text-white border-[#1685ed] shadow-xs'
                                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#1685ed] hover:text-[#1685ed]'
                                    }`}
                                  >
                                    {sec}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = termsList.filter((_, idx) => idx !== i);
                          updateField('termsItems', next);
                          const updatedPresets = {
                            ...termsPresets,
                            [draft.termsTitle]: next,
                          };
                          setTermsPresets(updatedPresets);
                          saveCustomTermsPresets(updatedPresets);
                        }}
                        className="p-1.5 mt-1 rounded text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                        title="Remove line"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => updateField('termsItems', [...termsList, ''])}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-dashed border-[#1685ed] text-[#1685ed] hover:bg-[#eaf3ff] text-xs font-bold transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Term Line</span>
                  </button>
                </div>
              ) : (
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed m-0">
                  {termsList.map((term, i) => (
                    <li key={i}>{term}</li>
                  ))}
                </ol>
              )}
            </div>

            {/* ADDITIONAL DETAILS */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3 shadow-sm">
              <button
                type="button"
                onClick={() => descriptionRef.current?.focus()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-bold transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>ADD DESCRIPTION</span>
              </button>

              <textarea
                ref={descriptionRef}
                value={draft.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Enter additional description..."
                rows={4}
                className="w-full px-3 py-2 rounded-md border border-[#ccd1d9] text-xs bg-white text-[#172b4d] placeholder-slate-400 focus:outline-none focus:border-[#1685ed]"
              />

              {/* Client Choice: Grill & Cutting Specs */}
              <div
                ref={clientChoiceRef}
                className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                  clientChoiceError && !isClientChoiceComplete
                    ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-200'
                    : isClientChoiceComplete
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : 'border-slate-200 bg-slate-50/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-extrabold text-[#172b4d] uppercase tracking-wide">
                      Client Choice *
                    </span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                        isClientChoiceComplete
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {isClientChoiceComplete ? '✓ Ready' : 'Required'}
                    </span>
                  </div>
                  <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5">
                    {(['horizontally', 'vertically'] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => {
                          setGrillOrientation(dir);
                          const current = draft.description || '';
                          if (current.includes('installed horizontally') || current.includes('installed vertically')) {
                            updateField(
                              'description',
                              current.replace(/installed (?:horizontally|vertically)/g, `installed ${dir}`)
                            );
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold capitalize transition-colors ${
                          grillOrientation === dir
                            ? 'bg-[#1685ed] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  {[
                    { group: '1. SQUARE ROD', material: 'Square Rod', opts: ['12 MM', '16 MM', '20 MM'] },
                    { group: '2. ROUND ROD', material: 'Round Rod', opts: ['12 MM', '16 MM', '20 MM'] },
                    { group: '3. SQUARE PIPE', material: 'Square Pipe', opts: ['16 MM', '20 MM'] },
                    { group: '4. ROUND PIPE', material: 'Round Pipe', opts: ['16 MM', '20 MM'] },
                    { group: '5. SS 304 SQUARE PIPE', material: 'SS 304 Square Pipe', opts: ['16 MM', '20 MM'] },
                    { group: '6. SS 304 ROUND PIPE', material: 'SS 304 Round Pipe', opts: ['16 MM', '20 MM'] },
                    { group: '7. PATTA KAMBI', material: 'Patta Kambi', opts: ['Flat Bar'] },
                    { group: '8. NONE OF ABOVE', material: 'None', opts: ['None of the above'] },
                    ...(hasSquareGrill
                      ? [{ group: '9. CUTTING TYPES', material: 'Cutting Type', opts: ['Square Cutting', 'Diamond Cutting'], isCutting: true }]
                      : []),
                  ].map((section) => (
                    <div key={section.group} className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-600">{section.group}</div>
                      <div className="flex flex-wrap gap-1">
                        {section.opts.map((opt) => {
                          const isPattaKambi = section.material === 'Patta Kambi';
                          const isNoneOpt = section.material === 'None';
                          const sentencePrefix = isNoneOpt
                            ? 'Client Choice: None of the above.'
                            : section.isCutting
                              ? `Cutting Type: ${opt}.`
                              : isPattaKambi
                                ? 'The grill fabrication project uses Flat Bar Patta installed vertically and Kambi installed horizontally.'
                                : `The grill fabrication project uses ${opt} ${section.material} installed `;
                          const fullSentence =
                            isNoneOpt || section.isCutting || isPattaKambi
                              ? sentencePrefix
                              : `${sentencePrefix}${grillOrientation}.`;
                          const lines = (draft.description || '')
                            .split('\n')
                            .map((l) => l.trim())
                            .filter(Boolean);
                          const isSelected = lines.some((l) => l.startsWith(sentencePrefix));
                          return (
                            <button
                              key={`${section.group}-${opt}`}
                              type="button"
                              onClick={() => {
                                let nextLines: string[];
                                if (isNoneOpt) {
                                  nextLines = isSelected
                                    ? lines.filter((l) => l !== 'Client Choice: None of the above.')
                                    : [
                                        ...lines.filter(
                                          (l) =>
                                            !l.startsWith('The grill fabrication project uses ') &&
                                            !l.startsWith('Cutting Type:')
                                        ),
                                        fullSentence,
                                      ];
                                } else {
                                  nextLines = isSelected
                                    ? lines.filter((l) => !l.startsWith(sentencePrefix))
                                    : [
                                        ...lines.filter((l) => l !== 'Client Choice: None of the above.'),
                                        fullSentence,
                                      ];
                                }
                                const nextHasSquare = nextLines.some(
                                  (l) =>
                                    l.includes('Square Rod installed') ||
                                    l.includes('Square Pipe installed') ||
                                    l.includes('SS 304 Square Pipe installed')
                                );
                                if (!nextHasSquare) {
                                  nextLines = nextLines.filter((l) => !l.startsWith('Cutting Type:'));
                                }
                                updateField('description', nextLines.join('\n'));
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                                isSelected
                                  ? 'bg-[#1685ed] text-white border-[#1685ed]'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#1685ed] hover:text-[#1685ed]'
                              }`}
                            >
                              {isSelected ? `✓ ${opt}` : `+ ${opt}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {clientChoiceError && !isClientChoiceComplete && (
                  <div className="text-[11px] font-bold text-rose-700 bg-rose-100/80 border border-rose-200 rounded px-2 py-1">
                    {hasSquareGrill && !hasCuttingChoice
                      ? 'Required: Select Square Cutting or Diamond Cutting for Square items.'
                      : 'Required: Select at least 1 Grill (1–6) to save.'}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#172b4d] mb-1">
                    <ImageIcon className="h-3.5 w-3.5 text-[#1685ed]" />
                    <span>ADD IMAGE</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                  />
                  {draft.imageDataUrl && (
                    <div className="mt-2 flex items-center gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-200">
                      <img
                        src={draft.imageDataUrl}
                        alt="Attached design"
                        className="h-12 w-12 object-cover rounded border border-slate-200"
                      />
                      <span className="text-[11px] font-medium text-slate-600 truncate flex-1">
                        {draft.imageName || 'Attached image'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeDraft((prev) => ({ ...prev, imageDataUrl: undefined, imageName: undefined }))
                        }
                        className="p-1 text-rose-500 hover:text-rose-700"
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#172b4d] mb-1">
                    <FileText className="h-3.5 w-3.5 text-[#1685ed]" />
                    <span>ADD DOCUMENT</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleDocumentUpload}
                    className="w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                  />
                  {draft.documentName && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                      <span className="truncate">{draft.documentName}</span>
                      <button
                        type="button"
                        onClick={() => updateField('documentName', undefined)}
                        className="text-rose-500 hover:text-rose-700"
                        title="Remove document"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* AMOUNT SUMMARY */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-sm">
              <div className="space-y-3.5">
                <h3 className="text-base font-bold text-[#172b4d] text-right m-0">Amount Summary</h3>

                <div className="flex items-center justify-between text-xs text-slate-600 border-b border-slate-100 pb-2">
                  <span className="font-semibold">Subtotal ({totals.totalQty} qty)</span>
                  <span className="font-mono font-bold text-[#172b4d]">₹{fmtINR(totals.subtotal)}</span>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <label className="text-xs font-bold text-[#172b4d] m-0">Discount (%)</label>
                  <NumericInput
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    value={draft.discount}
                    onChange={(e) => {
                      const pct = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                      const amt =
                        totals.subtotal > 0
                          ? Number(((totals.subtotal * pct) / 100).toFixed(2))
                          : 0;
                      onChangeDraft({ ...draft, discount: pct, discountAmount: amt });
                    }}
                    className="w-28 px-2.5 py-1.5 rounded-md border border-[#ccd1d9] text-right font-mono text-sm bg-white text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <label className="text-xs font-bold text-[#172b4d] m-0">Discount (₹)</label>
                  <NumericInput
                    type="number"
                    min={0}
                    step="any"
                    value={draft.discountAmount}
                    onChange={(e) => {
                      const amt = Math.max(0, parseFloat(e.target.value) || 0);
                      const pct =
                        totals.subtotal > 0
                          ? Number(((amt / totals.subtotal) * 100).toFixed(2))
                          : 0;
                      onChangeDraft({ ...draft, discountAmount: amt, discount: pct });
                    }}
                    className="w-28 px-2.5 py-1.5 rounded-md border border-[#ccd1d9] text-right font-mono text-sm bg-white text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                  />
                </div>

                {totals.totalDiscount > 0 && (
                  <div className="flex items-center justify-end gap-2 text-xs font-mono text-rose-600 font-semibold">
                    <span>Total Discount:</span>
                    <span>-₹{fmtINR(totals.totalDiscount)}</span>
                  </div>
                )}

                <label className="flex items-center justify-end gap-2.5 cursor-pointer select-none">
                  <span className="text-xs font-bold text-[#172b4d]">Round Off</span>
                  <input
                    type="checkbox"
                    checked={draft.roundOff}
                    onChange={(e) => updateField('roundOff', e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1685ed] cursor-pointer"
                  />
                </label>
              </div>

              <div className="nmf-grand-total-box bg-[#eaf3ff] border border-blue-200 px-4 py-4 rounded-lg text-right">
                <div className="nmf-grand-total-label text-[11px] font-bold uppercase tracking-wider text-[#1685ed]">
                  Grand Total
                </div>
                <div className="nmf-grand-total-value text-2xl font-black font-mono text-[#172b4d] mt-0.5">
                  Total: ₹ {fmtINR(totals.grandTotal)}
                </div>
              </div>
            </div>
          </div>

          {/* Duplicate Estimation No. Prompt */}
          {duplicateEstConfirm && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  Estimation <strong>{duplicateEstConfirm.estNo}</strong> ({duplicateEstConfirm.client}, ₹{fmtINR(duplicateEstConfirm.grandTotal)}) already exists in the database. Update it or save as a new Estimation No.?
                </span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => handleSaveToDatabase('update')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                >
                  Update Existing
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveToDatabase('new')}
                  className="px-3 py-1.5 rounded-lg bg-[#1685ed] hover:bg-blue-600 text-white font-bold text-xs"
                >
                  Save as New ({getNextEstimationNumber()})
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateEstConfirm(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* FOOTER ACTION BUTTONS */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => handleSaveToDatabase()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1685ed] hover:bg-blue-600 text-white text-xs font-extrabold shadow-sm transition-colors"
            >
              <Database className="h-4 w-4" />
              <span>{activeSavedEstimationId ? 'UPDATE IN DATABASE' : 'SAVE TO DATABASE'}</span>
            </button>

            {activeSavedEstimationId && (
              <button
                type="button"
                onClick={() => handleSaveToDatabase('new')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold transition-colors"
              >
                <Copy className="h-4 w-4" />
                <span>SAVE AS NEW COPY</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>SAVE DRAFT</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold transition-colors"
            >
              <Eye className="h-4 w-4" />
              <span>PREVIEW</span>
            </button>

            <button
              type="button"
              disabled={isDownloadingPdf}
              onClick={handleDownloadPdfDirect}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] disabled:opacity-60 text-[#1685ed] text-xs font-extrabold transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>{isDownloadingPdf ? 'SAVING PDF...' : 'DOWNLOAD PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>PRINT</span>
            </button>

            <button
              type="button"
              disabled={isSendingWhatsApp}
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#20b446] hover:bg-[#199a3b] disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition-colors"
            >
              <Share2 className="h-4 w-4" />
              <span>{isSendingWhatsApp ? 'SENDING PDF...' : 'SHARE WHATSAPP'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* THEME GALLERY & CUSTOM THEME EDITOR MODAL */}
      <EstimationThemeModal
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        prefs={themePrefs}
        onChangePrefs={handleUpdateThemePrefs}
        onOpenPdfPreview={() => setShowPreview(true)}
      />

      {/* LIVE PRINT PREVIEW MODAL (With Instant PDF Theme Switcher & A4 Portrait/Landscape) */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-5">
          <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2.5">
                <Eye className="h-4 w-4 text-sky-400" />
                <span className="text-sm font-bold text-white">
                  Live PDF Preview — {draft.estNo || 'NMF 01'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Instant PDF Theme Switcher */}
                <select
                  value={themePrefs.pdfThemeId}
                  onChange={(e) =>
                    handleUpdateThemePrefs({ ...themePrefs, pdfThemeId: e.target.value })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-sky-200 focus:outline-none focus:border-sky-400"
                  title="Switch PDF Theme Instantly"
                >
                  {allThemes.map((t) => (
                    <option key={t.id} value={t.id}>
                      PDF Theme: {t.name}
                    </option>
                  ))}
                </select>

                {/* Portrait / Landscape Toggle */}
                <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateThemePrefs({ ...themePrefs, pdfOrientation: 'portrait' })
                    }
                    className={`px-2 py-1 rounded font-bold transition-colors ${themePrefs.pdfOrientation === 'portrait'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    A4 Portrait
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateThemePrefs({ ...themePrefs, pdfOrientation: 'landscape' })
                    }
                    className={`px-2 py-1 rounded font-bold transition-colors ${themePrefs.pdfOrientation === 'landscape'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                      }`}
                  >
                    A4 Landscape
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowPreview(false);
                    setShowThemeModal(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>Themes</span>
                </button>

                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdfDirect}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isDownloadingPdf ? 'Saving PDF...' : 'Download PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPreview(false);
                    setTimeout(onPrint, 120);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1685ed] hover:bg-blue-600 text-white text-xs font-bold"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-800/80 flex justify-center">
              <div
                className="bg-white shadow-2xl rounded-lg overflow-hidden transition-all w-full"
                style={{
                  maxWidth: themePrefs.pdfOrientation === 'landscape' ? '1123px' : '794px',
                  minHeight: themePrefs.pdfOrientation === 'landscape' ? '794px' : '1123px',
                  padding: '28px 32px',
                  backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
                }}
              >
                <Nmf01SheetMarkup
                  draft={draft}
                  pdfTheme={pdfTheme}
                  orientation={themePrefs.pdfOrientation}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* Shared Clean Printable Sheet Markup (used both in Preview modal and @media print) */
const Nmf01SheetMarkup: React.FC<{
  draft: Nmf01Draft;
  pdfTheme: EstimationTheme;
  orientation: PdfOrientation;
}> = ({ draft, pdfTheme, orientation }) => {
  const totals = computeNmf01Totals(draft);
  const termsList =
    draft.termsItems && draft.termsItems.length > 0
      ? draft.termsItems.filter((t) => t.trim().length > 0)
      : DEFAULT_NMF01_TERMS[draft.termsTitle] || DEFAULT_NMF01_TERMS['T01 - Terms & Conditions'];

  const isDefaultNmf01 = pdfTheme.id === 'nmf01';
  const [printCfg, setPrintCfg] = useState(() => getActiveFirmSettings(loadErpState()).print);

  useEffect(() => {
    const syncPrint = () => setPrintCfg(getActiveFirmSettings(loadErpState()).print);
    window.addEventListener(ERP_UPDATE_EVENT, syncPrint);
    window.addEventListener('storage', syncPrint);
    return () => {
      window.removeEventListener(ERP_UPDATE_EVENT, syncPrint);
      window.removeEventListener('storage', syncPrint);
    };
  }, []);

  const headerCompanyName = (printCfg.companyName || 'NATIONAL STEEL DOORS & WINDOWS').toUpperCase();

  return (
    <div
      className="nmf-pdf-themed space-y-3"
      style={{
        backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
        color: pdfTheme.textColor,
        fontFamily: pdfTheme.fontFamily,
        fontSize: `${pdfTheme.fontSize}px`,
      }}
    >
      <style>{`@media print { @page { size: A4 ${orientation}; margin: 7mm; } }`}</style>

      {/* PDF Header */}
      <div
        className={`flex items-center justify-between pb-2.5 ${isDefaultNmf01 ? 'border-b-2' : 'px-4 py-3 rounded-xl border'
          }`}
        style={
          isDefaultNmf01
            ? { borderColor: pdfTheme.secondary }
            : {
              backgroundColor: pdfTheme.headerBg,
              color: pdfTheme.headerText,
              borderColor: pdfTheme.borderColor,
            }
        }
      >
        <div className="flex items-center gap-3">
          {printCfg.showCompanyLogo && printCfg.companyLogoDataUrl && (
            <img
              src={printCfg.companyLogoDataUrl}
              alt="Company Logo"
              className="h-12 max-w-[110px] object-contain rounded"
            />
          )}
          <div>
            <h1
              className="text-2xl font-extrabold m-0"
              style={{ color: isDefaultNmf01 ? pdfTheme.textColor : pdfTheme.headerText }}
            >
              Estimation
            </h1>
            <div
              className="text-xs mt-0.5"
              style={{
                color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
                opacity: isDefaultNmf01 ? 1 : 0.85,
              }}
            >
              Estimation No.: {draft.estNo || 'NMF 01'}
            </div>
          </div>
        </div>
        <div className="text-right max-w-[60%]">
          {printCfg.showCompanyName && (
            <div
              className="text-lg font-extrabold leading-tight"
              style={{ color: isDefaultNmf01 ? pdfTheme.textColor : pdfTheme.headerText }}
            >
              {headerCompanyName}
            </div>
          )}
          {printCfg.showAddress && printCfg.address.trim() && (
            <div
              className="text-[10.5px] leading-snug mt-0.5"
              style={{
                color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
                opacity: isDefaultNmf01 ? 1 : 0.9,
              }}
            >
              {printCfg.address}
            </div>
          )}
          <div
            className="text-[10.5px] mt-0.5 flex flex-wrap justify-end gap-x-3 gap-y-0.5"
            style={{
              color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
              opacity: isDefaultNmf01 ? 1 : 0.85,
            }}
          >
            {printCfg.showPhoneNumber && printCfg.phoneNumber.trim() && (
              <span>Ph: {printCfg.phoneNumber}</span>
            )}
            {printCfg.showEmail && printCfg.email.trim() && <span>{printCfg.email}</span>}
            {printCfg.showTinOnSale && printCfg.tinOnSale.trim() && (
              <span>TIN/GST: {printCfg.tinOnSale}</span>
            )}
            <span>Date: {draft.date}</span>
          </div>
        </div>
      </div>

      {/* Client Details */}
      <div
        className="grid grid-cols-3 gap-2 text-xs border rounded-lg px-3 py-2"
        style={{
          backgroundColor: pdfTheme.tableStripeBg,
          borderColor: pdfTheme.borderColor,
        }}
      >
        <div>
          <span className="font-bold block" style={{ color: pdfTheme.mutedText }}>
            Client Name
          </span>
          <span className="font-bold" style={{ color: pdfTheme.textColor }}>
            {draft.client || '—'}
          </span>
        </div>
        <div>
          <span className="font-bold block" style={{ color: pdfTheme.mutedText }}>
            Phone Number
          </span>
          <span className="font-semibold">{draft.phone || '—'}</span>
        </div>
        <div>
          <span className="font-bold block" style={{ color: pdfTheme.mutedText }}>
            Project / Site Location
          </span>
          <span className="font-semibold">{draft.location || '—'}</span>
        </div>
        <div>
          <span className="font-bold block" style={{ color: pdfTheme.mutedText }}>
            Sales Representative
          </span>
          <span className="font-semibold">{draft.sales || '—'}</span>
        </div>
        <div>
          <span className="font-bold block" style={{ color: pdfTheme.mutedText }}>
            Estimation No.
          </span>
          <span className="font-mono font-bold">{draft.estNo || 'NMF 01'}</span>
        </div>
        <div>
          <span className="font-bold block" style={{ color: pdfTheme.mutedText }}>
            Estimation Date
          </span>
          <span className="font-mono font-semibold">{draft.date}</span>
        </div>
      </div>

      {/* Items Table (Repeated headers on multi-page PDF) */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr
            style={{
              backgroundColor: pdfTheme.tableHeaderBg,
              color: pdfTheme.tableHeaderText,
            }}
          >
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              SL No.
            </th>
            <th
              className="px-2.5 py-2 text-left"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Product Name
            </th>
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Width (CM)
            </th>
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Height (CM)
            </th>
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Qty
            </th>
            <th
              className="px-2 py-2 text-right"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Unit Price (₹)
            </th>
            <th
              className="px-2 py-2 text-right"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Total (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          {draft.items.map((row, idx) => {
            const accSummary =
              row.accessoriesList && row.accessoriesList.length > 0
                ? formatAccessoriesNote(row.accessoriesList)
                : cleanAccessoryDisplayName(row.accessoriesNote || '');
            return (
              <tr
                key={row.id}
                style={{
                  backgroundColor: idx % 2 === 1 ? pdfTheme.tableStripeBg : pdfTheme.cardBg,
                }}
              >
                <td
                  className="px-2 py-1.5 text-center align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  {idx + 1}
                </td>
                <td
                  className="px-2.5 py-1.5 text-left font-semibold align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  <div>{row.name || '—'}</div>
                  {accSummary && (
                    <div className="mt-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                      <span className="font-bold">Accessories:</span> {accSummary}
                    </div>
                  )}
                </td>
                <td
                  className="px-2 py-1.5 text-center font-mono align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  {row.width}
                </td>
                <td
                  className="px-2 py-1.5 text-center font-mono align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  {row.height}
                </td>
                <td
                  className="px-2 py-1.5 text-center font-mono font-bold align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  {row.qty}
                </td>
                <td
                  className="px-2 py-1.5 text-right font-mono align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  {fmtINR(Number(row.price) || 0)}
                </td>
                <td
                  className="px-2 py-1.5 text-right font-mono font-bold align-top"
                  style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                >
                  {fmtINR((Number(row.qty) || 0) * (Number(row.price) || 0))}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr
            className="font-bold"
            style={{
              backgroundColor: pdfTheme.tableStripeBg,
              color: pdfTheme.textColor,
            }}
          >
            <th
              colSpan={4}
              className="px-2.5 py-2 text-right"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            >
              TOTAL
            </th>
            <th
              className="px-2 py-2 text-center font-mono"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            >
              {totals.totalQty}
            </th>
            <th className="px-2 py-2" style={{ border: `1px solid ${pdfTheme.borderColor}` }} />
            <th
              className="px-2 py-2 text-right font-mono"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            >
              ₹{fmtINR(totals.subtotal)}
            </th>
          </tr>
        </tfoot>
      </table>

      {/* Terms (Maximum Horizontal Width) + Compact Amount Summary */}
      <div className="grid grid-cols-12 gap-3 pt-1" style={{ breakInside: 'avoid' }}>
        <div
          className="col-span-8 border rounded-lg px-3 py-2.5 space-y-1.5"
          style={{ backgroundColor: pdfTheme.cardBg, borderColor: pdfTheme.borderColor }}
        >
          <div className="font-bold text-[11px]" style={{ color: pdfTheme.primary }}>
            {draft.termsTitle}
          </div>
          <ol className="list-decimal pl-4 space-y-1 text-[10px] leading-snug m-0" style={{ color: pdfTheme.textColor }}>
            {termsList.map((t, i) => {
              const trimmed = t.trim();
              const nlIdx = trimmed.indexOf('\n');
              if (nlIdx > 0) {
                const heading = trimmed.slice(0, nlIdx).trim().replace(/[:\-]+$/, '');
                const body = trimmed.slice(nlIdx + 1).replace(/\s*\n+\s*/g, ' ').trim();
                return (
                  <li key={i} className="leading-snug">
                    <span className="font-bold">{heading}:</span> {body}
                  </li>
                );
              }
              return (
                <li key={i} className="leading-snug">
                  {trimmed}
                </li>
              );
            })}
          </ol>
          {draft.description.trim() && (
            <div className="pt-1.5 border-t" style={{ borderColor: pdfTheme.borderColor }}>
              <div className="font-bold text-[10px] mb-0.5 text-black">
                Additional Notes:
              </div>
              <div className="text-[10px] whitespace-pre-wrap leading-snug">
                {draft.description.split('\n').map((line, idx) => {
                  if (line.trim().toLowerCase().startsWith('cutting type:')) {
                    const colonIdx = line.indexOf(':');
                    const labelPart = line.slice(0, colonIdx + 1);
                    const valuePart = line.slice(colonIdx + 1);
                    return (
                      <div key={idx}>
                        <span className="text-black font-bold">{labelPart}</span>
                        <span className="text-red-600 font-semibold">{valuePart}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={idx} className="text-red-600 font-semibold">
                      {line || '\u00A0'}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {draft.imageDataUrl && (
            <div className="pt-1.5">
              <img
                src={draft.imageDataUrl}
                alt="Attached reference"
                className="max-h-28 rounded border"
                style={{ borderColor: pdfTheme.borderColor }}
              />
            </div>
          )}
        </div>

        <div
          className="col-span-4 border rounded-lg px-3 py-2.5 space-y-1.5 text-xs text-right flex flex-col justify-between"
          style={{ backgroundColor: pdfTheme.cardBg, borderColor: pdfTheme.borderColor }}
        >
          <div className="space-y-1.5">
            <div
              className="font-bold text-xs border-b pb-1"
              style={{ borderColor: pdfTheme.borderColor, color: pdfTheme.primary }}
            >
              Amount Summary
            </div>
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-mono font-bold">₹{fmtINR(totals.subtotal)}</span>
            </div>
            {totals.totalDiscount > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>
                  Discount{draft.discount > 0 ? ` (${draft.discount}%)` : ''}:
                </span>
                <span className="font-mono">-₹{fmtINR(totals.totalDiscount)}</span>
              </div>
            )}
          </div>
          <div
            className="border rounded px-2.5 py-2 mt-1.5"
            style={{
              backgroundColor: pdfTheme.grandTotalBg,
              borderColor: pdfTheme.borderColor,
            }}
          >
            <div
              className="text-[9.5px] font-bold uppercase"
              style={{ color: pdfTheme.grandTotalLabel }}
            >
              Grand Total
            </div>
            <div
              className="text-lg font-black font-mono"
              style={{ color: pdfTheme.grandTotalText }}
            >
              ₹ {fmtINR(totals.grandTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Signature Styling Footer */}
      <div
        className="grid grid-cols-2 gap-8 pt-3 mt-2 border-t text-xs"
        style={{ borderColor: pdfTheme.borderColor, breakInside: 'avoid' }}
      >
        <div>
          <div className="h-6" />
          <div className="border-t pt-1 font-semibold text-[11px]" style={{ borderColor: pdfTheme.borderColor, color: pdfTheme.mutedText }}>
            Customer Acceptance Signature
          </div>
        </div>
        <div className="text-right">
          <div className="h-6" />
          <div className="border-t pt-1 font-bold text-[11px]" style={{ borderColor: pdfTheme.borderColor, color: pdfTheme.primary }}>
            For NATIONAL STEEL DOORS & WINDOWS
          </div>
          <div className="text-[10px]" style={{ color: pdfTheme.mutedText }}>
            Authorized Signatory
          </div>
        </div>
      </div>
    </div>
  );
};

export const PrintableNmf01Estimation: React.FC<{ draft: Nmf01Draft }> = ({ draft }) => {
  const [prefs, setPrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );

  useEffect(() => {
    const sync = () => setPrefs(loadEstimationThemePreferences());
    window.addEventListener(ESTIMATION_THEME_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ESTIMATION_THEME_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const pdfTheme = resolveEstimationTheme(prefs.pdfThemeId, prefs);

  return (
    <div id="nmf01-print-sheet-root" className="hidden print:block print-only-container bg-white">
      <Nmf01SheetMarkup
        draft={draft}
        pdfTheme={pdfTheme}
        orientation={prefs.pdfOrientation}
      />
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Plus,
  Trash2,
  Save,
  Eye,
  Download,
  Printer,
  Share2,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  X,
  Check,
  Database,
  Palette,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type {
  SavedEstimationRecord,
  SavedSaleOrderItem,
  SavedSaleOrderRecord,
} from '../types/priceMaster';
import {
  loadWhatsAppApiConfig,
  isWhatsAppApiReady,
  normalizeWhatsAppPhone,
  generateQuotationPdfBytes,
  sendQuotationPdfViaWhatsAppApi,
} from '../lib/whatsappApi';
import { exportExactPrintDomToVectorPdf } from '../lib/quotationPdfExport';
import { EstimationThemeModal } from './EstimationThemeModal';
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
import {
  ERP_UPDATE_EVENT,
  getActiveFirmSettings,
  loadErpState,
} from '../lib/erpStore';
import { cleanAccessoryDisplayName, formatAccessoriesNote } from './Nmf01EstimationTab';

export interface SaleOrderDraft {
  orderNo: string;
  sourceEstId?: string;
  sourceEstNo?: string;
  client: string;
  phone: string;
  location: string;
  orderDate: string;
  dueDate: string;
  paymentType: string;
  advancePaid: number;
  termsTitle: string;
  termsDescription: string;
  discountPct: number;
  discountAmt: number;
  roundOff: boolean;
  description: string;
  imageDataUrl?: string;
  imageName?: string;
  documentName?: string;
  items: SavedSaleOrderItem[];
}

const DEFAULT_SALE_ORDER_TERMS =
  `QUOTATION Company T&C*\n- We are using 16 gauge (120GSM) TATA GI sheets.\n- 60% advance payment with order confirmation, 40% before dispatch.\n- Delivery within 15 working days from receipt of advance.`;

const DEFAULT_PAYMENT_TYPES = ['Cash', 'UPI / GPay', 'Bank Transfer', 'Cheque', 'Card'];
const UNIT_OPTIONS = ['NONE', 'NOS', 'PCS', 'SET', 'SQ.FT', 'MTR'];

const fmtINR = (val: number) =>
  Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function addDaysIso(dateIso: string, days: number): string {
  const d = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateIso;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getNextSaleOrderNumber(existingOrders: SavedSaleOrderRecord[]): string {
  let maxNum = 0;
  for (const ord of existingOrders) {
    const m = (ord.orderNo || '').match(/(\d+)\s*$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `SO-${String(next).padStart(2, '0')}`;
}

export function createEmptySaleOrderRow(overrides?: Partial<SavedSaleOrderItem>): SavedSaleOrderItem {
  return {
    id: `so-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: overrides?.name ?? '',
    width: overrides?.width ?? 0,
    height: overrides?.height ?? 0,
    widthHeightText:
      overrides?.widthHeightText ??
      (overrides?.width || overrides?.height ? `${overrides?.width ?? 0} × ${overrides?.height ?? 0}` : ''),
    qty: overrides?.qty ?? 1,
    unit: overrides?.unit ?? 'NOS',
    price: overrides?.price ?? 0,
    basePrice: overrides?.basePrice,
    marginPct: overrides?.marginPct,
    marginAmount: overrides?.marginAmount,
    discountPct: overrides?.discountPct ?? 0,
    discountAmt: overrides?.discountAmt ?? 0,
    accessoriesNote: overrides?.accessoriesNote,
  };
}

export function createDefaultSaleOrderDraft(existingOrders: SavedSaleOrderRecord[] = []): SaleOrderDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    orderNo: getNextSaleOrderNumber(existingOrders),
    client: '',
    phone: '',
    location: '',
    orderDate: today,
    dueDate: addDaysIso(today, 15),
    paymentType: 'Cash',
    advancePaid: 0,
    termsTitle: 'Sale Order',
    termsDescription: DEFAULT_SALE_ORDER_TERMS,
    discountPct: 0,
    discountAmt: 0,
    roundOff: true,
    description: '',
    items: [createEmptySaleOrderRow({ qty: 0, unit: 'NONE' }), createEmptySaleOrderRow({ qty: 0, unit: 'NONE' })],
  };
}

export function estimationRecordToSaleOrderDraft(
  est: SavedEstimationRecord,
  existingOrders: SavedSaleOrderRecord[]
): SaleOrderDraft {
  const today = new Date().toISOString().slice(0, 10);
  const rows: SavedSaleOrderItem[] =
    est.items && est.items.length > 0
      ? est.items.map((it) => {
          const accText =
            it.accessoriesList && it.accessoriesList.length > 0
              ? formatAccessoriesNote(it.accessoriesList)
              : cleanAccessoryDisplayName(it.accessoriesNote || '');
          return createEmptySaleOrderRow({
            name: it.name,
            width: Number(it.width) || 0,
            height: Number(it.height) || 0,
            widthHeightText: `${Number(it.width) || 0} × ${Number(it.height) || 0}`,
            qty: Number(it.qty) || 1,
            unit: 'NOS',
            price: Number(it.price) || 0,
            basePrice: it.basePrice !== undefined ? Number(it.basePrice) : undefined,
            marginPct: it.marginPct !== undefined ? Number(it.marginPct) : undefined,
            marginAmount: it.marginAmount !== undefined ? Number(it.marginAmount) : undefined,
            discountPct: 0,
            discountAmt: 0,
            accessoriesNote: accText || undefined,
          });
        })
      : [createEmptySaleOrderRow()];

  const termsText =
    est.termsItems && est.termsItems.length > 0
      ? `QUOTATION Company T&C*\n${est.termsItems.map((t) => `- ${t}`).join('\n')}`
      : DEFAULT_SALE_ORDER_TERMS;

  return {
    orderNo: getNextSaleOrderNumber(existingOrders),
    sourceEstId: est.id,
    sourceEstNo: est.estNo,
    client: est.client || '',
    phone: est.phone || '',
    location: est.location || '',
    orderDate: today,
    dueDate: addDaysIso(today, 15),
    paymentType: 'Cash',
    advancePaid: 0,
    termsTitle: 'Sale Order',
    termsDescription: termsText,
    discountPct: Number(est.discount) || 0,
    discountAmt: Number(est.discountAmount) || 0,
    roundOff: est.roundOff !== false,
    description: est.description || '',
    imageDataUrl: est.imageDataUrl,
    imageName: est.imageName,
    documentName: est.documentName,
    items: rows,
  };
}

export function savedSaleOrderToDraft(rec: SavedSaleOrderRecord): SaleOrderDraft {
  return {
    orderNo: rec.orderNo,
    sourceEstId: rec.sourceEstId,
    sourceEstNo: rec.sourceEstNo,
    client: rec.client,
    phone: rec.phone,
    location: rec.location,
    orderDate: rec.orderDate,
    dueDate: rec.dueDate,
    paymentType: rec.paymentType || 'Cash',
    advancePaid: Number(rec.advancePaid) || 0,
    termsTitle: rec.termsTitle || 'Sale Order',
    termsDescription: rec.termsDescription || DEFAULT_SALE_ORDER_TERMS,
    discountPct: Number(rec.discountPct) || 0,
    discountAmt: Number(rec.discountAmt) || 0,
    roundOff: rec.roundOff !== false,
    description: rec.description || '',
    imageDataUrl: rec.imageDataUrl,
    imageName: rec.imageName,
    documentName: rec.documentName,
    items: rec.items && rec.items.length > 0 ? rec.items.map((r) => ({ ...r })) : [createEmptySaleOrderRow()],
  };
}

export function computeSaleOrderTotals(draft: SaleOrderDraft) {
  let totalQty = 0;
  let totalItemDiscount = 0;
  let subtotal = 0;

  for (const row of draft.items) {
    const qty = Number(row.qty) || 0;
    const price = Number(row.price) || 0;
    const gross = qty * price;
    const discAmt = Number(row.discountAmt) || 0;
    const net = Math.max(0, gross - discAmt);
    totalQty += qty;
    totalItemDiscount += discAmt;
    subtotal += net;
  }

  const orderDiscAmt =
    (Number(draft.discountAmt) || 0) > 0
      ? Number(draft.discountAmt) || 0
      : draft.discountPct > 0
        ? Number(((subtotal * draft.discountPct) / 100).toFixed(2))
        : 0;
  const afterDisc = Math.max(0, subtotal - orderDiscAmt);
  const grandTotal = draft.roundOff ? Math.round(afterDisc) : Number(afterDisc.toFixed(2));
  const roundOffDiff = Number((grandTotal - afterDisc).toFixed(2));
  const advancePaid = Number(draft.advancePaid) || 0;
  const balanceDue = Math.max(0, Number((grandTotal - advancePaid).toFixed(2)));

  return {
    totalQty,
    totalItemDiscount,
    subtotal,
    orderDiscAmt,
    roundOffDiff,
    grandTotal,
    advancePaid,
    balanceDue,
  };
}

interface SaleOrderTabProps {
  draft: SaleOrderDraft;
  onChangeDraft: (updater: SaleOrderDraft | ((prev: SaleOrderDraft) => SaleOrderDraft)) => void;
  activeSaleOrderId: string | null;
  onChangeActiveSaleOrderId: (id: string | null) => void;
  onPrint: () => void;
  onOpenSavedOrdersTab?: () => void;
  onConvertToTaxInvoice?: (order: SavedSaleOrderRecord) => void;
}

export const SaleOrderTab: React.FC<SaleOrderTabProps> = ({
  draft,
  onChangeDraft,
  activeSaleOrderId,
  onChangeActiveSaleOrderId,
  onPrint,
  onOpenSavedOrdersTab,
  onConvertToTaxInvoice,
}) => {
  const { savedEstimations, savedSaleOrders, saveSaleOrderToDb } = usePriceMaster();
  const [paymentTypes, setPaymentTypes] = useState<string[]>(DEFAULT_PAYMENT_TYPES);
  const [showAddPaymentInput, setShowAddPaymentInput] = useState(false);
  const [newPaymentType, setNewPaymentType] = useState('');
  const [showDescBox, setShowDescBox] = useState(Boolean(draft.description));
  const [showPreview, setShowPreview] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [themePrefs, setThemePrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );
  const [toast, setToast] = useState<string | null>(null);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  useEffect(() => {
    const syncTheme = () => setThemePrefs(loadEstimationThemePreferences());
    window.addEventListener(ESTIMATION_THEME_EVENT, syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener(ESTIMATION_THEME_EVENT, syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  const allThemes = getAllEstimationThemes(themePrefs);
  const pdfTheme = resolveEstimationTheme(themePrefs.pdfThemeId, themePrefs);

  const handleUpdateThemePrefs = (next: EstimationThemePreferences) => {
    setThemePrefs(next);
    saveEstimationThemePreferences(next);
  };

  const handleDownloadSaleOrderPdfDirect = async () => {
    if (isDownloadingPdf) return;
    const safeFileBase = `${draft.orderNo || 'SO-001'}_${draft.client || 'Client'}`
      .replace(/[^a-zA-Z0-9._ -]+/g, '_')
      .trim()
      .replace(/\s+/g, '_');
    const pdfFileName = `${safeFileBase}.pdf`;

    setIsDownloadingPdf(true);
    try {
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

      const exactVector = await exportExactPrintDomToVectorPdf({
        elementId: 'sale-order-print-sheet-root',
        fileName: pdfFileName,
        orientation: themePrefs.pdfOrientation,
        backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
      });

      const pdfBytes = exactVector || buildSaleOrderPdfBytes();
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
      showToast('Could not generate Sale Order PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  const totals = useMemo(() => computeSaleOrderTotals(draft), [draft]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3600);
  };

  const updateField = <K extends keyof SaleOrderDraft>(key: K, value: SaleOrderDraft[K]) => {
    onChangeDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateRow = (rowId: string, patch: Partial<SavedSaleOrderItem>) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.id !== rowId) return row;
        const merged = { ...row, ...patch };
        const gross = (Number(merged.qty) || 0) * (Number(merged.price) || 0);
        if (patch.discountPct !== undefined) {
          merged.discountAmt = Number(((gross * (Number(patch.discountPct) || 0)) / 100).toFixed(2));
        } else if (patch.discountAmt !== undefined) {
          merged.discountPct = gross > 0 ? Number((((Number(patch.discountAmt) || 0) / gross) * 100).toFixed(2)) : 0;
        } else if (patch.qty !== undefined || patch.price !== undefined) {
          if (merged.discountPct > 0) {
            merged.discountAmt = Number(((gross * merged.discountPct) / 100).toFixed(2));
          }
        }
        return merged;
      }),
    }));
  };

  const handleSaveSaleOrder = () => {
    const validItems = draft.items.filter((r) => r.name.trim() || (Number(r.price) || 0) > 0);
    if (validItems.length === 0) {
      showToast('Add at least one item before saving the Sale Order.');
      return;
    }

    const { saleOrder } = saveSaleOrderToDb({
      id: activeSaleOrderId || undefined,
      orderNo: draft.orderNo.trim() || getNextSaleOrderNumber(savedSaleOrders),
      sourceEstId: draft.sourceEstId,
      sourceEstNo: draft.sourceEstNo,
      client: draft.client.trim() || 'Walk-in Client',
      phone: draft.phone.trim(),
      location: draft.location.trim(),
      orderDate: draft.orderDate,
      dueDate: draft.dueDate,
      paymentType: draft.paymentType || 'Cash',
      advancePaid: totals.advancePaid,
      balanceDue: totals.balanceDue,
      termsTitle: draft.termsTitle || 'Sale Order',
      termsDescription: draft.termsDescription,
      discountPct: Number(draft.discountPct) || 0,
      discountAmt: totals.orderDiscAmt,
      roundOff: draft.roundOff,
      roundOffDiff: totals.roundOffDiff,
      description: draft.description,
      imageDataUrl: draft.imageDataUrl,
      imageName: draft.imageName,
      documentName: draft.documentName,
      items: validItems,
      totalQty: totals.totalQty,
      totalItemDiscount: totals.totalItemDiscount,
      subtotal: totals.subtotal,
      grandTotal: totals.grandTotal,
    });

    // Reset all items & fields to a fresh blank Sale Order with the next SO number, then move to Saved Orders tab
    const nextOrdersList = [saleOrder, ...savedSaleOrders.filter((o) => o.id !== saleOrder.id)];
    onChangeActiveSaleOrderId(null);
    onChangeDraft(createDefaultSaleOrderDraft(nextOrdersList));
    setShowDescBox(false);
    if (onOpenSavedOrdersTab) {
      onOpenSavedOrdersTab();
    } else {
      showToast(`Saved Sale Order ${saleOrder.orderNo} (${saleOrder.client}) & reset form!`);
    }
  };

  const handleNewSaleOrder = () => {
    onChangeActiveSaleOrderId(null);
    onChangeDraft(createDefaultSaleOrderDraft(savedSaleOrders));
    setShowDescBox(false);
    showToast('Started a fresh Sale Order.');
  };

  const handleShareWhatsApp = async () => {
    if (isSendingWhatsApp) return;
    const waCfg = loadWhatsAppApiConfig();
    const waPhone = normalizeWhatsAppPhone(draft.phone, waCfg.defaultCountryCode);
    const safeFileBase = `${draft.orderNo || 'SO-01'}_${draft.client || 'Client'}`
      .replace(/[^a-zA-Z0-9._ -]+/g, '_')
      .trim()
      .replace(/\s+/g, '_');
    const pdfFileName = `${safeFileBase}.pdf`;

    const validRows = draft.items
      .filter((r) => r.name.trim() || (Number(r.price) || 0) > 0)
      .map((r, idx) => {
        const qty = Number(r.qty) || 0;
        const price = Number(r.price) || 0;
        const net = Math.max(0, qty * price - (Number(r.discountAmt) || 0));
        return {
          slNo: idx + 1,
          name: r.name || 'Item',
          accessories: r.accessoriesNote || undefined,
          width: Number(r.width) || 0,
          height: Number(r.height) || 0,
          qty,
          unitPrice: price,
          total: net,
        };
      });

    const pdfBytes = generateQuotationPdfBytes({
      estNo: `SALE ORDER ${draft.orderNo || 'SO-01'}`,
      date: `${draft.orderDate} | Due: ${draft.dueDate}`,
      client: draft.client || 'Walk-in Client',
      phone: draft.phone || '',
      location: draft.location || '',
      sales: `Payment: ${draft.paymentType} | Adv: Rs.${fmtINR(totals.advancePaid)} | Bal: Rs.${fmtINR(totals.balanceDue)}`,
      items: validRows,
      subtotal: totals.subtotal,
      discount: Number(draft.discountPct) || 0,
      discountAmount: totals.orderDiscAmt,
      roundOffDiff: totals.roundOffDiff,
      grandTotal: totals.grandTotal,
      totalQty: totals.totalQty,
      termsTitle: draft.termsTitle || 'Sale Order Terms & Conditions',
      termsItems: draft.termsDescription
        .split('\n')
        .map((s) => s.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean),
    });

    const caption = `NATIONAL STEEL DOORS & WINDOWS — SALE ORDER ${draft.orderNo} | Total: ₹${fmtINR(
      totals.grandTotal
    )} | Advance: ₹${fmtINR(totals.advancePaid)} | Balance: ₹${fmtINR(totals.balanceDue)}`;

    if (isWhatsAppApiReady(waCfg)) {
      if (!waPhone) {
        showToast('Enter Client Phone No. to auto-send Sale Order PDF via WhatsApp API.');
        return;
      }
      setIsSendingWhatsApp(true);
      try {
        const res = await sendQuotationPdfViaWhatsAppApi({
          config: waCfg,
          toPhone: waPhone,
          fileName: pdfFileName,
          caption,
          pdfBytes,
        });
        showToast(
          res.ok
            ? `Sale Order PDF (${pdfFileName}) sent automatically to +${waPhone}!`
            : `WhatsApp API error: ${res.error || 'Failed to send PDF'}`
        );
      } finally {
        setIsSendingWhatsApp(false);
      }
      return;
    }

    // Fallback: download PDF + open direct WhatsApp chat
    try {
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
      // ignore
    }

    const lines = [
      `*NATIONAL STEEL DOORS & WINDOWS*`,
      `*SALE ORDER: ${draft.orderNo}*${draft.sourceEstNo ? ` (Ref: ${draft.sourceEstNo})` : ''}`,
      draft.client ? `Client: ${draft.client}` : null,
      draft.phone ? `Phone: ${draft.phone}` : null,
      `Order Date: ${draft.orderDate} | Due Date: ${draft.dueDate}`,
      `Payment Mode: ${draft.paymentType}`,
      `\n*Total Amount: ₹${fmtINR(totals.grandTotal)}*`,
      totals.advancePaid > 0 ? `Advance Paid: ₹${fmtINR(totals.advancePaid)}` : null,
      `Balance Due: ₹${fmtINR(totals.balanceDue)}`,
      `\nThank you for your confirmed order!`,
    ].filter(Boolean);

    const waUrl = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`
      : `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(waUrl, '_blank');
    showToast(`Downloaded ${pdfFileName} & opened WhatsApp!`);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 sm:bottom-6 right-5 z-[9998] print:hidden rounded-xl bg-emerald-950/95 border border-emerald-500/60 text-emerald-100 px-4 py-2.5 text-xs font-bold shadow-2xl flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Vyapar-style White Sale Order Sheet */}
      <div className="rounded-2xl bg-[#f5f7fa] text-[#172b4d] border border-slate-300 shadow-2xl overflow-hidden">
        {/* Sheet Header */}
        <div className="bg-white border-b border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-extrabold text-[#172b4d] m-0">Sale Order</h2>
            <input
              type="text"
              value={draft.orderNo}
              onChange={(e) => updateField('orderNo', e.target.value)}
              className="w-28 px-2.5 py-1 rounded-md border border-slate-300 bg-slate-50 font-mono text-xs font-bold text-[#1685ed] focus:outline-none focus:border-[#1685ed]"
              title="Sale Order Number"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-sky-700 font-black text-sm">
              N
            </span>
            <span className="text-sm font-bold text-[#172b4d]">National Steel Doors & Windows</span>
          </div>
        </div>

        {/* Party & Date Row */}
        <div className="px-5 py-4 bg-[#f8fafc] border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="w-full sm:w-64">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Search by Name / Party *
              </label>
              <input
                type="text"
                list="sale-order-clients"
                value={draft.client}
                onChange={(e) => updateField('client', e.target.value)}
                placeholder="Search by Name/Phone *"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
              />
              <datalist id="sale-order-clients">
                {Array.from(
                  new Set([
                    ...savedEstimations.map((e) => e.client),
                    ...savedSaleOrders.map((o) => o.client),
                  ].filter(Boolean))
                ).map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div className="w-full sm:w-56">
              {(() => {
                const withoutPrefix = (draft.phone || '').replace(/^\s*\+91\s*/, '');
                const rawDigits = withoutPrefix.replace(/\D/g, '');
                const local10 =
                  rawDigits.length > 10 && rawDigits.startsWith('91')
                    ? rawDigits.slice(2, 12)
                    : rawDigits.slice(0, 10);

                return (
                  <>
                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase mb-1">
                      <span>Phone Number</span>
                      {local10.length > 0 && (
                        <span
                          className={`text-[10px] font-bold font-mono ${
                            local10.length === 10 ? 'text-emerald-600' : 'text-amber-500'
                          }`}
                        >
                          {local10.length}/10
                        </span>
                      )}
                    </label>
                    <div className="flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-[#1685ed] overflow-hidden">
                      <span className="px-2 py-2 text-xs font-bold text-[#172b4d] bg-slate-50 border-r border-slate-300 select-none shrink-0">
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
                        className="min-w-0 flex-1 px-2.5 py-2 text-xs font-mono bg-white text-[#172b4d] focus:outline-none"
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="w-full sm:w-52">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Site / Location
              </label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="Delivery Site"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 min-w-[220px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Order Date</span>
              <input
                type="date"
                value={draft.orderDate}
                onChange={(e) => updateField('orderDate', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Due Date</span>
              <input
                type="date"
                value={draft.dueDate}
                onChange={(e) => updateField('dueDate', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
              />
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="bg-white overflow-x-auto">
          <table className="w-full border-collapse text-xs min-w-[880px]">
            <thead>
              <tr className="bg-[#f8fafc] text-slate-600 uppercase text-[11px] font-bold">
                <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-10">#</th>
                <th rowSpan={2} className="border border-slate-200 px-3 py-2 text-left">ITEM</th>
                <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-32">WIDTH×HEIGHT</th>
                <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-20">QTY</th>
                <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-24">UNIT</th>
                <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-right w-28">PRICE/UNIT</th>
                <th colSpan={2} className="border border-slate-200 px-2 py-1 text-center">DISCOUNT</th>
                <th rowSpan={2} className="border border-slate-200 px-3 py-2 text-right w-32">AMOUNT</th>
                <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-10">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        items: [...prev.items, createEmptySaleOrderRow()],
                      }))
                    }
                    className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-[#1685ed] text-white hover:bg-[#0e6dc4]"
                    title="Add Row"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </th>
              </tr>
              <tr className="bg-[#f8fafc] text-slate-500 uppercase text-[10px] font-bold">
                <th className="border border-slate-200 px-2 py-1 text-center w-16">%</th>
                <th className="border border-slate-200 px-2 py-1 text-right w-24">AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {draft.items.map((row, idx) => {
                const rowNet = Math.max(
                  0,
                  (Number(row.qty) || 0) * (Number(row.price) || 0) - (Number(row.discountAmt) || 0)
                );
                return (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="border border-slate-200 px-2 py-1.5 text-center font-mono text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => updateRow(row.id, { name: e.target.value })}
                        placeholder="Item name..."
                        className="w-full px-2 py-1 text-xs font-semibold text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      />
                      {row.accessoriesNote && (
                        <div className="mt-0.5 px-2 text-[10px] text-amber-800 font-medium">
                          <span className="font-bold">Accessories:</span> {row.accessoriesNote}
                        </div>
                      )}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5">
                      <input
                        type="text"
                        value={row.widthHeightText ?? `${row.width} × ${row.height}`}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parts = raw.split(/[x×*]/i).map((p) => parseFloat(p.trim()));
                          updateRow(row.id, {
                            widthHeightText: raw,
                            width: Number.isFinite(parts[0]) ? parts[0] : row.width,
                            height: Number.isFinite(parts[1]) ? parts[1] : row.height,
                          });
                        }}
                        placeholder="150 × 140"
                        className="w-full px-2 py-1 text-center font-mono text-xs text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5">
                      <input
                        type="number"
                        min={0}
                        value={row.qty}
                        onChange={(e) => updateRow(row.id, { qty: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full px-1.5 py-1 text-center font-mono font-bold text-xs text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-200 px-1.5 py-1.5">
                      <select
                        value={row.unit || 'NONE'}
                        onChange={(e) => updateRow(row.id, { unit: e.target.value })}
                        className="w-full px-1.5 py-1 text-xs font-semibold text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      >
                        {UNIT_OPTIONS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={row.price}
                        onChange={(e) => updateRow(row.id, { price: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full px-2 py-1 text-right font-mono text-xs text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-200 px-1.5 py-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="any"
                        value={row.discountPct || ''}
                        placeholder="0"
                        onChange={(e) =>
                          updateRow(row.id, {
                            discountPct: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-1 py-1 text-center font-mono text-xs text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-200 px-1.5 py-1.5">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={row.discountAmt || ''}
                        placeholder="0"
                        onChange={(e) =>
                          updateRow(row.id, { discountAmt: Math.max(0, parseFloat(e.target.value) || 0) })
                        }
                        className="w-full px-1.5 py-1 text-right font-mono text-xs text-[#172b4d] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1685ed] focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-200 px-3 py-1.5 text-right font-mono font-bold text-[#172b4d]">
                      {fmtINR(rowNet)}
                    </td>
                    <td className="border border-slate-200 px-1 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            items:
                              prev.items.length > 1
                                ? prev.items.filter((r) => r.id !== row.id)
                                : [createEmptySaleOrderRow()],
                          }))
                        }
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                        title="Delete Row"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* Footer TOTAL Row */}
              <tr className="bg-[#f8fafc] font-bold">
                <td className="border border-slate-200 px-2 py-2"></td>
                <td className="border border-slate-200 px-2 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        items: [...prev.items, createEmptySaleOrderRow()],
                      }))
                    }
                    className="px-3 py-1.5 rounded border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold transition-colors"
                  >
                    ADD ROW
                  </button>
                </td>
                <td className="border border-slate-200 px-2 py-2 text-right uppercase text-slate-600">TOTAL</td>
                <td className="border border-slate-200 px-2 py-2 text-center font-mono text-[#172b4d]">
                  {totals.totalQty}
                </td>
                <td className="border border-slate-200 px-2 py-2"></td>
                <td className="border border-slate-200 px-2 py-2"></td>
                <td className="border border-slate-200 px-2 py-2"></td>
                <td className="border border-slate-200 px-2 py-2 text-right font-mono text-slate-600">
                  {fmtINR(totals.totalItemDiscount)}
                </td>
                <td className="border border-slate-200 px-3 py-2 text-right font-mono text-[#172b4d]">
                  {fmtINR(totals.subtotal)}
                </td>
                <td className="border border-slate-200 px-2 py-2"></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bottom 3-Column Section (Matching Vyapar Sale Order Layout) */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 bg-[#f5f7fa]">
          {/* Left: Terms & Conditions */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-bold text-[#172b4d] m-0">Terms & Conditions</h3>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Title</label>
              <select
                value={draft.termsTitle}
                onChange={(e) => updateField('termsTitle', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
              >
                <option value="Sale Order">Sale Order</option>
                <option value="Standard Delivery Terms">Standard Delivery Terms</option>
                <option value="Custom Fabrication Order">Custom Fabrication Order</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Description</label>
              <textarea
                rows={4}
                value={draft.termsDescription}
                onChange={(e) => updateField('termsDescription', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 leading-relaxed focus:outline-none focus:border-[#1685ed] resize-y"
              />
            </div>
          </div>

          {/* Middle: Payment Type + Advance + Attachments */}
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Payment Type</label>
                <select
                  value={draft.paymentType}
                  onChange={(e) => updateField('paymentType', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                >
                  {paymentTypes.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
                {!showAddPaymentInput ? (
                  <button
                    type="button"
                    onClick={() => setShowAddPaymentInput(true)}
                    className="mt-1.5 text-xs font-bold text-[#1685ed] hover:underline"
                  >
                    + Add Payment type
                  </button>
                ) : (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newPaymentType}
                      onChange={(e) => setNewPaymentType(e.target.value)}
                      placeholder="e.g. NEFT / HDFC"
                      className="flex-1 px-2.5 py-1 rounded border border-slate-300 text-xs bg-white focus:outline-none focus:border-[#1685ed]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newPaymentType.trim();
                        if (!clean) return;
                        if (!paymentTypes.includes(clean)) setPaymentTypes((p) => [...p, clean]);
                        updateField('paymentType', clean);
                        setNewPaymentType('');
                        setShowAddPaymentInput(false);
                      }}
                      className="px-2.5 py-1 rounded bg-[#1685ed] text-white text-xs font-bold"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] font-bold text-slate-500">Advance Paid (₹)</label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={totals.grandTotal > 0 && totals.advancePaid >= totals.grandTotal}
                        onChange={(e) => {
                          if (e.target.checked) {
                            updateField('advancePaid', totals.grandTotal);
                          } else {
                            updateField('advancePaid', 0);
                          }
                        }}
                        className="h-3.5 w-3.5 accent-emerald-600 rounded cursor-pointer"
                      />
                      <span>Paid</span>
                    </label>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={draft.advancePaid || ''}
                    placeholder="0"
                    onChange={(e) => updateField('advancePaid', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold text-emerald-700 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Balance Due (₹)</label>
                  <div
                    className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-black ${
                      totals.balanceDue <= 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {totals.balanceDue <= 0 ? '₹0.00 (Paid)' : `₹${fmtINR(totals.balanceDue)}`}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowDescBox((p) => !p)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold w-fit"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>ADD DESCRIPTION</span>
              </button>
              {showDescBox && (
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Order notes / delivery instructions..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#1685ed]"
                />
              )}

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      onChangeDraft((prev) => ({
                        ...prev,
                        imageDataUrl: typeof reader.result === 'string' ? reader.result : undefined,
                        imageName: f.name,
                      }));
                    };
                    reader.readAsDataURL(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{draft.imageName ? `IMAGE: ${draft.imageName}` : 'ADD IMAGE'}</span>
                </button>

                <input
                  ref={docInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) updateField('documentName', f.name);
                  }}
                />
                <button
                  type="button"
                  onClick={() => docInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>{draft.documentName ? `DOC: ${draft.documentName}` : 'ADD DOCUMENT'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Discount, Round Off, Total */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Discount</span>
                <div className="flex items-center gap-1.5">
                  <div className="relative w-20">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      value={draft.discountPct || ''}
                      placeholder="0"
                      onChange={(e) => {
                        const pct = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                        onChangeDraft((prev) => ({
                          ...prev,
                          discountPct: pct,
                          discountAmt: Number(((totals.subtotal * pct) / 100).toFixed(2)),
                        }));
                      }}
                      className="w-full pr-6 pl-2 py-1.5 rounded border border-slate-300 text-right font-mono text-xs text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">(%)</span>
                  </div>
                  <span className="text-slate-400">-</span>
                  <div className="relative w-24">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={totals.orderDiscAmt || ''}
                      placeholder="0"
                      onChange={(e) => {
                        const amt = Math.max(0, parseFloat(e.target.value) || 0);
                        const pct =
                          totals.subtotal > 0
                            ? Number(((amt / totals.subtotal) * 100).toFixed(2))
                            : 0;
                        onChangeDraft((prev) => ({
                          ...prev,
                          discountPct: pct,
                          discountAmt: amt,
                        }));
                      }}
                      className="w-full pr-6 pl-2 py-1.5 rounded border border-slate-300 text-right font-mono text-xs text-[#172b4d] focus:outline-none focus:border-[#1685ed]"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">(₹)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.roundOff}
                    onChange={(e) => updateField('roundOff', e.target.checked)}
                    className="h-4 w-4 accent-[#1685ed] rounded"
                  />
                  <span>Round Off</span>
                </label>
                <div className="w-24 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-right font-mono text-xs text-slate-600">
                  {totals.roundOffDiff >= 0 ? `+${totals.roundOffDiff.toFixed(2)}` : totals.roundOffDiff.toFixed(2)}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#172b4d]">Total</span>
                <div className="px-3 py-2 rounded-lg border-2 border-[#1685ed]/30 bg-sky-50/70 font-mono text-lg font-black text-[#172b4d] min-w-[150px] text-right">
                  ₹{fmtINR(totals.grandTotal)}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSaveSaleOrder}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1685ed] hover:bg-[#0e6dc4] text-white text-xs font-extrabold shadow"
              >
                <Save className="h-3.5 w-3.5" />
                <span>SAVE ORDER</span>
              </button>

              {onConvertToTaxInvoice && (
                <button
                  type="button"
                  onClick={() => {
                    const validItems = draft.items.filter((r) => r.name.trim() || (Number(r.price) || 0) > 0);
                    if (validItems.length === 0) {
                      showToast('Add at least one item before converting to Tax Invoice.');
                      return;
                    }
                    const { saleOrder } = saveSaleOrderToDb({
                      id: activeSaleOrderId || undefined,
                      orderNo: draft.orderNo.trim() || getNextSaleOrderNumber(savedSaleOrders),
                      sourceEstId: draft.sourceEstId,
                      sourceEstNo: draft.sourceEstNo,
                      client: draft.client.trim() || 'Walk-in Client',
                      phone: draft.phone.trim(),
                      location: draft.location.trim(),
                      orderDate: draft.orderDate,
                      dueDate: draft.dueDate,
                      paymentType: draft.paymentType || 'Cash',
                      advancePaid: totals.advancePaid,
                      balanceDue: totals.balanceDue,
                      termsTitle: draft.termsTitle || 'Sale Order',
                      termsDescription: draft.termsDescription,
                      discountPct: Number(draft.discountPct) || 0,
                      discountAmt: totals.orderDiscAmt,
                      roundOff: draft.roundOff,
                      roundOffDiff: totals.roundOffDiff,
                      description: draft.description,
                      imageDataUrl: draft.imageDataUrl,
                      imageName: draft.imageName,
                      documentName: draft.documentName,
                      items: validItems,
                      totalQty: totals.totalQty,
                      totalItemDiscount: totals.totalItemDiscount,
                      subtotal: totals.subtotal,
                      grandTotal: totals.grandTotal,
                    });
                    onChangeActiveSaleOrderId(saleOrder.id);
                    onConvertToTaxInvoice(saleOrder);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>TAX INVOICE</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#172b4d] text-xs font-bold"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>PREVIEW</span>
              </button>

              <button
                type="button"
                disabled={isDownloadingPdf}
                onClick={handleDownloadSaleOrderPdfDirect}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] disabled:opacity-60 text-[#1685ed] text-xs font-extrabold"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isDownloadingPdf ? 'SAVING PDF...' : 'DOWNLOAD PDF'}</span>
              </button>

              <button
                type="button"
                onClick={onPrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1685ed] bg-white hover:bg-[#eaf3ff] text-[#1685ed] text-xs font-extrabold"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PRINT BILL</span>
              </button>

              <button
                type="button"
                disabled={isSendingWhatsApp}
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#20b446] hover:bg-[#199a3b] disabled:opacity-60 text-white text-xs font-extrabold shadow"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{isSendingWhatsApp ? 'SENDING...' : 'WHATSAPP'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Theme Gallery Modal (Shared 22+ Themes & Custom Theme Editor) */}
      <EstimationThemeModal
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        prefs={themePrefs}
        onChangePrefs={handleUpdateThemePrefs}
        onOpenPdfPreview={() => setShowPreview(true)}
      />

      {/* Live Print Preview Modal (With Instant PDF Theme Switcher & A4 Portrait/Landscape) */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-5">
          <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2.5">
                <Eye className="h-4 w-4 text-sky-400" />
                <span className="text-sm font-bold text-white">
                  Sale Order Bill Preview — {draft.orderNo}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={themePrefs.pdfThemeId}
                  onChange={(e) =>
                    handleUpdateThemePrefs({ ...themePrefs, pdfThemeId: e.target.value })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-sky-200 focus:outline-none focus:border-sky-400"
                >
                  {allThemes.map((t) => (
                    <option key={t.id} value={t.id}>
                      PDF Theme: {t.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateThemePrefs({ ...themePrefs, pdfOrientation: 'portrait' })
                    }
                    className={`px-2 py-1 rounded font-bold transition-colors ${
                      themePrefs.pdfOrientation === 'portrait'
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
                    className={`px-2 py-1 rounded font-bold transition-colors ${
                      themePrefs.pdfOrientation === 'landscape'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    A4 Landscape
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadSaleOrderPdfDirect}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isDownloadingPdf ? 'Saving PDF...' : 'Download PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPreview(false);
                    window.setTimeout(() => onPrint(), 100);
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
                <SaleOrderBillMarkup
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

export const SaleOrderBillMarkup: React.FC<{
  draft: SaleOrderDraft;
  pdfTheme?: EstimationTheme;
  orientation?: PdfOrientation;
}> = ({ draft, pdfTheme: propTheme, orientation: propOrientation }) => {
  const totals = computeSaleOrderTotals(draft);
  const [prefs, setPrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );
  const [printCfg, setPrintCfg] = useState(
    () => getActiveFirmSettings(loadErpState()).saleOrderPrint
  );

  useEffect(() => {
    const syncTheme = () => setPrefs(loadEstimationThemePreferences());
    const syncPrint = () => setPrintCfg(getActiveFirmSettings(loadErpState()).saleOrderPrint);
    window.addEventListener(ESTIMATION_THEME_EVENT, syncTheme);
    window.addEventListener(ERP_UPDATE_EVENT, syncPrint);
    window.addEventListener('storage', () => {
      syncTheme();
      syncPrint();
    });
    return () => {
      window.removeEventListener(ESTIMATION_THEME_EVENT, syncTheme);
      window.removeEventListener(ERP_UPDATE_EVENT, syncPrint);
    };
  }, []);

  const pdfTheme = propTheme || resolveEstimationTheme(prefs.pdfThemeId, prefs);
  const orientation = propOrientation || prefs.pdfOrientation;
  const isDefaultNmf01 = pdfTheme.id === 'nmf01';
  const headerCompanyName = (printCfg.companyName || 'NATIONAL STEEL DOORS & WINDOWS').toUpperCase();

  return (
    <div
      className="nmf-pdf-themed space-y-3.5"
      style={{
        backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
        color: pdfTheme.textColor,
        fontFamily: pdfTheme.fontFamily,
        fontSize: `${pdfTheme.fontSize}px`,
      }}
    >
      <style>{`@media print { @page { size: A4 ${orientation}; margin: 7mm; } }`}</style>

      <div
        className={`flex items-center justify-between pb-2.5 ${
          isDefaultNmf01 ? 'border-b-2' : 'px-4 py-3 rounded-xl border'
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
              Sale Order
            </h1>
            <div
              className="text-xs mt-0.5"
              style={{
                color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
                opacity: isDefaultNmf01 ? 1 : 0.85,
              }}
            >
              Order No.: {draft.orderNo}
              {draft.sourceEstNo ? ` • Ref: ${draft.sourceEstNo}` : ''}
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
            <span>Date: {draft.orderDate}</span>
            {draft.dueDate && <span>Due: {draft.dueDate}</span>}
          </div>
        </div>
      </div>

      <div
        className="grid grid-cols-2 gap-4 text-xs border rounded-lg px-3 py-2.5"
        style={{
          backgroundColor: pdfTheme.tableStripeBg,
          borderColor: pdfTheme.borderColor,
        }}
      >
        <div>
          <div className="text-[10px] font-bold uppercase" style={{ color: pdfTheme.mutedText }}>
            Bill To / Party
          </div>
          <div className="font-bold text-sm" style={{ color: pdfTheme.textColor }}>
            {draft.client || 'Walk-in Client'}
          </div>
          {draft.phone && (
            <div className="font-mono" style={{ color: pdfTheme.textColor }}>
              Phone: {draft.phone}
            </div>
          )}
          {draft.location && <div style={{ color: pdfTheme.mutedText }}>Site: {draft.location}</div>}
        </div>
        <div className="text-right">
          <div className="text-[10px] font-bold uppercase" style={{ color: pdfTheme.mutedText }}>
            Payment Details
          </div>
          <div className="font-bold" style={{ color: pdfTheme.textColor }}>
            Mode: {draft.paymentType}
          </div>
        </div>
      </div>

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
              #
            </th>
            <th
              className="px-2.5 py-2 text-left"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Item
            </th>
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Width×Height
            </th>
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Qty
            </th>
            <th
              className="px-2 py-2 text-center"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Unit
            </th>
            <th
              className="px-2 py-2 text-right"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Price/Unit (₹)
            </th>
            <th
              className="px-2 py-2 text-right"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Discount
            </th>
            <th
              className="px-2 py-2 text-right"
              style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.tableHeaderText }}
            >
              Amount (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          {draft.items
            .filter((r) => r.name.trim() || (Number(r.price) || 0) > 0)
            .map((row, idx) => {
              const net = Math.max(
                0,
                (Number(row.qty) || 0) * (Number(row.price) || 0) - (Number(row.discountAmt) || 0)
              );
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
                    className="px-2.5 py-1.5 font-semibold align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    <div>{row.name || '—'}</div>
                    {row.accessoriesNote && (
                      <div className="mt-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                        <span className="font-bold">Accessories:</span> {row.accessoriesNote}
                      </div>
                    )}
                  </td>
                  <td
                    className="px-2 py-1.5 text-center font-mono align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {row.widthHeightText || `${row.width} × ${row.height}`}
                  </td>
                  <td
                    className="px-2 py-1.5 text-center font-mono font-bold align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {row.qty}
                  </td>
                  <td
                    className="px-2 py-1.5 text-center align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {row.unit || 'NOS'}
                  </td>
                  <td
                    className="px-2 py-1.5 text-right font-mono align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {fmtINR(Number(row.price) || 0)}
                  </td>
                  <td
                    className="px-2 py-1.5 text-right font-mono align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {fmtINR(Number(row.discountAmt) || 0)}
                  </td>
                  <td
                    className="px-2 py-1.5 text-right font-mono font-bold align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {fmtINR(net)}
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
              colSpan={3}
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
            <th
              colSpan={3}
              className="px-2 py-2"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            />
            <th
              className="px-2 py-2 text-right font-mono"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            >
              ₹{fmtINR(totals.subtotal)}
            </th>
          </tr>
        </tfoot>
      </table>

      {/* Terms (Same Themed Card as Estimation) + Amount Summary */}
      <div className="grid grid-cols-12 gap-3 pt-1" style={{ breakInside: 'avoid' }}>
        <div
          className="col-span-8 border rounded-lg px-3.5 py-2.5 space-y-1.5"
          style={{ backgroundColor: pdfTheme.cardBg, borderColor: pdfTheme.borderColor }}
        >
          <div className="font-bold text-xs" style={{ color: pdfTheme.primary }}>
            {draft.termsTitle || 'T01 - Terms & Conditions'}
          </div>
          {(() => {
            const rawLines = (draft.termsDescription || '')
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean)
              .map((l) => l.replace(/^\d+[\.\)]\s*/, '').replace(/^[-•]\s*/, ''));
            return (
              <ol
                className="list-decimal pl-4 space-y-1 text-[10.5px] leading-snug m-0"
                style={{ color: pdfTheme.textColor }}
              >
                {rawLines.map((line, i) => (
                  <li key={i} className="leading-snug">
                    {line}
                  </li>
                ))}
              </ol>
            );
          })()}
          {draft.description.trim() && (
            <div className="pt-1.5 border-t" style={{ borderColor: pdfTheme.borderColor }}>
              <div className="font-bold text-[10px] mb-0.5" style={{ color: pdfTheme.mutedText }}>
                Additional Notes:
              </div>
              <div className="text-[10px] whitespace-pre-wrap leading-snug">{draft.description}</div>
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
            {totals.orderDiscAmt > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>
                  Discount{draft.discountPct > 0 ? ` (${draft.discountPct}%)` : ''}:
                </span>
                <span className="font-mono">-₹{fmtINR(totals.orderDiscAmt)}</span>
              </div>
            )}
            {draft.roundOff && totals.roundOffDiff !== 0 && (
              <div className="flex justify-between" style={{ color: pdfTheme.mutedText }}>
                <span>Round Off:</span>
                <span className="font-mono">
                  {totals.roundOffDiff >= 0 ? '+' : ''}
                  {totals.roundOffDiff.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div
              className="border rounded px-2.5 py-2"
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
            <div className="flex justify-between text-[11px] font-mono text-emerald-700 pt-0.5">
              <span>Advance Paid:</span>
              <span className="font-bold">₹{fmtINR(totals.advancePaid)}</span>
            </div>
            <div className="flex justify-between text-[11px] font-mono font-bold text-amber-800 border-t pt-1" style={{ borderColor: pdfTheme.borderColor }}>
              <span>Balance Due:</span>
              <span>₹{fmtINR(totals.balanceDue)}</span>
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
          <div
            className="border-t pt-1 font-semibold text-[11px]"
            style={{ borderColor: pdfTheme.borderColor, color: pdfTheme.mutedText }}
          >
            Customer Acceptance Signature
          </div>
        </div>
        <div className="text-right">
          <div className="h-6" />
          <div
            className="border-t pt-1 font-bold text-[11px]"
            style={{ borderColor: pdfTheme.borderColor, color: pdfTheme.primary }}
          >
            For {headerCompanyName}
          </div>
          <div className="text-[10px]" style={{ color: pdfTheme.mutedText }}>
            Authorized Signatory
          </div>
        </div>
      </div>
    </div>
  );
};

export const PrintableSaleOrder: React.FC<{ draft: SaleOrderDraft }> = ({ draft }) => {
  return (
    <div id="sale-order-print-sheet-root" className="hidden print:block print-only-container bg-white text-slate-900">
      <SaleOrderBillMarkup draft={draft} />
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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
  Palette,
} from 'lucide-react';
import type { SavedSaleOrderRecord } from '../types/priceMaster';
import {
  appendAuditLog,
  getActiveFirm,
  getActiveFirmSettings,
  getActiveUser,
  saveErpState,
} from '../lib/erpStore';
import type {
  ErpState,
  ErpTaxInvoice,
  ErpTaxInvoiceItem,
} from '../lib/erpStore';
import { exportExactPrintDomToVectorPdf } from '../lib/quotationPdfExport';
import { normalizeWhatsAppPhone } from '../lib/whatsappApi';
import { EstimationThemeModal } from './EstimationThemeModal';
import {
  ESTIMATION_THEME_EVENT,
  loadEstimationThemePreferences,
  resolveEstimationTheme,
  saveEstimationThemePreferences,
} from '../lib/estimationThemes';
import type { EstimationThemePreferences } from '../lib/estimationThemes';
import { NumericInput } from './NumericInput';

export const DEFAULT_TAX_INVOICE_TERMS = `Warranty Coverage: Covers manufacturing and welding defects under normal residential and commercial use.
Warranty Exclusions: Does not cover physical damage, misuse, improper handling, third-party incorrect installation, corrosion caused by harsh chemicals, lack of maintenance, fire, flood, natural disasters, or normal wear and tear.
Warranty Claim: The original Sales Invoice must be presented to claim warranty.
Warranty Service: Eligible products will be repaired or replaced after inspection, at the company's discretion.
Warranty Validity: Warranty is valid only if the product is installed and used according to the recommended guidelines.
Note: Warranty covers the product only. Installation, transportation, and any other incidental charges are not covered under the warranty.`;

export interface TaxInvoiceDraft {
  invoiceNo: string;
  sourceOrderId?: string;
  sourceOrderNo?: string;
  saleMode: 'Credit' | 'Cash';
  client: string;
  phone: string;
  location: string;
  invoiceDate: string;
  paymentType: string;
  receivedAmount: number;
  termsTitle: string;
  termsDescription: string;
  discountPct: number;
  discountAmt: number;
  roundOff: boolean;
  description: string;
  imageDataUrl?: string;
  imageName?: string;
  documentName?: string;
  items: ErpTaxInvoiceItem[];
}

const fmtINR = (n: number) =>
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtDateDMY = (iso: string) => {
  if (!iso) return '';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

// Convert INR amount to Indian Words (e.g. "Forty Seven Thousand Eight Hundred Twenty Eight Rupees and Eighty Five Paisa only")
export const amountToIndianWords = (amount: number): string => {
  const num = Math.max(0, Number(amount) || 0);
  const rupees = Math.floor(num);
  const paisa = Math.round((num - rupees) * 100);

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`;
  };

  const threeDigits = (n: number): string => {
    if (n === 0) return '';
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return `${h ? `${ones[h]} Hundred${rem ? ' ' : ''}` : ''}${twoDigits(rem)}`;
  };

  const intToWords = (n: number): string => {
    if (n === 0) return 'Zero';
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    const parts: string[] = [];
    if (crore) parts.push(`${intToWords(crore)} Crore`);
    if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
    if (rest) parts.push(threeDigits(rest));
    return parts.join(' ');
  };

  const rupeeText = `${intToWords(rupees)} Rupees`;
  if (paisa > 0) {
    return `${rupeeText} and ${twoDigits(paisa)} Paisa only`;
  }
  return `${rupeeText} only`;
};

export const createEmptyTaxInvoiceItem = (
  overrides?: Partial<ErpTaxInvoiceItem>
): ErpTaxInvoiceItem => ({
  id: `inv-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  name: '',
  width: 0,
  height: 0,
  widthHeightText: '',
  qty: 1,
  unit: 'Nos',
  price: 0,
  discountPct: 0,
  discountAmt: 0,
  ...overrides,
});

export const getNextTaxInvoiceNumber = (existing: ErpTaxInvoice[]): string => {
  let maxNum = 0;
  for (const inv of existing || []) {
    const m = (inv.invoiceNo || '').match(/(\d+)\s*$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `INV-${String(maxNum + 1).padStart(2, '0')}`;
};

export const createDefaultTaxInvoiceDraft = (
  existing: ErpTaxInvoice[]
): TaxInvoiceDraft => ({
  invoiceNo: getNextTaxInvoiceNumber(existing),
  saleMode: 'Credit',
  client: '',
  phone: '',
  location: '',
  invoiceDate: new Date().toISOString().slice(0, 10),
  paymentType: 'Cash',
  receivedAmount: 0,
  termsTitle: 'Warranty Terms & Conditions',
  termsDescription: DEFAULT_TAX_INVOICE_TERMS,
  discountPct: 0,
  discountAmt: 0,
  roundOff: true,
  description: '',
  items: [createEmptyTaxInvoiceItem(), createEmptyTaxInvoiceItem()],
});

export const saleOrderToTaxInvoiceDraft = (
  order: SavedSaleOrderRecord,
  existingInvoices: ErpTaxInvoice[]
): TaxInvoiceDraft => {
  const items: ErpTaxInvoiceItem[] = (order.items || []).map((it) => {
    const whParts = (it.widthHeightText || '').split(/[x×*]/i).map((p) => parseFloat(p.trim()));
    const w = Number(it.width) || (Number.isFinite(whParts[0]) ? whParts[0] : 0);
    const h = Number(it.height) || (Number.isFinite(whParts[1]) ? whParts[1] : 0);
    const wh = it.widthHeightText || (w && h ? `${w} × ${h}` : '');
    return createEmptyTaxInvoiceItem({
      name: it.name || '',
      width: w,
      height: h,
      widthHeightText: wh,
      qty: Number(it.qty) || 1,
      unit: it.unit || 'Nos',
      price: Number(it.price) || 0,
      discountPct: Number(it.discountPct) || 0,
      discountAmt: Number(it.discountAmt) || 0,
    });
  });

  const isCashFullyPaid =
    (Number(order.balanceDue) || 0) <= 0 && (Number(order.advancePaid) || 0) > 0;

  return {
    invoiceNo: getNextTaxInvoiceNumber(existingInvoices),
    sourceOrderId: order.id,
    sourceOrderNo: order.orderNo,
    saleMode: isCashFullyPaid ? 'Cash' : 'Credit',
    client: order.client || '',
    phone: order.phone || '',
    location: order.location || '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    paymentType: order.paymentType || 'Cash',
    receivedAmount: Number(order.advancePaid) || 0,
    termsTitle: 'Warranty Terms & Conditions',
    termsDescription: DEFAULT_TAX_INVOICE_TERMS,
    discountPct: Number(order.discountPct) || 0,
    discountAmt: Number(order.discountAmt) || 0,
    roundOff: order.roundOff ?? true,
    description: '',
    imageDataUrl: order.imageDataUrl,
    imageName: order.imageName,
    documentName: order.documentName,
    items: items.length > 0 ? items : [createEmptyTaxInvoiceItem()],
  };
};

export const taxInvoiceRecordToDraft = (rec: ErpTaxInvoice): TaxInvoiceDraft => ({
  invoiceNo: rec.invoiceNo,
  sourceOrderId: rec.sourceOrderId,
  sourceOrderNo: rec.sourceOrderNo,
  saleMode: rec.saleMode || 'Credit',
  client: rec.client || '',
  phone: rec.phone || '',
  location: rec.location || '',
  invoiceDate: rec.invoiceDate || new Date().toISOString().slice(0, 10),
  paymentType: rec.paymentType || 'Cash',
  receivedAmount: Number(rec.receivedAmount) || 0,
  termsTitle: rec.termsTitle || 'Sale Invoice',
  termsDescription: rec.termsDescription || DEFAULT_TAX_INVOICE_TERMS,
  discountPct: Number(rec.discountPct) || 0,
  discountAmt: Number(rec.discountAmt) || 0,
  roundOff: rec.roundOff ?? true,
  description: rec.description || '',
  imageDataUrl: rec.imageDataUrl,
  imageName: rec.imageName,
  documentName: rec.documentName,
  items:
    rec.items && rec.items.length > 0
      ? rec.items.map((it) => ({ ...it }))
      : [createEmptyTaxInvoiceItem()],
});

export const computeTaxInvoiceTotals = (draft: TaxInvoiceDraft) => {
  let totalQty = 0;
  let totalItemDiscount = 0;
  let subtotal = 0;

  const rowAmounts = draft.items.map((row) => {
    const qty = Math.max(0, Number(row.qty) || 0);
    const price = Math.max(0, Number(row.price) || 0);
    const gross = qty * price;
    let discAmt = Number(row.discountAmt) || 0;
    if (discAmt <= 0 && (Number(row.discountPct) || 0) > 0) {
      discAmt = Number(((gross * Number(row.discountPct)) / 100).toFixed(2));
    }
    const clampedDisc = Math.min(gross, Math.max(0, discAmt));
    const amt = Number(Math.max(0, gross - clampedDisc).toFixed(2));
    totalQty += qty;
    totalItemDiscount += clampedDisc;
    subtotal += amt;
    return { gross, discAmt: clampedDisc, amt };
  });

  subtotal = Number(subtotal.toFixed(2));
  totalItemDiscount = Number(totalItemDiscount.toFixed(2));

  const orderDiscAmt =
    Number(draft.discountAmt) > 0
      ? Math.min(subtotal, Number(draft.discountAmt))
      : Number(draft.discountPct) > 0
      ? Number(((subtotal * Number(draft.discountPct)) / 100).toFixed(2))
      : 0;

  const afterOrderDisc = Math.max(0, subtotal - orderDiscAmt);
  const grandTotal = draft.roundOff
    ? Math.round(afterOrderDisc)
    : Number(afterOrderDisc.toFixed(2));
  const roundOffDiff = Number((grandTotal - afterOrderDisc).toFixed(2));
  const receivedAmount = Math.max(0, Number(draft.receivedAmount) || 0);
  const balanceDue = Number(Math.max(0, grandTotal - receivedAmount).toFixed(2));
  const youSaved = Number((totalItemDiscount + orderDiscAmt).toFixed(2));

  return {
    rowAmounts,
    totalQty,
    totalItemDiscount,
    subtotal,
    orderDiscAmt,
    roundOffDiff,
    grandTotal,
    receivedAmount,
    balanceDue,
    youSaved,
  };
};

// ==================== PRINTABLE TAX INVOICE (EXACT BLUE VYAPAR FORMAT) ====================
interface PrintableTaxInvoiceProps {
  draft: TaxInvoiceDraft;
  erpState: ErpState;
  printRef?: React.RefObject<HTMLDivElement | null>;
}

export const PrintableTaxInvoice: React.FC<PrintableTaxInvoiceProps> = ({
  draft,
  erpState,
  printRef,
}) => {
  const activeFirm = getActiveFirm(erpState);
  const settings = getActiveFirmSettings(erpState);
  const printCfg = settings.saleOrderPrint || settings.print;
  const totals = useMemo(() => computeTaxInvoiceTotals(draft), [draft]);
  const [themePrefs, setThemePrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );

  useEffect(() => {
    const syncTheme = () => setThemePrefs(loadEstimationThemePreferences());
    window.addEventListener(ESTIMATION_THEME_EVENT, syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener(ESTIMATION_THEME_EVENT, syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  const pdfTheme = resolveEstimationTheme(themePrefs.pdfThemeId, themePrefs);
  const orientation = themePrefs.pdfOrientation;
  const isDefaultNmf01 = pdfTheme.id === 'nmf01';
  const headerCompanyName = (
    printCfg?.companyName ||
    activeFirm.name ||
    'NATIONAL STEEL DOORS & WINDOWS'
  ).toUpperCase();
  const validItems = draft.items.filter(
    (it) => it.name.trim() || (Number(it.price) || 0) > 0
  );

  return (
    <div
      id="tax-invoice-print-sheet-root"
      ref={printRef}
      className="nmf-pdf-themed space-y-3.5 p-6 max-w-[900px] mx-auto"
      style={{
        backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
        color: pdfTheme.textColor,
        fontFamily: pdfTheme.fontFamily,
        fontSize: `${pdfTheme.fontSize}px`,
      }}
    >
      <style>{`@media print { @page { size: A4 ${orientation}; margin: 7mm; } }`}</style>

      {/* Header — Exact Same Themed Layout as Sale Order */}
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
          {printCfg?.showCompanyLogo && printCfg?.companyLogoDataUrl && (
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
              Tax Invoice
            </h1>
            <div
              className="text-xs mt-0.5"
              style={{
                color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
                opacity: isDefaultNmf01 ? 1 : 0.85,
              }}
            >
              Invoice No.: {draft.invoiceNo}
              {draft.sourceOrderNo ? ` • Ref Order: ${draft.sourceOrderNo}` : ''}
            </div>
          </div>
        </div>
        <div className="text-right max-w-[60%]">
          {(printCfg?.showCompanyName ?? true) && (
            <div
              className="text-lg font-extrabold leading-tight"
              style={{ color: isDefaultNmf01 ? pdfTheme.textColor : pdfTheme.headerText }}
            >
              {headerCompanyName}
            </div>
          )}
          {(printCfg?.showAddress ?? true) && (printCfg?.address || activeFirm.address)?.trim() && (
            <div
              className="text-[10.5px] leading-snug mt-0.5"
              style={{
                color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
                opacity: isDefaultNmf01 ? 1 : 0.9,
              }}
            >
              {printCfg?.address || activeFirm.address}
            </div>
          )}
          <div
            className="text-[10.5px] mt-0.5 flex flex-wrap justify-end gap-x-3 gap-y-0.5"
            style={{
              color: isDefaultNmf01 ? pdfTheme.mutedText : pdfTheme.headerText,
              opacity: isDefaultNmf01 ? 1 : 0.85,
            }}
          >
            {(printCfg?.showPhoneNumber ?? true) && (printCfg?.phoneNumber || activeFirm.phone)?.trim() && (
              <span>Ph: {printCfg?.phoneNumber || activeFirm.phone}</span>
            )}
            {printCfg?.showEmail && printCfg?.email?.trim() && <span>{printCfg.email}</span>}
            {printCfg?.showTinOnSale && printCfg?.tinOnSale?.trim() && (
              <span>TIN/GST: {printCfg.tinOnSale}</span>
            )}
            <span>Date: {fmtDateDMY(draft.invoiceDate)}</span>
          </div>
        </div>
      </div>

      {/* Bill To / Payment Details Box — Exact Same as Sale Order */}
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
          {draft.location && (
            <div style={{ color: pdfTheme.mutedText }}>Address: {draft.location}</div>
          )}
        </div>
        <div className="text-right">
          <div className="text-[10px] font-bold uppercase" style={{ color: pdfTheme.mutedText }}>
            Payment Details
          </div>
          <div className="font-bold" style={{ color: pdfTheme.textColor }}>
            Type: {draft.saleMode} ({draft.paymentType || 'Cash'})
          </div>
          <div className="text-[11px] font-mono mt-0.5" style={{ color: pdfTheme.mutedText }}>
            Status: {totals.balanceDue <= 0 ? 'Fully Paid' : `Balance ₹${fmtINR(totals.balanceDue)}`}
          </div>
        </div>
      </div>

      {/* Items Table — Exact Same as Sale Order */}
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
          {validItems.length === 0 ? (
            <tr>
              <td
                colSpan={9}
                className="px-3 py-6 text-center"
                style={{ border: `1px solid ${pdfTheme.borderColor}`, color: pdfTheme.mutedText }}
              >
                No items added
              </td>
            </tr>
          ) : (
            validItems.map((row, idx) => {
              const qty = Math.max(0, Number(row.qty) || 0);
              const price = Math.max(0, Number(row.price) || 0);
              const gross = qty * price;
              const discAmt =
                Number(row.discountAmt) > 0
                  ? Math.min(gross, Number(row.discountAmt))
                  : Number(row.discountPct) > 0
                  ? Number(((gross * Number(row.discountPct)) / 100).toFixed(2))
                  : 0;
              const net = Math.max(0, gross - discAmt);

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
                    {row.name || '—'}
                  </td>
                  <td
                    className="px-2 py-1.5 text-center font-mono align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {row.width || (row.widthHeightText ? row.widthHeightText.split(/[x×*]/i)[0]?.trim() : '—') || '—'}
                  </td>
                  <td
                    className="px-2 py-1.5 text-center font-mono align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {row.height || (row.widthHeightText ? row.widthHeightText.split(/[x×*]/i)[1]?.trim() : '—') || '—'}
                  </td>
                  <td
                    className="px-2 py-1.5 text-center font-mono font-bold align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {qty}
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
                    {fmtINR(price)}
                  </td>
                  <td
                    className="px-2 py-1.5 text-right font-mono align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {fmtINR(discAmt)}
                  </td>
                  <td
                    className="px-2 py-1.5 text-right font-mono font-bold align-top"
                    style={{ border: `1px solid ${pdfTheme.borderColor}` }}
                  >
                    {fmtINR(net)}
                  </td>
                </tr>
              );
            })
          )}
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
              {validItems.reduce((s, r) => s + (Number(r.qty) || 0), 0)}
            </th>
            <th
              colSpan={2}
              className="px-2 py-2"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            />
            <th
              className="px-2 py-2 text-right font-mono"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            >
              ₹{fmtINR(totals.totalItemDiscount)}
            </th>
            <th
              className="px-2 py-2 text-right font-mono"
              style={{ border: `1px solid ${pdfTheme.borderColor}` }}
            >
              ₹{fmtINR(totals.subtotal)}
            </th>
          </tr>
        </tfoot>
      </table>

      {/* Terms + Amount In Words + Amount Summary — Exact Same as Sale Order */}
      <div className="grid grid-cols-12 gap-3 pt-1" style={{ breakInside: 'avoid' }}>
        <div
          className="col-span-8 border rounded-lg px-3.5 py-2.5 space-y-2"
          style={{ backgroundColor: pdfTheme.cardBg, borderColor: pdfTheme.borderColor }}
        >
          <div className="pb-1.5 border-b" style={{ borderColor: pdfTheme.borderColor }}>
            <div className="text-[10px] font-bold uppercase" style={{ color: pdfTheme.mutedText }}>
              Invoice Amount In Words
            </div>
            <div className="text-xs font-bold mt-0.5" style={{ color: pdfTheme.textColor }}>
              {amountToIndianWords(totals.grandTotal)}
            </div>
          </div>

          <div className="font-bold text-xs" style={{ color: pdfTheme.primary }}>
            {draft.termsTitle || 'Warranty Terms & Conditions'}
          </div>
          {(() => {
            const rawLines = (draft.termsDescription || DEFAULT_TAX_INVOICE_TERMS)
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean)
              .filter((l) => !/^description$/i.test(l) && !/^quotation company t&c\*?$/i.test(l))
              .map((l) => l.replace(/^\d+[\.\)]\s*/, '').replace(/^[-•]\s*/, ''));
            return (
              <ol
                className="list-decimal pl-4 space-y-1 text-[10.5px] leading-snug m-0"
                style={{ color: pdfTheme.textColor }}
              >
                {rawLines.map((line, i) => {
                  const colonIdx = line.indexOf(':');
                  const hasBoldPrefix = colonIdx > 0 && colonIdx <= 34;
                  return (
                    <li key={i} className="leading-snug">
                      {hasBoldPrefix ? (
                        <>
                          <strong className="font-bold">{line.slice(0, colonIdx + 1)}</strong>
                          {line.slice(colonIdx + 1)}
                        </>
                      ) : (
                        line
                      )}
                    </li>
                  );
                })}
              </ol>
            );
          })()}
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
              <span>Received:</span>
              <span className="font-bold">₹{fmtINR(totals.receivedAmount)}</span>
            </div>
            <div
              className="flex justify-between text-[11px] font-mono font-bold text-amber-800 border-t pt-1"
              style={{ borderColor: pdfTheme.borderColor }}
            >
              <span>Balance Due:</span>
              <span>₹{fmtINR(totals.balanceDue)}</span>
            </div>
            {totals.youSaved > 0 && (
              <div className="flex justify-between text-[10.5px] font-mono text-emerald-700">
                <span>You Saved:</span>
                <span>₹{fmtINR(totals.youSaved)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Signature Footer — Exact Same as Sale Order */}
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

// ==================== VYAPAR-STYLE TAX INVOICE EDITOR ====================
interface TaxInvoiceTabProps {
  draft: TaxInvoiceDraft;
  onChangeDraft: React.Dispatch<React.SetStateAction<TaxInvoiceDraft>>;
  activeInvoiceId: string | null;
  onChangeActiveInvoiceId: (id: string | null) => void;
  erpState: ErpState;
  onChangeErpState: (next: ErpState) => void;
  onClose?: () => void;
  onPrint?: () => void;
}

export const TaxInvoiceTab: React.FC<TaxInvoiceTabProps> = ({
  draft,
  onChangeDraft,
  activeInvoiceId,
  onChangeActiveInvoiceId,
  erpState,
  onChangeErpState,
  onClose,
  onPrint,
}) => {
  const activeFirm = getActiveFirm(erpState);
  const activeUser = getActiveUser(erpState);
  const totals = useMemo(() => computeTaxInvoiceTotals(draft), [draft]);

  const [showPreview, setShowPreview] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [themePrefs, setThemePrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );
  const [showDescBox, setShowDescBox] = useState(Boolean(draft.description));

  useEffect(() => {
    const syncTheme = () => setThemePrefs(loadEstimationThemePreferences());
    window.addEventListener(ESTIMATION_THEME_EVENT, syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener(ESTIMATION_THEME_EVENT, syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  // Auto-sync Credit / Cash toggle: full amount paid -> Cash; not fully paid -> Credit
  useEffect(() => {
    const received = Number(draft.receivedAmount) || 0;
    const isFullPaid = totals.grandTotal > 0 && received >= totals.grandTotal;
    const targetMode: 'Cash' | 'Credit' = isFullPaid ? 'Cash' : 'Credit';
    if (draft.saleMode !== targetMode) {
      onChangeDraft((prev) => ({
        ...prev,
        saleMode: targetMode,
      }));
    }
  }, [totals.grandTotal, draft.receivedAmount, draft.saleMode, onChangeDraft]);

  const handleUpdateThemePrefs = (next: EstimationThemePreferences) => {
    setThemePrefs(next);
    saveEstimationThemePreferences(next);
  };
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const printRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const updateField = <K extends keyof TaxInvoiceDraft>(
    key: K,
    value: TaxInvoiceDraft[K]
  ) => {
    onChangeDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (id: string, patch: Partial<ErpTaxInvoiceItem>) => {
    onChangeDraft((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const handleSaveInvoice = () => {
    const validItems = draft.items.filter(
      (r) => r.name.trim() || (Number(r.price) || 0) > 0
    );
    if (validItems.length === 0) {
      showToast('Add at least one item before saving the Tax Invoice.');
      return;
    }

    const nowIso = new Date().toISOString();
    const existingList = erpState.taxInvoices || [];
    const existingRec = activeInvoiceId
      ? existingList.find((inv) => inv.id === activeInvoiceId)
      : undefined;

    const savedRec: ErpTaxInvoice = {
      id: existingRec?.id || `inv-${Date.now()}`,
      firmId: erpState.activeFirmId,
      owner_id: existingRec?.owner_id || activeUser.id,
      owner_name: existingRec?.owner_name || activeUser.name,
      invoiceNo: draft.invoiceNo.trim() || getNextTaxInvoiceNumber(existingList),
      sourceOrderId: draft.sourceOrderId,
      sourceOrderNo: draft.sourceOrderNo,
      saleMode: draft.saleMode,
      client: draft.client.trim() || 'Walk-in Client',
      phone: draft.phone.trim(),
      location: draft.location.trim(),
      invoiceDate: draft.invoiceDate || nowIso.slice(0, 10),
      paymentType: draft.paymentType || 'Cash',
      receivedAmount: totals.receivedAmount,
      balanceDue: totals.balanceDue,
      termsTitle: draft.termsTitle || 'Sale Invoice',
      termsDescription: draft.termsDescription || DEFAULT_TAX_INVOICE_TERMS,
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
      youSaved: totals.youSaved,
      createdAt: existingRec?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const nextInvoices = [
      savedRec,
      ...existingList.filter((inv) => inv.id !== savedRec.id),
    ];

    let nextState: ErpState = {
      ...erpState,
      taxInvoices: nextInvoices,
    };
    nextState = appendAuditLog(
      nextState,
      'Tax Invoice',
      existingRec ? 'Updated Tax Invoice' : 'Created Tax Invoice',
      `${savedRec.invoiceNo} — ${savedRec.client} (₹${fmtINR(savedRec.grandTotal)})`
    );
    saveErpState(nextState);
    onChangeErpState(nextState);
    // Automatically renew to a fresh blank Tax Invoice with the next Invoice No.
    onChangeActiveInvoiceId(null);
    onChangeDraft(createDefaultTaxInvoiceDraft(nextInvoices));
    setShowDescBox(false);
    showToast(`Saved Tax Invoice ${savedRec.invoiceNo} (₹${fmtINR(savedRec.grandTotal)}) — Ready for next invoice!`);
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    setShowPreview(true);
    await new Promise((r) => setTimeout(r, 150));
    try {
      const pdfTheme = resolveEstimationTheme(themePrefs.pdfThemeId, themePrefs);
      const safeClient = (draft.client || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '_');
      const fileName = `Tax_Invoice_${draft.invoiceNo}_${safeClient}.pdf`;
      const pdfBytes = await exportExactPrintDomToVectorPdf({
        elementId: 'tax-invoice-print-sheet-root',
        fileName,
        orientation: themePrefs.pdfOrientation,
        backgroundColor: pdfTheme.isDark ? pdfTheme.pageBg : '#ffffff',
      });
      if (pdfBytes) {
        const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast(`Downloaded ${fileName}!`);
      } else {
        showToast('Vector PDF service unavailable — opening Print dialog.');
        window.print();
      }
    } catch {
      showToast('PDF download failed. Try Print → Save as PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleShareWhatsApp = () => {
    const phone = normalizeWhatsAppPhone(draft.phone || '');
    const msg = `Tax Invoice ${draft.invoiceNo}\nCustomer: ${draft.client || 'Walk-in Client'}\nDate: ${fmtDateDMY(draft.invoiceDate)}\nTotal: ₹${fmtINR(totals.grandTotal)}\nReceived: ₹${fmtINR(totals.receivedAmount)}\nBalance: ₹${fmtINR(totals.balanceDue)}\n— ${activeFirm.name}`;
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const firmParties = useMemo(
    () => (erpState.parties || []).filter((p) => p.firmId === erpState.activeFirmId),
    [erpState.parties, erpState.activeFirmId]
  );

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-900 flex flex-col">
      {toast && (
        <div className="fixed bottom-5 left-5 z-[80] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Vyapar-Style Top Header Bar */}
      <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <span className="text-base font-extrabold text-slate-900">Sale</span>
          <span className="h-5 w-px bg-slate-200" />
          {/* Credit / Cash Toggle */}
          <div className="inline-flex items-center gap-2 text-xs font-bold select-none">
            <button
              type="button"
              onClick={() =>
                onChangeDraft((prev) => ({
                  ...prev,
                  saleMode: 'Credit',
                  receivedAmount: prev.saleMode === 'Cash' ? 0 : prev.receivedAmount,
                }))
              }
              className={`cursor-pointer transition-colors ${
                draft.saleMode === 'Credit' ? 'text-blue-600 font-extrabold' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Credit
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={draft.saleMode === 'Cash'}
              onClick={() => {
                const nextMode = draft.saleMode === 'Credit' ? 'Cash' : 'Credit';
                onChangeDraft((prev) => ({
                  ...prev,
                  saleMode: nextMode,
                  receivedAmount: nextMode === 'Cash' ? totals.grandTotal : 0,
                }));
              }}
              className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors cursor-pointer ${
                draft.saleMode === 'Cash' ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
              title="Toggle Credit / Cash Sale"
            >
              <span
                className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  draft.saleMode === 'Cash' ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeDraft((prev) => ({
                  ...prev,
                  saleMode: 'Cash',
                  receivedAmount: totals.grandTotal,
                }))
              }
              className={`cursor-pointer transition-colors ${
                draft.saleMode === 'Cash' ? 'text-emerald-600 font-extrabold' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Cash
            </button>
          </div>
          {draft.sourceOrderNo && (
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
              From Order {draft.sourceOrderNo}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowThemeModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors"
            title="Select Estimation / Invoice Print Theme"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>THEME</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-blue-100 text-blue-700 font-black text-xs flex items-center justify-center">
              {(activeFirm.name || 'N').slice(0, 1).toUpperCase()}
            </div>
            <span className="text-xs font-bold text-slate-700 hidden sm:inline">
              {activeFirm.name}
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Close Tax Invoice"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-slate-500 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1440px] w-full mx-auto p-5 space-y-5 flex-1">
        {/* Customer & Invoice Details Row */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end justify-between gap-4 shadow-xs">
          <div className="flex flex-wrap items-end gap-3 flex-1 min-w-[280px]">
            <div className="w-60">
              <label className="block text-[11px] font-bold text-blue-600 mb-1">
                Customer *
              </label>
              <input
                type="text"
                list="tax-invoice-parties"
                value={draft.client}
                onChange={(e) => {
                  const val = e.target.value;
                  const match = firmParties.find(
                    (p) => p.name.toLowerCase() === val.trim().toLowerCase()
                  );
                  onChangeDraft((prev) => ({
                    ...prev,
                    client: val,
                    phone: match?.phone || prev.phone,
                    location: match?.address || prev.location,
                  }));
                }}
                placeholder="Enter or select customer..."
                className="w-full px-3 py-2 rounded-lg border-2 border-blue-500 bg-white text-xs font-bold text-slate-900 focus:outline-none"
              />
              <datalist id="tax-invoice-parties">
                {firmParties.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            <div className="w-40">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Phone No.
              </label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="Phone No."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="w-60">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Address
              </label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="Billing / Site Address"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Invoice No.</span>
              <input
                type="text"
                value={draft.invoiceNo}
                onChange={(e) => updateField('invoiceNo', e.target.value)}
                className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Invoice Date</span>
              <input
                type="date"
                value={draft.invoiceDate}
                onChange={(e) => updateField('invoiceDate', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Spreadsheet Items Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <th className="px-3 py-2.5 text-center border-r border-slate-200 w-10">#</th>
                  <th className="px-3 py-2.5 text-left border-r border-slate-200 min-w-[240px]">ITEM</th>
                  <th className="px-3 py-2.5 text-center border-r border-slate-200 w-24">WIDTH (CM)</th>
                  <th className="px-3 py-2.5 text-center border-r border-slate-200 w-24">HEIGHT (CM)</th>
                  <th className="px-3 py-2.5 text-right border-r border-slate-200 w-20">QTY</th>
                  <th className="px-3 py-2.5 text-left border-r border-slate-200 w-24">UNIT</th>
                  <th className="px-3 py-2.5 text-right border-r border-slate-200 w-28">PRICE/UNIT</th>
                  <th className="px-2 py-2.5 text-center border-r border-slate-200 w-20">DISC (%)</th>
                  <th className="px-2 py-2.5 text-right border-r border-slate-200 w-24">DISC (₹)</th>
                  <th className="px-3 py-2.5 text-right border-r border-slate-200 w-28">AMOUNT</th>
                  <th className="px-2 py-2.5 w-9" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {draft.items.map((row, idx) => {
                  const rowCalc = totals.rowAmounts[idx] || { gross: 0, discAmt: 0, amt: 0 };
                  return (
                    <tr key={row.id} className="hover:bg-blue-50/30">
                      <td className="px-3 py-2 text-center font-mono text-slate-400 border-r border-slate-200">
                        {idx + 1}
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => updateItem(row.id, { name: e.target.value })}
                          placeholder="Item name..."
                          className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none font-semibold text-slate-900"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-200">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={
                            row.width ||
                            (row.widthHeightText
                              ? parseFloat(row.widthHeightText.split(/[x×*]/i)[0]?.trim() || '') || ''
                              : '')
                          }
                          onChange={(e) => {
                            const w = Math.max(0, parseFloat(e.target.value) || 0);
                            const curH =
                              row.height ||
                              (row.widthHeightText
                                ? parseFloat(row.widthHeightText.split(/[x×*]/i)[1]?.trim() || '') || 0
                                : 0);
                            updateItem(row.id, {
                              width: w,
                              height: curH,
                              widthHeightText: `${w} × ${curH}`,
                            });
                          }}
                          placeholder="150"
                          className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none text-center font-mono text-slate-700"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-200">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={
                            row.height ||
                            (row.widthHeightText
                              ? parseFloat(row.widthHeightText.split(/[x×*]/i)[1]?.trim() || '') || ''
                              : '')
                          }
                          onChange={(e) => {
                            const h = Math.max(0, parseFloat(e.target.value) || 0);
                            const curW =
                              row.width ||
                              (row.widthHeightText
                                ? parseFloat(row.widthHeightText.split(/[x×*]/i)[0]?.trim() || '') || 0
                                : 0);
                            updateItem(row.id, {
                              width: curW,
                              height: h,
                              widthHeightText: `${curW} × ${h}`,
                            });
                          }}
                          placeholder="140"
                          className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none text-center font-mono text-slate-700"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-200">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={row.qty || ''}
                          onChange={(e) => {
                            const qty = Math.max(0, parseFloat(e.target.value) || 0);
                            const gross = qty * (Number(row.price) || 0);
                            const discAmt =
                              (Number(row.discountPct) || 0) > 0
                                ? Number(((gross * Number(row.discountPct)) / 100).toFixed(2))
                                : row.discountAmt;
                            updateItem(row.id, { qty, discountAmt: discAmt });
                          }}
                          className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none text-right font-mono font-bold"
                        />
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-200">
                        <select
                          value={row.unit || 'Nos'}
                          onChange={(e) => updateItem(row.id, { unit: e.target.value })}
                          className="w-full px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 bg-transparent font-bold text-slate-700"
                        >
                          <option value="Nos">Nos</option>
                          <option value="Pcs">Pcs</option>
                          <option value="Sqft">Sqft</option>
                          <option value="Set">Set</option>
                          <option value="NONE">NONE</option>
                        </select>
                      </td>
                      <td className="px-2 py-1.5 border-r border-slate-200">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={row.price || ''}
                          onChange={(e) => {
                            const price = Math.max(0, parseFloat(e.target.value) || 0);
                            const gross = (Number(row.qty) || 0) * price;
                            const discAmt =
                              (Number(row.discountPct) || 0) > 0
                                ? Number(((gross * Number(row.discountPct)) / 100).toFixed(2))
                                : row.discountAmt;
                            updateItem(row.id, { price, discountAmt: discAmt });
                          }}
                          className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none text-right font-mono"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 border-r border-slate-200">
                        <NumericInput
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          value={row.discountPct || ''}
                          placeholder="0"
                          onChange={(e) => {
                            const pct = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                            const gross = (Number(row.qty) || 0) * (Number(row.price) || 0);
                            updateItem(row.id, {
                              discountPct: pct,
                              discountAmt: Number(((gross * pct) / 100).toFixed(2)),
                            });
                          }}
                          className="w-full px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none text-right font-mono text-slate-600"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 border-r border-slate-200">
                        <NumericInput
                          type="number"
                          min={0}
                          step="any"
                          value={row.discountAmt || ''}
                          placeholder="0"
                          onChange={(e) => {
                            const amt = Math.max(0, parseFloat(e.target.value) || 0);
                            const gross = (Number(row.qty) || 0) * (Number(row.price) || 0);
                            updateItem(row.id, {
                              discountAmt: amt,
                              discountPct: gross > 0 ? Number(((amt / gross) * 100).toFixed(3)) : 0,
                            });
                          }}
                          className="w-full px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none text-right font-mono text-slate-600"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 border-r border-slate-200 bg-slate-50/40">
                        {fmtINR(rowCalc.amt)}
                      </td>
                      <td className="px-1.5 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraft((prev) => ({
                              ...prev,
                              items:
                                prev.items.length > 1
                                  ? prev.items.filter((x) => x.id !== row.id)
                                  : [createEmptyTaxInvoiceItem()],
                            }))
                          }
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Delete row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-bold text-xs">
                  <td colSpan={4} className="px-3 py-2">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            items: [...prev.items, createEmptyTaxInvoiceItem()],
                          }))
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-400 bg-white hover:bg-blue-50 text-blue-600 text-xs font-extrabold"
                      >
                        <Plus className="h-3.5 w-3.5" /> ADD ROW
                      </button>
                      <span className="text-slate-600 uppercase">TOTAL</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-slate-900">{totals.totalQty}</td>
                  <td colSpan={2} />
                  <td colSpan={2} className="px-3 py-2 text-right font-mono text-slate-700">
                    ₹{fmtINR(totals.totalItemDiscount)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-black text-slate-900">
                    ₹{fmtINR(totals.subtotal)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Lower Section: Terms & Conditions | Attachments | Totals & Payment */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Warranty Terms & Conditions */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
            <div className="text-sm font-extrabold text-slate-700">Warranty Terms &amp; Conditions</div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Title</label>
              <select
                value={draft.termsTitle}
                onChange={(e) => updateField('termsTitle', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
              >
                <option value="Warranty Terms & Conditions">Warranty Terms &amp; Conditions</option>
                <option value="Warranty Information">Warranty Information</option>
                <option value="Sale Invoice">Sale Invoice</option>
                <option value="Tax Invoice">Tax Invoice</option>
                <option value="T01 - Terms & Conditions">T01 - Terms &amp; Conditions</option>
              </select>
            </div>
            <textarea
              rows={6}
              value={draft.termsDescription}
              onChange={(e) => updateField('termsDescription', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 leading-relaxed focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Center: Add Description / Image / Document */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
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
                  placeholder="Invoice notes / transport details..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
                />
              )}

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
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold w-fit"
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
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold w-fit"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>{draft.documentName ? `DOC: ${draft.documentName}` : 'ADD DOCUMENT'}</span>
              </button>
            </div>
          </div>

          {/* Right: Discount, Round Off, Total, Received (+ Paid tick), Balance */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Discount</span>
                <div className="flex items-center gap-1.5">
                  <div className="relative w-20">
                    <NumericInput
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
                      className="w-full pr-6 pl-2 py-1.5 rounded border border-slate-300 text-right font-mono text-xs"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">(%)</span>
                  </div>
                  <span className="text-slate-400">-</span>
                  <div className="relative w-24">
                    <NumericInput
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
                      className="w-full pr-6 pl-2 py-1.5 rounded border border-slate-300 text-right font-mono text-xs"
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
                    className="h-4 w-4 accent-blue-600 rounded"
                  />
                  <span>Round Off</span>
                </label>
                <div className="w-24 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-right font-mono text-xs text-slate-600">
                  {totals.roundOffDiff >= 0
                    ? `+${totals.roundOffDiff.toFixed(2)}`
                    : totals.roundOffDiff.toFixed(2)}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-slate-900">Total</span>
                <div className="px-3 py-1.5 rounded-lg border-2 border-blue-200 bg-blue-50/60 font-mono text-lg font-black text-slate-900 min-w-[140px] text-right">
                  ₹{fmtINR(totals.grandTotal)}
                </div>
              </div>

              {/* Received + [✓] Paid Checkbox */}
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={totals.grandTotal > 0 && totals.receivedAmount >= totals.grandTotal}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onChangeDraft((prev) => ({
                          ...prev,
                          receivedAmount: totals.grandTotal,
                          saleMode: totals.grandTotal > 0 ? 'Cash' : 'Credit',
                        }));
                      } else {
                        onChangeDraft((prev) => ({
                          ...prev,
                          receivedAmount: 0,
                          saleMode: 'Credit',
                        }));
                      }
                    }}
                    className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <span>Received / Paid</span>
                </label>
                <NumericInput
                  type="number"
                  min={0}
                  step="any"
                  value={draft.receivedAmount || ''}
                  placeholder="0"
                  onChange={(e) => {
                    const nextVal = Math.max(0, parseFloat(e.target.value) || 0);
                    onChangeDraft((prev) => ({
                      ...prev,
                      receivedAmount: nextVal,
                      saleMode: totals.grandTotal > 0 && nextVal >= totals.grandTotal ? 'Cash' : 'Credit',
                    }));
                  }}
                  className="w-36 px-2.5 py-1.5 rounded-lg border border-slate-300 text-right font-mono text-xs font-bold text-emerald-700 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs font-bold pt-1">
                <span className="text-slate-600">Balance</span>
                <span
                  className={`font-mono ${
                    totals.balanceDue <= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {totals.balanceDue <= 0 ? '₹0.00 (Paid)' : `₹${fmtINR(totals.balanceDue)}`}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSaveInvoice}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow"
              >
                <Save className="h-3.5 w-3.5" />
                <span>SAVE INVOICE</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>PREVIEW</span>
              </button>

              <button
                type="button"
                disabled={isDownloadingPdf}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-600 bg-white hover:bg-blue-50 disabled:opacity-60 text-blue-600 text-xs font-extrabold"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isDownloadingPdf ? 'SAVING PDF...' : 'DOWNLOAD PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onPrint) {
                    onPrint();
                  } else {
                    setShowPreview(true);
                    window.setTimeout(() => window.print(), 150);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-600 bg-white hover:bg-blue-50 text-blue-600 text-xs font-extrabold"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PRINT</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WHATSAPP</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Estimation Theme Selector Modal */}
      <EstimationThemeModal
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        prefs={themePrefs}
        onChangePrefs={handleUpdateThemePrefs}
        onOpenPdfPreview={() => setShowPreview(true)}
      />

      {/* Tax Invoice Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-[960px] w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="text-sm font-extrabold text-slate-900">
                Tax Invoice Preview — {draft.invoiceNo}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onPrint) onPrint();
                    else window.print();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-4 bg-slate-100 flex-1">
              <PrintableTaxInvoice draft={draft} erpState={erpState} printRef={printRef} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import type { QuotationMeta, QuotationLineItem, CommercialTerms } from '../types/quotation';
import { calculateCommercialTotals } from '../lib/calculator';

interface PrintableQuotationProps {
  meta: QuotationMeta;
  items: QuotationLineItem[];
  terms: CommercialTerms;
}

export const PrintableQuotation: React.FC<PrintableQuotationProps> = ({
  meta,
  items,
  terms,
}) => {
  const {
    subtotal,
    totalQuantity,
    adjustmentPercentage,
    adjustmentType,
    adjustmentAmount,
    adjustedSubtotal,
    gstAmount,
    grandTotal,
    advancePercentage,
    balancePercentage,
    advanceAmount,
    balanceAmount,
  } = calculateCommercialTotals(items, terms);

  return (
    <div className="print-only-container hidden text-slate-900 bg-white p-6 font-sans">
      {/* Document Header */}
      <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight m-0 uppercase">
            NATIONAL STEEL DOORS & WINDOWS
          </h1>
          <p className="text-xs text-slate-600 m-0 font-medium">
            Architectural Steel Doors, Windows, Ventilators & Premium Frames
          </p>
          <p className="text-[10px] text-slate-500 mt-1">
            Industrial Estate, Main Road, City • Email: info@nationalsteelwindows.com
          </p>
        </div>

        <div className="text-right">
          <div className="inline-block bg-slate-900 text-white px-3 py-1 text-xs font-bold uppercase tracking-wider rounded mb-1">
            COMMERCIAL QUOTATION
          </div>
          <div className="text-xs font-mono font-bold text-slate-900">
            {meta.estimationNo || 'EST-2026-001'}
          </div>
          <div className="text-[11px] text-slate-600">
            Date: {meta.date || new Date().toISOString().split('T')[0]}
          </div>
          <div className="text-[11px] text-slate-600">
            Valid Until: {meta.validUntil || '30 Days'}
          </div>
        </div>
      </div>

      {/* Client & Project Info */}
      <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6 text-xs">
        <div>
          <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-1 text-indigo-700">
            QUOTATION ISSUED TO:
          </div>
          <div className="font-bold text-sm text-slate-900">{meta.clientName || 'Client Name'}</div>
          {meta.clientPhone && <div>Phone: {meta.clientPhone}</div>}
          {meta.clientEmail && <div>Email: {meta.clientEmail}</div>}
          {meta.clientAddress && <div>Address: {meta.clientAddress}</div>}
        </div>

        <div>
          <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-1 text-indigo-700">
            PROJECT / SITE DETAILS:
          </div>
          <div>Location: {meta.projectLocation || 'Site Location'}</div>
          <div>Prepared By: {meta.salesPerson || 'Sales Representative'}</div>
          <div>System Standard: Rule 11 Price Evaluated</div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="mb-6">
        <table className="w-full text-xs text-left border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-slate-900 border-b border-slate-300 font-bold uppercase text-[10px]">
              <th className="p-2 border border-slate-300 text-center w-10">SL</th>
              <th className="p-2 border border-slate-300">Item Description</th>
              <th className="p-2 border border-slate-300">Code & Specs</th>
              <th className="p-2 border border-slate-300 text-center">Dimensions</th>
              <th className="p-2 border border-slate-300 text-center w-12">Qty</th>
              <th className="p-2 border border-slate-300 text-right">Unit Rate (₹)</th>
              <th className="p-2 border border-slate-300 text-right">Total Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={item.id} className="border-b border-slate-300">
                <td className="p-2 border border-slate-300 text-center font-mono font-bold">
                  {index + 1}
                </td>
                <td className="p-2 border border-slate-300">
                  <div className="font-bold text-slate-900">{item.title}</div>
                  <div className="text-[10px] text-slate-600">
                    {item.shutterType === 'with_shutter' ? 'W02W With Shutter' : 'W02 Without Shutter'}
                    {item.fertechPoliEnabled ? ` • Custom Polipipe (${item.fertechPoliShutters || 1} Shutter)` : ''}
                    {item.ss304Enabled ? ' • SS304 Square Tube Included' : ''}
                    {item.breakdown?.extraGrillBreakdowns?.map((g) => ` • ${g.label} Included`).join('')}
                    {item.breakdown?.pattaKambiEnabled && item.breakdown?.pattaKambiCost ? ` • Patta Kambi (${item.breakdown.pattaKambiCost.sqft} SQ.FT @ ₹${item.breakdown.pattaKambiCost.xValue})` : ''}
                    {item.breakdown.accessoriesTotal > 0 ? ` • ${item.breakdown.accessoriesList.length} Acc` : ''}
                  </div>
                </td>
                <td className="p-2 border border-slate-300 font-mono font-bold text-slate-900">
                  {item.code}
                  {item.doorSection && <div className="text-[10px] font-normal text-slate-600">{item.doorSection}</div>}
                </td>
                <td className="p-2 border border-slate-300 text-center font-mono">
                  <div>{item.width} × {item.height} cm</div>
                  <div className="text-[10px] text-slate-600 font-semibold">
                    {((item.breakdown?.pattaKambiSqft || (item.width * item.height) / 929.0304)).toFixed(2)} SQ.FT
                  </div>
                </td>
                <td className="p-2 border border-slate-300 text-center font-bold">
                  {item.quantity}
                </td>
                <td className="p-2 border border-slate-300 text-right font-mono font-bold">
                  ₹{item.unitPrice.toLocaleString('en-IN')}
                </td>
                <td className="p-2 border border-slate-300 text-right font-mono font-bold">
                  ₹{item.totalPrice.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals & Financial Summary */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Payment Terms Split */}
        <div className="border border-slate-300 rounded p-3 text-xs bg-slate-50">
          <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2 border-b border-slate-300 pb-1">
            COMMERCIAL PAYMENT SCHEDULE
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span>Advance ({advancePercentage}% on order confirmation):</span>
              <strong className="font-mono">₹{advanceAmount.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between">
              <span>Balance ({balancePercentage}% before dispatch):</span>
              <strong className="font-mono">₹{balanceAmount.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between border-t border-slate-300 pt-1 text-[11px]">
              <span>Delivery Period:</span>
              <strong>{terms.deliveryWeeks} Weeks from advance</strong>
            </div>
            <div className="flex justify-between text-[11px]">
              <span>Warranty:</span>
              <strong>{terms.warrantyYears} Years Manufacturer Warranty</strong>
            </div>
          </div>
        </div>

        {/* Calculation Totals */}
        <div className="border border-slate-300 rounded p-3 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between text-slate-700">
              <span>Items Subtotal ({totalQuantity} Units):</span>
              <span className="font-mono font-bold">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>

            {adjustmentPercentage > 0 && (
              <div className="flex justify-between text-slate-700">
                <span>
                  Quote {adjustmentType === 'discount' ? 'Discount' : 'Markup'} ({adjustmentPercentage}%):
                </span>
                <span className={`font-mono font-bold ${adjustmentType === 'discount' ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {adjustmentType === 'discount' ? '-' : '+'}₹{adjustmentAmount.toLocaleString('en-IN')}
                </span>
              </div>
            )}

            {adjustmentPercentage > 0 && (
              <div className="flex justify-between text-slate-700 font-semibold border-t border-slate-200 pt-1">
                <span>Adjusted Net Subtotal:</span>
                <span className="font-mono">₹{adjustedSubtotal.toLocaleString('en-IN')}</span>
              </div>
            )}

            {terms.includeGst && (
              <div className="flex justify-between text-slate-700">
                <span>GST ({terms.gstRate}%):</span>
                <span className="font-mono font-bold">₹{gstAmount.toLocaleString('en-IN')}</span>
              </div>
            )}

            <div className="flex justify-between border-t-2 border-slate-900 pt-2 text-sm font-extrabold text-slate-900">
              <span>GRAND TOTAL:</span>
              <span className="font-mono text-base">₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Standard Terms & Conditions */}
      <div className="border border-slate-300 rounded p-3 text-[10px] text-slate-700 mb-8 bg-slate-50">
        <div className="font-bold text-slate-900 uppercase tracking-wider mb-1">
          TERMS & CONDITIONS:
        </div>
        <ol className="list-decimal list-inside space-y-0.5">
          <li>Prices are calculated per standard Rule 11 pricing model.</li>
          <li>{advancePercentage}% advance payment required to initiate fabrication.</li>
          <li>Civil opening measurements must be finalized prior to production.</li>
          <li>Scaffolding and civil masonry work to be provided by client.</li>
          <li>Quotations are valid for 30 days.</li>
        </ol>
      </div>

      {/* Dual Signature Block */}
      <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-300 text-xs">
        <div className="text-center">
          <div className="h-12"></div>
          <div className="border-t border-slate-400 pt-1 font-bold text-slate-900">
            Authorized Signatory (National Steel Doors & Windows)
          </div>
          <div className="text-[10px] text-slate-500">Prepared By: {meta.salesPerson || 'Sales Team'}</div>
        </div>

        <div className="text-center">
          <div className="h-12"></div>
          <div className="border-t border-slate-400 pt-1 font-bold text-slate-900">
            Client Acceptance (Signature & Seal)
          </div>
          <div className="text-[10px] text-slate-500">Date: ________________________</div>
        </div>
      </div>
    </div>
  );
};


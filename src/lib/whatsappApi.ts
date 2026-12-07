export interface WhatsAppApiConfig {
  enabled: boolean;
  phoneNumberId: string;
  accessToken: string;
  apiVersion: string;
  defaultCountryCode: string;
}

export const WHATSAPP_API_CONFIG_KEY = 'NSDW_WHATSAPP_API_CONFIG_V1';

export const DEFAULT_WHATSAPP_API_CONFIG: WhatsAppApiConfig = {
  enabled: false,
  phoneNumberId: '',
  accessToken: '',
  apiVersion: 'v21.0',
  defaultCountryCode: '91',
};

export function loadWhatsAppApiConfig(): WhatsAppApiConfig {
  try {
    const raw = localStorage.getItem(WHATSAPP_API_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_WHATSAPP_API_CONFIG };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WHATSAPP_API_CONFIG,
      ...parsed,
      apiVersion: parsed?.apiVersion || 'v21.0',
      defaultCountryCode: parsed?.defaultCountryCode || '91',
    };
  } catch {
    return { ...DEFAULT_WHATSAPP_API_CONFIG };
  }
}

export function saveWhatsAppApiConfig(cfg: WhatsAppApiConfig): void {
  try {
    localStorage.setItem(WHATSAPP_API_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function isWhatsAppApiReady(cfg: WhatsAppApiConfig): boolean {
  return Boolean(cfg.enabled && cfg.phoneNumberId.trim() && cfg.accessToken.trim());
}

export function normalizeWhatsAppPhone(rawPhone: string, defaultCountryCode = '91'): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  const cc = (defaultCountryCode || '91').replace(/\D/g, '') || '91';
  if (digits.length === 10) return `${cc}${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `${cc}${digits.slice(1)}`;
  return digits;
}

export async function testWhatsAppApiConnection(
  cfg: WhatsAppApiConfig
): Promise<{ ok: boolean; displayPhone?: string; verifiedName?: string; error?: string }> {
  const phoneId = cfg.phoneNumberId.trim();
  const token = cfg.accessToken.trim();
  const version = (cfg.apiVersion || 'v21.0').trim();
  if (!phoneId || !token) {
    return { ok: false, error: 'Enter both Phone Number ID and Access Token first.' };
  }

  const win = window as unknown as {
    appWhatsApp?: {
      testConnection: (payload: {
        phoneNumberId: string;
        accessToken: string;
        apiVersion: string;
      }) => Promise<{ ok: boolean; displayPhone?: string; verifiedName?: string; error?: string }>;
    };
  };

  if (win.appWhatsApp?.testConnection) {
    return win.appWhatsApp.testConnection({
      phoneNumberId: phoneId,
      accessToken: token,
      apiVersion: version,
    });
  }

  try {
    const url = `https://graph.facebook.com/${version}/${encodeURIComponent(phoneId)}?fields=display_phone_number,verified_name`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error?.message || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      displayPhone: data.display_phone_number,
      verifiedName: data.verified_name,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface QuotationPdfRowInput {
  slNo: number;
  name: string;
  accessories?: string;
  width: number;
  height: number;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface QuotationPdfInput {
  estNo: string;
  date: string;
  client: string;
  phone: string;
  location: string;
  sales: string;
  items: QuotationPdfRowInput[];
  subtotal: number;
  discount: number;
  discountAmount: number;
  roundOffDiff: number;
  grandTotal: number;
  totalQty: number;
  termsTitle: string;
  termsItems: string[];
  orientation?: 'portrait' | 'landscape';
  theme?: {
    primary: string;
    secondary: string;
    headerBg: string;
    headerText: string;
    textColor: string;
    mutedText: string;
    tableHeaderBg: string;
    tableHeaderText: string;
    tableStripeBg: string;
    borderColor: string;
    grandTotalBg: string;
    grandTotalText: string;
    grandTotalLabel: string;
    isDark?: boolean;
  };
}

function pdfEscape(str: string): string {
  // Replace common Unicode symbols with clean ASCII equivalents for standard Helvetica PDF font
  const ascii = (str || '')
    .replace(/₹/g, 'Rs.')
    .replace(/×/g, 'x')
    .replace(/–|—/g, '-')
    .replace(/½/g, '1/2')
    .replace(/•/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, ' ');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function hexToRgbTriplet(hex: string | undefined, fallback = '0.09 0.17 0.30'): string {
  if (!hex) return fallback;
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

/**
 * Generates a themed, print-ready A4 PDF (Portrait or Landscape, PDF 1.4, zero dependencies)
 * for direct download and WhatsApp Cloud API delivery.
 */
export function generateQuotationPdfBytes(doc: QuotationPdfInput): Uint8Array {
  const isLandscape = doc.orientation === 'landscape';
  const pageW = isLandscape ? 842 : 595;
  const pageH = isLandscape ? 595 : 842;
  const marginX = 36;
  const contentW = pageW - marginX * 2;
  const rightEdge = pageW - marginX;

  const t = doc.theme || {
    primary: '#1685ed',
    secondary: '#172b4d',
    headerBg: '#172b4d',
    headerText: '#ffffff',
    textColor: '#172b4d',
    mutedText: '#64748b',
    tableHeaderBg: '#f1f5f9',
    tableHeaderText: '#172b4d',
    tableStripeBg: '#f8fafc',
    borderColor: '#cbd5e1',
    grandTotalBg: '#eaf3ff',
    grandTotalText: '#172b4d',
    grandTotalLabel: '#1685ed',
  };

  const cPrimary = hexToRgbTriplet(t.primary, '0.086 0.522 0.929');
  const cHeaderBg = hexToRgbTriplet(t.headerBg, '0.090 0.169 0.302');
  const cHeaderText = hexToRgbTriplet(t.headerText, '1.000 1.000 1.000');
  const cText = hexToRgbTriplet(t.isDark ? '#0f172a' : t.textColor, '0.090 0.169 0.302');
  const cMuted = hexToRgbTriplet(t.mutedText, '0.392 0.455 0.545');
  const cTblHdrBg = hexToRgbTriplet(t.tableHeaderBg, '0.945 0.961 0.976');
  const cTblHdrText = hexToRgbTriplet(t.tableHeaderText, '0.090 0.169 0.302');
  const cStripe = hexToRgbTriplet(t.isDark ? '#f8fafc' : t.tableStripeBg, '0.973 0.980 0.988');
  const cBorder = hexToRgbTriplet(t.borderColor, '0.796 0.835 0.882');
  const cGrandBg = hexToRgbTriplet(t.isDark ? '#eaf3ff' : t.grandTotalBg, '0.918 0.953 1.000');
  const cGrandText = hexToRgbTriplet(t.isDark ? '#0f172a' : t.grandTotalText, '0.090 0.169 0.302');
  const cGrandLabel = hexToRgbTriplet(t.grandTotalLabel, '0.086 0.522 0.929');

  const pages: string[] = [];
  let cmds: string[] = [];
  let y = pageH - 40;

  const fmtNum = (n: number) =>
    Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const addRect = (x: number, yBottom: number, w: number, h: number, fillRgb?: string, strokeRgb?: string, lineW = 0.6) => {
    if (fillRgb && strokeRgb) {
      cmds.push(`${lineW} w ${fillRgb} rg ${strokeRgb} RG ${x.toFixed(1)} ${yBottom.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re B`);
    } else if (fillRgb) {
      cmds.push(`${fillRgb} rg ${x.toFixed(1)} ${yBottom.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    } else if (strokeRgb) {
      cmds.push(`${lineW} w ${strokeRgb} RG ${x.toFixed(1)} ${yBottom.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
    }
  };

  const addText = (x: number, yPos: number, text: string, size = 10, bold = false, rgb = cText) => {
    const font = bold ? '/F2' : '/F1';
    cmds.push(`${rgb} rg BT ${font} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${yPos.toFixed(1)} Tm (${pdfEscape(text)}) Tj ET`);
  };

  const addLine = (x1: number, y1: number, x2: number, y2: number, width = 0.6, rgb = cBorder) => {
    cmds.push(`${width} w ${rgb} RG ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
  };

  // Column X positions scaled for Portrait vs Landscape
  const colSl = marginX + 4;
  const colName = marginX + 30;
  const colSize = rightEdge - (isLandscape ? 290 : 215);
  const colQty = rightEdge - (isLandscape ? 200 : 155);
  const colUnit = rightEdge - (isLandscape ? 145 : 118);
  const colTotal = rightEdge - (isLandscape ? 70 : 58);
  const nameWrapChars = isLandscape ? 68 : 42;

  const drawTableHeader = () => {
    const hdrH = 20;
    addRect(marginX, y - hdrH + 5, contentW, hdrH, cTblHdrBg, cBorder, 0.7);
    addText(colSl, y - 9, 'SL', 8.5, true, cTblHdrText);
    addText(colName, y - 9, 'Product Name', 8.5, true, cTblHdrText);
    addText(colSize, y - 9, 'Size (cm)', 8.5, true, cTblHdrText);
    addText(colQty, y - 9, 'Qty', 8.5, true, cTblHdrText);
    addText(colUnit, y - 9, 'Unit (Rs.)', 8.5, true, cTblHdrText);
    addText(colTotal, y - 9, 'Total (Rs.)', 8.5, true, cTblHdrText);
    y -= hdrH + 4;
  };

  const startNewPage = (withTableHeader = false) => {
    if (cmds.length > 0) pages.push(cmds.join('\n'));
    cmds = [];
    y = pageH - 36;
    if (withTableHeader) {
      drawTableHeader();
    }
  };

  const ensureSpace = (needed: number, repeatTableHeader = false) => {
    if (y - needed < 48) {
      startNewPage(repeatTableHeader);
    }
  };

  // Colored Header Banner
  const headerH = 44;
  const headerIsWhite = (t.headerBg || '').toLowerCase() === '#ffffff' || (t.headerBg || '').toLowerCase() === '#fff';
  if (headerIsWhite) {
    addLine(marginX, y - headerH + 6, rightEdge, y - headerH + 6, 1.4, cPrimary);
    addText(marginX, y - 10, 'Estimation', 16, true, cText);
    addText(marginX, y - 24, `Estimation No.: ${doc.estNo || 'NMF 01'}`, 9, false, cMuted);
    addText(rightEdge - 215, y - 10, 'NATIONAL STEEL DOORS & WINDOWS', 11.5, true, cText);
    addText(rightEdge - 95, y - 24, `Date: ${doc.date || ''}`, 9, false, cMuted);
  } else {
    addRect(marginX, y - headerH + 6, contentW, headerH, cHeaderBg, cBorder, 0.6);
    addText(marginX + 12, y - 12, 'Estimation', 15, true, cHeaderText);
    addText(marginX + 12, y - 26, `Estimation No.: ${doc.estNo || 'NMF 01'}`, 8.5, false, cHeaderText);
    addText(rightEdge - 220, y - 12, 'NATIONAL STEEL DOORS & WINDOWS', 11, true, cHeaderText);
    addText(rightEdge - 100, y - 26, `Date: ${doc.date || ''}`, 8.5, false, cHeaderText);
  }
  y -= headerH + 8;

  // Client Metadata Box
  const metaH = 38;
  addRect(marginX, y - metaH + 4, contentW, metaH, cStripe, cBorder, 0.6);
  addText(marginX + 10, y - 10, `Client: ${doc.client || 'Walk-in Client'}`, 9.5, true, cText);
  addText(marginX + contentW * 0.42, y - 10, `Phone: ${doc.phone || '-'}`, 9, false, cText);
  addText(marginX + contentW * 0.72, y - 10, `Date: ${doc.date || '-'}`, 9, false, cText);
  addText(marginX + 10, y - 24, `Site: ${doc.location || '-'}`, 8.5, false, cMuted);
  addText(marginX + contentW * 0.42, y - 24, `Sales Rep: ${doc.sales || '-'}`, 8.5, false, cMuted);
  addText(marginX + contentW * 0.72, y - 24, `Est No.: ${doc.estNo || 'NMF 01'}`, 8.5, true, cPrimary);
  y -= metaH + 10;

  // Table Header
  drawTableHeader();

  // Table Rows
  doc.items.forEach((row, idx) => {
    const nameLines = wrapText(row.name || '-', nameWrapChars);
    const accLines = row.accessories ? wrapText(`Accessories: ${row.accessories}`, nameWrapChars + 4) : [];
    const rowH = Math.max(20, nameLines.length * 11 + accLines.length * 10 + 8);
    ensureSpace(rowH + 6, true);

    if (idx % 2 === 1) {
      addRect(marginX, y - rowH + 6, contentW, rowH, cStripe);
    }
    addRect(marginX, y - rowH + 6, contentW, rowH, undefined, cBorder, 0.4);

    addText(colSl, y - 7, String(row.slNo), 8.5, true, cText);
    addText(colSize, y - 7, `${row.width}x${row.height}`, 8.5, false, cText);
    addText(colQty + 4, y - 7, String(row.qty), 8.5, true, cText);
    addText(colUnit, y - 7, fmtNum(row.unitPrice), 8.5, false, cText);
    addText(colTotal, y - 7, fmtNum(row.total), 8.5, true, cText);

    let lineY = y - 7;
    for (const nl of nameLines) {
      addText(colName, lineY, nl, 8.5, true, cText);
      lineY -= 11;
    }
    for (const al of accLines) {
      addText(colName, lineY, al, 7.5, false, cMuted);
      lineY -= 10;
    }
    y -= rowH;
  });

  // Table Total Footer Row
  ensureSpace(26, false);
  addRect(marginX, y - 16, contentW, 22, cStripe, cBorder, 0.7);
  addText(colSize, y - 8, 'TOTAL', 9, true, cText);
  addText(colQty + 4, y - 8, String(doc.totalQty), 9, true, cText);
  addText(colTotal - 10, y - 8, `Rs.${fmtNum(doc.subtotal)}`, 9, true, cText);
  y -= 28;

  // Summary & Grand Total Box
  ensureSpace(88, false);
  const sumW = 220;
  const sumX = rightEdge - sumW;
  addText(sumX, y, `Subtotal:`, 9, false, cMuted);
  addText(rightEdge - 78, y, `Rs.${fmtNum(doc.subtotal)}`, 9, true, cText);
  y -= 13;
  if (doc.discountAmount > 0) {
    addText(sumX, y, `Discount:`, 9, false, '0.800 0.150 0.250');
    addText(rightEdge - 78, y, `-Rs.${fmtNum(doc.discountAmount)}`, 9, true, '0.800 0.150 0.250');
    y -= 13;
  }
  const grandH = 32;
  addRect(sumX, y - grandH + 8, sumW, grandH, cGrandBg, cBorder, 0.8);
  addText(sumX + 10, y - 4, 'GRAND TOTAL', 8, true, cGrandLabel);
  addText(sumX + 10, y - 19, `Rs. ${fmtNum(doc.grandTotal)}`, 13, true, cGrandText);
  y -= grandH + 14;

  // Terms & Conditions
  if (doc.termsItems.length > 0) {
    ensureSpace(40, false);
    addText(marginX, y, doc.termsTitle || 'Terms & Conditions', 9.5, true, cPrimary);
    y -= 13;
    const termWrapChars = isLandscape ? 115 : 86;
    doc.termsItems.forEach((term, idx) => {
      const flat = term.replace(/\n+/g, ' - ').trim();
      const wrapped = wrapText(`${idx + 1}. ${flat}`, termWrapChars);
      ensureSpace(wrapped.length * 11 + 4, false);
      for (const tl of wrapped) {
        addText(marginX + 4, y, tl, 8.2, false, cText);
        y -= 11;
      }
    });
  }

  // Signature Footer
  ensureSpace(46, false);
  y -= 24;
  addLine(marginX, y, marginX + 170, y, 0.6, cBorder);
  addText(marginX, y - 11, 'Customer Acceptance Signature', 8, false, cMuted);
  addLine(rightEdge - 190, y, rightEdge, y, 0.6, cBorder);
  addText(rightEdge - 190, y - 11, 'For NATIONAL STEEL DOORS & WINDOWS', 8, true, cPrimary);

  pages.push(cmds.join('\n'));

  // Build PDF 1.4 objects
  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const pagesObjIdPlaceholder = addObj('');
  const pageIds: number[] = [];

  for (const stream of pages) {
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesObjIdPlaceholder} 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[pagesObjIdPlaceholder - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesObjIdPlaceholder} 0 R >>`);

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export async function sendQuotationPdfViaWhatsAppApi(params: {
  config: WhatsAppApiConfig;
  toPhone: string;
  fileName: string;
  caption: string;
  pdfBytes?: Uint8Array;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const { config, toPhone, fileName, caption, pdfBytes } = params;
  const phoneId = config.phoneNumberId.trim();
  const token = config.accessToken.trim();
  const version = (config.apiVersion || 'v21.0').trim();
  const cleanFileName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;

  if (!phoneId || !token) {
    return { ok: false, error: 'WhatsApp API Phone Number ID or Access Token is missing.' };
  }
  if (!toPhone) {
    return { ok: false, error: 'Enter Client Contact Phone Number before sending.' };
  }

  // Prefer Electron main-process sender (uses native printToPDF + Node fetch with zero CORS issues)
  const win = window as unknown as {
    appWhatsApp?: {
      sendPdf: (payload: {
        phoneNumberId: string;
        accessToken: string;
        apiVersion: string;
        toPhone: string;
        fileName: string;
        caption: string;
      }) => Promise<{ ok: boolean; messageId?: string; error?: string }>;
    };
  };

  if (win.appWhatsApp?.sendPdf) {
    return win.appWhatsApp.sendPdf({
      phoneNumberId: phoneId,
      accessToken: token,
      apiVersion: version,
      toPhone,
      fileName: cleanFileName,
      caption,
    });
  }

  if (!pdfBytes) {
    return { ok: false, error: 'PDF content could not be generated.' };
  }

  try {
    // Step 1: Upload PDF media to Meta WhatsApp Cloud API
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', 'application/pdf');
    const safeBytes = new Uint8Array(pdfBytes);
    form.append('file', new Blob([safeBytes.buffer], { type: 'application/pdf' }), cleanFileName);

    const uploadRes = await fetch(
      `https://graph.facebook.com/${version}/${encodeURIComponent(phoneId)}/media`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      }
    );
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData?.id) {
      return {
        ok: false,
        error: uploadData?.error?.message || `Media upload failed (HTTP ${uploadRes.status})`,
      };
    }

    // Step 2: Send PDF document message directly to client's WhatsApp number
    const msgRes = await fetch(
      `https://graph.facebook.com/${version}/${encodeURIComponent(phoneId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toPhone,
          type: 'document',
          document: {
            id: uploadData.id,
            filename: cleanFileName,
            caption,
          },
        }),
      }
    );
    const msgData = await msgRes.json();
    if (!msgRes.ok) {
      return {
        ok: false,
        error: msgData?.error?.message || `Message send failed (HTTP ${msgRes.status})`,
      };
    }

    return {
      ok: true,
      messageId: msgData?.messages?.[0]?.id,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

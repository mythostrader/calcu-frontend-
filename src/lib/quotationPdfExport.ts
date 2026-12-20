import type { EstimationTheme, PdfOrientation } from './estimationThemes';

export interface ThemedPdfLineItem {
  slNo: number;
  name: string;
  accessories?: string;
  width: number;
  height: number;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface ThemedQuotationPdfInput {
  estNo: string;
  date: string;
  client: string;
  phone?: string;
  location?: string;
  sales?: string;
  items: ThemedPdfLineItem[];
  subtotal: number;
  discountPercent: number;
  percentDiscountAmount: number;
  fixedDiscountAmount: number;
  roundOffDiff?: number;
  grandTotal: number;
  totalQty: number;
  termsTitle: string;
  termsItems: string[];
  description?: string;
  imageDataUrl?: string | null;
  orientation: PdfOrientation;
  theme: EstimationTheme;
}

const fmtINR = (val: number): string =>
  (Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] => {
  const result: string[] = [];
  const paragraphs = String(text || '').split(/\r?\n/);

  for (const para of paragraphs) {
    if (para.trim() === '') {
      result.push('');
      continue;
    }
    // Preserve leading indentation if present (e.g., indented term body lines)
    const leadingMatch = para.match(/^(\s+)/);
    const leading = leadingMatch ? leadingMatch[1] : '';
    const words = para.trim().split(/\s+/);
    let current = leading;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const test = current.trim() === '' ? `${leading}${word}` : `${current} ${word}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current.trim() !== '') {
          result.push(current);
          current = `${leading}${word}`;
        } else {
          // Single very long word: break by character
          let chunk = leading;
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk.length > leading.length) {
              result.push(chunk);
              chunk = `${leading}${ch}`;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current.trim() !== '') {
      result.push(current);
    }
  }
  return result.length > 0 ? result : [''];
};

const loadImageElement = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const dataUrlToBytes = (dataUrl: string): Uint8Array => {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

/**
 * Assemble one or more JPEG page images into a valid multi-page A4 PDF (PDF 1.4).
 */
const jpegPagesToPdfBytes = (
  pages: Array<{ jpeg: Uint8Array; pixelWidth: number; pixelHeight: number }>,
  pageWidthPt: number,
  pageHeightPt: number
): Uint8Array => {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    byteLen += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLen += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..n-1):
  //   pageObj = 3 + i * 3
  //   imgObj  = 4 + i * 3
  //   cntObj  = 5 + i * 3
  const pageIds = pages.map((_, i) => 3 + i * 3);

  const startObj = (id: number) => {
    offsets[id] = byteLen;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => pushStr('\nendobj\n');

  // 1: Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>');
  endObj();

  // 2: Pages
  startObj(2);
  pushStr(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  endObj();

  for (let i = 0; i < pages.length; i++) {
    const pageObj = 3 + i * 3;
    const imgObj = 4 + i * 3;
    const cntObj = 5 + i * 3;
    const { jpeg, pixelWidth, pixelHeight } = pages[i];

    // Page object
    startObj(pageObj);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt.toFixed(2)} ${pageHeightPt.toFixed(2)}] ` +
        `/Resources << /XObject << /Im0 ${imgObj} 0 R >> >> /Contents ${cntObj} 0 R >>`
    );
    endObj();

    // Image XObject
    startObj(imgObj);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
    );
    pushBytes(jpeg);
    pushStr('\nendstream');
    endObj();

    // Content stream drawing image full-bleed across the A4 page
    const contentStream = `q\n${pageWidthPt.toFixed(2)} 0 0 ${pageHeightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = enc.encode(contentStream);
    startObj(cntObj);
    pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream');
    endObj();
  }

  const totalObjs = 2 + pages.length * 3;
  const xrefOffset = byteLen;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(offsets[id] || 0).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(byteLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
};

/**
 * Renders the Estimation sheet with exact visual fidelity to the Live PDF Preview
 * (₹ symbols, 4"×2½", 7-column bordered table, accessories badge, side-by-side Terms & Amount Summary,
 * active PDF theme colors, A4 Portrait/Landscape, automatic multi-page breaks) and returns real PDF bytes.
 */
export const generateThemedQuotationPdfBytes = async (
  input: ThemedQuotationPdfInput
): Promise<Uint8Array> => {
  const isLandscape = input.orientation === 'landscape';
  const PAGE_W = isLandscape ? 1123 : 794;
  const PAGE_H = isLandscape ? 794 : 1123;
  const PDF_W_PT = isLandscape ? 841.89 : 595.28;
  const PDF_H_PT = isLandscape ? 595.28 : 841.89;
  const SCALE = 3.2;

  const PAD_X = 32;
  const PAD_TOP = 28;
  const PAD_BOTTOM = 28;
  const CONTENT_W = PAGE_W - PAD_X * 2;
  const MAX_Y = PAGE_H - PAD_BOTTOM;

  const t = input.theme;
  const isDefaultNmf01 = t.id === 'nmf01';
  const pageBg = t.isDark ? t.pageBg : '#ffffff';
  const baseFont = t.fontFamily || 'Inter, system-ui, -apple-system, sans-serif';
  const monoFont = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const attachedImg = input.imageDataUrl ? await loadImageElement(input.imageDataUrl) : null;

  const canvases: HTMLCanvasElement[] = [];
  let canvas!: HTMLCanvasElement;
  let ctx!: CanvasRenderingContext2D;
  let y = PAD_TOP;

  const startNewPage = () => {
    canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE_W * SCALE);
    canvas.height = Math.round(PAGE_H * SCALE);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    ctx = context;
    ctx.scale(SCALE, SCALE);
    ctx.textBaseline = 'top';
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    canvases.push(canvas);
    y = PAD_TOP;
  };

  startNewPage();

  // ================= 1. HEADER =================
  if (isDefaultNmf01) {
    const headerH = 56;
    ctx.fillStyle = t.textColor;
    ctx.font = `800 24px ${baseFont}`;
    ctx.textAlign = 'left';
    ctx.fillText('Estimation', PAD_X, y);

    ctx.fillStyle = t.mutedText;
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.fillText(`Estimation No.: ${input.estNo || 'NMF 01'}`, PAD_X, y + 30);

    ctx.fillStyle = t.textColor;
    ctx.font = `800 17px ${baseFont}`;
    ctx.textAlign = 'right';
    ctx.fillText('NATIONAL STEEL DOORS & WINDOWS', PAD_X + CONTENT_W, y + 3);

    ctx.fillStyle = t.mutedText;
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.fillText(`Date: ${input.date}`, PAD_X + CONTENT_W, y + 27);

    // Bottom 2px rule
    ctx.strokeStyle = t.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD_X, y + headerH);
    ctx.lineTo(PAD_X + CONTENT_W, y + headerH);
    ctx.stroke();
    ctx.lineWidth = 1;

    y += headerH + 18;
  } else {
    const headerH = 74;
    drawRoundedRect(ctx, PAD_X, y, CONTENT_W, headerH, 10);
    ctx.fillStyle = t.headerBg;
    ctx.fill();
    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = t.headerText;
    ctx.font = `800 23px ${baseFont}`;
    ctx.textAlign = 'left';
    ctx.fillText('Estimation', PAD_X + 18, y + 14);

    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = t.headerText;
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.fillText(`Estimation No.: ${input.estNo || 'NMF 01'}`, PAD_X + 18, y + 44);
    ctx.restore();

    ctx.fillStyle = t.headerText;
    ctx.font = `800 16.5px ${baseFont}`;
    ctx.textAlign = 'right';
    ctx.fillText('NATIONAL STEEL DOORS & WINDOWS', PAD_X + CONTENT_W - 18, y + 17);

    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = t.headerText;
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.fillText(`Date: ${input.date}`, PAD_X + CONTENT_W - 18, y + 42);
    ctx.restore();

    y += headerH + 18;
  }

  // ================= 2. CLIENT DETAILS CARD =================
  const clientCardH = 82;
  drawRoundedRect(ctx, PAD_X, y, CONTENT_W, clientCardH, 8);
  ctx.fillStyle = t.tableStripeBg;
  ctx.fill();
  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  const col3W = (CONTENT_W - 28) / 3;
  const metaGrid: Array<{ label: string; value: string; col: number; row: number; mono?: boolean; bold?: boolean }> = [
    { label: 'Client Name', value: input.client || '—', col: 0, row: 0, bold: true },
    { label: 'Phone Number', value: input.phone || '—', col: 1, row: 0 },
    { label: 'Project / Site Location', value: input.location || '—', col: 2, row: 0 },
    { label: 'Sales Representative', value: input.sales || '—', col: 0, row: 1 },
    { label: 'Estimation No.', value: input.estNo || 'NMF 01', col: 1, row: 1, mono: true, bold: true },
    { label: 'Estimation Date', value: input.date || '—', col: 2, row: 1, mono: true },
  ];

  ctx.textAlign = 'left';
  for (const m of metaGrid) {
    const mx = PAD_X + 14 + m.col * col3W;
    const my = y + 11 + m.row * 34;
    ctx.fillStyle = t.mutedText;
    ctx.font = `700 10.5px ${baseFont}`;
    ctx.fillText(m.label, mx, my);

    ctx.fillStyle = t.textColor;
    ctx.font = `${m.bold ? '700' : '600'} 11.5px ${m.mono ? monoFont : baseFont}`;
    const maxValW = col3W - 10;
    const valLine = wrapText(ctx, m.value, maxValW)[0] || '—';
    ctx.fillText(valLine, mx, my + 14);
  }

  y += clientCardH + 18;

  // ================= 3. ITEMS TABLE (7 COLUMNS, REPEATED HEADERS) =================
  const colDefs = [
    { label: 'SL No.', frac: 0.065, align: 'center' as const },
    { label: 'Product Name', frac: 0.395, align: 'left' as const },
    { label: 'Width (CM)', frac: 0.10, align: 'center' as const },
    { label: 'Height (CM)', frac: 0.10, align: 'center' as const },
    { label: 'Qty', frac: 0.065, align: 'center' as const },
    { label: 'Unit Price (₹)', frac: 0.135, align: 'right' as const },
    { label: 'Total (₹)', frac: 0.14, align: 'right' as const },
  ];

  const colWidths = colDefs.map((c) => Math.round(CONTENT_W * c.frac));
  // Adjust last column for exact pixel sum
  const sumW = colWidths.reduce((a, b) => a + b, 0);
  colWidths[colWidths.length - 1] += CONTENT_W - sumW;

  const colXs: number[] = [];
  let cx = PAD_X;
  for (const w of colWidths) {
    colXs.push(cx);
    cx += w;
  }

  const drawTableHeader = () => {
    const hh = 30;
    ctx.fillStyle = t.tableHeaderBg;
    ctx.fillRect(PAD_X, y, CONTENT_W, hh);

    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 1;
    for (let i = 0; i < colDefs.length; i++) {
      ctx.strokeRect(colXs[i], y, colWidths[i], hh);
    }

    ctx.fillStyle = t.tableHeaderText;
    ctx.font = `700 11px ${baseFont}`;
    for (let i = 0; i < colDefs.length; i++) {
      const def = colDefs[i];
      ctx.textAlign = def.align;
      const tx =
        def.align === 'center'
          ? colXs[i] + colWidths[i] / 2
          : def.align === 'right'
            ? colXs[i] + colWidths[i] - 8
            : colXs[i] + 9;
      ctx.fillText(def.label, tx, y + 9);
    }
    y += hh;
  };

  drawTableHeader();

  for (let idx = 0; idx < input.items.length; idx++) {
    const item = input.items[idx];
    const nameColW = colWidths[1] - 18;

    ctx.font = `600 11.5px ${baseFont}`;
    const nameLines = wrapText(ctx, item.name || '—', nameColW);

    let accLines: string[] = [];
    if (item.accessories && item.accessories.trim()) {
      ctx.font = `500 9.5px ${baseFont}`;
      accLines = wrapText(ctx, `Accessories: ${item.accessories.trim()}`, nameColW - 12);
    }

    const nameBlockH = nameLines.length * 15;
    const accBoxH = accLines.length > 0 ? accLines.length * 13 + 8 : 0;
    const rowH = Math.max(30, 8 + nameBlockH + (accBoxH > 0 ? 5 + accBoxH : 0) + 8);

    if (y + rowH > MAX_Y - 24) {
      startNewPage();
      drawTableHeader();
    }

    const rowBg = idx % 2 === 1 ? t.tableStripeBg : t.cardBg;
    ctx.fillStyle = rowBg;
    ctx.fillRect(PAD_X, y, CONTENT_W, rowH);

    ctx.strokeStyle = t.borderColor;
    ctx.lineWidth = 1;
    for (let i = 0; i < colDefs.length; i++) {
      ctx.strokeRect(colXs[i], y, colWidths[i], rowH);
    }

    // Col 0: SL No.
    ctx.fillStyle = t.textColor;
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(item.slNo), colXs[0] + colWidths[0] / 2, y + 9);

    // Col 1: Product Name + Accessories Badge
    ctx.textAlign = 'left';
    ctx.fillStyle = t.textColor;
    ctx.font = `600 11.5px ${baseFont}`;
    let textY = y + 8;
    for (const ln of nameLines) {
      ctx.fillText(ln, colXs[1] + 9, textY);
      textY += 15;
    }

    if (accLines.length > 0) {
      const pillY = textY + 3;
      const pillX = colXs[1] + 9;
      const pillW = colWidths[1] - 18;
      drawRoundedRect(ctx, pillX, pillY, pillW, accBoxH, 4);
      ctx.fillStyle = '#fffbeb';
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#92400e';
      ctx.font = `600 9.5px ${baseFont}`;
      let ay = pillY + 4;
      for (const al of accLines) {
        ctx.fillText(al, pillX + 6, ay);
        ay += 13;
      }
    }

    // Col 2: Width
    ctx.fillStyle = t.textColor;
    ctx.font = `500 11.5px ${monoFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(item.width), colXs[2] + colWidths[2] / 2, y + 9);

    // Col 3: Height
    ctx.fillText(String(item.height), colXs[3] + colWidths[3] / 2, y + 9);

    // Col 4: Qty
    ctx.font = `700 11.5px ${monoFont}`;
    ctx.fillText(String(item.qty), colXs[4] + colWidths[4] / 2, y + 9);

    // Col 5: Unit Price
    ctx.font = `500 11.5px ${monoFont}`;
    ctx.textAlign = 'right';
    ctx.fillText(fmtINR(item.unitPrice), colXs[5] + colWidths[5] - 8, y + 9);

    // Col 6: Total
    ctx.font = `700 11.5px ${monoFont}`;
    ctx.fillText(fmtINR(item.total), colXs[6] + colWidths[6] - 8, y + 9);

    y += rowH;
  }

  // Table Footer TOTAL Row
  const totalRowH = 30;
  if (y + totalRowH > MAX_Y - 20) {
    startNewPage();
    drawTableHeader();
  }

  ctx.fillStyle = t.tableStripeBg;
  ctx.fillRect(PAD_X, y, CONTENT_W, totalRowH);
  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1;

  const span4W = colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3];
  ctx.strokeRect(colXs[0], y, span4W, totalRowH);
  ctx.strokeRect(colXs[4], y, colWidths[4], totalRowH);
  ctx.strokeRect(colXs[5], y, colWidths[5], totalRowH);
  ctx.strokeRect(colXs[6], y, colWidths[6], totalRowH);

  ctx.fillStyle = t.textColor;
  ctx.font = `700 11.5px ${baseFont}`;
  ctx.textAlign = 'right';
  ctx.fillText('TOTAL', colXs[0] + span4W - 10, y + 9);

  ctx.font = `700 11.5px ${monoFont}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(input.totalQty), colXs[4] + colWidths[4] / 2, y + 9);

  ctx.textAlign = 'right';
  ctx.fillText(`₹${fmtINR(input.subtotal)}`, colXs[6] + colWidths[6] - 8, y + 9);

  y += totalRowH + 18;

  // ================= 4. TERMS & CONDITIONS (LEFT 8/12) + AMOUNT SUMMARY (RIGHT 4/12) =================
  const GAP = 14;
  const LEFT_W = Math.round(((CONTENT_W - GAP) * 8) / 12);
  const RIGHT_W = CONTENT_W - GAP - LEFT_W;
  const RIGHT_X = PAD_X + LEFT_W + GAP;

  // Pre-measure Terms & Conditions content (horizontal single-line flow per term to minimize page count)
  const termInnerW = LEFT_W - 24;
  ctx.font = `500 10px ${baseFont}`;
  const wrappedTerms: Array<{ num: string; lines: string[] }> = input.termsItems
    .filter((s) => s.trim().length > 0)
    .map((term, i) => {
      const trimmed = term.trim();
      const nlIdx = trimmed.indexOf('\n');
      const flat =
        nlIdx > 0
          ? `${trimmed.slice(0, nlIdx).trim().replace(/[:\-]+$/, '')}: ${trimmed
              .slice(nlIdx + 1)
              .replace(/\s*\n+\s*/g, ' ')
              .trim()}`
          : trimmed;
      return {
        num: `${i + 1}.`,
        lines: wrapText(ctx, flat, termInnerW - 18),
      };
    });

  const descLines: Array<{ text: string; splitLabel: boolean }> =
    input.description && input.description.trim()
      ? input.description
          .trim()
          .split('\n')
          .flatMap((rawLine) => {
            const isCuttingLine = rawLine.trim().toLowerCase().startsWith('cutting type:');
            const wrapped = wrapText(ctx, rawLine, termInnerW);
            return (wrapped.length > 0 ? wrapped : ['']).map((text, wIdx) => ({
              text,
              splitLabel: isCuttingLine && wIdx === 0 && text.includes(':'),
            }));
          })
      : [];

  let imgDrawW = 0;
  let imgDrawH = 0;
  if (attachedImg && attachedImg.naturalWidth > 0 && attachedImg.naturalHeight > 0) {
    const maxH = 120;
    const maxW = termInnerW;
    const ratio = Math.min(maxW / attachedImg.naturalWidth, maxH / attachedImg.naturalHeight, 1);
    imgDrawW = Math.round(attachedImg.naturalWidth * ratio);
    imgDrawH = Math.round(attachedImg.naturalHeight * ratio);
  }

  let termsHeight = 14 + 18; // top padding + title
  for (const wt of wrappedTerms) {
    termsHeight += wt.lines.length * 14 + 4;
  }
  if (descLines.length > 0) {
    termsHeight += 12 + 15 + descLines.length * 14;
  }
  if (imgDrawH > 0) {
    termsHeight += 10 + imgDrawH;
  }
  termsHeight += 12; // bottom padding

  // Pre-measure Amount Summary card
  let summaryRows = 1; // Subtotal
  if (input.discountPercent > 0) summaryRows += 1;
  if (input.fixedDiscountAmount > 0) summaryRows += 1;
  if (input.roundOffDiff && Math.abs(input.roundOffDiff) >= 0.005) summaryRows += 1;

  const summaryHeight = 14 + 24 + summaryRows * 22 + 12 + 64 + 14;
  const blockH = Math.max(termsHeight, summaryHeight);
  const sigBlockH = 72;

  // Move the bottom cards to a fresh page if they won't fit cleanly on the current page
  if (y + blockH > MAX_Y && blockH <= PAGE_H - PAD_TOP - PAD_BOTTOM) {
    startNewPage();
  }

  // Draw Left Card: Terms & Conditions (supports overflow to next page if extraordinarily long)
  const pageCountAtBlockStart = canvases.length;
  const blockStartY = y;
  const leftCardH = Math.min(Math.max(termsHeight, summaryHeight), MAX_Y - blockStartY);
  drawRoundedRect(ctx, PAD_X, blockStartY, LEFT_W, leftCardH, 8);
  ctx.fillStyle = t.cardBg;
  ctx.fill();
  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  let ty = blockStartY + 12;
  ctx.fillStyle = t.primary;
  ctx.font = `700 12px ${baseFont}`;
  ctx.textAlign = 'left';
  ctx.fillText(input.termsTitle || 'Terms & Conditions', PAD_X + 12, ty);
  ty += 20;

  // Draw Right Card: Amount Summary (aligned with top of Terms card)
  const rightCardH = summaryHeight;
  drawRoundedRect(ctx, RIGHT_X, blockStartY, RIGHT_W, rightCardH, 8);
  ctx.fillStyle = t.cardBg;
  ctx.fill();
  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  let sy = blockStartY + 12;
  ctx.fillStyle = t.primary;
  ctx.font = `700 13px ${baseFont}`;
  ctx.textAlign = 'right';
  ctx.fillText('Amount Summary', RIGHT_X + RIGHT_W - 12, sy);
  sy += 20;

  ctx.strokeStyle = t.borderColor;
  ctx.beginPath();
  ctx.moveTo(RIGHT_X + 12, sy);
  ctx.lineTo(RIGHT_X + RIGHT_W - 12, sy);
  ctx.stroke();
  sy += 10;

  // Subtotal
  ctx.fillStyle = t.textColor;
  ctx.font = `500 11.5px ${baseFont}`;
  ctx.textAlign = 'left';
  ctx.fillText('Subtotal:', RIGHT_X + 12, sy);
  ctx.font = `700 11.5px ${monoFont}`;
  ctx.textAlign = 'right';
  ctx.fillText(`₹${fmtINR(input.subtotal)}`, RIGHT_X + RIGHT_W - 12, sy);
  sy += 22;

  if (input.discountPercent > 0) {
    ctx.fillStyle = '#e11d48';
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Discount (${input.discountPercent}%):`, RIGHT_X + 12, sy);
    ctx.font = `600 11.5px ${monoFont}`;
    ctx.textAlign = 'right';
    ctx.fillText(`-₹${fmtINR(input.percentDiscountAmount)}`, RIGHT_X + RIGHT_W - 12, sy);
    sy += 22;
  }

  if (input.fixedDiscountAmount > 0) {
    ctx.fillStyle = '#e11d48';
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.textAlign = 'left';
    ctx.fillText('Discount (Fixed):', RIGHT_X + 12, sy);
    ctx.font = `600 11.5px ${monoFont}`;
    ctx.textAlign = 'right';
    ctx.fillText(`-₹${fmtINR(input.fixedDiscountAmount)}`, RIGHT_X + RIGHT_W - 12, sy);
    sy += 22;
  }

  if (input.roundOffDiff && Math.abs(input.roundOffDiff) >= 0.005) {
    ctx.fillStyle = t.mutedText;
    ctx.font = `500 11.5px ${baseFont}`;
    ctx.textAlign = 'left';
    ctx.fillText('Round Off:', RIGHT_X + 12, sy);
    ctx.font = `600 11.5px ${monoFont}`;
    ctx.textAlign = 'right';
    const sign = input.roundOffDiff > 0 ? '+' : '';
    ctx.fillText(`${sign}₹${fmtINR(input.roundOffDiff)}`, RIGHT_X + RIGHT_W - 12, sy);
    sy += 22;
  }

  // Grand Total Box
  sy += 4;
  const gtBoxH = 58;
  drawRoundedRect(ctx, RIGHT_X + 12, sy, RIGHT_W - 24, gtBoxH, 6);
  ctx.fillStyle = t.grandTotalBg;
  ctx.fill();
  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = t.grandTotalLabel;
  ctx.font = `700 10px ${baseFont}`;
  ctx.textAlign = 'right';
  ctx.fillText('GRAND TOTAL', RIGHT_X + RIGHT_W - 22, sy + 10);

  ctx.fillStyle = t.grandTotalText;
  ctx.font = `900 20px ${monoFont}`;
  ctx.fillText(`₹ ${fmtINR(input.grandTotal)}`, RIGHT_X + RIGHT_W - 22, sy + 26);

  // Now render Terms & Conditions lines (handling multi-page continuation if needed)
  ctx.textAlign = 'left';
  for (const wt of wrappedTerms) {
    const needed = wt.lines.length * 14 + 4;
    if (ty + needed > MAX_Y - 12) {
      startNewPage();
      ty = PAD_TOP + 12;
      ctx.fillStyle = t.primary;
      ctx.font = `700 12px ${baseFont}`;
      ctx.fillText(`${input.termsTitle || 'Terms & Conditions'} (cont.)`, PAD_X, ty);
      ty += 20;
    }
    ctx.fillStyle = t.textColor;
    ctx.font = `600 10.5px ${baseFont}`;
    ctx.fillText(wt.num, PAD_X + 12, ty);

    ctx.font = `500 10.5px ${baseFont}`;
    for (const ln of wt.lines) {
      ctx.fillText(ln, PAD_X + 30, ty);
      ty += 14;
    }
    ty += 4;
  }

  if (descLines.length > 0) {
    if (ty + 24 + descLines.length * 14 > MAX_Y - 12) {
      startNewPage();
      ty = PAD_TOP + 12;
    }
    ty += 4;
    ctx.strokeStyle = t.borderColor;
    ctx.beginPath();
    ctx.moveTo(PAD_X + 12, ty);
    ctx.lineTo(PAD_X + LEFT_W - 12, ty);
    ctx.stroke();
    ty += 8;

    ctx.fillStyle = '#000000';
    ctx.font = `700 10.5px ${baseFont}`;
    ctx.fillText('Additional Notes:', PAD_X + 12, ty);
    ty += 15;

    for (const dl of descLines) {
      if (dl.splitLabel) {
        const colonIdx = dl.text.indexOf(':');
        const labelPart = dl.text.slice(0, colonIdx + 1);
        const valuePart = dl.text.slice(colonIdx + 1);
        ctx.fillStyle = '#000000';
        ctx.font = `700 10.5px ${baseFont}`;
        ctx.fillText(labelPart, PAD_X + 12, ty);
        const labelW = ctx.measureText(labelPart).width;
        ctx.fillStyle = '#dc2626';
        ctx.font = `600 10.5px ${baseFont}`;
        ctx.fillText(valuePart, PAD_X + 12 + labelW, ty);
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.font = `600 10.5px ${baseFont}`;
        ctx.fillText(dl.text, PAD_X + 12, ty);
      }
      ty += 14;
    }
  }

  if (attachedImg && imgDrawW > 0 && imgDrawH > 0) {
    if (ty + 10 + imgDrawH > MAX_Y - 12) {
      startNewPage();
      ty = PAD_TOP + 12;
    }
    ty += 8;
    ctx.drawImage(attachedImg, PAD_X + 12, ty, imgDrawW, imgDrawH);
    ctx.strokeStyle = t.borderColor;
    ctx.strokeRect(PAD_X + 12, ty, imgDrawW, imgDrawH);
    ty += imgDrawH + 6;
  }

  y = canvases.length === pageCountAtBlockStart
    ? Math.max(blockStartY + leftCardH, blockStartY + rightCardH) + 20
    : Math.max(ty + 16, PAD_TOP + 20);

  // ================= 5. SIGNATURE FOOTER =================
  if (y + sigBlockH > MAX_Y) {
    startNewPage();
  }

  ctx.strokeStyle = t.borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD_X, y);
  ctx.lineTo(PAD_X + CONTENT_W, y);
  ctx.stroke();

  const sigLineY = y + 42;
  const sigColW = (CONTENT_W - 40) / 2;

  // Left signature
  ctx.strokeStyle = t.borderColor;
  ctx.beginPath();
  ctx.moveTo(PAD_X, sigLineY);
  ctx.lineTo(PAD_X + sigColW, sigLineY);
  ctx.stroke();

  ctx.fillStyle = t.mutedText;
  ctx.font = `600 11px ${baseFont}`;
  ctx.textAlign = 'left';
  ctx.fillText('Customer Acceptance Signature', PAD_X, sigLineY + 6);

  // Right signature
  const rightSigX = PAD_X + sigColW + 40;
  ctx.beginPath();
  ctx.moveTo(rightSigX, sigLineY);
  ctx.lineTo(PAD_X + CONTENT_W, sigLineY);
  ctx.stroke();

  ctx.fillStyle = t.primary;
  ctx.font = `700 11px ${baseFont}`;
  ctx.textAlign = 'right';
  ctx.fillText('For NATIONAL STEEL DOORS & WINDOWS', PAD_X + CONTENT_W, sigLineY + 6);

  ctx.fillStyle = t.mutedText;
  ctx.font = `500 10px ${baseFont}`;
  ctx.fillText('Authorized Signatory', PAD_X + CONTENT_W, sigLineY + 21);

  // ================= 6. ENCODE ALL PAGES TO PDF =================
  const pageImages = canvases.map((c) => ({
    jpeg: dataUrlToBytes(c.toDataURL('image/jpeg', 0.98)),
    pixelWidth: c.width,
    pixelHeight: c.height,
  }));

  return jpegPagesToPdfBytes(pageImages, PDF_W_PT, PDF_H_PT);
};

/**
 * Generates a 100% vector PDF identical to browser Print by sending the exact
 * rendered print sheet HTML + active page styles to the local Chromium PDF endpoint.
 * Returns null if the local endpoint is unavailable (caller falls back to canvas PDF).
 */
export const exportExactPrintDomToVectorPdf = async (options: {
  elementId: string;
  fileName: string;
  orientation: PdfOrientation;
  backgroundColor: string;
}): Promise<Uint8Array | null> => {
  try {
    const sheetEl = document.getElementById(options.elementId);
    if (!sheetEl) return null;

    // Collect all inline <style> tags (includes Tailwind v4 + index.css in Vite dev)
    const styleTags = Array.from(document.querySelectorAll('style'))
      .map((el) => el.outerHTML)
      .join('\n');

    // Also include any external <link rel="stylesheet"> with absolute hrefs
    const linkTags = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map((el) => {
        const href = (el as HTMLLinkElement).href;
        return href ? `<link rel="stylesheet" href="${href}" />` : '';
      })
      .join('\n');

    // Use #fefefe when pure white is requested so Chromium emits an explicit opaque vector
    // fill path across 100% of every page and Android dark-mode PDF viewers keep it crisp white.
    const rawBg = (options.backgroundColor || '#ffffff').trim().toLowerCase();
    const effectiveBg =
      rawBg === '#fff' || rawBg === '#ffffff' || rawBg === 'white'
        ? '#fefefe'
        : options.backgroundColor;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="color-scheme" content="light only" />
  <title>${options.fileName.replace(/</g, '&lt;')}</title>
  ${linkTags}
  ${styleTags}
  <style>
    @page {
      size: A4 ${options.orientation};
      margin: 0;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      min-height: 100vh !important;
      color-scheme: light only !important;
      background-color: ${effectiveBg} !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .pdf-opaque-page-bg {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      background-color: ${effectiveBg} !important;
      z-index: -1;
      pointer-events: none;
    }
    #${options.elementId} {
      display: block !important;
      position: relative !important;
      z-index: 1 !important;
      padding: 10mm !important;
      margin: 0 !important;
      box-sizing: border-box !important;
      background-color: ${effectiveBg} !important;
    }
    thead { display: table-header-group !important; }
    tr { break-inside: avoid !important; page-break-inside: avoid !important; }
  </style>
</head>
<body>
  <div class="pdf-opaque-page-bg"></div>
  <div id="${options.elementId}" class="print-only-container">${sheetEl.innerHTML}</div>
</body>
</html>`;

    const resp = await fetch('/api/export-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html, fileName: options.fileName }),
    });

    if (!resp.ok) return null;
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/pdf')) return null;

    const buf = await resp.arrayBuffer();
    if (buf.byteLength < 100) return null;
    return new Uint8Array(buf);
  } catch {
    return null;
  }
};

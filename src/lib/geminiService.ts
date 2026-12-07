
import { GoogleGenAI } from '@google/genai';
import { calculateItemPrice } from './calculator';
import type {
  CalculationBreakdown,
  ProductCategory,
  QuotationLineItem,
  ShutterType,
} from '../types/quotation';
import type { FixedPriceMasterState } from '../types/priceMaster';

const GEMINI_STORAGE_KEY = 'nsdw_gemini_api_key_v1';

export type GeminiModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-4-argon'
  | 'gemini-4-neon'
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.1-flash-lite';

const FALLBACK_MODEL_ORDER: GeminiModelId[] = [
  'gemini-4-argon',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
];

export interface MathSolutionStep {
  stepNumber: number;
  title: string;
  formula?: string;
  calculation: string;
  explanation: string;
}

export interface VerifiedCalculatorQuote {
  category: ProductCategory;
  code: string;
  panelCount: number;
  width: number;
  height: number;
  quantity: number;
  primaryShutterType: ShutterType;
  doorSection?: string;
  withSill?: boolean;
  ss304Enabled: boolean;
  ss304Rate: number;
  fertechPoliEnabled: boolean;
  fertechPoliRate: number;
  pattaKambiEnabled: boolean;
  pattaKambiXValue: number;
  primaryBreakdown: CalculationBreakdown;
  alternateBreakdown?: CalculationBreakdown; // W02 when primary is W02W (or vice versa)
  gstPercent?: number;
  discountPercent?: number;
  finalWithGstAndDiscount?: number;
  lineItemDraft: Omit<QuotationLineItem, 'id'>;
}

export interface GeminiMathResponse {
  summary: string;
  steps: MathSolutionStep[];
  finalAnswer: string;
  rawText: string;
  model: GeminiModelId;
  fallbackUsed?: boolean;
  requestedModel?: GeminiModelId;
  verifiedQuote?: VerifiedCalculatorQuote;
}

export type GeminiKeySource = 'env' | 'local' | 'none';

/**
 * Reads the Google Gemini API key from `.env` (`VITE_GEMINI_API_KEY`) first,
 * with a browser LocalStorage fallback so users can also paste their key directly in the UI.
 */
export function getEnvGeminiApiKey(): string {
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  if (!key || key === 'your_gemini_api_key_here') {
    return '';
  }
  return key.trim();
}

export function getSavedLocalGeminiApiKey(): string {
  try {
    return (localStorage.getItem(GEMINI_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveLocalGeminiApiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      localStorage.setItem(GEMINI_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(GEMINI_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearLocalGeminiApiKey(): void {
  try {
    localStorage.removeItem(GEMINI_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getGeminiApiKey(): string {
  return getEnvGeminiApiKey() || getSavedLocalGeminiApiKey();
}

export function getGeminiKeySource(): GeminiKeySource {
  if (getEnvGeminiApiKey()) return 'env';
  if (getSavedLocalGeminiApiKey()) return 'local';
  return 'none';
}

export function isGeminiApiConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

/**
 * Infers panel count from window width (cm) when user does not specify W1/W2/W3/W4 explicitly.
 * Standard catalog widths: W1=60, W2=100, W3=150, W4=200, W5=250, W6=300
 */
function inferPanelCountFromWidth(width: number): number {
  if (width <= 75) return 1;
  if (width <= 125) return 2;
  if (width <= 175) return 3;
  if (width <= 225) return 4;
  if (width <= 275) return 5;
  return Math.max(1, Math.round(width / 50));
}

function parseDoorSection(text: string): string | undefined {
  const normalized = text.replace(/½/g, '.5').replace(/["'″]/g, '').toLowerCase();
  const sectionMap: Array<{ pattern: RegExp; value: string }> = [
    { pattern: /\b10\s*[x×*]\s*4\b/, value: '10"x4"' },
    { pattern: /\b9\s*[x×*]\s*4\b/, value: '9"x4"' },
    { pattern: /\b8\s*[x×*]\s*4\b/, value: '8"x4"' },
    { pattern: /\b7\s*[x×*]\s*4\b/, value: '7"x4"' },
    { pattern: /\b7\s*[x×*]\s*3\b/, value: '7"x3"' },
    { pattern: /\b6\s*[x×*]\s*4\b/, value: '6"x4"' },
    { pattern: /\b6\s*[x×*]\s*3\b/, value: '6"x3"' },
    { pattern: /\b5\s*[x×*]\s*3\b/, value: '5"x3"' },
    { pattern: /\b4\s*[x×*]\s*3\b/, value: '4"x3"' },
    { pattern: /\b4\s*[x×*]\s*2\.?5\b/, value: '4"x2½"' },
  ];
  for (const item of sectionMap) {
    if (item.pattern.test(normalized)) return item.value;
  }
  return undefined;
}

/**
 * Detects if the user's prompt is asking for a steel window/door/ventilator price or size calculation
 * and computes the EXACT authoritative breakdown using the live Rule 11 calculator engine (`calculateItemPrice`).
 */
export function computeCalculatorGrounding(
  question: string,
  priceMaster?: FixedPriceMasterState
): VerifiedCalculatorQuote | null {
  const lower = question.toLowerCase();

  // Avoid hijacking pure general algebra/cutting/multi-item word problems that aren't asking for catalog price
  // unless they mention dimensions + (price/rate/cost/quote/model code or are short like "200x155")
  const dimRegex = /(\d+(?:\.\d+)?)\s*(?:cm)?\s*(?:[x×*]|by)\s*(\d+(?:\.\d+)?)\s*(?:cm)?/gi;
  const allDims = [...question.matchAll(dimRegex)]
    .map((m) => ({ w: parseFloat(m[1]), h: parseFloat(m[2]), raw: m[0] }))
    // Filter out inch door sections like 4x3, 6x4, 10x4 (both numbers <= 12)
    .filter((d) => !(d.w <= 12 && d.h <= 12) && d.w >= 20 && d.h >= 20 && d.w <= 600 && d.h <= 500);

  if (allDims.length === 0) {
    return null;
  }

  // If the question asks a pure cutting/leftover/glass-area-only problem without asking for catalog price, don't force catalog quote
  const asksCuttingOrAreaOnly =
    /\b(cut|pieces|left over|remaining|original price|cost ₹[\d,]+ after)\b/i.test(lower) &&
    !/\b(w02|w02w|w[1-6]|kw[1-4]|fw[1-4]|v1|v2|vf|d1|ds|md|shutter)\b/i.test(lower);
  if (asksCuttingOrAreaOnly) {
    return null;
  }

  // If multiple different sizes appear in a word problem (e.g. "4 windows of 120x135 and 2 ventilators of 60x45"),
  // let Gemini handle the multi-item word problem unless it's a single product query.
  if (allDims.length > 1) {
    return null;
  }

  // Only ground when user asks for price/cost/quote/rate, specifies a model code, or inputs a concise dimension query like "200x155"
  const isCatalogIntent =
    /\b(price|rate|cost|quote|quotation|amount|total|estimate|w02w|w02|w[1-6]|kw[1-4]|fw[1-4]|v1|v2|vf|d1|ds|md|window|door|ventilator|shutter|patta\s*kambi|ss304|fertech)\b/i.test(
      lower
    ) || question.trim().length <= 28;

  if (!isCatalogIntent) {
    return null;
  }

  const { w: width, h: height } = allDims[0];

  // Category & explicit code detection
  let category: ProductCategory = 'window';
  let explicitCode: string | undefined;
  let panelCount = inferPanelCountFromWidth(width);

  const kwMatch = question.match(/\bKW([1-4])\b/i);
  const fwMatch = question.match(/\bFW([1-4])\b/i);
  const wMatch = question.match(/\bW([1-6])\b/i);
  const ventMatch = question.match(/\b(V1|V2|VF)\b/i);
  const doorMatch = question.match(/\b(D1|DS|MD)\b/i);

  if (doorMatch || /\bdoor\b/i.test(lower)) {
    category = 'door_frame';
    explicitCode = doorMatch ? doorMatch[1].toUpperCase() : 'D1';
    panelCount = 1;
  } else if (ventMatch || /\bventilator\b/i.test(lower)) {
    category = 'ventilator';
    explicitCode = ventMatch ? ventMatch[1].toUpperCase() : 'V1';
    panelCount = explicitCode === 'V2' ? 2 : 1;
  } else if (kwMatch || /\bkitchen\b/i.test(lower)) {
    category = 'kitchen_window';
    panelCount = kwMatch ? parseInt(kwMatch[1], 10) : inferPanelCountFromWidth(width);
    explicitCode = `W${panelCount}`;
  } else if (fwMatch || /\bfrench\b/i.test(lower)) {
    category = 'french_window';
    panelCount = fwMatch ? parseInt(fwMatch[1], 10) : inferPanelCountFromWidth(width);
    explicitCode = `W${panelCount}`;
  } else if (wMatch) {
    category = 'window';
    panelCount = parseInt(wMatch[1], 10);
    explicitCode = `W${panelCount}`;
  } else {
    category = 'window';
    panelCount = inferPanelCountFromWidth(width);
    explicitCode = `W${panelCount}`;
  }

  // Shutter specification (Rule 1 default: W02W with_shutter unless explicitly W02 / without shutter)
  const asksWithoutShutter = /\b(without\s*shutter|no\s*shutter|without\s*panel|w02(?!w))\b/i.test(lower);
  const primaryShutterType: ShutterType = asksWithoutShutter ? 'without_shutter' : 'with_shutter';

  // Door section & sill
  const parsedSection = parseDoorSection(question);
  const doorSection =
    category === 'door_frame'
      ? parsedSection || (explicitCode === 'MD' ? '6"x4"' : '4"x2½"')
      : undefined;
  const withSill =
    category === 'door_frame'
      ? explicitCode === 'DS' || /\bwith\s*sill\b/i.test(lower)
      : undefined;

  // Quantity detection (e.g. "3 windows", "qty 2", "2 nos", "4 pcs")
  let quantity = 1;
  const qtyMatch =
    question.match(/\b(?:qty|quantity)\s*[:=]?\s*(\d+)\b/i) ||
    question.match(/\b(\d+)\s*(?:windows?|doors?|ventilators?|units?|nos?\.?|pcs?)\b/i);
  if (qtyMatch) {
    const parsedQty = parseInt(qtyMatch[1], 10);
    if (parsedQty > 0 && parsedQty <= 500) quantity = parsedQty;
  }

  // Optional add-ons
  const ss304Enabled = /\b(ss\s*304|ss304|mesh)\b/i.test(lower);
  const ss304Rate = priceMaster?.ss304Rate ?? 150;

  const fertechPoliEnabled = /\b(fertech|poli)\b/i.test(lower);
  const fertechPoliRate = priceMaster?.shutterRate || priceMaster?.fertechPoliRate || 200;

  const pattaKambiEnabled = /\b(patta\s*kambi|pattakambi)\b/i.test(lower);
  const customPattaRateMatch = question.match(/(?:₹|rs\.?\s*)(\d+(?:\.\d+)?)\s*(?:\/|per)\s*(?:sq\.?\s*ft|sqft)/i);
  const pattaKambiXValue = customPattaRateMatch
    ? parseFloat(customPattaRateMatch[1])
    : priceMaster?.pattaKambiRate ?? 50;

  const emptyAccessories = {
    boxPartition: 0,
    splitPartition: 0,
    louverDesign: 0,
    checkDesign: 0,
    simpleDesign: 0,
  };

  // Run exact Rule 11 calculator engine for primary specification
  const primaryBreakdown = calculateItemPrice({
    category,
    code: explicitCode,
    panelCount,
    width,
    height,
    shutterType: primaryShutterType,
    doorSection,
    withSill,
    ss304Enabled,
    ss304Rate,
    fertechPoliEnabled,
    fertechPoliRate,
    pattaKambiEnabled,
    pattaKambiXValue,
    accessories: emptyAccessories,
    quantity,
    priceMaster,
  });

  // Also compute alternate shutter type (W02 vs W02W) for windows/ventilators so user sees both!
  let alternateBreakdown: CalculationBreakdown | undefined;
  if (category !== 'door_frame') {
    const altShutter: ShutterType =
      primaryShutterType === 'with_shutter' ? 'without_shutter' : 'with_shutter';
    alternateBreakdown = calculateItemPrice({
      category,
      code: explicitCode,
      panelCount,
      width,
      height,
      shutterType: altShutter,
      ss304Enabled,
      ss304Rate,
      fertechPoliEnabled,
      fertechPoliRate,
      pattaKambiEnabled,
      pattaKambiXValue,
      accessories: emptyAccessories,
      quantity,
      priceMaster,
    });
  }

  // Optional GST & Discount if mentioned in the user's question
  const gstMatch = question.match(/(\d+(?:\.\d+)?)\s*%\s*gst\b|\bgst\s*(?:of\s*)?(\d+(?:\.\d+)?)\s*%/i);
  const discountMatch = question.match(/(\d+(?:\.\d+)?)\s*%\s*discount\b|\bdiscount\s*(?:of\s*)?(\d+(?:\.\d+)?)\s*%/i);
  const gstPercent = gstMatch ? parseFloat(gstMatch[1] || gstMatch[2]) : undefined;
  const discountPercent = discountMatch ? parseFloat(discountMatch[1] || discountMatch[2]) : undefined;

  let finalWithGstAndDiscount: number | undefined;
  if (gstPercent !== undefined || discountPercent !== undefined) {
    let running = primaryBreakdown.totalPrice;
    if (discountPercent) {
      running = running * (1 - discountPercent / 100);
    }
    if (gstPercent) {
      running = running * (1 + gstPercent / 100);
    }
    finalWithGstAndDiscount = Math.round(running * 100) / 100;
  }

  const labelPrefix =
    category === 'door_frame'
      ? 'Door Frame'
      : category === 'ventilator'
        ? 'Ventilator'
        : category === 'kitchen_window'
          ? 'Kitchen Window'
          : category === 'french_window'
            ? 'French Window'
            : 'Window';

  const lineItemDraft: Omit<QuotationLineItem, 'id'> = {
    category,
    code: primaryBreakdown.matchedCatalogCode,
    title: `${labelPrefix} ${primaryBreakdown.matchedCatalogCode} (${width}x${height} cm)`,
    panelCount,
    width,
    height,
    shutterType: primaryShutterType,
    doorSection,
    withSill,
    ss304Enabled,
    ss304Rate,
    fertechPoliEnabled,
    fertechPoliRate,
    pattaKambiEnabled,
    pattaKambiXValue,
    accessories: emptyAccessories,
    quantity,
    breakdown: primaryBreakdown,
    unitPrice: primaryBreakdown.finalUnitPrice,
    totalPrice: primaryBreakdown.totalPrice,
  };

  return {
    category,
    code: primaryBreakdown.matchedCatalogCode,
    panelCount,
    width,
    height,
    quantity,
    primaryShutterType,
    doorSection,
    withSill,
    ss304Enabled,
    ss304Rate,
    fertechPoliEnabled,
    fertechPoliRate,
    pattaKambiEnabled,
    pattaKambiXValue,
    primaryBreakdown,
    alternateBreakdown,
    gstPercent,
    discountPercent,
    finalWithGstAndDiscount,
    lineItemDraft,
  };
}

function formatGroundingContextForPrompt(quote: VerifiedCalculatorQuote): string {
  const b = quote.primaryBreakdown;
  const alt = quote.alternateBreakdown;
  const primaryLabel =
    quote.category === 'door_frame'
      ? `Door Frame (${quote.doorSection}${quote.withSill ? ', With Sill' : ', Without Sill'})`
      : quote.primaryShutterType === 'with_shutter'
        ? 'W02W (With Shutter)'
        : 'W02 (Without Shutter)';

  const lines = [
    '=== AUTHORITATIVE NATIONAL STEEL DOORS & WINDOWS CALCULATOR ENGINE DATA ===',
    'CRITICAL RULE: Use these EXACT numbers from the live Rule 11 pricing engine. NEVER invent, approximate, or contradict these prices.',
    `Product: ${quote.category.replace('_', ' ').toUpperCase()} | Matched Code: ${b.matchedCatalogCode} (${quote.panelCount} Panel)`,
    `Specification: ${primaryLabel}`,
    `Requested Size: ${quote.width} cm (W) × ${quote.height} cm (H) | Quantity: ${quote.quantity}`,
    `Patta Kambi Area: (${quote.width} × ${quote.height}) / 929.0304 = ${b.pattaKambiSqft.toFixed(2)} SQ.FT`,
    `Step 1 — Catalog Base Anchor: ${b.matchedCatalogCode} (${b.matchedBaseSize.width} × ${b.matchedBaseSize.height} cm) = ₹${b.basePrice.toLocaleString('en-IN')}`,
    b.panelFormulaNote ? `Panel Note: ${b.panelFormulaNote}` : null,
    `Step 2 — Height Adjustment: ΔHeight = ${b.heightDiff > 0 ? `+${b.heightDiff}` : b.heightDiff} cm @ ₹${b.heightAdjStepRate}/10cm = ${b.heightAdjTotal >= 0 ? '+' : '-'}₹${Math.abs(b.heightAdjTotal).toLocaleString('en-IN')}`,
    `Step 3 — Width Adjustment: ΔWidth = ${b.widthDiff > 0 ? `+${b.widthDiff}` : b.widthDiff} cm @ ₹${b.widthAdjStepRate}/10cm = ${b.widthAdjTotal >= 0 ? '+' : '-'}₹${Math.abs(b.widthAdjTotal).toLocaleString('en-IN')}`,
    b.doorFrameAdjTotal !== 0
      ? `Door Frame Dimension Adjustment: ${b.doorFrameAdjTotal >= 0 ? '+' : '-'}₹${Math.abs(b.doorFrameAdjTotal).toLocaleString('en-IN')}`
      : null,
    quote.ss304Enabled
      ? `SS304 Mesh Grill: ${b.ss304Rungs} rungs @ ₹${b.ss304RateY} = +₹${b.ss304Total.toLocaleString('en-IN')}`
      : null,
    quote.fertechPoliEnabled
      ? `Fertech Poli Profile: ${b.fertechPoliRunningLength} cm @ ₹${b.fertechPoliRate}/600cm = +₹${(b.fertechPoliTotal || 0).toLocaleString('en-IN')}`
      : null,
    quote.pattaKambiEnabled && b.pattaKambiCost
      ? `Patta Kambi Cost: ${b.pattaKambiCost.sqft} SQ.FT × ₹${b.pattaKambiCost.xValue}/sq.ft = +₹${b.pattaKambiCost.amount}`
      : null,
    `Raw Unrounded Unit Price: ₹${Math.round(b.rawUnitPrice).toLocaleString('en-IN')}`,
    `Rule 11 Rounding: Last digit ${b.rule11OriginalLastDigit} → ${b.rule11RoundedLastDigit} (Adj: ${b.rule11Adjustment >= 0 ? '+' : ''}₹${b.rule11Adjustment})`,
    `EXACT FINAL UNIT PRICE (${primaryLabel}): ₹${b.finalUnitPrice.toLocaleString('en-IN')}`,
    quote.quantity > 1
      ? `EXACT TOTAL PRICE (${quote.quantity} Units): ₹${b.totalPrice.toLocaleString('en-IN')}`
      : null,
    quote.discountPercent !== undefined ? `Requested Discount: ${quote.discountPercent}%` : null,
    quote.gstPercent !== undefined ? `Requested GST: ${quote.gstPercent}%` : null,
    quote.finalWithGstAndDiscount !== undefined
      ? `EXACT FINAL AMOUNT AFTER DISCOUNT/GST: ₹${quote.finalWithGstAndDiscount.toLocaleString('en-IN')}`
      : null,
    alt
      ? `Alternate Specification — ${quote.primaryShutterType === 'with_shutter' ? 'W02 (Without Shutter)' : 'W02W (With Shutter)'}: Unit Price = ₹${alt.finalUnitPrice.toLocaleString('en-IN')}${quote.quantity > 1 ? ` | Total (${quote.quantity} Units) = ₹${alt.totalPrice.toLocaleString('en-IN')}` : ''}`
      : null,
    '=== END AUTHORITATIVE DATA ===',
  ].filter(Boolean);

  return lines.join('\n');
}

const MATH_SYSTEM_INSTRUCTION = `You are a precise, helpful math and steel window/door pricing assistant integrated into the National Steel Doors & Windows Calculator.
Rules:
1. When AUTHORITATIVE NATIONAL STEEL DOORS & WINDOWS CALCULATOR ENGINE DATA is provided in the prompt, you MUST present those EXACT catalog prices, base anchor, height/width step adjustments, Rule 11 rounding, Patta Kambi Sq.Ft, and final ₹ price verbatim. NEVER ignore the price or answer with only sq.ft when the user asks for a price.
2. When no catalog engine data is provided (general math word problem), solve the problem step by step with 100% verified arithmetic and clear units (cm, m, sq.ft, kg, ₹, %).
3. Keep the finalAnswer crisp and clear — for catalog price queries, lead with the exact ₹ final price (and include W02/W02W label).
4. Always return a valid JSON object matching the requested schema.`;

const MATH_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'One-sentence summary of what the problem asks to find.',
    },
    steps: {
      type: 'array',
      description: 'Ordered step-by-step working of the solution.',
      items: {
        type: 'object',
        properties: {
          stepNumber: { type: 'integer' },
          title: { type: 'string', description: 'Short heading for this step.' },
          formula: { type: 'string', description: 'Formula or equation used, if any.' },
          calculation: { type: 'string', description: 'Exact numeric calculation.' },
          explanation: { type: 'string', description: 'Clear plain-English explanation.' },
        },
        required: ['stepNumber', 'title', 'calculation', 'explanation'],
      },
    },
    finalAnswer: {
      type: 'string',
      description: 'The exact final answer clearly stated with ₹ price / units.',
    },
  },
  required: ['summary', 'steps', 'finalAnswer'],
};

function isRetryableOrFailoverError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  if (status === 503 || status === 429 || status === 500 || status === 504 || status === 404) {
    return true;
  }
  return /503|429|500|504|high demand|overloaded|unavailable|rate limit|quota|resource_exhausted|not found/i.test(msg);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildAuthoritativeFinalAnswer(quote: VerifiedCalculatorQuote): string {
  const b = quote.primaryBreakdown;
  const label =
    quote.category === 'door_frame'
      ? `${b.matchedCatalogCode} ${quote.doorSection}`
      : quote.primaryShutterType === 'with_shutter'
        ? `${b.matchedCatalogCode} W02W (With Shutter)`
        : `${b.matchedCatalogCode} W02 (Without Shutter)`;

  if (quote.finalWithGstAndDiscount !== undefined) {
    return `₹${quote.finalWithGstAndDiscount.toLocaleString('en-IN')} (${label})`;
  }
  if (quote.quantity > 1) {
    return `₹${b.totalPrice.toLocaleString('en-IN')} (${quote.quantity} × ₹${b.finalUnitPrice.toLocaleString('en-IN')} • ${label})`;
  }
  return `₹${b.finalUnitPrice.toLocaleString('en-IN')} (${label})`;
}

function parseMathResponse(
  text: string,
  trimmedQuestion: string,
  model: GeminiModelId,
  requestedModel: GeminiModelId,
  verifiedQuote?: VerifiedCalculatorQuote
): GeminiMathResponse {
  const fallbackUsed = model !== requestedModel;
  const authoritativeAnswer = verifiedQuote ? buildAuthoritativeFinalAnswer(verifiedQuote) : undefined;

  try {
    const parsed = JSON.parse(text) as {
      summary?: string;
      steps?: MathSolutionStep[];
      finalAnswer?: string;
    };

    const steps = Array.isArray(parsed.steps)
      ? parsed.steps.map((s, idx) => ({
          stepNumber: s.stepNumber || idx + 1,
          title: s.title || `Step ${idx + 1}`,
          formula: s.formula || '',
          calculation: s.calculation || '',
          explanation: s.explanation || '',
        }))
      : [];

    // Always guarantee the Final Answer matches the exact Rule 11 calculator price when grounded!
    const finalAnswer = authoritativeAnswer || parsed.finalAnswer || 'See steps above';
    const summary = parsed.summary || 'Step-by-step math solution';

    const formattedPlainText = [
      `Question: ${trimmedQuestion}`,
      '',
      `Summary: ${summary}`,
      '',
      ...steps.map(
        (s) =>
          `Step ${s.stepNumber}: ${s.title}\n${s.formula ? `  Formula: ${s.formula}\n` : ''}  Calculation: ${s.calculation}\n  Explanation: ${s.explanation}`
      ),
      '',
      `Final Answer: ${finalAnswer}`,
    ].join('\n');

    return {
      summary,
      steps,
      finalAnswer,
      rawText: formattedPlainText,
      model,
      fallbackUsed,
      requestedModel,
      verifiedQuote,
    };
  } catch {
    return {
      summary: 'Step-by-step solution from Gemini',
      steps: [
        {
          stepNumber: 1,
          title: 'Detailed Solution',
          calculation: '',
          explanation: text,
        },
      ],
      finalAnswer: authoritativeAnswer || 'See detailed solution above',
      rawText: text,
      model,
      fallbackUsed,
      requestedModel,
      verifiedQuote,
    };
  }
}

/**
 * Solves a math word problem OR exact National Steel Doors & Windows catalog price query
 * using the official Google Gemini SDK (`@google/genai`) Interactions API (`ai.interactions.create`)
 * grounded with the real Rule 11 `calculateItemPrice()` engine + live Fixed Price Master rates.
 */
export async function solveMathWordProblem(
  question: string,
  requestedModel: GeminiModelId = 'gemini-4-argon',
  overrideApiKey?: string,
  onStatusUpdate?: (status: string) => void,
  priceMaster?: FixedPriceMasterState
): Promise<GeminiMathResponse> {
  const trimmedQuestion = question.trim();
  if (!trimmedQuestion) {
    throw new Error('Please enter a math word problem or calculation question.');
  }

  const apiKey = (overrideApiKey || '').trim() || getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'Please enter your Gemini API key below (or add VITE_GEMINI_API_KEY to .env and restart npm run dev).'
    );
  }

  // Ground with exact Rule 11 calculator engine whenever dimensions/catalog query is detected
  const verifiedQuote = computeCalculatorGrounding(trimmedQuestion, priceMaster) || undefined;
  const groundingContext = verifiedQuote
    ? `\n\n${formatGroundingContextForPrompt(verifiedQuote)}\n\nExplain these exact Rule 11 pricing steps clearly so the customer understands the base price, height/width adjustment, Rule 11 rounding, Patta Kambi Sq.Ft, and final price.`
    : '';

  const ai = new GoogleGenAI({ apiKey });

  // Build ordered list: requested model first, followed by backup models
  const candidateModels: GeminiModelId[] = [
    requestedModel,
    ...FALLBACK_MODEL_ORDER.filter((m) => m !== requestedModel),
  ];

  let lastError: unknown = null;

  for (let i = 0; i < candidateModels.length; i++) {
    const activeModel = candidateModels[i];
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        if (i === 0 && attempt === 1) {
          onStatusUpdate?.(`Solving with ${activeModel}...`);
        } else if (i === 0 && attempt > 1) {
          onStatusUpdate?.(`${activeModel} busy (503) — retrying...`);
        } else {
          onStatusUpdate?.(`High demand on ${requestedModel} — switching to ${activeModel}...`);
        }

        const interaction = await ai.interactions.create({
          model: activeModel,
          system_instruction: MATH_SYSTEM_INSTRUCTION,
          input: `User Query:\n${trimmedQuestion}${groundingContext}`,
          generation_config: {
            temperature: 0.1,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: MATH_RESPONSE_SCHEMA,
          },
        });

        const text = (interaction.output_text || '').trim();
        if (!text) {
          throw new Error(`Empty response from ${activeModel}`);
        }

        return parseMathResponse(text, trimmedQuestion, activeModel, requestedModel, verifiedQuote);
      } catch (err: unknown) {
        lastError = err;

        if (!isRetryableOrFailoverError(err)) {
          throw err;
        }

        await delay(attempt === 1 && i === 0 ? 600 : 300);
      }
    }
  }

  const errMsg = lastError instanceof Error ? lastError.message : 'All Gemini models are currently busy.';
  throw new Error(
    `All Gemini models are experiencing high demand right now (${errMsg}). Please click Retry in a few seconds.`
  );
}

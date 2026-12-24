import type { QuotationLineItem, QuotationMeta, CommercialTerms } from '../types/quotation';
import { calculateCommercialTotals } from './calculator';

const STORAGE_KEY_API = 'nsdw_chatgpt_openai_api_key_v1';
const STORAGE_KEY_MODEL = 'nsdw_chatgpt_openai_model_v1';

export type OpenAIModelId = 'gpt-4.1' | 'gpt-4.1-mini' | 'gpt-4o' | 'gpt-4o-mini';

export type QuoteStyleFormat = 'professional' | 'whatsapp' | 'email' | 'short';

export interface SingleQuoteInput {
  product: string;
  model: string;
  width: number;
  height: number;
  price: number;
  quantity?: number;
  pattaKambiSqft?: number;
  style?: QuoteStyleFormat;
  extraInstructions?: string;
}

export interface FullQuoteInput {
  meta: QuotationMeta;
  items: QuotationLineItem[];
  terms: CommercialTerms;
  style?: QuoteStyleFormat;
  extraInstructions?: string;
}

export interface OpenAIQuoteResult {
  outputText: string;
  model: string;
  promptUsed: string;
}

export function getSavedOpenAIApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_API) || '';
  } catch {
    return '';
  }
}

export function saveOpenAIApiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_KEY_API, trimmed);
    } else {
      localStorage.removeItem(STORAGE_KEY_API);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearOpenAIApiKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_API);
  } catch {
    // Ignore
  }
}

export function getSavedOpenAIModel(): OpenAIModelId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_MODEL) as OpenAIModelId | null;
    if (saved && ['gpt-4.1', 'gpt-4.1-mini', 'gpt-4o', 'gpt-4o-mini'].includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'gpt-4.1';
}

export function saveOpenAIModel(model: OpenAIModelId): void {
  try {
    localStorage.setItem(STORAGE_KEY_MODEL, model);
  } catch {
    // Ignore
  }
}

function getStyleInstruction(style: QuoteStyleFormat = 'professional'): string {
  switch (style) {
    case 'whatsapp':
      return 'Format as a clean, polite, ready-to-send WhatsApp message with clear bullet points, bold headings (*text*), and Indian Rupee (₹) formatting.';
    case 'email':
      return 'Format as a complete professional business email including Subject line, greeting, structured item table/breakdown, terms, and sign-off from National Steel Doors & Windows.';
    case 'short':
      return 'Keep it concise and crisp (under 10 lines) while highlighting product, model, dimensions, and final ₹ price clearly.';
    case 'professional':
    default:
      return 'Create a professional customer quotation for National Steel Doors & Windows with clear specifications, Indian Rupee (₹) pricing, and standard commercial notes.';
  }
}

/**
 * Builds the exact prompt matching the user's generate_quote(model, width, height, price) specification.
 */
export function buildSingleItemPrompt(input: SingleQuoteInput): string {
  const {
    product = 'Steel Window',
    model,
    width,
    height,
    price,
    quantity = 1,
    pattaKambiSqft,
    style = 'professional',
    extraInstructions,
  } = input;

  const sqft = pattaKambiSqft ?? Number(((width * height) / 929.0304).toFixed(2));
  const lines = [
    `Product: ${product}`,
    `Model: ${model}`,
    `Size: ${width}cm x ${height}cm (${sqft.toFixed(2)} SQ.FT)`,
    quantity > 1 ? `Quantity: ${quantity} Units` : null,
    `Price: ₹${price.toLocaleString('en-IN')}`,
    '',
    getStyleInstruction(style),
  ].filter((l) => l !== null);

  if (extraInstructions && extraInstructions.trim()) {
    lines.push('', `Additional Instructions: ${extraInstructions.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Builds a comprehensive prompt using the full active quotation from the calculator.
 */
export function buildFullQuotationPrompt(input: FullQuoteInput): string {
  const { meta, items, terms, style = 'professional', extraInstructions } = input;
  const totals = calculateCommercialTotals(items, terms);

  const itemLines = items.map((item, idx) => {
    const sqft = (item.breakdown?.pattaKambiSqft || (item.width * item.height) / 929.0304).toFixed(2);
    const spec = item.shutterType === 'with_shutter' ? 'W02W With Shutter' : 'W02 Without Shutter';
    const extras: string[] = [];
    if (item.ss304Enabled) extras.push('SS304 Square Tube');
    if (item.breakdown?.extraGrillBreakdowns) {
      for (const g of item.breakdown.extraGrillBreakdowns) {
        extras.push(g.label);
      }
    }
    if (item.fertechPoliEnabled) extras.push(`Custom Polipipe (${item.fertechPoliShutters || 1} Shutter)`);
    if (item.breakdown?.pattaKambiEnabled && item.breakdown?.pattaKambiCost) {
      extras.push(`Patta Kambi (+₹${item.breakdown.pattaKambiCost.amount})`);
    }
    if (item.breakdown?.accessoriesTotal > 0) {
      extras.push(
        `Accessories: ${item.breakdown.accessoriesList.map((a) => `${a.name} x${a.qty}`).join(', ')}`
      );
    }
    const extraStr = extras.length > 0 ? ` | Add-ons: ${extras.join('; ')}` : '';
    return `${idx + 1}. ${item.title} | Model: ${item.code} (${spec}) | Size: ${item.width}cm x ${item.height}cm (${sqft} SQ.FT) | Qty: ${item.quantity} | Unit: ₹${item.unitPrice.toLocaleString('en-IN')} | Total: ₹${item.totalPrice.toLocaleString('en-IN')}${extraStr}`;
  });

  const lines = [
    `Company: National Steel Doors & Windows`,
    `Quotation No: ${meta.estimationNo} | Date: ${meta.date} | Valid Until: ${meta.validUntil}`,
    `Client: ${meta.clientName} (${meta.clientPhone})`,
    `Location: ${meta.projectLocation}`,
    '',
    `Items (${items.length}):`,
    ...itemLines,
    '',
    `Subtotal: ₹${totals.subtotal.toLocaleString('en-IN')}`,
    totals.adjustmentAmount > 0
      ? `${terms.adjustmentType === 'discount' ? 'Discount' : 'Markup'} (${terms.adjustmentPercentage}%): ${terms.adjustmentType === 'discount' ? '-' : '+'}₹${totals.adjustmentAmount.toLocaleString('en-IN')}`
      : null,
    terms.includeGst ? `GST (${terms.gstRate}%): ₹${totals.gstAmount.toLocaleString('en-IN')}` : 'GST: Excluded / Extra as applicable',
    `Grand Total: ₹${totals.grandTotal.toLocaleString('en-IN')}`,
    `Payment Terms: ${terms.advancePercentage}% Advance (₹${totals.advanceAmount.toLocaleString('en-IN')}), ${terms.balancePercentage}% Balance (₹${totals.balanceAmount.toLocaleString('en-IN')})`,
    `Delivery: ${terms.deliveryWeeks} Weeks | Warranty: ${terms.warrantyYears} Years`,
    '',
    getStyleInstruction(style),
  ].filter((l) => l !== null);

  if (extraInstructions && extraInstructions.trim()) {
    lines.push('', `Additional Instructions: ${extraInstructions.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Extracts text cleanly from the OpenAI Responses API JSON payload.
 */
function extractResponsesOutputText(data: any): string {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  if (Array.isArray(data?.output)) {
    const chunks: string[] = [];
    for (const item of data.output) {
      if (Array.isArray(item?.content)) {
        for (const contentPart of item.content) {
          if (typeof contentPart?.text === 'string' && contentPart.text.trim()) {
            chunks.push(contentPart.text);
          }
        }
      }
    }
    if (chunks.length > 0) {
      return chunks.join('\n\n').trim();
    }
  }

  // Fallback for chat/completions shape if ever returned by a compatible proxy
  const chatContent = data?.choices?.[0]?.message?.content;
  if (typeof chatContent === 'string' && chatContent.trim()) {
    return chatContent.trim();
  }

  return '';
}

/**
 * Calls OpenAI's official Responses API (`POST https://api.openai.com/v1/responses`)
 * Equivalent to Python:
 *   response = client.responses.create(model="gpt-4.1", input=prompt)
 *   return response.output_text
 */
export async function callOpenAIResponsesAPI(params: {
  apiKey: string;
  model?: OpenAIModelId;
  prompt: string;
}): Promise<OpenAIQuoteResult> {
  const apiKey = params.apiKey.trim();
  const model = params.model || 'gpt-4.1';

  if (!apiKey) {
    throw new Error('Please enter your OpenAI API key (sk-...) in the API Configuration bar first.');
  }

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: params.prompt,
    }),
  });

  if (!response.ok) {
    let errMessage = `OpenAI API Error (${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.error?.message) {
        errMessage = errBody.error.message;
      }
    } catch {
      // keep status message
    }
    throw new Error(errMessage);
  }

  const data = await response.json();
  const outputText = extractResponsesOutputText(data);

  if (!outputText) {
    throw new Error('OpenAI returned an empty response. Please try again.');
  }

  return {
    outputText,
    model,
    promptUsed: params.prompt,
  };
}

/**
 * Direct TypeScript mirror of the user's `generate_quote(model, width, height, price)` function.
 */
export async function generateQuote(
  input: SingleQuoteInput,
  apiKey?: string,
  model?: OpenAIModelId
): Promise<OpenAIQuoteResult> {
  const key = apiKey ?? getSavedOpenAIApiKey();
  const selectedModel = model ?? getSavedOpenAIModel();
  const prompt = buildSingleItemPrompt(input);
  return callOpenAIResponsesAPI({ apiKey: key, model: selectedModel, prompt });
}

/**
 * Generates an AI customer quotation for the complete active quote list.
 */
export async function generateFullQuotation(
  input: FullQuoteInput,
  apiKey?: string,
  model?: OpenAIModelId
): Promise<OpenAIQuoteResult> {
  const key = apiKey ?? getSavedOpenAIApiKey();
  const selectedModel = model ?? getSavedOpenAIModel();
  const prompt = buildFullQuotationPrompt(input);
  return callOpenAIResponsesAPI({ apiKey: key, model: selectedModel, prompt });
}

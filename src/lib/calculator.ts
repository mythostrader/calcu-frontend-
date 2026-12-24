import {
  W02_CATALOG,
  W02W_CATALOG,
  DOOR_FRAME_BASE_CATALOG,
  DOOR_FRAME_RATES,
  WITHOUT_SHUTTER_HEIGHT_ADJ,
  WITHOUT_SHUTTER_WIDTH_ADJ,
  WITH_SHUTTER_HEIGHT_ADJ,
  WITH_SHUTTER_WIDTH_ADJ,
  RUNGS_MAP,
  ACCESSORIES_CATALOG,
} from '../data/pricing';
import type {
  ItemConfigInput,
  CalculationBreakdown,
  AccessoryBreakdownItem,
  ShutterType,
  GrillBarCategoryKey,
  GrillBarOptionKey,
  GrillBarOptionSelection,
  GrillBarOptionCalculated,
} from '../types/quotation';
import type { FixedPriceMasterState } from '../types/priceMaster';

export type GrillBarPriceMasterKey =
  | 'rod12mmRate'
  | 'rod16mmRate'
  | 'rod20mmRate'
  | 'ss304Rate'
  | 'ss304RoundTubeRate';

export interface GrillBarOptionMeta {
  key: GrillBarOptionKey;
  label: string;
  sizeLabel?: string;
  priceMasterKey: GrillBarPriceMasterKey;
  defaultRate: number;
}

export const GRILL_BAR_CATEGORIES: Array<{
  id: GrillBarCategoryKey;
  title: string;
  items: Array<GrillBarOptionMeta & { sizeLabel: string }>;
}> = [
  {
    id: 'squareRod',
    title: '1. SQUARE ROD',
    items: [
      { key: 'squareRod12mm', sizeLabel: '12 MM', label: '12mm Square Rod', priceMasterKey: 'rod12mmRate', defaultRate: 150 },
      { key: 'squareRod16mm', sizeLabel: '16 MM', label: '16mm Square Rod', priceMasterKey: 'rod16mmRate', defaultRate: 150 },
      { key: 'squareRod20mm', sizeLabel: '20 MM', label: '20mm Square Rod', priceMasterKey: 'rod20mmRate', defaultRate: 150 },
    ],
  },
  {
    id: 'roundRod',
    title: '2. ROUND ROD',
    items: [
      { key: 'roundRod12mm', sizeLabel: '12 MM', label: '12mm Round Rod', priceMasterKey: 'rod12mmRate', defaultRate: 150 },
      { key: 'roundRod16mm', sizeLabel: '16 MM', label: '16mm Round Rod', priceMasterKey: 'rod16mmRate', defaultRate: 150 },
      { key: 'roundRod20mm', sizeLabel: '20 MM', label: '20mm Round Rod', priceMasterKey: 'rod20mmRate', defaultRate: 150 },
    ],
  },
  {
    id: 'squarePipe',
    title: '3. SQUARE PIPE',
    items: [
      { key: 'squarePipe16mm', sizeLabel: '16 MM', label: '16mm Square Pipe', priceMasterKey: 'ss304Rate', defaultRate: 150 },
      { key: 'squarePipe20mm', sizeLabel: '20 MM', label: '20mm Square Pipe', priceMasterKey: 'ss304Rate', defaultRate: 150 },
    ],
  },
  {
    id: 'roundPipe',
    title: '4. ROUND PIPE',
    items: [
      { key: 'roundPipe16mm', sizeLabel: '16 MM', label: '16mm Round Pipe', priceMasterKey: 'ss304RoundTubeRate', defaultRate: 150 },
      { key: 'roundPipe20mm', sizeLabel: '20 MM', label: '20mm Round Pipe', priceMasterKey: 'ss304RoundTubeRate', defaultRate: 150 },
    ],
  },
  {
    id: 'ss304SquarePipe',
    title: '5. SS 304 SQUARE PIPE',
    items: [
      { key: 'ss304SquarePipe16mm', sizeLabel: '16 MM', label: '16mm SS304 Square Pipe', priceMasterKey: 'ss304Rate', defaultRate: 150 },
      { key: 'ss304SquarePipe20mm', sizeLabel: '20 MM', label: '20mm SS304 Square Pipe', priceMasterKey: 'ss304Rate', defaultRate: 150 },
    ],
  },
  {
    id: 'ss304RoundPipe',
    title: '6. SS 304 ROUND PIPE',
    items: [
      { key: 'ss304RoundPipe16mm', sizeLabel: '16 MM', label: '16mm SS304 Round Pipe', priceMasterKey: 'ss304RoundTubeRate', defaultRate: 150 },
      { key: 'ss304RoundPipe20mm', sizeLabel: '20 MM', label: '20mm SS304 Round Pipe', priceMasterKey: 'ss304RoundTubeRate', defaultRate: 150 },
    ],
  },
];

export const LEGACY_EXTRA_GRILL_BAR_META: GrillBarOptionMeta[] = [
  { key: 'rod12mm', label: '12mm Rod', priceMasterKey: 'rod12mmRate', defaultRate: 150 },
  { key: 'rod16mm', label: '16mm Rod', priceMasterKey: 'rod16mmRate', defaultRate: 150 },
  { key: 'rod20mm', label: '20mm Rod', priceMasterKey: 'rod20mmRate', defaultRate: 150 },
  { key: 'ss304RoundTube', label: 'SS304 Round Tube', priceMasterKey: 'ss304RoundTubeRate', defaultRate: 150 },
];

export const EXTRA_GRILL_BAR_META: GrillBarOptionMeta[] = [
  ...LEGACY_EXTRA_GRILL_BAR_META,
  ...GRILL_BAR_CATEGORIES.flatMap((c) => c.items),
];

export function buildDefaultExtraGrillOptions(
  rates?: Partial<FixedPriceMasterState>,
  zeroRate = false
): Record<GrillBarOptionKey, GrillBarOptionSelection> {
  const result = {} as Record<GrillBarOptionKey, GrillBarOptionSelection>;
  for (const meta of EXTRA_GRILL_BAR_META) {
    result[meta.key] = {
      enabled: false,
      rate: zeroRate ? 0 : (rates?.[meta.priceMasterKey] ?? meta.defaultRate),
    };
  }
  return result;
}

/**
 * Shared formula for SS304 Square Tube, 12mm Rod, 16mm Rod, 20mm Rod & SS304 Round Tube:
 * Rungs = getRungsForHeight(height); X = (Width * Rungs) / 600; Total = Math.round(X * Rate)
 */
export function computeGrillBarFormula(width: number, height: number, rate: number) {
  const rungs = getRungsForHeight(height);
  const xValue = (width * rungs) / 600;
  const total = Math.round(xValue * rate);
  return { rungs, xValue, total };
}

/**
 * Step 5 & Rule 11 Rounding Logic:
 * - Final digit 1–2 -> Round down to 0
 * - Final digit 3–7 -> Round to 5
 * - Final digit 8–0 -> Round to next 0
 */
export function applyRule11Rounding(unroundedPrice: number): {
  roundedPrice: number;
  originalLastDigit: number;
  roundedLastDigit: number;
  adjustment: number;
} {
  const roundedInt = Math.round(unroundedPrice);
  const originalLastDigit = Math.abs(roundedInt) % 10;
  let targetPrice = roundedInt;

  if (originalLastDigit === 1) {
    targetPrice = roundedInt - 1;
  } else if (originalLastDigit === 2) {
    targetPrice = roundedInt - 2;
  } else if (originalLastDigit === 3) {
    targetPrice = roundedInt + 2;
  } else if (originalLastDigit === 4) {
    targetPrice = roundedInt + 1;
  } else if (originalLastDigit === 5) {
    targetPrice = roundedInt;
  } else if (originalLastDigit === 6) {
    targetPrice = roundedInt - 1;
  } else if (originalLastDigit === 7) {
    targetPrice = roundedInt - 2;
  } else if (originalLastDigit === 8) {
    targetPrice = roundedInt + 2;
  } else if (originalLastDigit === 9) {
    targetPrice = roundedInt + 1;
  } else if (originalLastDigit === 0) {
    targetPrice = roundedInt;
  }

  const roundedLastDigit = Math.abs(targetPrice) % 10;
  const adjustment = targetPrice - roundedInt;

  return {
    roundedPrice: targetPrice,
    originalLastDigit,
    roundedLastDigit,
    adjustment,
  };
}

/**
 * Step 6: SS304 Rung Table Lookup
 * Lookup rung count based on window height
 */
export function getRungsForHeight(height: number): number {
  const heights = Object.keys(RUNGS_MAP).map(Number).sort((a, b) => a - b);
  if (height <= heights[0]) return RUNGS_MAP[heights[0]];
  if (height >= heights[heights.length - 1]) return RUNGS_MAP[heights[heights.length - 1]];

  let closest = heights[0];
  let minDiff = Math.abs(height - closest);

  for (const h of heights) {
    const diff = Math.abs(height - h);
    if (diff < minDiff) {
      minDiff = diff;
      closest = h;
    }
  }
  return RUNGS_MAP[closest];
}

/**
 * Step 4: Width Variance Adjustment - Exact Unit Interpolation Formula for WS_custom
 * 
 * 1. Identify nearest two standard table heights (H_low, H_high) and factors (WS_low, WS_high).
 * 2. Compute per-cm unit value: WS_unit = (WS_high - WS_low) / (H_high - H_low)
 * 3. Calculate exact WS_custom = WS_high - [(H_high - Actual Height) * WS_unit]
 */
export function getInterpolatedWidthFactor(actualHeight: number, shutterType: ShutterType) {
  const table = shutterType === 'with_shutter' ? WITH_SHUTTER_WIDTH_ADJ : WITHOUT_SHUTTER_WIDTH_ADJ;

  if (actualHeight <= table[0].height) {
    return {
      reduceWS: table[0].reduceWS,
      increaseWS: table[0].increaseWS,
      isInterpolated: false,
      hLow: table[0].height,
      hHigh: table[0].height,
      wsLow: table[0].reduceWS,
      wsHigh: table[0].reduceWS,
      wsUnit: 0,
    };
  }

  const maxRow = table[table.length - 1];
  if (actualHeight >= maxRow.height) {
    return {
      reduceWS: maxRow.reduceWS,
      increaseWS: maxRow.increaseWS,
      isInterpolated: false,
      hLow: maxRow.height,
      hHigh: maxRow.height,
      wsLow: maxRow.reduceWS,
      wsHigh: maxRow.reduceWS,
      wsUnit: 0,
    };
  }

  // Find exact surrounding rows
  let lowIndex = 0;
  for (let i = 0; i < table.length - 1; i++) {
    if (table[i].height <= actualHeight && table[i + 1].height >= actualHeight) {
      lowIndex = i;
      break;
    }
  }

  const rowLow = table[lowIndex];
  const rowHigh = table[lowIndex + 1];

  if (rowLow.height === actualHeight) {
    return {
      reduceWS: rowLow.reduceWS,
      increaseWS: rowLow.increaseWS,
      isInterpolated: false,
      hLow: rowLow.height,
      hHigh: rowLow.height,
      wsLow: rowLow.reduceWS,
      wsHigh: rowLow.reduceWS,
      wsUnit: 0,
    };
  }

  const hDiff = rowHigh.height - rowLow.height;
  const reduceWsUnit = (rowHigh.reduceWS - rowLow.reduceWS) / hDiff;
  const increaseWsUnit = (rowHigh.increaseWS - rowLow.increaseWS) / hDiff;

  const reduceWS = rowHigh.reduceWS - (rowHigh.height - actualHeight) * reduceWsUnit;
  const increaseWS = rowHigh.increaseWS - (rowHigh.height - actualHeight) * increaseWsUnit;

  return {
    reduceWS,
    increaseWS,
    isInterpolated: true,
    hLow: rowLow.height,
    hHigh: rowHigh.height,
    wsLow: rowLow.reduceWS,
    wsHigh: rowHigh.reduceWS,
    wsUnit: reduceWsUnit,
  };
}

/**
 * Step 2: Catalog Baseline Anchor Selection (ST-PL & NBR-45 Rule)
 * - For heights < 145 cm -> Catalog base height is 140 cm (or closest lower standard catalog size e.g. 135, 110, 100).
 * - For heights >= 145 cm -> Catalog base height is 150 cm or 180 cm.
 */
export function getBaselineAnchorHeight(actualHeight: number, catalogHeights: number[]): number {
  const sorted = Array.from(new Set(catalogHeights)).sort((a, b) => a - b);
  if (actualHeight < 145) {
    const valid = sorted.filter((h) => h < 145);
    if (valid.length === 0) return sorted[0];
    let closest = valid[0];
    let minDiff = Math.abs(actualHeight - closest);
    for (const h of valid) {
      const diff = Math.abs(actualHeight - h);
      if (diff <= minDiff) {
        minDiff = diff;
        closest = h;
      }
    }
    return closest;
  } else {
    const valid = sorted.filter((h) => h >= 145);
    if (valid.length === 0) return sorted[sorted.length - 1];
    let closest = valid[0];
    let minDiff = Math.abs(actualHeight - closest);
    for (const h of valid) {
      const diff = Math.abs(actualHeight - h);
      if (diff < minDiff) {
        minDiff = diff;
        closest = h;
      }
    }
    return closest;
  }
}

/**
 * Height Reduce WS_H factors per ST-RT Height Reduce Table:
 * W1: 160, W2: 280, W3: 420, W4: 580
 */
export const ST_RT_HEIGHT_REDUCE_WS: Record<string, number> = {
  W1: 160,
  W2: 280,
  W3: 420,
  W4: 580,
};

/**
 * Patta Kambi Square Feet Calculation
 * Area (SQ.FT) = (width * height) / 929.0304
 * Conversion factor: 1 sq.ft = 144 sq.in = 144 * 2.54^2 = 929.0304 cm^2
 */
export function pattaKambiSqft(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 0;
  return (width * height) / 929.0304;
}

/**
 * Patta Kambi Cost Calculation
 * User Formula:
 * function pattaKambiCost(width, height, xValue) {
 *     const sqft = (width * height) / 929.0304;
 *     const amount = sqft * xValue;
 *     return {
 *         sqft: sqft.toFixed(2),
 *         xValue: xValue,
 *         amount: amount.toFixed(2)
 *     };
 * }
 */
export function pattaKambiCost(width: number, height: number, xValue: number) {
  const sqft = width > 0 && height > 0 ? (width * height) / 929.0304 : 0;
  const amount = sqft * xValue;

  return {
    sqft: sqft.toFixed(2),
    xValue,
    amount: amount.toFixed(2),
  };
}

/**
 * Main Pricing Engine implementing Master Pricing Protocol (ST-A)
 */
export function calculateItemPrice(input: ItemConfigInput): CalculationBreakdown {
  const {
    category,
    panelCount,
    width,
    height,
    shutterType = 'with_shutter', // Default to W02W per Rule 1
    doorSection = '4"x2½"',
    withSill = false,
    ss304Enabled = false, // Gate SS304 pricing strictly to explicit requests
    ss304Rate = 150,
    extraGrillOptions,
    fertechPoliEnabled = false,
    fertechPoliRate = 200,
    fertechPoliShutters,
    fertechPoliConfig,
    pattaKambiEnabled = false,
    pattaKambiXValue = 50,
    patta,
    accessories,
    quantity,
    priceIncreasePercentage = 0,
    priceMaster,
  } = input;

  let matchedCode = 'W1';
  let baseWidth = 60;
  let baseHeight = 140;
  let basePrice = 0;
  let panelFormulaNote: string | null = null;

  let heightAdjStepRate = 0;
  let heightAdjTotal = 0;
  let widthAdjMatchedHeight = height;
  let widthAdjStepRate = 0;
  let widthAdjTotal = 0;
  let doorFrameAdjTotal = 0;

  let matchedDoorSection = '4"x2½"';

  const catalog = shutterType === 'with_shutter' ? W02W_CATALOG : W02_CATALOG;

  // STEP 1 & STEP 2: PRODUCT CLASSIFICATION & BASELINE ANCHOR SELECTION
  if (category === 'door_frame') {
    // 1. Filter by section and withSill to find exact section matches in ST-DFP catalog
    let matchingDoors = DOOR_FRAME_BASE_CATALOG.filter(
      (item) => item.section === doorSection && item.withSill === withSill
    );

    // 2. If no exact section match exists, fallback to matching withSill
    if (matchingDoors.length === 0) {
      matchingDoors = DOOR_FRAME_BASE_CATALOG.filter((item) => item.withSill === withSill);
    }

    // 3. Select the closest door by dimension difference (width & height)
    let matchedDoor = matchingDoors[0] || DOOR_FRAME_BASE_CATALOG[0];
    let minDiff = Math.abs(width - matchedDoor.width) + Math.abs(height - matchedDoor.height);

    for (const door of matchingDoors) {
      const diff = Math.abs(width - door.width) + Math.abs(height - door.height);
      if (diff < minDiff) {
        minDiff = diff;
        matchedDoor = door;
      }
    }

    baseWidth = matchedDoor.width;
    baseHeight = matchedDoor.height;
    basePrice = matchedDoor.price;
    matchedCode = matchedDoor.code;
    matchedDoorSection = matchedDoor.section;
  } else if (category === 'ventilator') {
    matchedCode = input.code || 'V1';
    const ventItems = catalog.filter((item) => item.code === matchedCode);
    let matchedVent = ventItems[0] || catalog.filter((item) => item.code.startsWith('V'))[0];

    if (ventItems.length > 1) {
      let minDiff = Math.abs(width - ventItems[0].width) + Math.abs(height - ventItems[0].height);
      for (const vent of ventItems) {
        const diff = Math.abs(width - vent.width) + Math.abs(height - vent.height);
        if (diff < minDiff) {
          minDiff = diff;
          matchedVent = vent;
        }
      }
    }

    baseWidth = matchedVent.width;
    baseHeight = matchedVent.height;
    basePrice = matchedVent.price;
    matchedCode = matchedVent.code;
  } else {
    // Window series (W, KW, FW)
    const normalizedPanels = Math.max(1, panelCount);
    const targetCode = `W${Math.min(normalizedPanels, 4)}`;

    // ST-PL & NBR-45 Rule Baseline Anchor Selection
    const windowItems = catalog.filter((item) => item.code === targetCode);
    const catalogHeights = windowItems.map((item) => item.height);
    baseHeight = getBaselineAnchorHeight(height, catalogHeights);

    const matchedItem = windowItems.find((item) => item.height === baseHeight) || windowItems[0];
    baseWidth = matchedItem.width;

    if (normalizedPanels <= 4) {
      matchedCode = `W${normalizedPanels}`;
      basePrice = matchedItem.price;
    } else {
      // 5+ Panels Derivation Formula:
      // Price(W_n) = Price(W_{n-1}) + [Price(W_{n-1}) - Price(W_{n-2})]
      matchedCode = `W${normalizedPanels}`;
      baseWidth = 200 + (normalizedPanels - 4) * 50;

      const w3Item = catalog.find((i) => i.code === 'W3' && i.height === baseHeight);
      const w4Item = catalog.find((i) => i.code === 'W4' && i.height === baseHeight);

      let pPrevPrev = w3Item ? w3Item.price : 7250;
      let pPrev = w4Item ? w4Item.price : 9660;
      let currentPrice = pPrev;

      for (let p = 5; p <= normalizedPanels; p++) {
        currentPrice = pPrev + (pPrev - pPrevPrev);
        pPrevPrev = pPrev;
        pPrev = currentPrice;
      }

      basePrice = currentPrice;
      const prefix = category === 'kitchen_window' ? 'KW' : category === 'french_window' ? 'FW' : 'W';
      panelFormulaNote = `Derived for ${prefix}${normalizedPanels} @ ${baseHeight}cm: Price(${prefix}${normalizedPanels}) = Price(${prefix}${normalizedPanels - 1}) + [Price(${prefix}${normalizedPanels - 1}) - Price(${prefix}${normalizedPanels - 2})]`;
    }

    if (category === 'kitchen_window') matchedCode = matchedCode.replace('W', 'KW');
    if (category === 'french_window') matchedCode = matchedCode.replace('W', 'FW');
  }

  // FIXED PRICE MASTER OVERRIDE FOR BASE PRICE
  if (priceMaster?.productPriceOverrides) {
    if (category === 'door_frame') {
      const overrideKey = `doors_${matchedCode}_${baseWidth}x${baseHeight}_${matchedDoorSection}_${withSill ? 'sill' : 'nosill'}`;
      if (priceMaster.productPriceOverrides[overrideKey] !== undefined) {
        basePrice = priceMaster.productPriceOverrides[overrideKey];
      }
    } else {
      const catalogPrefix = shutterType === 'with_shutter' ? 'w02w' : 'w02';
      const overrideKey = `${catalogPrefix}_${matchedCode}_${baseWidth}x${baseHeight}`;
      if (priceMaster.productPriceOverrides[overrideKey] !== undefined) {
        basePrice = priceMaster.productPriceOverrides[overrideKey];
      }
    }
  }

  const heightDiff = height - baseHeight;
  const widthDiff = width - baseWidth;

  // STEP 3: HEIGHT VARIANCE ADJUSTMENT
  if (category !== 'door_frame') {
    if (heightDiff < 0) {
      // Reduction via ST-RT Height Reduce Table
      const effectiveKey = `W${Math.min(panelCount, 4)}`;
      heightAdjStepRate = ST_RT_HEIGHT_REDUCE_WS[effectiveKey] || 280;
      const multiplier = Math.abs(heightDiff) / 10;
      heightAdjTotal = -1 * multiplier * heightAdjStepRate;
    } else if (heightDiff > 0) {
      // Addition: Addition_H = ((Custom Height - Standard Height) / 10) * 280 (or table rate)
      const effectiveKey = `W${Math.min(panelCount, 4)}`;
      const hTable = shutterType === 'with_shutter' ? WITH_SHUTTER_HEIGHT_ADJ : WITHOUT_SHUTTER_HEIGHT_ADJ;
      heightAdjStepRate = (hTable[effectiveKey] || hTable['W4']).increase || 280;
      const multiplier = heightDiff / 10;
      heightAdjTotal = multiplier * heightAdjStepRate;
    }

    // STEP 4: WIDTH VARIANCE ADJUSTMENT (WITH EXACT UNIT INTERPOLATION)
    if (widthDiff > 0) {
      // Custom Width > Catalog Standard Width (Addition)
      // Look up interpolated width adjustment rate based on height
      const widthInterp = getInterpolatedWidthFactor(height, shutterType);
      widthAdjMatchedHeight = height;
      widthAdjStepRate = widthInterp.increaseWS;
      const multiplier = widthDiff / 10;
      widthAdjTotal = multiplier * widthAdjStepRate;
    } else if (widthDiff < 0) {
      // Custom Width < Catalog Standard Width (Reduction via ST-RT with exact unit interpolation)
      // Reduction_W = ((Standard Width - Custom Width) / 10) * WS_custom
      const widthInterp = getInterpolatedWidthFactor(height, shutterType);
      widthAdjMatchedHeight = height;
      widthAdjStepRate = widthInterp.reduceWS;
      const multiplier = Math.abs(widthDiff) / 10;
      widthAdjTotal = -1 * multiplier * widthAdjStepRate;
    }
  } else {
    // Door Frame step calculations
    // 1. Get rates for selected section & baseline section from Price Master or defaults
    const getDfsRate = (sec: string, sill: boolean) => {
      if (priceMaster?.doorFrameSectionRates && priceMaster.doorFrameSectionRates[sec]) {
        return sill
          ? priceMaster.doorFrameSectionRates[sec].withSillRate
          : priceMaster.doorFrameSectionRates[sec].withoutSillRate;
      }
      const sectionRateObj = DOOR_FRAME_RATES.find((r) => r.section === sec) || DOOR_FRAME_RATES[0];
      return sill ? sectionRateObj.withSillRate : sectionRateObj.withoutSillRate;
    };

    const selectedSectionRate = getDfsRate(doorSection, withSill);
    const baseSectionRate = getDfsRate(matchedDoorSection, withSill);

    // 2. Section upgrade difference per 10cm step
    const sectionDiffRate = selectedSectionRate - baseSectionRate;

    // Base perimeter in 10cm steps
    const basePerimeterCm = 2 * baseHeight + (withSill ? 2 * baseWidth : baseWidth);
    const basePerimeterSteps = basePerimeterCm / 10;
    const sectionUpgradeTotal = basePerimeterSteps * sectionDiffRate;

    // 3. Dimension variance adjustment: exact 10cm step rate per 10cm of Height or Width
    heightAdjStepRate = selectedSectionRate;
    heightAdjTotal = (heightDiff / 10) * selectedSectionRate;

    widthAdjStepRate = selectedSectionRate;
    widthAdjTotal = (widthDiff / 10) * selectedSectionRate;

    // Keep section upgrade delta separately (dimension variance is in heightAdjTotal / widthAdjTotal)
    doorFrameAdjTotal = sectionUpgradeTotal;
  }

  // STEP 6: SS304 SQUARE TUBE + RODS (12MM / 16MM / 20MM) + SS304 ROUND TUBE (SAME FORMULA)
  let ss304Rungs = 0;
  let ss304XValue = 0;
  let ss304Total = 0;

  if (ss304Enabled) {
    const calc = computeGrillBarFormula(width, height, ss304Rate);
    ss304Rungs = calc.rungs;
    ss304XValue = calc.xValue;
    ss304Total = calc.total;
  }

  const extraGrillBreakdowns: GrillBarOptionCalculated[] = [];
  let extraGrillTotal = 0;
  if (extraGrillOptions) {
    for (const meta of EXTRA_GRILL_BAR_META) {
      const sel = extraGrillOptions[meta.key];
      if (sel?.enabled) {
        const rate = Number.isFinite(sel.rate)
          ? sel.rate
          : (priceMaster?.[meta.priceMasterKey] ?? meta.defaultRate);
        const calc = computeGrillBarFormula(width, height, rate);
        extraGrillTotal += calc.total;
        extraGrillBreakdowns.push({
          key: meta.key,
          label: meta.label,
          enabled: true,
          rungs: calc.rungs,
          xValue: calc.xValue,
          rate,
          total: calc.total,
        });
      }
    }
  }

  // STEP 6B: FERTECH POLI SHUTTER PROFILE (2.5" x 0.75" @ ₹200 / 600cm)
  let fertechPoliRunningLength = 0;
  let fertechPoliTotal = 0;
  let fertechPoliDetails: {
    hasPartition: boolean;
    sectionsCount: number;
    shutterWidth?: number;
    upperHeight?: number;
    lowerHeight?: number;
    upperVerticalLength?: number;
    lowerVerticalLength?: number;
    totalVerticalLength: number;
    totalHorizontalLength: number;
    frameDeductionCm?: number;
    clearanceDeductionCm?: number;
    sectionsList?: import('../types/quotation').FertechPoliSectionCalculated[];
  } | undefined = undefined;

  const isFertechActive = fertechPoliConfig ? fertechPoliConfig.enabled : fertechPoliEnabled;
  const activeFertechRate = fertechPoliConfig ? fertechPoliConfig.rate : fertechPoliRate;
  const numFertechShutters = fertechPoliConfig?.shutterCount
    ?? (fertechPoliShutters !== undefined && fertechPoliShutters > 0 ? fertechPoliShutters : Math.max(1, panelCount));

  if (isFertechActive) {
    // 1. Outside frame deduction: 2.5" = 6.35 cm per side => 12.70 cm total width & height
    const frameDeduction = 12.70;

    if (fertechPoliConfig?.hasPartition) {
      // FP01 FERTECH POLI PARTITION METHOD
      // Columns Count (e.g., 3 for W3)
      const cols = fertechPoliConfig.columnsCount !== undefined && fertechPoliConfig.columnsCount > 0
        ? fertechPoliConfig.columnsCount
        : Math.max(1, panelCount);

      // Width calculation:
      // Inside width = Window width - Outside frame deduction (12.70)
      const insideWidth = Math.max(0, width - frameDeduction);
      // Clearance = 0.40 cm per column => cols * 0.40 cm (e.g. 3 * 0.40 = 1.20 cm)
      const totalWidthClearance = cols * 0.40;
      // Each shutter width = (Inside width - Clearance) / cols
      const eachShutterWidth = Math.max(0, (insideWidth - totalWidthClearance) / cols);

      const sectionsList: import('../types/quotation').FertechPoliSectionCalculated[] = [];
      let totalVerticalLength = 0;
      let totalHorizontalLength = 0;

      if (fertechPoliConfig.columns && fertechPoliConfig.columns.length > 0) {
        // Detailed independent column configurations
        for (const col of fertechPoliConfig.columns) {
          const colWidth = col.customWidthCm !== undefined && col.customWidthCm > 0
            ? col.customWidthCm
            : eachShutterWidth;

          if (!col.hasPartition || col.sections.length <= 1) {
            // Full height shutter in this column
            const finalHeight = Math.max(0, height - frameDeduction - 0.40);
            const vLen = 2 * finalHeight;
            const hLen = 2 * colWidth;
            totalVerticalLength += vLen;
            totalHorizontalLength += hLen;
            sectionsList.push({
              columnName: col.name,
              sectionName: 'Full Height Shutter',
              widthCm: Math.round(colWidth * 10000) / 10000,
              heightCm: Math.round(finalHeight * 100) / 100,
              verticalMembersCount: 2,
              horizontalMembersCount: 2,
              verticalLengthCm: Math.round(vLen * 100) / 100,
              horizontalLengthCm: Math.round(hLen * 100) / 100,
              totalLengthCm: Math.round((vLen + hLen) * 100) / 100,
            });
          } else {
            // Partitioned sections in this column
            for (const sec of col.sections) {
              const finalHeight = Math.max(0, sec.rawHeightCm - frameDeduction - 0.40);
              const vLen = 2 * finalHeight;
              const hLen = 2 * colWidth;
              totalVerticalLength += vLen;
              totalHorizontalLength += hLen;
              sectionsList.push({
                columnName: col.name,
                sectionName: sec.name,
                widthCm: Math.round(colWidth * 10000) / 10000,
                heightCm: Math.round(finalHeight * 100) / 100,
                verticalMembersCount: 2,
                horizontalMembersCount: 2,
                verticalLengthCm: Math.round(vLen * 100) / 100,
                horizontalLengthCm: Math.round(hLen * 100) / 100,
                totalLengthCm: Math.round((vLen + hLen) * 100) / 100,
              });
            }
          }
        }
      } else {
        // Uniform partition across columns (e.g. 50cm upper + 130cm lower)
        const rawUpper = fertechPoliConfig.upperHeightCm ?? 50;
        const rawLower = fertechPoliConfig.lowerHeightCm ?? Math.max(0, height - rawUpper);
        const upperHeight = Math.max(0, rawUpper - frameDeduction - 0.40);
        const lowerHeight = Math.max(0, rawLower - frameDeduction - 0.40);

        for (let c = 0; c < cols; c++) {
          const colName = cols === 1 ? 'Column 1' : cols === 2 ? (c === 0 ? 'Left' : 'Right') : (c === 0 ? 'Left' : c === 1 ? 'Centre' : 'Right');
          // Upper
          const vUpper = 2 * upperHeight;
          const hUpper = 2 * eachShutterWidth;
          totalVerticalLength += vUpper;
          totalHorizontalLength += hUpper;
          sectionsList.push({
            columnName: `${colName} Column`,
            sectionName: 'Upper Section',
            widthCm: Math.round(eachShutterWidth * 10000) / 10000,
            heightCm: Math.round(upperHeight * 100) / 100,
            verticalMembersCount: 2,
            horizontalMembersCount: 2,
            verticalLengthCm: Math.round(vUpper * 100) / 100,
            horizontalLengthCm: Math.round(hUpper * 100) / 100,
            totalLengthCm: Math.round((vUpper + hUpper) * 100) / 100,
          });
          // Lower
          const vLower = 2 * lowerHeight;
          const hLower = 2 * eachShutterWidth;
          totalVerticalLength += vLower;
          totalHorizontalLength += hLower;
          sectionsList.push({
            columnName: `${colName} Column`,
            sectionName: 'Lower Section',
            widthCm: Math.round(eachShutterWidth * 10000) / 10000,
            heightCm: Math.round(lowerHeight * 100) / 100,
            verticalMembersCount: 2,
            horizontalMembersCount: 2,
            verticalLengthCm: Math.round(vLower * 100) / 100,
            horizontalLengthCm: Math.round(hLower * 100) / 100,
            totalLengthCm: Math.round((vLower + hLower) * 100) / 100,
          });
        }
      }

      const totalLength = totalVerticalLength + totalHorizontalLength;

      fertechPoliRunningLength = Math.round(totalLength * 100) / 100;
      fertechPoliTotal = Math.round(((fertechPoliRunningLength / 600) * activeFertechRate) * 100) / 100;

      fertechPoliDetails = {
        hasPartition: true,
        sectionsCount: sectionsList.length,
        shutterWidth: Math.round(eachShutterWidth * 10000) / 10000,
        upperHeight: fertechPoliConfig.upperHeightCm ? Math.max(0, fertechPoliConfig.upperHeightCm - frameDeduction - 0.40) : undefined,
        lowerHeight: fertechPoliConfig.lowerHeightCm ? Math.max(0, fertechPoliConfig.lowerHeightCm - frameDeduction - 0.40) : undefined,
        totalVerticalLength: Math.round(totalVerticalLength * 100) / 100,
        totalHorizontalLength: Math.round(totalHorizontalLength * 100) / 100,
        frameDeductionCm: frameDeduction,
        clearanceDeductionCm: 0.40,
        sectionsList,
      };
    } else {
      // PARTITION = NO: Calculate original standard shutters
      // Outside frame deduction: 12.70 cm (2.5" each side)
      // Inside window width = width - 12.70
      const insideWidth = Math.max(0, width - frameDeduction);
      const netOpeningHeight = Math.max(0, height - frameDeduction);
      const individualShutterHeight = Math.max(0, netOpeningHeight - 0.40);

      // Width calculation depending on window bay structure vs shutters installed:
      // If a multi-bay window (e.g. W2, W3, W4) only has 1 or fewer shutters than bays,
      // each shutter width is sized to its individual column bay: (insideWidth - panelCount * 0.40) / panelCount
      let individualShutterWidth = 0;
      if (panelCount > 1 && numFertechShutters < panelCount) {
        const totalBayClearance = panelCount * 0.40;
        individualShutterWidth = Math.max(0, (insideWidth - totalBayClearance) / panelCount);
      } else {
        const totalClearance = numFertechShutters * 0.40;
        individualShutterWidth = Math.max(0, (insideWidth - totalClearance) / numFertechShutters);
      }

      const totalVerticalLength = 2 * individualShutterHeight * numFertechShutters;
      const totalHorizontalLength = 2 * individualShutterWidth * numFertechShutters;
      const totalLength = totalVerticalLength + totalHorizontalLength;

      fertechPoliRunningLength = Math.round(totalLength * 100) / 100;
      fertechPoliTotal = Math.round(((fertechPoliRunningLength / 600) * activeFertechRate) * 100) / 100;
      fertechPoliDetails = {
        hasPartition: false,
        sectionsCount: numFertechShutters,
        shutterWidth: Math.round(individualShutterWidth * 100) / 100,
        totalVerticalLength: Math.round(totalVerticalLength * 100) / 100,
        totalHorizontalLength: Math.round(totalHorizontalLength * 100) / 100,
        frameDeductionCm: frameDeduction,
        clearanceDeductionCm: 0.40,
      };
    }
  }

  // STEP 7: ACCESSORIES (LINEAR UNIT SIZING FORMULA & EDITABLE PRICE RATES)
  const accessoriesList: AccessoryBreakdownItem[] = [];
  let accessoriesTotal = 0;
  const customRates = accessories.customRates;
  const boxRatePerCm = customRates?.boxPartitionRatePerCm ?? 12;

  const processLengthPartitionAccessory = (
    entries: Array<{ id?: string; lengthCm: number; qty: number }> | undefined,
    ratePerCm: number,
    label: string,
    idPrefix: string,
    fallbackQty: number,
    fallbackFlatUnitPrice: number,
    useBoxCmFallback = false
  ) => {
    if (entries && entries.length > 0) {
      for (const bp of entries) {
        if (bp.qty > 0 && bp.lengthCm > 0) {
          const unitPrice = bp.lengthCm * ratePerCm;
          const itemTotal = bp.qty * unitPrice;
          accessoriesTotal += itemTotal;
          accessoriesList.push({
            id: bp.id || `${idPrefix}_${bp.lengthCm}cm`,
            name: `${label} (${bp.lengthCm}cm @ ₹${ratePerCm}/cm)`,
            qty: bp.qty,
            unitPrice,
            total: itemTotal,
          });
        }
      }
      return;
    }

    if (fallbackQty > 0) {
      if (useBoxCmFallback) {
        const cmLength = accessories.boxPartitionCm || 50;
        const unitPrice = cmLength * ratePerCm;
        const itemTotal = fallbackQty * unitPrice;
        accessoriesTotal += itemTotal;
        accessoriesList.push({
          id: idPrefix,
          name: `${label} (${cmLength}cm @ ₹${ratePerCm}/cm)`,
          qty: fallbackQty,
          unitPrice,
          total: itemTotal,
        });
      } else {
        const itemTotal = fallbackQty * fallbackFlatUnitPrice;
        accessoriesTotal += itemTotal;
        accessoriesList.push({
          id: idPrefix,
          name: label,
          qty: fallbackQty,
          unitPrice: fallbackFlatUnitPrice,
          total: itemTotal,
        });
      }
    }
  };

  // All 5 partition/design accessories use the exact same Box Partition formula (lengthCm * ratePerCm * qty)
  processLengthPartitionAccessory(
    accessories.boxPartitions,
    boxRatePerCm,
    'Box Partition',
    'boxPartition',
    accessories.boxPartition,
    0,
    true
  );
  processLengthPartitionAccessory(
    accessories.splitPartitions,
    customRates?.splitPartitionRatePerCm ?? boxRatePerCm,
    'Split Partition',
    'splitPartition',
    accessories.splitPartition,
    customRates?.splitPartitionRate ?? priceMaster?.accessories?.splitPartition ?? 400
  );
  processLengthPartitionAccessory(
    accessories.louverDesigns,
    customRates?.louverDesignRatePerCm ?? boxRatePerCm,
    'Louver Design',
    'louverDesign',
    accessories.louverDesign,
    customRates?.louverDesignRate ?? priceMaster?.accessories?.louverDesign ?? 550
  );
  processLengthPartitionAccessory(
    accessories.checkDesigns,
    customRates?.checkDesignRatePerCm ?? boxRatePerCm,
    'Check Design',
    'checkDesign',
    accessories.checkDesign,
    customRates?.checkDesignRate ?? priceMaster?.accessories?.checkDesign ?? 450
  );
  processLengthPartitionAccessory(
    accessories.simpleDesigns,
    customRates?.simpleDesignRatePerCm ?? boxRatePerCm,
    'Simple Design',
    'simpleDesign',
    accessories.simpleDesign,
    customRates?.simpleDesignRate ?? priceMaster?.accessories?.simpleDesign ?? 200
  );

  // PATTA: Amount = (Total CM / 600) × X, Qty optional (defaults to 1)
  if (patta && patta.amount !== 0) {
    accessoriesTotal += patta.amount;
    accessoriesList.push({
      id: 'patta',
      name: `Patta (${patta.totalCm} cm ÷ 600 × ₹${patta.xValue}${patta.qty > 1 ? ` × ${patta.qty} Qty` : ''})`,
      qty: patta.qty,
      unitPrice: Math.round(((patta.totalCm / 600) * patta.xValue) * 100) / 100,
      total: patta.amount,
    });
  }

  // Patta Kambi Cost (Standard Catalog Mode)
  // Formula: Area = (width * height) / 929.0304 sqft; amount = sqft * xValue
  const calculatedPattaKambi = pattaKambiCost(width, height, pattaKambiXValue);
  const pattaKambiAmount = pattaKambiEnabled ? parseFloat(calculatedPattaKambi.amount) : 0;

  // STEP 5: SUBTOTAL, PERCENTAGE INCREASE (SAME AS CUSTOM MODE: Base ÷ (100 - X) × 100) & RULE 11 ROUNDING
  // Base Frame Price = Catalog Base ± ΔHeight ± ΔWidth
  const baseFramePrice = basePrice + heightAdjTotal + widthAdjTotal + doorFrameAdjTotal;
  const calculatedSubtotal =
    baseFramePrice + ss304Total + extraGrillTotal + fertechPoliTotal + accessoriesTotal + pattaKambiAmount;
  const safePriceIncreasePct =
    Number.isFinite(priceIncreasePercentage) && priceIncreasePercentage > 0
      ? Math.min(99.99, priceIncreasePercentage)
      : 0;
  const rawUnitPrice =
    safePriceIncreasePct > 0
      ? (calculatedSubtotal / (100 - safePriceIncreasePct)) * 100
      : calculatedSubtotal;
  const priceIncreaseAmount = Math.round((rawUnitPrice - calculatedSubtotal) * 100) / 100;

  // Apply Rule 11 Rounding
  const { roundedPrice, originalLastDigit, roundedLastDigit, adjustment } = applyRule11Rounding(rawUnitPrice);
  const finalUnitPrice = roundedPrice;
  const totalPrice = finalUnitPrice * quantity;

  return {
    matchedCatalogCode: matchedCode,
    matchedBaseSize: { width: baseWidth, height: baseHeight },
    basePrice,
    panelFormulaNote,
    heightDiff,
    heightAdjStepRate,
    heightAdjTotal,
    widthDiff,
    widthAdjMatchedHeight,
    widthAdjStepRate,
    widthAdjTotal,
    doorFrameAdjTotal,
    ss304Enabled,
    ss304Rungs,
    ss304XValue,
    ss304RateY: ss304Rate,
    ss304Total,
    extraGrillBreakdowns: extraGrillBreakdowns.length > 0 ? extraGrillBreakdowns : undefined,
    extraGrillTotal,
    fertechPoliEnabled: isFertechActive,
    fertechPoliShutters: numFertechShutters,
    fertechPoliRunningLength,
    fertechPoliRate: activeFertechRate,
    fertechPoliTotal,
    fertechPoliDetails,
    pattaKambiSqft: Number(calculatedPattaKambi.sqft),
    sqft: Number(calculatedPattaKambi.sqft),
    pattaKambiEnabled,
    pattaKambiXValue,
    pattaKambiAmount,
    pattaKambiCost: calculatedPattaKambi,
    accessoriesTotal,
    accessoriesList,
    priceIncreasePercentage,
    priceIncreaseAmount: Math.round(priceIncreaseAmount),
    rawUnitPrice,
    rule11OriginalLastDigit: originalLastDigit,
    rule11RoundedLastDigit: roundedLastDigit,
    rule11Adjustment: adjustment,
    finalUnitPrice,
    totalPrice,
  };
}

const PANEL_COUNT_WORDS: Record<number, string> = {
  1: 'Single',
  2: 'Double',
  3: 'Triple',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
  10: 'Ten',
};

export const WINDOW_PARTITION_NAMES: Record<string, string> = {
  A: 'Upper Partition',
  B: 'Bottom Partition',
  C: 'Middle Partition',
  D: 'Middle Long Partition',
};

export interface WindowVariantOption {
  variant: '' | 'A' | 'B' | 'C' | 'D';
  code: string;
  shortLabel: string;
  fullName: string;
}

export function getWindowVariantOptions(
  panelCount: number,
  prefix: 'W' | 'FW' = 'W'
): WindowVariantOption[] {
  const variants: Array<'' | 'A' | 'B' | 'C' | 'D'> =
    panelCount === 1
      ? ['', 'A', 'B']
      : panelCount === 2
        ? ['', 'A', 'B', 'C']
        : panelCount >= 3 && panelCount <= 5
          ? ['', 'A', 'B', 'C', 'D']
          : [''];

  return variants.map((v) => {
    const code = `${prefix}${panelCount}${v}`;
    const shortLabel =
      v === ''
        ? 'Standard'
        : panelCount === 2 && v === 'C'
          ? 'Middle Long Partition'
          : WINDOW_PARTITION_NAMES[v] || v;
    return {
      variant: v,
      code,
      shortLabel,
      fullName: generateWindowName(code),
    };
  });
}

export interface WindowPartitionSection {
  partition: number;
  width: number;
  height: number;
}

export interface WindowPartitionColumn {
  column: number;
  position?: 'LEFT' | 'MIDDLE' | 'RIGHT';
  width: number;
  height: number;
  isMiddlePartition?: boolean;
  isMiddleLongPartition?: boolean;
  partitions: WindowPartitionSection[];
}

export interface WindowPartitionLayout {
  series: string;
  partitionType: 'STANDARD' | 'UPPER' | 'BOTTOM' | 'MIDDLE' | 'MIDDLE_LONG';
  totalWidth: number;
  totalHeight: number;
  totalColumns: number;
  columnWidth: number;
  leftWidth?: number;
  middleWidth?: number;
  rightWidth?: number;
  partitionsPerColumn: number;
  totalPartitions: number;
  boxPartitionLengthCm: number;
  boxPartitionQty: number;
  summaryText: string;
  columns: WindowPartitionColumn[];
}

export function calculateWindowPartitions(
  series: string,
  width: number,
  height: number
): WindowPartitionLayout | null {
  const match = series.trim().match(/^(?:FW|W)([1-5])([A-D]?)$/i);
  if (!match) return null;

  const columns = parseInt(match[1], 10);
  const variant = (match[2] || '').toUpperCase();
  const safeWidth = Math.max(0, Number(width) || 0);
  const safeHeight = Math.max(0, Number(height) || 0);
  const halfHeight = Number((safeHeight / 2).toFixed(2));

  // Middle Long Partition: W3D (and W2C / W4D / W5D)
  // Centre partition = 50% of total width; remaining width split equally on left & right
  const isMiddleLong = variant === 'D' || (columns === 2 && variant === 'C');
  if (isMiddleLong) {
    const middleWidth = Number((safeWidth / 2).toFixed(2));
    const sideWidth = Number(((safeWidth - middleWidth) / 2).toFixed(2));
    const cols: WindowPartitionColumn[] =
      columns === 3
        ? [
            {
              column: 1,
              position: 'LEFT',
              width: sideWidth,
              height: safeHeight,
              partitions: [{ partition: 1, width: sideWidth, height: safeHeight }],
            },
            {
              column: 2,
              position: 'MIDDLE',
              width: middleWidth,
              height: safeHeight,
              isMiddleLongPartition: true,
              partitions: [
                { partition: 1, width: middleWidth, height: halfHeight },
                { partition: 2, width: middleWidth, height: halfHeight },
              ],
            },
            {
              column: 3,
              position: 'RIGHT',
              width: sideWidth,
              height: safeHeight,
              partitions: [{ partition: 1, width: sideWidth, height: safeHeight }],
            },
          ]
        : Array.from({ length: columns }, (_, idx) => {
            const isMid = idx === Math.floor(columns / 2);
            const w = isMid ? middleWidth : Number(((safeWidth - middleWidth) / Math.max(1, columns - 1)).toFixed(2));
            return {
              column: idx + 1,
              position: isMid ? 'MIDDLE' : idx < Math.floor(columns / 2) ? 'LEFT' : 'RIGHT',
              width: w,
              height: safeHeight,
              isMiddleLongPartition: isMid,
              partitions: isMid
                ? [
                    { partition: 1, width: w, height: halfHeight },
                    { partition: 2, width: w, height: halfHeight },
                  ]
                : [{ partition: 1, width: w, height: safeHeight }],
            };
          });

    return {
      series,
      partitionType: 'MIDDLE_LONG',
      totalWidth: safeWidth,
      totalHeight: safeHeight,
      totalColumns: columns,
      columnWidth: middleWidth,
      leftWidth: sideWidth,
      middleWidth,
      rightWidth: sideWidth,
      partitionsPerColumn: 2,
      totalPartitions: columns,
      boxPartitionLengthCm: middleWidth,
      boxPartitionQty: 1,
      summaryText: `Left ${sideWidth}cm | Middle Long ${middleWidth}cm | Right ${sideWidth}cm`,
      columns: cols,
    };
  }

  // Middle Partition: W3C, W4C, W5C
  // Equal column width = width / columns; middle columns = Math.max(1, columns - 2)
  const columnWidth = Number((safeWidth / columns).toFixed(2));
  if (variant === 'C') {
    const middleCount = Math.max(1, columns - 2);
    const startMiddle = Math.floor((columns - middleCount) / 2) + 1;
    const cols: WindowPartitionColumn[] = Array.from({ length: columns }, (_, idx) => {
      const colNum = idx + 1;
      const isMid = colNum >= startMiddle && colNum < startMiddle + middleCount;
      return {
        column: colNum,
        width: columnWidth,
        height: safeHeight,
        isMiddlePartition: isMid,
        partitions: isMid
          ? [
              { partition: 1, width: columnWidth, height: halfHeight },
              { partition: 2, width: columnWidth, height: halfHeight },
            ]
          : [{ partition: 1, width: columnWidth, height: safeHeight }],
      };
    });

    const middleTotalWidth = Number((middleCount * columnWidth).toFixed(2));
    const endMiddle = startMiddle + middleCount - 1;
    const colRangeText =
      middleCount === 1 ? `Col #${startMiddle}` : `Cols #${startMiddle}–#${endMiddle}`;

    return {
      series,
      partitionType: 'MIDDLE',
      totalWidth: safeWidth,
      totalHeight: safeHeight,
      totalColumns: columns,
      columnWidth,
      middleWidth: middleTotalWidth,
      partitionsPerColumn: 2,
      totalPartitions: columns,
      boxPartitionLengthCm: columnWidth,
      boxPartitionQty: middleCount,
      summaryText: `Middle ${colRangeText} (${columnWidth}cm × ${middleCount} = ${middleTotalWidth}cm)`,
      columns: cols,
    };
  }

  // Upper (A) / Bottom (B) / Standard: equal columns across full width
  const cols: WindowPartitionColumn[] = [];
  for (let i = 1; i <= columns; i++) {
    cols.push({
      column: i,
      width: columnWidth,
      height: safeHeight,
      partitions: [
        { partition: 1, width: columnWidth, height: halfHeight },
        { partition: 2, width: columnWidth, height: halfHeight },
      ],
    });
  }

  return {
    series,
    partitionType: variant === 'A' ? 'UPPER' : variant === 'B' ? 'BOTTOM' : 'STANDARD',
    totalWidth: safeWidth,
    totalHeight: safeHeight,
    totalColumns: columns,
    columnWidth,
    partitionsPerColumn: 2,
    totalPartitions: columns * 2,
    boxPartitionLengthCm: columnWidth,
    boxPartitionQty: columns,
    summaryText: `${columns} cols • ${columns * 2} sections (${columnWidth}×${halfHeight.toFixed(0)} cm)`,
    columns: cols,
  };
}

export function generateWindowName(
  code: string,
  frameSize = '4"×2½"',
  shutterType: ShutterType = 'with_shutter'
): string {
  const match = code.trim().match(/^(FW|W)(\d+)([A-D]?)$/i);
  if (!match) return 'Invalid Code';

  const prefix = match[1].toUpperCase();
  const panelCount = parseInt(match[2], 10);
  const variant = match[3].toUpperCase();
  const normalizedCode = `${prefix}${panelCount}${variant}`;

  const panel = PANEL_COUNT_WORDS[panelCount] || `${panelCount}`;
  const kindLabel = prefix === 'FW' ? 'French Window' : 'Window';
  const shutterWord = panelCount === 1 ? 'Shutter' : 'Shutters';

  // W2C / FW2C specifically is Middle Long Partition
  const partitionLabel =
    panelCount === 2 && variant === 'C'
      ? 'Middle Long Partition'
      : WINDOW_PARTITION_NAMES[variant] || '';

  let name = `${normalizedCode} (${frameSize}) – ${panel} Panel ${kindLabel}`;

  if (partitionLabel) {
    name += ` With ${partitionLabel}`;
    name += shutterType === 'without_shutter' ? ` Without ${shutterWord}` : ` & ${shutterWord}`;
  } else {
    name += shutterType === 'without_shutter' ? ` Without ${shutterWord}` : ` With ${shutterWord}`;
  }

  return name;
}

export function formatStandardCatalogProductTitle(params: {
  category: 'window' | 'ventilator' | 'kitchen_window' | 'french_window' | 'door_frame';
  code: string;
  panelCount: number;
  shutterType: ShutterType;
  doorSection?: string;
  withSill?: boolean;
}): string {
  const { category, code, panelCount, shutterType, doorSection = '4"x2½"', withSill = false } = params;

  if (category === 'door_frame') {
    const sillLabel = withSill ? ' With Sill' : ' Without Sill';
    const prefix = code === 'MD' ? 'Main Door Frame' : 'Door Frame';
    return `${code} (${doorSection}) – ${prefix}${sillLabel}`;
  }

  if (category === 'ventilator') {
    const shutterLabel = shutterType === 'with_shutter' ? 'With Shutter' : 'Without Shutter';
    const ventDesc =
      code === 'V2'
        ? 'Double Panel Ventilator'
        : code === 'VF'
          ? 'Ventilator with Fan Provision'
          : 'Single Panel Ventilator';
    return `${code} (4"×2½") – ${ventDesc} ${shutterLabel}`;
  }

  if (
    (category === 'window' || category === 'french_window') &&
    /^(?:FW|W)\d+[A-D]?$/i.test(code.trim())
  ) {
    return generateWindowName(code, '4"×2½"', shutterType);
  }

  const normalizedPanels = Math.max(1, panelCount);
  const word = PANEL_COUNT_WORDS[normalizedPanels] || String(normalizedPanels);
  const kindLabel =
    category === 'kitchen_window'
      ? 'Kitchen Window'
      : category === 'french_window'
        ? 'French Window'
        : 'Window';
  const shutterWord = normalizedPanels === 1 ? 'Shutter' : 'Shutters';
  const shutterText = shutterType === 'with_shutter' ? `With ${shutterWord}` : `Without ${shutterWord}`;

  return `${code} (4"×2½") – ${word} Panel ${kindLabel} ${shutterText}`;
}

/**
 * Sample standard mock quotation line items for instant demonstration
 */
export const SAMPLE_QUOTATION_ITEMS = [
  {
    category: 'window' as const,
    code: 'W2',
    title: 'Living Room Double Panel Window',
    panelCount: 2,
    width: 100,
    height: 135,
    shutterType: 'with_shutter' as const,
    ss304Enabled: false,
    ss304Rate: 150,
    accessories: { boxPartition: 1, boxPartitionCm: 50, splitPartition: 0, louverDesign: 0, checkDesign: 0, simpleDesign: 0 },
    quantity: 2,
  },
  {
    category: 'window' as const,
    code: 'W3',
    title: 'Master Bedroom Triple Window',
    panelCount: 3,
    width: 160,
    height: 150,
    shutterType: 'with_shutter' as const,
    ss304Enabled: false,
    ss304Rate: 150,
    accessories: { boxPartition: 0, boxPartitionCm: 50, splitPartition: 2, louverDesign: 0, checkDesign: 0, simpleDesign: 0 },
    quantity: 3,
  },
  {
    category: 'door_frame' as const,
    code: 'DS',
    title: 'Balcony Door Frame (With Sill)',
    panelCount: 1,
    width: 90,
    height: 210,
    shutterType: 'without_shutter' as const,
    doorSection: '4"x2½"',
    withSill: true,
    ss304Enabled: false,
    ss304Rate: 150,
    accessories: { boxPartition: 0, boxPartitionCm: 50, splitPartition: 0, louverDesign: 0, checkDesign: 0, simpleDesign: 0 },
    quantity: 2,
  },
];

/**
 * Calculates financial totals including line item subtotal, total quote percentage adjustment (discount/markup), GST, and advance/balance payment splits.
 */
export function calculateCommercialTotals(
  items: { totalPrice: number; quantity: number }[],
  terms: {
    includeGst: boolean;
    gstRate: number;
    advancePercentage: number;
    balancePercentage?: number;
    adjustmentType?: 'discount' | 'markup';
    adjustmentPercentage?: number;
  }
) {
  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  const adjustmentPercentage = terms.adjustmentPercentage || 0;
  const adjustmentType = terms.adjustmentType || 'discount';

  const adjustmentAmount = adjustmentPercentage > 0
    ? Math.round((subtotal * adjustmentPercentage) / 100)
    : 0;

  const adjustedSubtotal = adjustmentType === 'discount'
    ? subtotal - adjustmentAmount
    : subtotal + adjustmentAmount;

  const gstAmount = terms.includeGst ? Math.round((adjustedSubtotal * terms.gstRate) / 100) : 0;
  const grandTotal = Math.max(0, adjustedSubtotal + gstAmount);

  const advancePercentage = terms.advancePercentage;
  const balancePercentage = 100 - advancePercentage;

  const advanceAmount = Math.round((grandTotal * advancePercentage) / 100);
  const balanceAmount = grandTotal - advanceAmount;

  return {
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
  };
}

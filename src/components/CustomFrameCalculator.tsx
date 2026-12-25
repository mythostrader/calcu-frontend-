import React, { useState, useEffect } from 'react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type { SavedCustomProduct, SavedCustomProductConfig } from '../types/priceMaster';import { NumericInput } from './NumericInput';

import {
  Scale,
  Ruler,
  Layers,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Info,
  Plus,
  Trash2,
  Box,
  Grid,
  Square,
  Wrench,
  Lock,
  Unlock,
  Save,
  BookmarkCheck,
  AlertTriangle,
  X,
  RefreshCw,
} from 'lucide-react';

// FRAME SIDE WEIGHT PER 10 CM
export const FRAME_WEIGHTS: Record<string, number> = {
  '3x2.5': 0.250,
  '4x2.5': 0.275,
  '4x3': 0.300,
  '5x3': 0.330,
  '6x3': 0.360,
  '6x4': 0.425,
  '7x3': 0.390,
  '7x4': 0.450,
  '8x3': 0.390,
  '8x4': 0.482,
  '9x3': 0.420,
  '9x4': 0.510,
  '10x4': 0.540,
};

// BOX + COVERING WEIGHT PER 10 CM
export const BOX_WEIGHTS: Record<string, { box: number; covering: number }> = {
  '3x2.5': { box: 0.230, covering: 0.116 },
  '4x2.5': { box: 0.270, covering: 0.125 },
  '4x3': { box: 0.275, covering: 0.130 },
  '5x3': { box: 0.350, covering: 0.145 },
  '6x4': { box: 0.430, covering: 0.162 },
};

// OUTER PROFILE SIZE IN INCHES (STEP 4)
export const FRAME_OUTER_PROFILES: Record<string, number> = {
  '3x2.5': 2.5,
  '4x2.5': 2.5,
  '4x3': 3,
  '5x3': 3,
  '6x3': 3,
  '6x4': 4,
  '7x3': 3,
  '7x4': 4,
  '8x3': 3,
  '8x4': 4,
  '9x3': 3,
  '9x4': 4,
  '10x4': 4,
};

// CUSTOM KG PRICE VALUE
export const DEFAULT_C_VALUE = 122;

export interface SubLegItem {
  id: string;
  name: string;
  type: 'horizontal' | 'vertical' | 'custom';
  legs: number;
  lengthCm: number;
}

export interface CustomGrillItem {
  id: string;
  name: string;
  rungs: number;
  lengthCm: number;
}

export interface STAShutterResult {
  outerProfileInches: number;
  consideredInches: number;
  deductionCm: number;
  shutterWidth: number;
  shutterHeight: number;
  isCustomWidth?: boolean;
  isCustomHeight?: boolean;
  horizontalLegs: number;
  horizontalLength: number;
  verticalLegs: number;
  verticalLength: number;
  subLegs: Array<{
    id: string;
    name: string;
    type: string;
    legs: number;
    lengthCm: number;
    totalLengthCm: number;
  }>;
  totalSubLegsLength: number;
  totalRunningLength: number;
  length: number;
  xValue: number;
  shutterPrice: number;
}

export interface STABeedingResult {
  outerProfileInches: number;
  consideredInches: number;
  deductionCm: number;
  beedingWidth: number;
  beedingHeight: number;
  isCustomWidth?: boolean;
  isCustomHeight?: boolean;
  horizontalLegs: number;
  horizontalLength: number;
  verticalLegs: number;
  verticalLength: number;
  subLegs: Array<{
    id: string;
    name: string;
    type: string;
    legs: number;
    lengthCm: number;
    totalLengthCm: number;
  }>;
  totalSubLegsLength: number;
  totalRunningLength: number;
  beedingLength: number;
  xValue: number;
  beedingPrice: number;
}

export interface STAScrewResult {
  outerProfileInches: number;
  consideredSize: number;
  deductionPerSide: number;
  totalDeduction: number;
  shutterWidth: number;
  shutterHeight: number;
  isCustomWidth?: boolean;
  isCustomHeight?: boolean;
  horizontalLegs: number;
  horizontalLength: number;
  verticalLegs: number;
  verticalLength: number;
  subLegs: Array<{
    id: string;
    name: string;
    type: string;
    legs: number;
    lengthCm: number;
    totalLengthCm: number;
  }>;
  totalSubLegsLength: number;
  totalRunningLength: number;
  screwsPerMeter: number;
  totalScrews: number;
  xValue: number;
  screwPrice: number;
}

export interface STA12mmBeedingResult {
  outerProfileInches: number;
  consideredFrameSize: number;
  frameDeduction: number;
  boxCount: number;
  boxDeduction: number;
  finalWidth: number;
  finalHeight: number;
  isCustomWidth?: boolean;
  isCustomHeight?: boolean;
  horizontalLegs: number;
  horizontalLength: number;
  verticalLegs: number;
  verticalLength: number;
  subLegs: Array<{
    id: string;
    name: string;
    type: string;
    legs: number;
    lengthCm: number;
    totalLengthCm: number;
  }>;
  totalSubLegsLength: number;
  totalRunningLength: number;
  length: number;
  xValue: number;
  price: number;
}

// STEP 8 PIPE RATES
export const DEFAULT_PIPE_RATES: Record<string, number> = {
  '20x20 GP PIPE': 0,
  '25x25 GP PIPE': 0,
  '30x30 GP PIPE': 0,
  '40x20 GP PIPE': 0,
};

export interface STAPipeResult {
  windowWidth: number;
  windowHeight: number;
  frameOuterSize: number;
  consideredFrameSize: number;
  widthDeduction: number;
  heightDeduction: number;
  finalWidth: number;
  finalHeight: number;
  isCustomWidth?: boolean;
  isCustomHeight?: boolean;
  horizontalCount: number;
  verticalCount: number;
  horizontalLength: number;
  verticalLength: number;
  subLegs: Array<{
    id: string;
    name: string;
    type: string;
    legs: number;
    lengthCm: number;
    totalLengthCm: number;
  }>;
  totalSubLegsLength: number;
  totalLengthCm: number;
  totalLengthMetres: number;
  pipeCategory: string;
  xValue: number;
  totalPrice: number;
}

export interface STAHookAndStopperResult {
  hook: {
    qty: number;
    xValue: number;
    amount: number;
  };
  stopper: {
    qty: number;
    xValue: number;
    amount: number;
  };
  handle: {
    qty: number;
    xValue: number;
    amount: number;
  };
  lock: {
    qty: number;
    xValue: number;
    amount: number;
  };
  towerBolt: {
    qty: number;
    xValue: number;
    amount: number;
  };
  grandTotal: number;
}

export interface HingeCategoryItem {
  id: string;
  category: string;
  qty: number;
  xValue: number;
  amount: number;
}

export interface STAHingesResult {
  hinges: HingeCategoryItem[];
  grandTotal: number;
}

export interface STAHoleResult {
  numberOfHoles: number;
  numberOfRungs: number;
  xValue: number;
  holeAmount: number;
}

export interface STALabourResult {
  weldingLabour: number;
  puttyPaintingPercentage: number;
  puttyPaintingLabour: number;
  totalLabour: number;
}

export interface STAPattaResult {
  lengthCm: number;
  pieces: number;
  totalLengthCm: number;
  units600cm: number;
  xValue: number;
  pattaCost: number;
}

export interface STAResult {
  windowSize: string;
  frameSize: string;
  step1Frame: {
    totalLength: number;
    units10cm: number;
    rate: number;
    weight: number;
  };
  step2Box: {
    pieces: number;
    individualLengths: number[];
    totalLength: number;
    boxRate: number;
    coveringRate: number;
    actualBoxRate: number;
    weight: number;
  };
  totalWeight: number;
  weightPrice: number;
  step3Grill: {
    windowWidth: number;
    rungLengthCm: number;
    numberOfRungs: number;
    mainLengthCm: number;
    customPieces: Array<{
      id: string;
      name: string;
      rungs: number;
      lengthCm: number;
      totalLengthCm: number;
    }>;
    totalCustomLengthCm: number;
    totalLengthCm: number;
    grillLength: number;
    xValue: number;
    grillPrice: number;
  };
  step4Shutter?: STAShutterResult;
  step5Beeding?: STABeedingResult;
  step6Screws?: STAScrewResult;
  step7_12mmBeeding?: STA12mmBeedingResult;
  step8Pipe?: STAPipeResult;
  step9HookAndStopper?: STAHookAndStopperResult;
  step10Hinges?: STAHingesResult;
  step11Hole?: STAHoleResult;
  step12Labour?: STALabourResult;
  step13Patta?: STAPattaResult;
  subtotalPrice: number;
  costingPercentage: number;
  costingAmount: number;
  finalPrice: number;
}

// ============================================
// STEP 5 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculateBeeding({
  windowWidth,
  windowHeight,
  frameSize,
  horizontalLegs,
  verticalLegs,
  xValue = 0,
}: {
  windowWidth: number;
  windowHeight: number;
  frameSize: string;
  horizontalLegs: number;
  verticalLegs: number;
  xValue?: number;
}) {
  const outerInches = FRAME_OUTER_PROFILES[frameSize];

  if (outerInches === undefined) {
    throw new Error('Invalid frame size');
  }

  if (
    windowWidth <= 0 ||
    windowHeight <= 0 ||
    horizontalLegs < 0 ||
    verticalLegs < 0 ||
    xValue < 0
  ) {
    throw new Error('Invalid calculation inputs');
  }

  // Rule: We deduct 0.5 inch from the outer frame measurement before calculating the size.
  // Actual 2.5" -> Considered 2", 3" -> 2.5", 4" -> 3.5", etc.
  const consideredInches = Math.max(0, outerInches - 0.5);

  // Step 1: Frame deduction (cm) = consideredInches * 2 * 2.54
  const deduction = consideredInches * 2 * 2.54;

  // Step 2: Beeding dimensions
  const beedingWidth = windowWidth - deduction;
  const beedingHeight = windowHeight - deduction;

  if (beedingWidth <= 0 || beedingHeight <= 0) {
    throw new Error('Beeding dimensions must be positive');
  }

  // Step 3: Running length
  const horizontalLength = beedingWidth * horizontalLegs;
  const verticalLength = beedingHeight * verticalLegs;

  const totalRunningLength = horizontalLength + verticalLength;

  // Step 4: Beeding length
  const beedingLength = totalRunningLength / 600;

  // Step 5: Beeding price
  const beedingPrice = beedingLength * xValue;

  return {
    windowSize: `${windowWidth} x ${windowHeight}`,
    frameSize,
    outerProfileInches: outerInches,
    consideredInches,
    deduction: Number(deduction.toFixed(2)),
    beedingWidth: Number(beedingWidth.toFixed(2)),
    beedingHeight: Number(beedingHeight.toFixed(2)),
    horizontalLegs,
    verticalLegs,
    horizontalLength: Number(horizontalLength.toFixed(2)),
    verticalLength: Number(verticalLength.toFixed(2)),
    totalRunningLength: Number(totalRunningLength.toFixed(2)),
    beedingLength: Number(beedingLength.toFixed(4)),
    xValue,
    beedingPrice: Number(beedingPrice.toFixed(2)),
  };
}

// ============================================
// STEP 6 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculateScrews({
  windowWidth,
  windowHeight,
  outerFrameSize,
  horizontalLegs,
  verticalLegs,
  xValue = 0,
}: {
  windowWidth: number;
  windowHeight: number;
  outerFrameSize: number;
  horizontalLegs: number;
  verticalLegs: number;
  xValue?: number;
}) {
  // ST-A outer frame deduction rule
  const consideredSize = outerFrameSize - 0.5;

  // Convert inches to cm
  const deductionPerSide = consideredSize * 2.54;
  const totalDeduction = deductionPerSide * 2;

  // Shutter dimensions
  const shutterWidth = windowWidth - totalDeduction;
  const shutterHeight = windowHeight - totalDeduction;

  if (shutterWidth <= 0 || shutterHeight <= 0) {
    throw new Error('Invalid shutter dimensions');
  }

  // Total running length
  const horizontalLength = shutterWidth * horizontalLegs;
  const verticalLength = shutterHeight * verticalLegs;

  const totalRunningLength = horizontalLength + verticalLength;

  // Screw quantity: 10 screws per meter
  const totalScrews = (totalRunningLength / 100) * 10;

  // Final screw price
  const screwPrice = totalScrews * xValue;

  return {
    windowSize: `${windowWidth} x ${windowHeight}`,
    consideredFrameSize: consideredSize,
    deductionPerSide: Number(deductionPerSide.toFixed(2)),
    totalDeduction: Number(totalDeduction.toFixed(2)),
    shutterWidth: Number(shutterWidth.toFixed(2)),
    shutterHeight: Number(shutterHeight.toFixed(2)),
    horizontalLength: Number(horizontalLength.toFixed(2)),
    verticalLength: Number(verticalLength.toFixed(2)),
    totalRunningLength: Number(totalRunningLength.toFixed(2)),
    totalScrews: Number(totalScrews.toFixed(2)),
    xValue,
    screwPrice: Number(screwPrice.toFixed(2)),
  };
}

// ============================================
// STEP 7 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculate12mmBeeding({
  width,
  height,
  frameOuterSize,
  boxCount = 0,
  horizontalLegs = 0,
  verticalLegs = 0,
  xValue = null,
}: {
  width: number;
  height: number;
  frameOuterSize: number;
  boxCount?: number;
  horizontalLegs?: number;
  verticalLegs?: number;
  xValue?: number | null;
}) {
  // Validate inputs
  if (
    width <= 0 ||
    height <= 0 ||
    frameOuterSize <= 0 ||
    boxCount < 0 ||
    horizontalLegs < 0 ||
    verticalLegs < 0
  ) {
    throw new Error('Invalid dimensions or counts');
  }

  // Convert inches to cm
  const inchToCm = 2.54;

  // Main frame deduction
  const consideredFrameSize = frameOuterSize - 0.5;
  const frameDeduction = consideredFrameSize * 2 * inchToCm;

  // BOX deduction: 2.0 inches per BOX, width only
  const boxDeduction = boxCount * 2.0 * inchToCm;

  // Final dimensions
  const finalWidth = width - frameDeduction - boxDeduction;
  const finalHeight = height - frameDeduction;

  if (finalWidth <= 0 || finalHeight <= 0) {
    throw new Error('Final dimensions must be positive');
  }

  // Running length
  const horizontalLength = finalWidth * horizontalLegs;
  const verticalLength = finalHeight * verticalLegs;

  const totalRunningLength = horizontalLength + verticalLength;

  // Length calculation
  const length = totalRunningLength / 600;

  // Price only when X value is supplied
  const price = xValue == null ? null : length * xValue;

  return {
    consideredFrameSize,
    frameDeduction: Number(frameDeduction.toFixed(2)),
    boxDeduction: Number(boxDeduction.toFixed(2)),
    finalWidth: Number(finalWidth.toFixed(2)),
    finalHeight: Number(finalHeight.toFixed(2)),
    horizontalLength: Number(horizontalLength.toFixed(2)),
    verticalLength: Number(verticalLength.toFixed(2)),
    totalRunningLength: Number(totalRunningLength.toFixed(2)),
    length: Number(length.toFixed(4)),
    xValue,
    price: price == null ? null : Number(price.toFixed(2)),
  };
}

// ============================================
// STEP 8 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculatePipe({
  width,
  height,
  frameOuterSize,
  horizontalCount,
  verticalCount,
  pipeCategory,
  pipeRates,
}: {
  width: number;
  height: number;
  frameOuterSize: number;
  horizontalCount: number;
  verticalCount: number;
  pipeCategory: string;
  pipeRates: Record<string, number>;
}) {
  // Validate input
  if (
    width <= 0 ||
    height <= 0 ||
    frameOuterSize <= 0 ||
    horizontalCount < 0 ||
    verticalCount < 0
  ) {
    throw new Error('Invalid dimensions or pipe counts');
  }

  // Frame deduction only
  const consideredFrameSize = frameOuterSize - 0.5;
  const deduction = consideredFrameSize * 2 * 2.54;

  const finalWidth = width - deduction;
  const finalHeight = height - deduction;

  if (finalWidth <= 0 || finalHeight <= 0) {
    throw new Error('Invalid final dimensions');
  }

  // Pipe running length
  const horizontalLength = finalWidth * horizontalCount;
  const verticalLength = finalHeight * verticalCount;

  const totalLengthCm = horizontalLength + verticalLength;
  const totalLengthMetres = totalLengthCm / 100;

  // Select pipe category and its X value
  const xValue = pipeRates[pipeCategory];

  if (xValue === undefined || xValue === null) {
    throw new Error('Select a valid pipe category');
  }

  // Final price
  const totalPrice = totalLengthMetres * xValue;

  return {
    windowWidth: width,
    windowHeight: height,
    frameOuterSize,
    consideredFrameSize,
    widthDeduction: Number(deduction.toFixed(2)),
    heightDeduction: Number(deduction.toFixed(2)),
    finalWidth: Number(finalWidth.toFixed(2)),
    finalHeight: Number(finalHeight.toFixed(2)),
    horizontalCount,
    verticalCount,
    horizontalLength: Number(horizontalLength.toFixed(2)),
    verticalLength: Number(verticalLength.toFixed(2)),
    totalLengthCm: Number(totalLengthCm.toFixed(2)),
    totalLengthMetres: Number(totalLengthMetres.toFixed(3)),
    pipeCategory,
    xValue,
    totalPrice: Number(totalPrice.toFixed(2)),
  };
}

// ============================================
// STEP 9 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculateHookAndStopper({
  hookQty = 0,
  hookXValue = 0,
  stopperQty = 0,
  stopperXValue = 0,
  handleQty = 0,
  handleXValue = 0,
  lockQty = 0,
  lockXValue = 0,
  towerBoltQty = 0,
  towerBoltXValue = 0,
}: {
  hookQty: number;
  hookXValue: number;
  stopperQty: number;
  stopperXValue: number;
  handleQty?: number;
  handleXValue?: number;
  lockQty?: number;
  lockXValue?: number;
  towerBoltQty?: number;
  towerBoltXValue?: number;
}): STAHookAndStopperResult {
  if (
    hookQty < 0 ||
    hookXValue < 0 ||
    stopperQty < 0 ||
    stopperXValue < 0 ||
    handleQty < 0 ||
    handleXValue < 0 ||
    lockQty < 0 ||
    lockXValue < 0 ||
    towerBoltQty < 0 ||
    towerBoltXValue < 0
  ) {
    throw new Error('Invalid hardware quantities or rates');
  }

  // Separate calculations
  const hookAmount = hookQty * hookXValue;
  const stopperAmount = stopperQty * stopperXValue;
  const handleAmount = handleQty * handleXValue;
  const lockAmount = lockQty * lockXValue;
  const towerBoltAmount = towerBoltQty * towerBoltXValue;

  // Combined total
  const grandTotal = hookAmount + stopperAmount + handleAmount + lockAmount + towerBoltAmount;

  return {
    hook: {
      qty: hookQty,
      xValue: hookXValue,
      amount: Number(hookAmount.toFixed(2)),
    },
    stopper: {
      qty: stopperQty,
      xValue: stopperXValue,
      amount: Number(stopperAmount.toFixed(2)),
    },
    handle: {
      qty: handleQty,
      xValue: handleXValue,
      amount: Number(handleAmount.toFixed(2)),
    },
    lock: {
      qty: lockQty,
      xValue: lockXValue,
      amount: Number(lockAmount.toFixed(2)),
    },
    towerBolt: {
      qty: towerBoltQty,
      xValue: towerBoltXValue,
      amount: Number(towerBoltAmount.toFixed(2)),
    },
    grandTotal: Number(grandTotal.toFixed(2)),
  };
}

// ============================================
// STEP 10 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculateHinges(
  hingeCategories: Array<{ category: string; qty: number; xValue: number }>
): {
  hinges: Array<{ category: string; qty: number; xValue: number; amount: number }>;
  grandTotal: number;
} {
  let grandTotal = 0;

  const results = (hingeCategories || []).map((hinge) => {
    const qty = Math.max(0, hinge.qty || 0);
    const xValue = Math.max(0, hinge.xValue || 0);
    const amount = qty * xValue;
    grandTotal += amount;

    return {
      category: hinge.category,
      qty,
      xValue,
      amount: Number(amount.toFixed(2)),
    };
  });

  return {
    hinges: results,
    grandTotal: Number(grandTotal.toFixed(2)),
  };
}

// ============================================
// STEP 11 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculateHole(
  numberOfHoles: number = 0,
  numberOfRungs: number = 0,
  xValue: number = 0
): STAHoleResult {
  if (numberOfHoles < 0 || numberOfRungs < 0 || xValue < 0) {
    throw new Error('Invalid hole calculation inputs: holes, rungs, and X value must be non-negative');
  }

  const holeAmount = numberOfHoles * numberOfRungs * xValue;

  return {
    numberOfHoles,
    numberOfRungs,
    xValue,
    holeAmount: Number(holeAmount.toFixed(2)),
  };
}

// ============================================
// STEP 12 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculateLabour(weldingLabour: number = 0): STALabourResult {
  if (weldingLabour < 0) {
    throw new Error('Invalid welding labour: value must be non-negative');
  }

  const puttyPaintingPercentage = 40;
  const puttyPaintingLabour = weldingLabour * 0.40;
  const totalLabour = weldingLabour + puttyPaintingLabour;

  return {
    weldingLabour: Number(weldingLabour.toFixed(2)),
    puttyPaintingPercentage,
    puttyPaintingLabour: Number(puttyPaintingLabour.toFixed(2)),
    totalLabour: Number(totalLabour.toFixed(2)),
  };
}

// ============================================
// STEP 13 STANDALONE CALCULATION (USER FUNCTION)
// ============================================
export function calculatePatta(length: number, xValue: number): number {
  if (length < 0 || xValue < 0) {
    throw new Error('Invalid patta calculation inputs: length and X value must be non-negative');
  }
  return (length / 600) * xValue;
}

export function calculatePattaDetailed(
  lengthCm: number = 0,
  pieces: number = 1,
  xValue: number = 0
): STAPattaResult {
  if (lengthCm < 0 || pieces < 0 || xValue < 0) {
    throw new Error('Invalid patta calculation inputs: length, pieces, and X value must be non-negative');
  }

  const totalLengthCm = lengthCm * pieces;
  const units600cm = totalLengthCm / 600;
  const pattaCost = calculatePatta(totalLengthCm, xValue);

  return {
    lengthCm: Number(lengthCm.toFixed(2)),
    pieces,
    totalLengthCm: Number(totalLengthCm.toFixed(2)),
    units600cm: Number(units600cm.toFixed(4)),
    xValue,
    pattaCost: Number(pattaCost.toFixed(2)),
  };
}

export function calculateSTA({
  width,
  height,
  frameSize,
  boxLengths = [],
  grillRungs = 0,
  grillRungLength,
  customGrillPieces = [],
  grillXValue = 0,
  cValue = DEFAULT_C_VALUE,
  shutterEnabled = true,
  horizontalLegs = 2,
  verticalLegs = 6,
  subLegs = [],
  shutterXValue = 200,
  customShutterWidth,
  customShutterHeight,
  beedingEnabled = true,
  beedingHorizontalLegs = 2,
  beedingVerticalLegs = 6,
  beedingSubLegs = [],
  beedingXValue = 150,
  customBeedingWidth,
  customBeedingHeight,
  screwsEnabled = true,
  screwHorizontalLegs = 2,
  screwVerticalLegs = 6,
  screwSubLegs = [],
  screwXValue = 0,
  screwsPerMeter = 10,
  beeding12mmEnabled = false,
  beeding12mmBoxCount,
  beeding12mmHorizontalLegs = 2,
  beeding12mmVerticalLegs = 8,
  beeding12mmSubLegs = [],
  beeding12mmXValue = 0,
  custom12mmWidth,
  custom12mmHeight,
  pipeEnabled = false,
  pipeCategory = '20x20 GP PIPE',
  pipeHorizontalCount = 2,
  pipeVerticalCount = 2,
  pipeSubLegs = [],
  pipeRate,
  pipeRates = DEFAULT_PIPE_RATES,
  customPipeWidth,
  customPipeHeight,
  hookAndStopperEnabled = false,
  hookQty = 0,
  hookXValue = 0,
  stopperQty = 0,
  stopperXValue = 0,
  handleQty = 0,
  handleXValue = 0,
  lockQty = 0,
  lockXValue = 0,
  towerBoltQty = 0,
  towerBoltXValue = 0,
  hingesEnabled = false,
  hingeCategories = [],
  holeEnabled = false,
  numberOfHoles = 2,
  holeRungs,
  holeXValue = 0,
  labourEnabled = false,
  weldingLabour = 0,
  pattaEnabled = false,
  pattaLength,
  pattaPieces = 1,
  pattaXValue = 200,
  costingPercentage = 0,
}: {
  width: number;
  height: number;
  frameSize: string;
  boxLengths?: number[];
  grillRungs?: number;
  grillRungLength?: number;
  customGrillPieces?: CustomGrillItem[];
  grillXValue?: number;
  cValue?: number;
  shutterEnabled?: boolean;
  horizontalLegs?: number;
  verticalLegs?: number;
  subLegs?: SubLegItem[];
  shutterXValue?: number;
  customShutterWidth?: number;
  customShutterHeight?: number;
  beedingEnabled?: boolean;
  beedingHorizontalLegs?: number;
  beedingVerticalLegs?: number;
  beedingSubLegs?: SubLegItem[];
  beedingXValue?: number;
  customBeedingWidth?: number;
  customBeedingHeight?: number;
  screwsEnabled?: boolean;
  screwHorizontalLegs?: number;
  screwVerticalLegs?: number;
  screwSubLegs?: SubLegItem[];
  screwXValue?: number;
  screwsPerMeter?: number;
  beeding12mmEnabled?: boolean;
  beeding12mmBoxCount?: number;
  beeding12mmHorizontalLegs?: number;
  beeding12mmVerticalLegs?: number;
  beeding12mmSubLegs?: SubLegItem[];
  beeding12mmXValue?: number;
  custom12mmWidth?: number;
  custom12mmHeight?: number;
  pipeEnabled?: boolean;
  pipeCategory?: string;
  pipeHorizontalCount?: number;
  pipeVerticalCount?: number;
  pipeSubLegs?: SubLegItem[];
  pipeRate?: number;
  pipeRates?: Record<string, number>;
  customPipeWidth?: number;
  customPipeHeight?: number;
  hookAndStopperEnabled?: boolean;
  hookQty?: number;
  hookXValue?: number;
  stopperQty?: number;
  stopperXValue?: number;
  handleQty?: number;
  handleXValue?: number;
  lockQty?: number;
  lockXValue?: number;
  towerBoltQty?: number;
  towerBoltXValue?: number;
  hingesEnabled?: boolean;
  hingeCategories?: Array<{ id?: string; category: string; qty: number; xValue: number }>;
  holeEnabled?: boolean;
  numberOfHoles?: number;
  holeRungs?: number;
  holeXValue?: number;
  labourEnabled?: boolean;
  weldingLabour?: number;
  pattaEnabled?: boolean;
  pattaLength?: number;
  pattaPieces?: number;
  pattaXValue?: number;
  costingPercentage?: number;
}): STAResult {
  // VALIDATION
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error('Invalid window dimensions');
  }

  if (
    !Number.isFinite(grillRungs) ||
    grillRungs < 0 ||
    !Number.isFinite(grillXValue) ||
    grillXValue < 0
  ) {
    throw new Error('Invalid grill details: rungs and X value must be positive numbers');
  }

  if (!Number.isFinite(cValue) || cValue < 0) {
    throw new Error('Invalid C value');
  }

  const sideRate = FRAME_WEIGHTS[frameSize];
  const boxRate = BOX_WEIGHTS[frameSize];

  if (sideRate === undefined) {
    throw new Error('Frame size not found');
  }

  if (boxLengths.length > 0 && !boxRate) {
    throw new Error(`BOX rate not available for frame size "${frameSize}". Box rates are available for: ${Object.keys(BOX_WEIGHTS).join(', ')}`);
  }

  // ========================================
  // STEP 1: FRAME WEIGHT
  // ========================================
  const frameLength = 2 * (width + height);
  const frameUnits = frameLength / 10;
  const frameWeight = frameUnits * sideRate;

  // ========================================
  // STEP 2: BOX WEIGHT
  // ========================================
  const actualBoxRate = boxRate
    ? boxRate.box + boxRate.covering
    : 0;

  const totalBoxLength = boxLengths.reduce((total, length) => {
    if (!Number.isFinite(length) || length <= 0) {
      throw new Error('Invalid BOX length: all pieces must have positive length');
    }
    return total + length;
  }, 0);

  const boxUnits = totalBoxLength / 10;
  const boxWeight = boxUnits * actualBoxRate;

  // ========================================
  // TOTAL FRAME + BOX WEIGHT & WEIGHT PRICE
  // ========================================
  const totalWeight = frameWeight + boxWeight;
  const weightPrice = totalWeight * cValue;

  // ========================================
  // STEP 3: WINDOW GRILL (WITH CUSTOM CM & PIECES)
  // ========================================
  const effectiveRungLength =
    Number.isFinite(grillRungLength) && (grillRungLength as number) > 0
      ? (grillRungLength as number)
      : width;
  const mainGrillLengthCm = effectiveRungLength * grillRungs;

  const calculatedCustomGrill = (customGrillPieces || []).map((item) => {
    const rungsCount = Math.max(0, item.rungs || 0);
    const lenCm = Math.max(0, item.lengthCm || 0);
    const totalLen = rungsCount * lenCm;
    return {
      id: item.id,
      name: item.name,
      rungs: rungsCount,
      lengthCm: lenCm,
      totalLengthCm: Number(totalLen.toFixed(2)),
    };
  });

  const totalCustomGrillLengthCm = calculatedCustomGrill.reduce((sum, item) => sum + item.totalLengthCm, 0);
  const totalGrillLengthCm = mainGrillLengthCm + totalCustomGrillLengthCm;
  const grillLength = totalGrillLengthCm / 600;
  const grillPrice = grillLength * grillXValue;

  // ========================================
  // STEP 4: SHUTTER CALCULATION WITH SUB LEGS
  // ========================================
  let step4Shutter: STAShutterResult | undefined = undefined;
  let shutterPrice = 0;

  if (shutterEnabled) {
    const outerInches = FRAME_OUTER_PROFILES[frameSize];

    if (outerInches === undefined) {
      throw new Error(`Outer profile size not defined for frame size "${frameSize}"`);
    }

    if (horizontalLegs < 0 || verticalLegs < 0 || shutterXValue < 0) {
      throw new Error('Invalid shutter inputs: legs and X value must be non-negative');
    }

    // Rule: We deduct 0.5 inch from the outer frame measurement before calculating the shutter size.
    // Actual 2.5" -> Considered 2", 3" -> 2.5", 4" -> 3.5", 5" -> 4.5", 6" -> 5.5", 7" -> 6.5"
    const consideredInches = Math.max(0, outerInches - 0.5);
    const deduction = consideredInches * 2 * 2.54;
    const formulaShutterWidth = width - deduction;
    const formulaShutterHeight = height - deduction;
    const shutterWidth = customShutterWidth !== undefined && customShutterWidth > 0 ? customShutterWidth : formulaShutterWidth;
    const shutterHeight = customShutterHeight !== undefined && customShutterHeight > 0 ? customShutterHeight : formulaShutterHeight;

    if (shutterWidth <= 0 || shutterHeight <= 0) {
      throw new Error(`Window dimensions (${width}×${height} cm) are too small for considered ${consideredInches}" frame deduction (${deduction.toFixed(2)} cm)`);
    }

    const horizontalLength = horizontalLegs * shutterWidth;
    const verticalLength = verticalLegs * shutterHeight;

    // Sub legs calculation
    const calculatedSubLegs = (subLegs || []).map((sub) => {
      const legCount = Math.max(0, sub.legs || 0);
      const legLen = Math.max(0, sub.lengthCm || 0);
      const totalLen = legCount * legLen;
      return {
        id: sub.id,
        name: sub.name,
        type: sub.type,
        legs: legCount,
        lengthCm: legLen,
        totalLengthCm: Number(totalLen.toFixed(2)),
      };
    });

    const totalSubLegsLength = calculatedSubLegs.reduce((sum, item) => sum + item.totalLengthCm, 0);

    const totalRunningLength = horizontalLength + verticalLength + totalSubLegsLength;
    const length = totalRunningLength / 600;
    shutterPrice = length * shutterXValue;

    step4Shutter = {
      outerProfileInches: outerInches,
      consideredInches,
      deductionCm: Number(deduction.toFixed(2)),
      shutterWidth: Number(shutterWidth.toFixed(2)),
      shutterHeight: Number(shutterHeight.toFixed(2)),
      isCustomWidth: customShutterWidth !== undefined && customShutterWidth > 0,
      isCustomHeight: customShutterHeight !== undefined && customShutterHeight > 0,
      horizontalLegs,
      horizontalLength: Number(horizontalLength.toFixed(2)),
      verticalLegs,
      verticalLength: Number(verticalLength.toFixed(2)),
      subLegs: calculatedSubLegs,
      totalSubLegsLength: Number(totalSubLegsLength.toFixed(2)),
      totalRunningLength: Number(totalRunningLength.toFixed(2)),
      length: Number(length.toFixed(4)),
      xValue: shutterXValue,
      shutterPrice: Number(shutterPrice.toFixed(2)),
    };
  }

  // ========================================
  // STEP 5: BEEDING CALCULATION WITH SUB LEGS
  // ========================================
  let step5Beeding: STABeedingResult | undefined = undefined;
  let beedingPrice = 0;

  if (beedingEnabled) {
    const outerInches = FRAME_OUTER_PROFILES[frameSize];

    if (outerInches === undefined) {
      throw new Error(`Outer profile size not defined for frame size "${frameSize}"`);
    }

    if (beedingHorizontalLegs < 0 || beedingVerticalLegs < 0 || beedingXValue < 0) {
      throw new Error('Invalid beeding inputs: legs and X value must be non-negative');
    }

    // Rule: We deduct 0.5 inch from the outer frame measurement before calculating the beeding size.
    // Actual 2.5" -> Considered 2", 3" -> 2.5", 4" -> 3.5", 5" -> 4.5", 6" -> 5.5", 7" -> 6.5"
    const consideredInches = Math.max(0, outerInches - 0.5);
    const deduction = consideredInches * 2 * 2.54;
    const formulaBeedingWidth = width - deduction;
    const formulaBeedingHeight = height - deduction;
    const beedingWidth = customBeedingWidth !== undefined && customBeedingWidth > 0 ? customBeedingWidth : formulaBeedingWidth;
    const beedingHeight = customBeedingHeight !== undefined && customBeedingHeight > 0 ? customBeedingHeight : formulaBeedingHeight;

    if (beedingWidth <= 0 || beedingHeight <= 0) {
      throw new Error(`Window dimensions (${width}×${height} cm) are too small for considered ${consideredInches}" frame deduction (${deduction.toFixed(2)} cm)`);
    }

    const horizontalLength = beedingHorizontalLegs * beedingWidth;
    const verticalLength = beedingVerticalLegs * beedingHeight;

    // Sub legs calculation
    const calculatedSubLegs = (beedingSubLegs || []).map((sub) => {
      const legCount = Math.max(0, sub.legs || 0);
      const legLen = Math.max(0, sub.lengthCm || 0);
      const totalLen = legCount * legLen;
      return {
        id: sub.id,
        name: sub.name,
        type: sub.type,
        legs: legCount,
        lengthCm: legLen,
        totalLengthCm: Number(totalLen.toFixed(2)),
      };
    });

    const totalSubLegsLength = calculatedSubLegs.reduce((sum, item) => sum + item.totalLengthCm, 0);

    const totalRunningLength = horizontalLength + verticalLength + totalSubLegsLength;
    const beedingLength = totalRunningLength / 600;
    beedingPrice = beedingLength * beedingXValue;

    step5Beeding = {
      outerProfileInches: outerInches,
      consideredInches,
      deductionCm: Number(deduction.toFixed(2)),
      beedingWidth: Number(beedingWidth.toFixed(2)),
      beedingHeight: Number(beedingHeight.toFixed(2)),
      isCustomWidth: customBeedingWidth !== undefined && customBeedingWidth > 0,
      isCustomHeight: customBeedingHeight !== undefined && customBeedingHeight > 0,
      horizontalLegs: beedingHorizontalLegs,
      horizontalLength: Number(horizontalLength.toFixed(2)),
      verticalLegs: beedingVerticalLegs,
      verticalLength: Number(verticalLength.toFixed(2)),
      subLegs: calculatedSubLegs,
      totalSubLegsLength: Number(totalSubLegsLength.toFixed(2)),
      totalRunningLength: Number(totalRunningLength.toFixed(2)),
      beedingLength: Number(beedingLength.toFixed(4)),
      xValue: beedingXValue,
      beedingPrice: Number(beedingPrice.toFixed(2)),
    };
  }

  // ========================================
  // STEP 6: SCREWS CALCULATION WITH SUB LEGS
  // ========================================
  let step6Screws: STAScrewResult | undefined = undefined;
  let screwPrice = 0;

  if (screwsEnabled) {
    const outerInches = FRAME_OUTER_PROFILES[frameSize];

    if (outerInches === undefined) {
      throw new Error(`Outer profile size not defined for frame size "${frameSize}"`);
    }

    if (screwHorizontalLegs < 0 || screwVerticalLegs < 0 || screwXValue < 0) {
      throw new Error('Invalid screws inputs: legs and X value must be non-negative');
    }

    // ST-A outer frame deduction rule
    const consideredSize = outerInches - 0.5;

    // Convert inches to cm
    const deductionPerSide = consideredSize * 2.54;
    const totalDeduction = deductionPerSide * 2;

    // Shutter dimensions
    const shutterWidth = width - totalDeduction;
    const shutterHeight = height - totalDeduction;

    if (shutterWidth <= 0 || shutterHeight <= 0) {
      throw new Error(`Window dimensions (${width}×${height} cm) are too small for considered ${consideredSize}" frame deduction (${totalDeduction.toFixed(2)} cm)`);
    }

    // Total running length
    const horizontalLength = screwHorizontalLegs * shutterWidth;
    const verticalLength = screwVerticalLegs * shutterHeight;

    // Sub legs calculation
    const calculatedSubLegs = (screwSubLegs || []).map((sub) => {
      const legCount = Math.max(0, sub.legs || 0);
      const legLen = Math.max(0, sub.lengthCm || 0);
      const totalLen = legCount * legLen;
      return {
        id: sub.id,
        name: sub.name,
        type: sub.type,
        legs: legCount,
        lengthCm: legLen,
        totalLengthCm: Number(totalLen.toFixed(2)),
      };
    });

    const totalSubLegsLength = calculatedSubLegs.reduce((sum, item) => sum + item.totalLengthCm, 0);
    const totalRunningLength = horizontalLength + verticalLength + totalSubLegsLength;

    // Screw quantity: 10 screws per meter = (totalRunningLength / 100) * 10
    const spm = screwsPerMeter > 0 ? screwsPerMeter : 10;
    const totalScrews = (totalRunningLength / 100) * spm;

    // Final screw price
    screwPrice = totalScrews * screwXValue;

    step6Screws = {
      outerProfileInches: outerInches,
      consideredSize,
      deductionPerSide: Number(deductionPerSide.toFixed(2)),
      totalDeduction: Number(totalDeduction.toFixed(2)),
      shutterWidth: Number(shutterWidth.toFixed(2)),
      shutterHeight: Number(shutterHeight.toFixed(2)),
      horizontalLegs: screwHorizontalLegs,
      horizontalLength: Number(horizontalLength.toFixed(2)),
      verticalLegs: screwVerticalLegs,
      verticalLength: Number(verticalLength.toFixed(2)),
      subLegs: calculatedSubLegs,
      totalSubLegsLength: Number(totalSubLegsLength.toFixed(2)),
      totalRunningLength: Number(totalRunningLength.toFixed(2)),
      screwsPerMeter: spm,
      totalScrews: Number(totalScrews.toFixed(2)),
      xValue: screwXValue,
      screwPrice: Number(screwPrice.toFixed(2)),
    };
  }

  // ========================================
  // STEP 7: 12MM BEEDING CALCULATION WITH SUB LEGS
  // ========================================
  let step7_12mmBeeding: STA12mmBeedingResult | undefined = undefined;
  let beeding12mmPrice = 0;

  if (beeding12mmEnabled) {
    const outerInches = FRAME_OUTER_PROFILES[frameSize];

    if (outerInches === undefined) {
      throw new Error(`Outer profile size not defined for frame size "${frameSize}"`);
    }

    if (beeding12mmHorizontalLegs < 0 || beeding12mmVerticalLegs < 0 || beeding12mmXValue < 0) {
      throw new Error('Invalid 12mm beeding inputs: legs and X value must be non-negative');
    }

    const inchToCm = 2.54;

    // Main frame deduction: outer frame minus 0.5 inch on both sides
    const consideredFrameSize = outerInches - 0.5;
    const frameDeduction = consideredFrameSize * 2 * inchToCm;

    // BOX deduction: 2.0 inches per BOX, width only
    const effectiveBoxCount = beeding12mmBoxCount !== undefined ? beeding12mmBoxCount : boxLengths.length;
    const boxDeduction = effectiveBoxCount * 2.0 * inchToCm;

    // Final dimensions
    const formulaWidth = width - frameDeduction - boxDeduction;
    const formulaHeight = height - frameDeduction;
    const finalWidth = custom12mmWidth !== undefined && custom12mmWidth > 0 ? custom12mmWidth : formulaWidth;
    const finalHeight = custom12mmHeight !== undefined && custom12mmHeight > 0 ? custom12mmHeight : formulaHeight;

    if (finalWidth <= 0 || finalHeight <= 0) {
      throw new Error(`Window dimensions (${width}×${height} cm) are too small for 12mm beeding deductions (Frame: ${frameDeduction.toFixed(2)} cm, Box: ${boxDeduction.toFixed(2)} cm)`);
    }

    // Running length
    const horizontalLength = finalWidth * beeding12mmHorizontalLegs;
    const verticalLength = finalHeight * beeding12mmVerticalLegs;

    // Sub legs calculation
    const calculatedSubLegs = (beeding12mmSubLegs || []).map((sub) => {
      const legCount = Math.max(0, sub.legs || 0);
      const legLen = Math.max(0, sub.lengthCm || 0);
      const totalLen = legCount * legLen;
      return {
        id: sub.id,
        name: sub.name,
        type: sub.type,
        legs: legCount,
        lengthCm: legLen,
        totalLengthCm: Number(totalLen.toFixed(2)),
      };
    });

    const totalSubLegsLength = calculatedSubLegs.reduce((sum, item) => sum + item.totalLengthCm, 0);
    const totalRunningLength = horizontalLength + verticalLength + totalSubLegsLength;
    const length = totalRunningLength / 600;
    beeding12mmPrice = beeding12mmXValue > 0 ? length * beeding12mmXValue : 0;

    step7_12mmBeeding = {
      outerProfileInches: outerInches,
      consideredFrameSize,
      frameDeduction: Number(frameDeduction.toFixed(2)),
      boxCount: effectiveBoxCount,
      boxDeduction: Number(boxDeduction.toFixed(2)),
      finalWidth: Number(finalWidth.toFixed(2)),
      finalHeight: Number(finalHeight.toFixed(2)),
      isCustomWidth: custom12mmWidth !== undefined && custom12mmWidth > 0,
      isCustomHeight: custom12mmHeight !== undefined && custom12mmHeight > 0,
      horizontalLegs: beeding12mmHorizontalLegs,
      horizontalLength: Number(horizontalLength.toFixed(2)),
      verticalLegs: beeding12mmVerticalLegs,
      verticalLength: Number(verticalLength.toFixed(2)),
      subLegs: calculatedSubLegs,
      totalSubLegsLength: Number(totalSubLegsLength.toFixed(2)),
      totalRunningLength: Number(totalRunningLength.toFixed(2)),
      length: Number(length.toFixed(4)),
      xValue: beeding12mmXValue,
      price: Number(beeding12mmPrice.toFixed(2)),
    };
  }

  // ========================================
  // STEP 8: PIPE CALCULATION WITH SUB LEGS
  // ========================================
  let step8Pipe: STAPipeResult | undefined = undefined;
  let pipePrice = 0;

  if (pipeEnabled) {
    const outerInches = FRAME_OUTER_PROFILES[frameSize];

    if (outerInches === undefined) {
      throw new Error(`Outer profile size not defined for frame size "${frameSize}"`);
    }

    if (pipeHorizontalCount < 0 || pipeVerticalCount < 0) {
      throw new Error('Invalid pipe inputs: horizontal and vertical counts must be non-negative');
    }

    // Frame deduction only
    const consideredFrameSize = outerInches - 0.5;
    const deduction = consideredFrameSize * 2 * 2.54;

    const formulaWidth = width - deduction;
    const formulaHeight = height - deduction;

    const finalWidth = customPipeWidth !== undefined && customPipeWidth > 0 ? customPipeWidth : formulaWidth;
    const finalHeight = customPipeHeight !== undefined && customPipeHeight > 0 ? customPipeHeight : formulaHeight;

    if (finalWidth <= 0 || finalHeight <= 0) {
      throw new Error(`Window dimensions (${width}×${height} cm) are too small for pipe frame deduction (${deduction.toFixed(2)} cm)`);
    }

    // Pipe running length
    const horizontalLength = finalWidth * pipeHorizontalCount;
    const verticalLength = finalHeight * pipeVerticalCount;

    // Sub legs calculation
    const calculatedSubLegs = (pipeSubLegs || []).map((sub) => {
      const legCount = Math.max(0, sub.legs || 0);
      const legLen = Math.max(0, sub.lengthCm || 0);
      const totalLen = legCount * legLen;
      return {
        id: sub.id,
        name: sub.name,
        type: sub.type,
        legs: legCount,
        lengthCm: legLen,
        totalLengthCm: Number(totalLen.toFixed(2)),
      };
    });

    const totalSubLegsLength = calculatedSubLegs.reduce((sum, item) => sum + item.totalLengthCm, 0);
    const totalLengthCm = horizontalLength + verticalLength + totalSubLegsLength;
    const totalLengthMetres = totalLengthCm / 100;
    const totalLengths = totalLengthCm / 600;

    // Determine rate: use explicit pipeRate if provided, otherwise look up in pipeRates (per 6m Length)
    const xValue = pipeRate !== undefined ? pipeRate : (pipeRates[pipeCategory] ?? 0);
    pipePrice = totalLengths * xValue;

    step8Pipe = {
      windowWidth: width,
      windowHeight: height,
      frameOuterSize: outerInches,
      consideredFrameSize,
      widthDeduction: Number(deduction.toFixed(2)),
      heightDeduction: Number(deduction.toFixed(2)),
      finalWidth: Number(finalWidth.toFixed(2)),
      finalHeight: Number(finalHeight.toFixed(2)),
      isCustomWidth: customPipeWidth !== undefined && customPipeWidth > 0,
      isCustomHeight: customPipeHeight !== undefined && customPipeHeight > 0,
      horizontalCount: pipeHorizontalCount,
      verticalCount: pipeVerticalCount,
      horizontalLength: Number(horizontalLength.toFixed(2)),
      verticalLength: Number(verticalLength.toFixed(2)),
      subLegs: calculatedSubLegs,
      totalSubLegsLength: Number(totalSubLegsLength.toFixed(2)),
      totalLengthCm: Number(totalLengthCm.toFixed(2)),
      totalLengthMetres: Number(totalLengthMetres.toFixed(3)),
      pipeCategory,
      xValue,
      totalPrice: Number(pipePrice.toFixed(2)),
    };
  }

  // ========================================
  // STEP 9: HOOK & STOPPER CALCULATION
  // ========================================
  let step9HookAndStopper: STAHookAndStopperResult | undefined = undefined;
  let hookAndStopperPrice = 0;

  if (hookAndStopperEnabled) {
    step9HookAndStopper = calculateHookAndStopper({
      hookQty,
      hookXValue,
      stopperQty,
      stopperXValue,
      handleQty,
      handleXValue,
      lockQty,
      lockXValue,
      towerBoltQty,
      towerBoltXValue,
    });
    hookAndStopperPrice = step9HookAndStopper.grandTotal;
  }

  // ========================================
  // STEP 10: HINGES CALCULATION
  // ========================================
  let step10Hinges: STAHingesResult | undefined = undefined;
  let hingesPrice = 0;

  if (hingesEnabled) {
    const calcResult = calculateHinges(hingeCategories);
    step10Hinges = {
      hinges: hingeCategories.map((hc, idx) => ({
        id: hc.id || `hinge-${idx}`,
        category: hc.category,
        qty: hc.qty,
        xValue: hc.xValue,
        amount: Number(((hc.qty || 0) * (hc.xValue || 0)).toFixed(2)),
      })),
      grandTotal: calcResult.grandTotal,
    };
    hingesPrice = step10Hinges.grandTotal;
  }

  // ========================================
  // STEP 11: HOLE CALCULATION
  // ========================================
  let step11Hole: STAHoleResult | undefined = undefined;
  let holePrice = 0;

  if (holeEnabled) {
    const effectiveHoleRungs = holeRungs !== undefined ? holeRungs : grillRungs;
    step11Hole = calculateHole(numberOfHoles, effectiveHoleRungs, holeXValue);
    holePrice = step11Hole.holeAmount;
  }

  // ========================================
  // STEP 12: LABOUR CALCULATION
  // ========================================
  let step12Labour: STALabourResult | undefined = undefined;
  let labourPrice = 0;

  if (labourEnabled) {
    step12Labour = calculateLabour(weldingLabour);
    labourPrice = step12Labour.totalLabour;
  }

  // ========================================
  // STEP 13: PATTA CALCULATION
  // Formula: (length / 600) * xValue
  // ========================================
  let step13Patta: STAPattaResult | undefined = undefined;
  let pattaPrice = 0;

  if (pattaEnabled) {
    const effectivePattaLength =
      pattaLength !== undefined && Number.isFinite(pattaLength) && pattaLength >= 0
        ? pattaLength
        : height;
    step13Patta = calculatePattaDetailed(effectivePattaLength, pattaPieces, pattaXValue);
    pattaPrice = step13Patta.pattaCost;
  }

  // ========================================
  // SUBTOTAL + COSTING PERCENTAGE: Base ÷ (100 - X) × 100 = FINAL PRICE
  // Example (15%): 9000 / (100 - 15) * 100 = 9000 / 85 * 100 = 10588.24
  // ========================================
  const subtotalPrice = weightPrice + grillPrice + shutterPrice + beedingPrice + screwPrice + beeding12mmPrice + pipePrice + hookAndStopperPrice + hingesPrice + holePrice + labourPrice + pattaPrice;
  const safeCostingPercentage = Number.isFinite(costingPercentage) && costingPercentage >= 0 ? Math.min(99.99, costingPercentage) : 0;
  const finalPrice = safeCostingPercentage > 0
    ? (subtotalPrice / (100 - safeCostingPercentage)) * 100
    : subtotalPrice;
  const costingAmount = finalPrice - subtotalPrice;

  return {
    windowSize: `${width} x ${height}`,
    frameSize,
    step1Frame: {
      totalLength: frameLength,
      units10cm: frameUnits,
      rate: sideRate,
      weight: Number(frameWeight.toFixed(3)),
    },
    step2Box: {
      pieces: boxLengths.length,
      individualLengths: boxLengths,
      totalLength: totalBoxLength,
      boxRate: boxRate?.box ?? 0,
      coveringRate: boxRate?.covering ?? 0,
      actualBoxRate,
      weight: Number(boxWeight.toFixed(3)),
    },
    totalWeight: Number(totalWeight.toFixed(3)),
    weightPrice: Number(weightPrice.toFixed(2)),
    step3Grill: {
      windowWidth: width,
      rungLengthCm: effectiveRungLength,
      numberOfRungs: grillRungs,
      mainLengthCm: Number(mainGrillLengthCm.toFixed(2)),
      customPieces: calculatedCustomGrill,
      totalCustomLengthCm: Number(totalCustomGrillLengthCm.toFixed(2)),
      totalLengthCm: Number(totalGrillLengthCm.toFixed(2)),
      grillLength: Number(grillLength.toFixed(3)),
      xValue: grillXValue,
      grillPrice: Number(grillPrice.toFixed(2)),
    },
    step4Shutter,
    step5Beeding,
    step6Screws,
    step7_12mmBeeding,
    step8Pipe,
    step9HookAndStopper,
    step10Hinges,
    step11Hole,
    step12Labour,
    step13Patta,
    subtotalPrice: Number(subtotalPrice.toFixed(2)),
    costingPercentage: safeCostingPercentage,
    costingAmount: Number(costingAmount.toFixed(2)),
    finalPrice: Number(finalPrice.toFixed(2)),
  };
}

export interface CustomFrameCalculatorProps {
  pendingProductLoad?: {
    product: SavedCustomProduct;
    newSize?: { width: number; height: number };
    nonce: number;
  } | null;
  onClearPendingLoad?: () => void;
  onOpenSavedProductsTab?: () => void;
  onSendToEstimation?: (row: {
    name: string;
    width: number;
    height: number;
    qty: number;
    price: number;
  }) => void;
}

export const CustomFrameCalculator: React.FC<CustomFrameCalculatorProps> = ({
  pendingProductLoad = null,
  onClearPendingLoad,
  onOpenSavedProductsTab,
  onSendToEstimation,
}) => {
  const {
    rates,
    isLocked,
    savedCustomProducts,
    findSavedProductByName,
    saveNamedCustomProduct,
  } = usePriceMaster();

  // Saved Named Product state (Save Final Price + All 12 Steps & Reuse for Next Custom Measurements)
  const [productNameInput, setProductNameInput] = useState<string>('');
  const [customFinalPriceInput, setCustomFinalPriceInput] = useState<string>('');
  const [activeSavedProduct, setActiveSavedProduct] = useState<SavedCustomProduct | null>(null);
  const [nextMeasureWidth, setNextMeasureWidth] = useState<string>('');
  const [nextMeasureHeight, setNextMeasureHeight] = useState<string>('');
  const [autoSyncBoxAndGrill, setAutoSyncBoxAndGrill] = useState<boolean>(true);
  const [duplicateNameConfirm, setDuplicateNameConfirm] = useState<SavedCustomProduct | null>(null);
  const [productSaveToast, setProductSaveToast] = useState<string | null>(null);

  // Inputs matching user's exact screenshot & examples:
  // e.g., 150 x 140 cm with 2.5" frame deduction -> Shutter W = 137.30 cm, Shutter H = 127.30 cm
  // Horizontal Legs = 2 (= 2 x 137.30 cm), Vertical Legs = 6 (= 6 x 127.30 cm)
  const [width, setWidth] = useState<number>(150);
  const [height, setHeight] = useState<number>(140);
  const [frameSize, setFrameSize] = useState<string>('4x2.5');
  const [boxLengths, setBoxLengths] = useState<number[]>([140, 140]);
  const [cValue, setCValue] = useState<number>(() => rates.kgRate || DEFAULT_C_VALUE);
  const [grillRungs, setGrillRungs] = useState<number>(12);
  const [grillRungLength, setGrillRungLength] = useState<number>(150);
  const [customGrillPieces, setCustomGrillPieces] = useState<CustomGrillItem[]>([]);
  const [grillXValue, setGrillXValue] = useState<number>(() => rates.grillXValue || 150);

  // STEP 4 SHUTTER STATES
  const [shutterEnabled, setShutterEnabled] = useState<boolean>(true);
  const [horizontalLegs, setHorizontalLegs] = useState<number>(2);
  const [verticalLegs, setVerticalLegs] = useState<number>(6);
  const [subLegs, setSubLegs] = useState<SubLegItem[]>([]);
  const [shutterXValue, setShutterXValue] = useState<number>(() => rates.shutterRate || rates.fertechPoliRate || 200);
  const [customShutterWidth, setCustomShutterWidth] = useState<number | undefined>(undefined);
  const [customShutterHeight, setCustomShutterHeight] = useState<number | undefined>(undefined);

  // STEP 5 BEEDING STATES
  const [beedingEnabled, setBeedingEnabled] = useState<boolean>(true);
  const [beedingHorizontalLegs, setBeedingHorizontalLegs] = useState<number>(2);
  const [beedingVerticalLegs, setBeedingVerticalLegs] = useState<number>(6);
  const [beedingSubLegs, setBeedingSubLegs] = useState<SubLegItem[]>([]);
  const [beedingXValue, setBeedingXValue] = useState<number>(() => rates.beedingRate || 150);
  const [customBeedingWidth, setCustomBeedingWidth] = useState<number | undefined>(undefined);
  const [customBeedingHeight, setCustomBeedingHeight] = useState<number | undefined>(undefined);

  // STEP 6 SCREWS STATES
  const [screwsEnabled, setScrewsEnabled] = useState<boolean>(true);
  const [screwHorizontalLegs, setScrewHorizontalLegs] = useState<number>(2);
  const [screwVerticalLegs, setScrewVerticalLegs] = useState<number>(6);
  const [screwSubLegs, setScrewSubLegs] = useState<SubLegItem[]>([]);
  const [screwXValue, setScrewXValue] = useState<number>(() => rates.screwUnitPrice || 0);
  const [screwsPerMeter, setScrewsPerMeter] = useState<number>(() => rates.screwsPerMeter || 10);

  // STEP 7 12MM BEEDING STATES
  const [beeding12mmEnabled, setBeeding12mmEnabled] = useState<boolean>(true);
  const [beeding12mmBoxCount, setBeeding12mmBoxCount] = useState<number | undefined>(undefined);
  const [beeding12mmHorizontalLegs, setBeeding12mmHorizontalLegs] = useState<number>(2);
  const [beeding12mmVerticalLegs, setBeeding12mmVerticalLegs] = useState<number>(8);
  const [beeding12mmSubLegs, setBeeding12mmSubLegs] = useState<SubLegItem[]>([]);
  const [beeding12mmXValue, setBeeding12mmXValue] = useState<number>(() => rates.beeding12mmRate || 150);
  const [custom12mmWidth, setCustom12mmWidth] = useState<number | undefined>(undefined);
  const [custom12mmHeight, setCustom12mmHeight] = useState<number | undefined>(undefined);

  // STEP 8 PIPE STATES
  const [pipeEnabled, setPipeEnabled] = useState<boolean>(true);
  const [pipeCategory, setPipeCategory] = useState<string>('20x20 GP PIPE');
  const [pipeRates, setPipeRates] = useState<Record<string, number>>(() => rates.pipeRates || DEFAULT_PIPE_RATES);
  const [pipeHorizontalCount, setPipeHorizontalCount] = useState<number>(2);
  const [pipeVerticalCount, setPipeVerticalCount] = useState<number>(2);
  const [pipeSubLegs, setPipeSubLegs] = useState<SubLegItem[]>([]);
  const [pipeRate, setPipeRate] = useState<number>(() => rates.pipeRates['20x20 GP PIPE'] ?? 60);
  const [customPipeWidth, setCustomPipeWidth] = useState<number | undefined>(undefined);
  const [customPipeHeight, setCustomPipeHeight] = useState<number | undefined>(undefined);

  // STEP 9 HARDWARE STATES (Hook, Stopper, Handle, Lock, Tower Bolt)
  const [hookAndStopperEnabled, setHookAndStopperEnabled] = useState<boolean>(true);
  const [hookQty, setHookQty] = useState<number>(10);
  const [hookXValue, setHookXValue] = useState<number>(() => rates.hookRate || 5);
  const [stopperQty, setStopperQty] = useState<number>(4);
  const [stopperXValue, setStopperXValue] = useState<number>(() => rates.stopperRate || 12);
  const [handleQty, setHandleQty] = useState<number>(0);
  const [handleXValue, setHandleXValue] = useState<number>(() => rates.handleRate || 35);
  const [lockQty, setLockQty] = useState<number>(0);
  const [lockXValue, setLockXValue] = useState<number>(() => rates.lockRate || 120);
  const [towerBoltQty, setTowerBoltQty] = useState<number>(0);
  const [towerBoltXValue, setTowerBoltXValue] = useState<number>(() => rates.towerBoltRate || 45);

  // STEP 10 HINGES STATES
  const [hingesEnabled, setHingesEnabled] = useState<boolean>(true);
  const [hingeCategories, setHingeCategories] = useState<Array<{ id: string; category: string; qty: number; xValue: number }>>(() =>
    rates.hingeRates.map((h, i) => ({
      id: h.id,
      category: h.category,
      qty: i === 0 ? 4 : i === 1 ? 2 : 6,
      xValue: h.xValue,
    }))
  );

  // STEP 11 HOLE STATES
  const [holeEnabled, setHoleEnabled] = useState<boolean>(true);
  const [numberOfHoles, setNumberOfHoles] = useState<number>(2);
  const [holeRungs, setHoleRungs] = useState<number | undefined>(undefined);
  const [holeXValue, setHoleXValue] = useState<number>(() => rates.holeRate || 5);

  // STEP 12 LABOUR STATES
  const [labourEnabled, setLabourEnabled] = useState<boolean>(true);
  const [weldingLabour, setWeldingLabour] = useState<number>(() => rates.weldingLabourRate || 1000);

  // STEP 13 PATTA STATES: (length / 600) * xValue
  const [pattaEnabled, setPattaEnabled] = useState<boolean>(true);
  const [pattaLength, setPattaLength] = useState<number | undefined>(undefined);
  const [pattaPieces, setPattaPieces] = useState<number>(1);
  const [pattaXValue, setPattaXValue] = useState<number>(() => rates.pattaRate ?? 200);

  // FINAL COSTING PERCENTAGE MARKUP: Base + (Base * X / 100)
  const [costingPercentage, setCostingPercentage] = useState<number>(() => rates.costingPercentage ?? 0);

  // Auto-synchronize live rates from Price Master whenever saved rates update
  useEffect(() => {
    setCValue(rates.kgRate);
    setGrillXValue(rates.grillXValue);
    setShutterXValue(rates.shutterRate || rates.fertechPoliRate || 200);
    setBeedingXValue(rates.beedingRate);
    setScrewXValue(rates.screwUnitPrice);
    setScrewsPerMeter(rates.screwsPerMeter);
    setBeeding12mmXValue(rates.beeding12mmRate);
    setPipeRates(rates.pipeRates);
    setHookXValue(rates.hookRate);
    setStopperXValue(rates.stopperRate);
    setHandleXValue(rates.handleRate ?? 35);
    setLockXValue(rates.lockRate ?? 120);
    setTowerBoltXValue(rates.towerBoltRate ?? 45);
    setHoleXValue(rates.holeRate);
    setWeldingLabour(rates.weldingLabourRate);
    setPattaXValue(rates.pattaRate ?? 200);
    setCostingPercentage(rates.costingPercentage ?? 0);
    if (rates.hingeRates && rates.hingeRates.length > 0) {
      setHingeCategories((prev) =>
        rates.hingeRates.map((h, i) => {
          const existing = prev.find((p) => p.id === h.id || p.category === h.category);
          return {
            id: h.id,
            category: h.category,
            qty: existing ? existing.qty : (i === 0 ? 4 : i === 1 ? 2 : 6),
            xValue: h.xValue,
          };
        })
      );
    }
  }, [rates]);

  const [copied, setCopied] = useState<boolean>(false);

  const buildCurrentConfigSnapshot = (): SavedCustomProductConfig => ({
    width,
    height,
    frameSize,
    boxLengths: [...boxLengths],
    cValue,
    grillRungs,
    grillRungLength,
    customGrillPieces: JSON.parse(JSON.stringify(customGrillPieces)),
    grillXValue,
    shutterEnabled,
    horizontalLegs,
    verticalLegs,
    subLegs: JSON.parse(JSON.stringify(subLegs)),
    shutterXValue,
    customShutterWidth,
    customShutterHeight,
    beedingEnabled,
    beedingHorizontalLegs,
    beedingVerticalLegs,
    beedingSubLegs: JSON.parse(JSON.stringify(beedingSubLegs)),
    beedingXValue,
    customBeedingWidth,
    customBeedingHeight,
    screwsEnabled,
    screwHorizontalLegs,
    screwVerticalLegs,
    screwSubLegs: JSON.parse(JSON.stringify(screwSubLegs)),
    screwXValue,
    screwsPerMeter,
    beeding12mmEnabled,
    beeding12mmBoxCount,
    beeding12mmHorizontalLegs,
    beeding12mmVerticalLegs,
    beeding12mmSubLegs: JSON.parse(JSON.stringify(beeding12mmSubLegs)),
    beeding12mmXValue,
    custom12mmWidth,
    custom12mmHeight,
    pipeEnabled,
    pipeCategory,
    pipeHorizontalCount,
    pipeVerticalCount,
    pipeSubLegs: JSON.parse(JSON.stringify(pipeSubLegs)),
    pipeRate,
    customPipeWidth,
    customPipeHeight,
    hookAndStopperEnabled,
    hookQty,
    hookXValue,
    stopperQty,
    stopperXValue,
    handleQty,
    handleXValue,
    lockQty,
    lockXValue,
    towerBoltQty,
    towerBoltXValue,
    hingesEnabled,
    hingeCategories: JSON.parse(JSON.stringify(hingeCategories)),
    holeEnabled,
    numberOfHoles,
    holeRungs,
    holeXValue,
    labourEnabled,
    weldingLabour,
    pattaEnabled,
    pattaLength,
    pattaPieces,
    pattaXValue,
    costingPercentage,
  });

  // Load ALL 12 custom measurement steps when clicking a saved product from the Saved Products tab!
  const handleLoadSavedProduct = (
    product: SavedCustomProduct,
    newSize?: { width: number; height: number }
  ) => {
    const cfg = product.config;
    const targetW = newSize ? newSize.width : cfg.width;
    const targetH = newSize ? newSize.height : cfg.height;
    const isResized = Boolean(newSize && (newSize.width !== cfg.width || newSize.height !== cfg.height));

    setWidth(targetW);
    setHeight(targetH);
    setFrameSize(cfg.frameSize);

    // If user chose a new custom size from Saved Products tab, auto-sync Box & Grill lengths
    const loadedBoxes = [...(cfg.boxLengths || [])];
    setBoxLengths(
      isResized
        ? loadedBoxes.map((len) => (Math.abs(len - cfg.height) < 0.01 ? targetH : len))
        : loadedBoxes
    );

    setCValue(cfg.cValue ?? rates.kgRate);
    setGrillRungs(cfg.grillRungs ?? 0);

    const savedGrillLen = cfg.grillRungLength ?? cfg.width;
    if (isResized && Math.abs(savedGrillLen - cfg.width) < 0.01) {
      setGrillRungLength(targetW);
    } else if (isResized && Math.abs(savedGrillLen - cfg.height) < 0.01) {
      setGrillRungLength(targetH);
    } else {
      setGrillRungLength(savedGrillLen);
    }

    setCustomGrillPieces(JSON.parse(JSON.stringify(cfg.customGrillPieces || [])));
    setGrillXValue(cfg.grillXValue ?? rates.grillXValue);
    setShutterEnabled(cfg.shutterEnabled ?? true);
    setHorizontalLegs(cfg.horizontalLegs ?? 2);
    setVerticalLegs(cfg.verticalLegs ?? 6);
    setSubLegs(JSON.parse(JSON.stringify(cfg.subLegs || [])));
    setShutterXValue(cfg.shutterXValue ?? (rates.shutterRate || rates.fertechPoliRate || 200));
    setCustomShutterWidth(isResized ? undefined : cfg.customShutterWidth);
    setCustomShutterHeight(isResized ? undefined : cfg.customShutterHeight);
    setBeedingEnabled(cfg.beedingEnabled ?? true);
    setBeedingHorizontalLegs(cfg.beedingHorizontalLegs ?? 2);
    setBeedingVerticalLegs(cfg.beedingVerticalLegs ?? 6);
    setBeedingSubLegs(JSON.parse(JSON.stringify(cfg.beedingSubLegs || [])));
    setBeedingXValue(cfg.beedingXValue ?? rates.beedingRate);
    setCustomBeedingWidth(isResized ? undefined : cfg.customBeedingWidth);
    setCustomBeedingHeight(isResized ? undefined : cfg.customBeedingHeight);
    setScrewsEnabled(cfg.screwsEnabled ?? true);
    setScrewHorizontalLegs(cfg.screwHorizontalLegs ?? 2);
    setScrewVerticalLegs(cfg.screwVerticalLegs ?? 6);
    setScrewSubLegs(JSON.parse(JSON.stringify(cfg.screwSubLegs || [])));
    setScrewXValue(cfg.screwXValue ?? rates.screwUnitPrice);
    setScrewsPerMeter(cfg.screwsPerMeter ?? rates.screwsPerMeter);
    setBeeding12mmEnabled(cfg.beeding12mmEnabled ?? true);
    setBeeding12mmBoxCount(cfg.beeding12mmBoxCount);
    setBeeding12mmHorizontalLegs(cfg.beeding12mmHorizontalLegs ?? 2);
    setBeeding12mmVerticalLegs(cfg.beeding12mmVerticalLegs ?? 8);
    setBeeding12mmSubLegs(JSON.parse(JSON.stringify(cfg.beeding12mmSubLegs || [])));
    setBeeding12mmXValue(cfg.beeding12mmXValue ?? rates.beeding12mmRate);
    setCustom12mmWidth(isResized ? undefined : cfg.custom12mmWidth);
    setCustom12mmHeight(isResized ? undefined : cfg.custom12mmHeight);
    setPipeEnabled(cfg.pipeEnabled ?? true);
    setPipeCategory(cfg.pipeCategory || '20x20 GP PIPE');
    setPipeHorizontalCount(cfg.pipeHorizontalCount ?? 2);
    setPipeVerticalCount(cfg.pipeVerticalCount ?? 2);
    setPipeSubLegs(JSON.parse(JSON.stringify(cfg.pipeSubLegs || [])));
    setPipeRate(cfg.pipeRate ?? (rates.pipeRates[cfg.pipeCategory] ?? 60));
    setCustomPipeWidth(isResized ? undefined : cfg.customPipeWidth);
    setCustomPipeHeight(isResized ? undefined : cfg.customPipeHeight);
    setHookAndStopperEnabled(cfg.hookAndStopperEnabled ?? true);
    setHookQty(cfg.hookQty ?? 10);
    setHookXValue(cfg.hookXValue ?? rates.hookRate);
    setStopperQty(cfg.stopperQty ?? 4);
    setStopperXValue(cfg.stopperXValue ?? rates.stopperRate);
    setHandleQty(cfg.handleQty ?? 0);
    setHandleXValue(cfg.handleXValue ?? (rates.handleRate ?? 35));
    setLockQty(cfg.lockQty ?? 0);
    setLockXValue(cfg.lockXValue ?? (rates.lockRate ?? 120));
    setTowerBoltQty(cfg.towerBoltQty ?? 0);
    setTowerBoltXValue(cfg.towerBoltXValue ?? (rates.towerBoltRate ?? 45));
    setHingesEnabled(cfg.hingesEnabled ?? true);
    setHingeCategories(JSON.parse(JSON.stringify(cfg.hingeCategories || [])));
    setHoleEnabled(cfg.holeEnabled ?? true);
    setNumberOfHoles(cfg.numberOfHoles ?? 2);
    setHoleRungs(cfg.holeRungs);
    setHoleXValue(cfg.holeXValue ?? rates.holeRate);
    setLabourEnabled(cfg.labourEnabled ?? true);
    setWeldingLabour(cfg.weldingLabour ?? rates.weldingLabourRate);
    setPattaEnabled(cfg.pattaEnabled ?? false);
    if (cfg.pattaLength !== undefined) {
      if (isResized && Math.abs(cfg.pattaLength - cfg.height) < 0.01) {
        setPattaLength(targetH);
      } else if (isResized && Math.abs(cfg.pattaLength - cfg.width) < 0.01) {
        setPattaLength(targetW);
      } else {
        setPattaLength(cfg.pattaLength);
      }
    } else {
      setPattaLength(undefined);
    }
    setPattaPieces(cfg.pattaPieces ?? 1);
    setPattaXValue(cfg.pattaXValue ?? (rates.pattaRate ?? 200));
    setCostingPercentage(cfg.costingPercentage ?? 0);

    setActiveSavedProduct(product);
    setProductNameInput(product.productName);
    setCustomFinalPriceInput('');
    setNextMeasureWidth(String(targetW));
    setNextMeasureHeight(String(targetH));
    setDuplicateNameConfirm(null);
    setProductSaveToast(
      isResized
        ? `Loaded "${product.productName}" with new custom size ${targetW} × ${targetH} cm — all 13 steps recalculated!`
        : `Loaded "${product.productName}" — all 13 custom measurement steps opened!`
    );
    setTimeout(() => setProductSaveToast(null), 4000);
  };

  // Trigger loading automatically when user clicks a saved product in the separate Saved Products tab
  useEffect(() => {
    if (pendingProductLoad) {
      handleLoadSavedProduct(pendingProductLoad.product, pendingProductLoad.newSize);
      onClearPendingLoad?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingProductLoad]);

  // Reuse the loaded product for a NEXT custom measurement (keeps all 12 steps, updates W & H!)
  const handleApplyNextCustomMeasurement = () => {
    const newW = parseFloat(nextMeasureWidth);
    const newH = parseFloat(nextMeasureHeight);
    if (!Number.isFinite(newW) || !Number.isFinite(newH) || newW <= 0 || newH <= 0) return;

    const prevW = width;
    const prevH = height;

    setWidth(newW);
    setHeight(newH);

    // Reset manual deduction overrides so Step 4, 5, 7, 8 auto-recalculate for the new size
    setCustomShutterWidth(undefined);
    setCustomShutterHeight(undefined);
    setCustomBeedingWidth(undefined);
    setCustomBeedingHeight(undefined);
    setCustom12mmWidth(undefined);
    setCustom12mmHeight(undefined);
    setCustomPipeWidth(undefined);
    setCustomPipeHeight(undefined);

    if (autoSyncBoxAndGrill) {
      // If box members matched the previous height, auto-adjust them to the new height
      setBoxLengths((prevBoxes) =>
        prevBoxes.map((len) => (Math.abs(len - prevH) < 0.01 ? newH : len))
      );
      // If grill rung length matched previous width or height, auto-adjust to new width/height
      if (Math.abs(grillRungLength - prevW) < 0.01) {
        setGrillRungLength(newW);
      } else if (Math.abs(grillRungLength - prevH) < 0.01) {
        setGrillRungLength(newH);
      }
      // If Patta length had an explicit override matching previous height or width, auto-adjust it
      if (pattaLength !== undefined) {
        if (Math.abs(pattaLength - prevH) < 0.01) {
          setPattaLength(newH);
        } else if (Math.abs(pattaLength - prevW) < 0.01) {
          setPattaLength(newW);
        }
      }
    }

    setCustomFinalPriceInput('');
    setProductSaveToast(
      `Applied new measurement ${newW} × ${newH} cm using "${activeSavedProduct?.productName || 'current product'}" template!`
    );
    setTimeout(() => setProductSaveToast(null), 3500);
  };

  const handleSaveCurrentProduct = (forceMode?: 'update' | 'new') => {
    if (!result) return;
    const cleanName = productNameInput.trim();
    if (!cleanName) return;

    const parsedCustomFinal = parseFloat(customFinalPriceInput);
    const finalPriceToSave =
      Number.isFinite(parsedCustomFinal) && parsedCustomFinal > 0
        ? parsedCustomFinal
        : result.finalPrice;

    const existingSameName = findSavedProductByName(cleanName);

    // Ask user if a product with the same name already exists
    if (!forceMode && existingSameName) {
      setDuplicateNameConfirm(existingSameName);
      return;
    }

    const res = saveNamedCustomProduct({
      id: forceMode === 'update' && existingSameName ? existingSameName.id : undefined,
      productName: cleanName,
      savedFinalPrice: finalPriceToSave,
      calculatedPrice: result.finalPrice,
      frameSize,
      width,
      height,
      config: buildCurrentConfigSnapshot(),
      updatedBy: 'User',
    });

    setActiveSavedProduct(res.product);
    setNextMeasureWidth(String(width));
    setNextMeasureHeight(String(height));
    setDuplicateNameConfirm(null);
    setProductSaveToast(
      res.action === 'updated'
        ? `Updated "${res.product.productName}" (₹${res.product.savedFinalPrice.toLocaleString('en-IN')}) in permanent database!`
        : `Saved "${res.product.productName}" (₹${res.product.savedFinalPrice.toLocaleString('en-IN')}) permanently with all 13 steps!`
    );
    setTimeout(() => setProductSaveToast(null), 4000);
  };

  // Compute live result
  let result: STAResult | null = null;
  let calculationError: string | null = null;

  try {
    result = calculateSTA({
      width,
      height,
      frameSize,
      boxLengths,
      grillRungs,
      grillRungLength,
      customGrillPieces,
      grillXValue,
      cValue,
      shutterEnabled,
      horizontalLegs,
      verticalLegs,
      subLegs,
      shutterXValue,
      customShutterWidth,
      customShutterHeight,
      beedingEnabled,
      beedingHorizontalLegs,
      beedingVerticalLegs,
      beedingSubLegs,
      beedingXValue,
      customBeedingWidth,
      customBeedingHeight,
      screwsEnabled,
      screwHorizontalLegs,
      screwVerticalLegs,
      screwSubLegs,
      screwXValue,
      screwsPerMeter,
      beeding12mmEnabled,
      beeding12mmBoxCount,
      beeding12mmHorizontalLegs,
      beeding12mmVerticalLegs,
      beeding12mmSubLegs,
      beeding12mmXValue,
      custom12mmWidth,
      custom12mmHeight,
      pipeEnabled,
      pipeCategory,
      pipeHorizontalCount,
      pipeVerticalCount,
      pipeSubLegs,
      pipeRate,
      pipeRates,
      customPipeWidth,
      customPipeHeight,
      hookAndStopperEnabled,
      hookQty,
      hookXValue,
      stopperQty,
      stopperXValue,
      handleQty,
      handleXValue,
      lockQty,
      lockXValue,
      towerBoltQty,
      towerBoltXValue,
      hingesEnabled,
      hingeCategories,
      holeEnabled,
      numberOfHoles,
      holeRungs,
      holeXValue,
      labourEnabled,
      weldingLabour,
      pattaEnabled,
      pattaLength,
      pattaPieces,
      pattaXValue,
      costingPercentage,
    });
  } catch (err: unknown) {
    calculationError = err instanceof Error ? err.message : 'Calculation error';
  }

  // Active outer profile & considered deduction
  // Rule: We deduct 0.5 inch from the outer frame measurement before calculating shutter/beeding size.
  // 2.5" -> 2", 3" -> 2.5", 4" -> 3.5", 5" -> 4.5", 6" -> 5.5", 7" -> 6.5"
  const activeOuterInches = FRAME_OUTER_PROFILES[frameSize] ?? 2.5;
  const activeConsideredInches = Math.max(0, activeOuterInches - 0.5);
  const activeDeductionCm = activeConsideredInches * 2 * 2.54;
  const formulaShutterWidth = Math.max(0, width - activeDeductionCm);
  const formulaShutterHeight = Math.max(0, height - activeDeductionCm);
  const currentShutterWidth = customShutterWidth !== undefined && customShutterWidth > 0 ? customShutterWidth : formulaShutterWidth;
  const currentShutterHeight = customShutterHeight !== undefined && customShutterHeight > 0 ? customShutterHeight : formulaShutterHeight;

  const formulaBeedingWidth = Math.max(0, width - activeDeductionCm);
  const formulaBeedingHeight = Math.max(0, height - activeDeductionCm);
  const currentBeedingWidth = customBeedingWidth !== undefined && customBeedingWidth > 0 ? customBeedingWidth : formulaBeedingWidth;
  const currentBeedingHeight = customBeedingHeight !== undefined && customBeedingHeight > 0 ? customBeedingHeight : formulaBeedingHeight;

  // Automatic screws calculations: screwsPerMeter rule (default 10 per meter = Length in cm ÷ 100 × screwsPerMeter)
  const currentScrewHorizontalLength = screwHorizontalLegs * currentShutterWidth;
  const currentScrewVerticalLength = screwVerticalLegs * currentShutterHeight;
  const currentScrewSubLegsLength = screwSubLegs.reduce((sum, s) => sum + (s.legs * s.lengthCm), 0);
  const currentScrewTotalRunningLength = currentScrewHorizontalLength + currentScrewVerticalLength + currentScrewSubLegsLength;
  const effectiveScrewsPerMeter = screwsPerMeter > 0 ? screwsPerMeter : 10;
  const currentTotalScrews = (currentScrewTotalRunningLength / 100) * effectiveScrewsPerMeter;

  // STEP 7 12mm Beeding calculations:
  // consideredFrameSize = outer - 0.5" -> frame deduction = considered * 2 * 2.54
  // box deduction = boxCount * 2.0 * 2.54 (width only!)
  const effective12mmBoxCount = beeding12mmBoxCount !== undefined ? beeding12mmBoxCount : boxLengths.length;
  const current12mmFrameDeduction = activeConsideredInches * 2 * 2.54;
  const current12mmBoxDeduction = effective12mmBoxCount * 2.0 * 2.54;
  const formula12mmWidth = Math.max(0, width - current12mmFrameDeduction - current12mmBoxDeduction);
  const formula12mmHeight = Math.max(0, height - current12mmFrameDeduction);
  const current12mmWidth = custom12mmWidth !== undefined && custom12mmWidth > 0 ? custom12mmWidth : formula12mmWidth;
  const current12mmHeight = custom12mmHeight !== undefined && custom12mmHeight > 0 ? custom12mmHeight : formula12mmHeight;
  const current12mmHorizontalLength = beeding12mmHorizontalLegs * current12mmWidth;
  const current12mmVerticalLength = beeding12mmVerticalLegs * current12mmHeight;
  const current12mmSubLegsLength = beeding12mmSubLegs.reduce((sum, s) => sum + (s.legs * s.lengthCm), 0);
  const current12mmTotalRunningLength = current12mmHorizontalLength + current12mmVerticalLength + current12mmSubLegsLength;
  const current12mmLength = current12mmTotalRunningLength / 600;
  const current12mmPrice = beeding12mmXValue > 0 ? current12mmLength * beeding12mmXValue : 0;

  // STEP 8 Pipe calculations:
  // Frame deduction only: consideredFrameSize = outer - 0.5" -> deduction = considered * 2 * 2.54
  const currentPipeFrameDeduction = activeConsideredInches * 2 * 2.54;
  const formulaPipeWidth = Math.max(0, width - currentPipeFrameDeduction);
  const formulaPipeHeight = Math.max(0, height - currentPipeFrameDeduction);
  const currentPipeWidth = customPipeWidth !== undefined && customPipeWidth > 0 ? customPipeWidth : formulaPipeWidth;
  const currentPipeHeight = customPipeHeight !== undefined && customPipeHeight > 0 ? customPipeHeight : formulaPipeHeight;
  const currentPipeHorizontalLength = pipeHorizontalCount * currentPipeWidth;
  const currentPipeVerticalLength = pipeVerticalCount * currentPipeHeight;
  const currentPipeSubLegsLength = pipeSubLegs.reduce((sum, s) => sum + (s.legs * s.lengthCm), 0);
  const currentPipeTotalLengthCm = currentPipeHorizontalLength + currentPipeVerticalLength + currentPipeSubLegsLength;
  const currentPipeTotalLengthMetres = currentPipeTotalLengthCm / 100;
  const currentPipeTotalLengths = currentPipeTotalLengthCm / 600;
  const currentPipeXValue = pipeRate !== undefined ? pipeRate : (pipeRates[pipeCategory] ?? 0);
  const currentPipePrice = currentPipeTotalLengths * currentPipeXValue;

  // STEP 11 Hole calculations:
  const effectiveHoleRungs = holeRungs !== undefined ? holeRungs : grillRungs;
  const currentHoleAmount = numberOfHoles * effectiveHoleRungs * holeXValue;

  // STEP 12 Labour calculations:
  const currentPuttyPaintingLabour = weldingLabour * 0.40;
  const currentTotalLabour = weldingLabour + currentPuttyPaintingLabour;

  // STEP 13 Patta calculations: (length / 600) * xValue
  const effectivePattaLength = pattaLength !== undefined ? pattaLength : height;
  const currentPattaTotalLength = effectivePattaLength * pattaPieces;
  const currentPattaUnits = currentPattaTotalLength / 600;
  const currentPattaCost = calculatePatta(currentPattaTotalLength, pattaXValue);

  // Box piece handlers
  const handleAddBoxPiece = (length?: number) => {
    setBoxLengths((prev) => [...prev, length ?? height]);
  };

  const handleUpdateBoxPiece = (index: number, newLength: number) => {
    setBoxLengths((prev) => {
      const updated = [...prev];
      updated[index] = Math.max(1, newLength);
      return updated;
    });
  };

  const handleRemoveBoxPiece = (index: number) => {
    setBoxLengths((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Custom Grill Piece Handlers (HERE ALSO CUSTOM CM ADD)
  const handleAddCustomGrillPiece = (length?: number) => {
    const defaultLen = length ?? grillRungLength;
    const newPiece: CustomGrillItem = {
      id: `grill-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: `Custom Rung #${customGrillPieces.length + 1}`,
      rungs: 1,
      lengthCm: Math.round(defaultLen * 100) / 100,
    };
    setCustomGrillPieces((prev) => [...prev, newPiece]);
  };

  const handleUpdateCustomGrillPiece = (id: string, updates: Partial<CustomGrillItem>) => {
    setCustomGrillPieces((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveCustomGrillPiece = (id: string) => {
    setCustomGrillPieces((prev) => prev.filter((item) => item.id !== id));
  };

  // Sub Legs handlers for Shutter (ADDITIONAL SUB LEGS WILL COME ADD +)
  const handleAddSubLeg = (type: 'horizontal' | 'vertical' | 'custom' = 'horizontal') => {
    const defaultLen = type === 'horizontal'
      ? currentShutterWidth
      : type === 'vertical'
        ? currentShutterHeight
        : Math.round((currentShutterWidth / 3) * 100) / 100;

    const newSub: SubLegItem = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: type === 'horizontal'
        ? `Sub Horizontal Leg #${subLegs.filter((s) => s.type === 'horizontal').length + 1}`
        : type === 'vertical'
          ? `Sub Vertical Leg #${subLegs.filter((s) => s.type === 'vertical').length + 1}`
          : `Custom Sub Leg #${subLegs.filter((s) => s.type === 'custom').length + 1}`,
      type,
      legs: 2,
      lengthCm: Math.round(defaultLen * 100) / 100,
    };

    setSubLegs((prev) => [...prev, newSub]);
  };

  const handleUpdateSubLeg = (id: string, updates: Partial<SubLegItem>) => {
    setSubLegs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveSubLeg = (id: string) => {
    setSubLegs((prev) => prev.filter((item) => item.id !== id));
  };

  // Sub Legs handlers for Beeding (STEP 5)
  const handleAddBeedingSubLeg = (type: 'horizontal' | 'vertical' | 'custom' = 'horizontal') => {
    const defaultLen = type === 'horizontal'
      ? currentBeedingWidth
      : type === 'vertical'
        ? currentBeedingHeight
        : Math.round((currentBeedingWidth / 3) * 100) / 100;

    const newSub: SubLegItem = {
      id: `beeding-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: type === 'horizontal'
        ? `Beeding Sub H #${beedingSubLegs.filter((s) => s.type === 'horizontal').length + 1}`
        : type === 'vertical'
          ? `Beeding Sub V #${beedingSubLegs.filter((s) => s.type === 'vertical').length + 1}`
          : `Custom Beeding Sub #${beedingSubLegs.filter((s) => s.type === 'custom').length + 1}`,
      type,
      legs: 2,
      lengthCm: Math.round(defaultLen * 100) / 100,
    };

    setBeedingSubLegs((prev) => [...prev, newSub]);
  };

  const handleUpdateBeedingSubLeg = (id: string, updates: Partial<SubLegItem>) => {
    setBeedingSubLegs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveBeedingSubLeg = (id: string) => {
    setBeedingSubLegs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCopyLegsFromShutter = () => {
    setBeedingHorizontalLegs(horizontalLegs);
    setBeedingVerticalLegs(verticalLegs);
    setBeedingSubLegs(
      subLegs.map((s) => ({
        ...s,
        id: `beeding-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: s.name.replace('Sub', 'Beeding Sub'),
      }))
    );
  };

  // Sub Legs handlers for Screws (STEP 6)
  const handleAddScrewSubLeg = (type: 'horizontal' | 'vertical' | 'custom' = 'horizontal') => {
    const defaultLen = type === 'horizontal'
      ? currentShutterWidth
      : type === 'vertical'
        ? currentShutterHeight
        : Math.round((currentShutterWidth / 3) * 100) / 100;

    const newSub: SubLegItem = {
      id: `screw-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: type === 'horizontal'
        ? `Screw Sub H #${screwSubLegs.filter((s) => s.type === 'horizontal').length + 1}`
        : type === 'vertical'
          ? `Screw Sub V #${screwSubLegs.filter((s) => s.type === 'vertical').length + 1}`
          : `Custom Screw Sub #${screwSubLegs.filter((s) => s.type === 'custom').length + 1}`,
      type,
      legs: 2,
      lengthCm: Math.round(defaultLen * 100) / 100,
    };

    setScrewSubLegs((prev) => [...prev, newSub]);
  };

  const handleUpdateScrewSubLeg = (id: string, updates: Partial<SubLegItem>) => {
    setScrewSubLegs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveScrewSubLeg = (id: string) => {
    setScrewSubLegs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCopyLegsToScrews = () => {
    setScrewHorizontalLegs(horizontalLegs);
    setScrewVerticalLegs(verticalLegs);
    setScrewSubLegs(
      subLegs.map((s) => ({
        ...s,
        id: `screw-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: s.name.replace('Sub', 'Screw Sub'),
      }))
    );
  };

  // Sub Legs handlers for 12mm Beeding (STEP 7)
  const handleAdd12mmBeedingSubLeg = (type: 'horizontal' | 'vertical' | 'custom' = 'horizontal') => {
    const defaultLen = type === 'horizontal'
      ? current12mmWidth
      : type === 'vertical'
        ? current12mmHeight
        : Math.round((current12mmWidth / 3) * 100) / 100;

    const newSub: SubLegItem = {
      id: `beeding12-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: type === 'horizontal'
        ? `12mm Sub H #${beeding12mmSubLegs.filter((s) => s.type === 'horizontal').length + 1}`
        : type === 'vertical'
          ? `12mm Sub V #${beeding12mmSubLegs.filter((s) => s.type === 'vertical').length + 1}`
          : `Custom 12mm Sub #${beeding12mmSubLegs.filter((s) => s.type === 'custom').length + 1}`,
      type,
      legs: 2,
      lengthCm: Math.round(defaultLen * 100) / 100,
    };

    setBeeding12mmSubLegs((prev) => [...prev, newSub]);
  };

  const handleUpdate12mmBeedingSubLeg = (id: string, updates: Partial<SubLegItem>) => {
    setBeeding12mmSubLegs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemove12mmBeedingSubLeg = (id: string) => {
    setBeeding12mmSubLegs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCopyLegsTo12mmBeeding = () => {
    setBeeding12mmHorizontalLegs(horizontalLegs);
    setBeeding12mmVerticalLegs(verticalLegs);
    setBeeding12mmSubLegs(
      subLegs.map((s) => ({
        ...s,
        id: `beeding12-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: s.name.replace('Sub', '12mm Sub'),
      }))
    );
  };

  // Sub Legs handlers for Pipe (STEP 8)
  const handleAddPipeSubLeg = (type: 'horizontal' | 'vertical' | 'custom' = 'horizontal') => {
    const defaultLen = type === 'horizontal'
      ? currentPipeWidth
      : type === 'vertical'
        ? currentPipeHeight
        : Math.round((currentPipeWidth / 3) * 100) / 100;

    const newSub: SubLegItem = {
      id: `pipe-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: type === 'horizontal'
        ? `Pipe Sub H #${pipeSubLegs.filter((s) => s.type === 'horizontal').length + 1}`
        : type === 'vertical'
          ? `Pipe Sub V #${pipeSubLegs.filter((s) => s.type === 'vertical').length + 1}`
          : `Custom Pipe Sub #${pipeSubLegs.filter((s) => s.type === 'custom').length + 1}`,
      type,
      legs: 2,
      lengthCm: Math.round(defaultLen * 100) / 100,
    };

    setPipeSubLegs((prev) => [...prev, newSub]);
  };

  const handleUpdatePipeSubLeg = (id: string, updates: Partial<SubLegItem>) => {
    setPipeSubLegs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemovePipeSubLeg = (id: string) => {
    setPipeSubLegs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCopyLegsToPipe = () => {
    setPipeHorizontalCount(horizontalLegs);
    setPipeVerticalCount(verticalLegs);
    setPipeSubLegs(
      subLegs.map((s) => ({
        ...s,
        id: `pipe-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: s.name.replace('Sub', 'Pipe Sub'),
      }))
    );
  };

  // Hinge category handlers (STEP 10)
  const handleAddHingeCategory = () => {
    const newId = `hinge-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setHingeCategories((prev) => [
      ...prev,
      {
        id: newId,
        category: `Category ${prev.length + 1}`,
        qty: 2,
        xValue: 15,
      },
    ]);
  };

  const handleUpdateHingeCategory = (
    id: string,
    updates: Partial<{ category: string; qty: number; xValue: number }>
  ) => {
    setHingeCategories((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleRemoveHingeCategory = (id: string) => {
    setHingeCategories((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLoadStep13Example = () => {
    // User's exact Step 13 Patta Example:
    // const height = 250; const xValue = 200;
    // calculatePatta(250, 200) = (250 / 600) * 200 = 83.33
    setHeight(250);
    setPattaEnabled(true);
    setPattaLength(250);
    setPattaPieces(1);
    setPattaXValue(200);
  };

  const handleLoadStep12Example = () => {
    // User's exact Step 12 Example: weldingLabour = 1000 -> puttyPainting (40%) = 400 -> total = 1400
    setLabourEnabled(true);
    setWeldingLabour(1000);
  };

  const handleLoadStep11Example = () => {
    // User's exact Step 11 Example: numberOfHoles = 2, numberOfRungs = 8, xValue = 5 -> holeAmount = 2 * 8 * 5 = 80
    setHoleEnabled(true);
    setNumberOfHoles(2);
    setHoleRungs(8);
    setHoleXValue(5);
  };

  const handleLoadStep10Example = () => {
    // User's exact Step 10 Example:
    // Category 1: qty 4, rate 10 -> 40
    // Category 2: qty 2, rate 15 -> 30
    // Category 3: qty 6, rate 20 -> 120
    // Grand Total = 190
    setHingesEnabled(true);
    setHingeCategories([
      { id: 'hinge-1', category: 'Category 1', qty: 4, xValue: 10 },
      { id: 'hinge-2', category: 'Category 2', qty: 2, xValue: 15 },
      { id: 'hinge-3', category: 'Category 3', qty: 6, xValue: 20 },
    ]);
  };

  const handleLoadStep9Example = () => {
    // User's exact Step 9 Example: hookQty 10, hookXValue 5, stopperQty 4, stopperXValue 12
    // Hook: 10 * 5 = 50, Stopper: 4 * 12 = 48 -> Grand Total = 98
    setHookAndStopperEnabled(true);
    setHookQty(10);
    setHookXValue(5);
    setStopperQty(4);
    setStopperXValue(12);
  };

  const handleLoadStep8Example = () => {
    // User's exact Step 8 Example: 200 x 210 cm, frameOuterSize 3" (4x3), horizontalCount 2, verticalCount 2, "20x20 GP PIPE", rate 60
    // Considered frame size: 3 - 0.5 = 2.5" -> deduction = 2.5 * 2 * 2.54 = 12.70 cm
    // Final width = 200 - 12.70 = 187.30 cm
    // Final height = 210 - 12.70 = 197.30 cm
    // Horizontal length = 2 * 187.30 = 374.60 cm
    // Vertical length = 2 * 197.30 = 394.60 cm
    // Total length = 769.20 cm -> 7.692 metres
    setWidth(200);
    setHeight(210);
    setFrameSize('4x3'); // Outer profile 3"
    setBoxLengths([]);
    setGrillRungs(0);
    setGrillXValue(0);
    setShutterEnabled(false);
    setBeedingEnabled(false);
    setScrewsEnabled(false);
    setBeeding12mmEnabled(false);
    setPipeEnabled(true);
    setPipeCategory('20x20 GP PIPE');
    setPipeHorizontalCount(2);
    setPipeVerticalCount(2);
    setPipeSubLegs([]);
    setPipeRate(60);
    setCustomPipeWidth(undefined);
    setCustomPipeHeight(undefined);
  };

  const handleLoadStep7Example = () => {
    // User's exact Step 7 Example: 200 x 150 cm, frameOuterSize 2.5", 4 boxes, 2H + 8V legs, X = 150
    // Frame deduction: (2.5 - 0.5) * 2 * 2.54 = 10.16 cm
    // Box deduction: 4 * 2.0" * 2.54 = 20.32 cm (width only!)
    // Final Width = 200 - 10.16 - 20.32 = 169.52 cm
    // Final Height = 150 - 10.16 = 139.84 cm
    setWidth(200);
    setHeight(150);
    setFrameSize('4x2.5'); // Outer profile 2.5"
    setBoxLengths([150, 150, 150, 150]); // 4 boxes
    setGrillRungs(0);
    setGrillXValue(0);
    setShutterEnabled(false);
    setBeedingEnabled(false);
    setScrewsEnabled(false);
    setBeeding12mmEnabled(true);
    setBeeding12mmBoxCount(4);
    setBeeding12mmHorizontalLegs(2);
    setBeeding12mmVerticalLegs(8);
    setBeeding12mmSubLegs([]);
    setBeeding12mmXValue(150);
  };

  const handleLoadStep6Example = () => {
    // User's exact Step 6 Example: 300 x 180 cm, 3" frame (considered 2.5" -> 12.70cm total deduction)
    // Horizontal Legs = 2, Vertical Legs = 6, X value = 2 (e.g. ₹2 / screw)
    setWidth(300);
    setHeight(180);
    setFrameSize('4x3');
    setBoxLengths([]);
    setGrillRungs(0);
    setGrillXValue(0);
    setShutterEnabled(true);
    setHorizontalLegs(2);
    setVerticalLegs(6);
    setSubLegs([]);
    setShutterXValue(0);
    setBeedingEnabled(false);
    setScrewsEnabled(true);
    setScrewHorizontalLegs(2);
    setScrewVerticalLegs(6);
    setScrewSubLegs([]);
    setScrewXValue(2);
    setScrewsPerMeter(10);
  };

  const handleLoadUserScreenshotExample = () => {
    // Exact screenshot scenario: 150x140, 4x2.5 (2.5" deduction = 12.70cm)
    // Shutter W = 137.30 cm, Shutter H = 127.30 cm
    // Horizontal Legs = 2 (= 2 x 137.30 cm), Vertical Legs = 6 (= 6 x 127.30 cm)
    setWidth(150);
    setHeight(140);
    setFrameSize('4x2.5');
    setBoxLengths([140, 140]);
    setGrillRungs(12);
    setGrillRungLength(150);
    setCustomGrillPieces([]);
    setGrillXValue(150);
    setCValue(122);
    setShutterEnabled(true);
    setHorizontalLegs(2);
    setVerticalLegs(6);
    setShutterXValue(200);
    setBeedingEnabled(true);
    setBeedingHorizontalLegs(2);
    setBeedingVerticalLegs(6);
    setBeedingXValue(150);
  };

  const handleLoadStep5Example = () => {
    // STEP 5 Example from User Prompt:
    // 150 x 140 cm, 4x3 frame (3" deduction = 15.24 cm)
    // Beeding W = 134.76 cm, Beeding H = 124.76 cm
    // Horizontal Legs = 2, Vertical Legs = 6, X value = 150
    setWidth(150);
    setHeight(140);
    setFrameSize('4x3');
    setBoxLengths([140, 140]);
    setGrillRungs(12);
    setGrillRungLength(150);
    setCustomGrillPieces([]);
    setGrillXValue(150);
    setCValue(122);
    setShutterEnabled(true);
    setHorizontalLegs(2);
    setVerticalLegs(6);
    setShutterXValue(200);
    setBeedingEnabled(true);
    setBeedingHorizontalLegs(2);
    setBeedingVerticalLegs(6);
    setBeedingSubLegs([]);
    setBeedingXValue(150);
  };

  const handleLoadStep4Example = () => {
    setWidth(150);
    setHeight(140);
    setFrameSize('6x4');
    setBoxLengths([140, 140]);
    setGrillRungs(12);
    setGrillRungLength(150);
    setCustomGrillPieces([]);
    setGrillXValue(150);
    setCValue(122);
    setShutterEnabled(true);
    setHorizontalLegs(6);
    setVerticalLegs(2);
    setShutterXValue(200);
    setBeedingEnabled(true);
    setBeedingHorizontalLegs(6);
    setBeedingVerticalLegs(2);
    setBeedingXValue(150);
  };

  const handleReset = () => {
    setWidth(150);
    setHeight(140);
    setFrameSize('4x2.5');
    setBoxLengths([]);
    setGrillRungs(0);
    setGrillRungLength(150);
    setCustomGrillPieces([]);
    setGrillXValue(rates.grillXValue || 150);
    setCValue(rates.kgRate || DEFAULT_C_VALUE);
    setShutterEnabled(false);
    setHorizontalLegs(0);
    setVerticalLegs(0);
    setSubLegs([]);
    setShutterXValue(rates.shutterRate || rates.fertechPoliRate || 200);
    setBeedingEnabled(false);
    setBeedingHorizontalLegs(0);
    setBeedingVerticalLegs(0);
    setBeedingSubLegs([]);
    setBeedingXValue(rates.beedingRate || 150);
    setScrewsEnabled(false);
    setScrewHorizontalLegs(0);
    setScrewVerticalLegs(0);
    setScrewSubLegs([]);
    setScrewXValue(rates.screwUnitPrice || 0);
    setScrewsPerMeter(rates.screwsPerMeter || 10);
    setBeeding12mmEnabled(false);
    setBeeding12mmBoxCount(undefined);
    setBeeding12mmHorizontalLegs(0);
    setBeeding12mmVerticalLegs(0);
    setBeeding12mmSubLegs([]);
    setBeeding12mmXValue(rates.beeding12mmRate || 150);
    setPipeEnabled(false);
    setPipeCategory('20x20 GP PIPE');
    setPipeHorizontalCount(0);
    setPipeVerticalCount(0);
    setPipeSubLegs([]);
    setPipeRates(rates.pipeRates || DEFAULT_PIPE_RATES);
    setPipeRate(rates.pipeRates['20x20 GP PIPE'] ?? 60);
    setCustomPipeWidth(undefined);
    setCustomPipeHeight(undefined);
    setHookAndStopperEnabled(false);
    setHookQty(0);
    setHookXValue(rates.hookRate || 5);
    setStopperQty(0);
    setStopperXValue(rates.stopperRate || 12);
    setHingesEnabled(false);
    setHingeCategories(
      rates.hingeRates.map((h, i) => ({
        id: h.id,
        category: h.category,
        qty: i === 0 ? 4 : i === 1 ? 2 : 6,
        xValue: h.xValue,
      }))
    );
    setHoleEnabled(false);
    setNumberOfHoles(2);
    setHoleRungs(undefined);
    setHoleXValue(rates.holeRate || 5);
    setLabourEnabled(false);
    setWeldingLabour(rates.weldingLabourRate || 1000);
    setPattaEnabled(false);
    setPattaLength(undefined);
    setPattaPieces(1);
    setPattaXValue(rates.pattaRate ?? 200);
    setCostingPercentage(rates.costingPercentage ?? 0);
  };

  const handleCopyText = async () => {
    if (!result) return;

    const lines: string[] = [
      `*ST-A CUSTOM CALCULATION REPORT*`,
      `Window Size: ${result.windowSize} cm`,
      `Frame Section Size: ${result.frameSize}`,
      `C Value (Rate/kg): ₹${cValue}`,
      ``,
      `*STEP 1: FRAME WEIGHT*`,
      `• Frame Length: 2 × (${width} + ${height}) = ${result.step1Frame.totalLength.toFixed(1)} cm`,
      `• 10 cm Units: ${result.step1Frame.units10cm.toFixed(2)} units`,
      `• Weight Rate: ${result.step1Frame.rate.toFixed(3)} kg / 10 cm`,
      `• Frame Weight: ${result.step1Frame.weight.toFixed(3)} kg`,
      ``,
      `*STEP 2: BOX + COVERING WEIGHT*`,
    ];

    if (result.step2Box.pieces > 0) {
      lines.push(`• Box Pieces (${result.step2Box.pieces}): ${result.step2Box.individualLengths.map((l) => `${l} cm`).join(', ')}`);
      lines.push(`• Total Box Length: ${result.step2Box.totalLength.toFixed(1)} cm (${(result.step2Box.totalLength / 10).toFixed(2)} units)`);
      lines.push(`• Box Rate: ${result.step2Box.boxRate.toFixed(3)} + Covering: ${result.step2Box.coveringRate.toFixed(3)} = ${result.step2Box.actualBoxRate.toFixed(3)} kg / 10 cm`);
      lines.push(`• Box Weight: ${result.step2Box.weight.toFixed(3)} kg`);
    } else {
      lines.push(`• No Box Members Included (0 kg)`);
    }

    lines.push(``);
    lines.push(`*COMBINED WEIGHT & BASE PRICE:*`);
    lines.push(`• Total Weight: ${result.step1Frame.weight.toFixed(3)} (Frame) + ${result.step2Box.weight.toFixed(3)} (Box) = ${result.totalWeight.toFixed(3)} kg`);
    lines.push(`• Weight Price: ${result.totalWeight.toFixed(3)} kg × ₹${cValue} = ₹${result.weightPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

    if ((result.step3Grill.numberOfRungs > 0 || result.step3Grill.customPieces.length > 0) && result.step3Grill.xValue > 0) {
      lines.push(``);
      lines.push(`*STEP 3: WINDOW GRILL*`);
      lines.push(`• Main Rungs: ${result.step3Grill.numberOfRungs} rungs × ${result.step3Grill.rungLengthCm.toFixed(1)} cm = ${result.step3Grill.mainLengthCm.toFixed(1)} cm`);
      if (result.step3Grill.customPieces.length > 0) {
        lines.push(`• Additional Custom Grill Pieces (${result.step3Grill.customPieces.length}):`);
        result.step3Grill.customPieces.forEach((p, idx) => {
          lines.push(`   ${idx + 1}. ${p.name}: ${p.rungs} × ${p.lengthCm.toFixed(1)} cm = ${p.totalLengthCm.toFixed(1)} cm`);
        });
        lines.push(`   Custom Grill Total: ${result.step3Grill.totalCustomLengthCm.toFixed(1)} cm`);
      }
      lines.push(`• Total Grill Length: ${result.step3Grill.totalLengthCm.toFixed(1)} cm (${result.step3Grill.grillLength.toFixed(3)} units of 600 cm)`);
      lines.push(`• Grill Rate (X Value): ₹${result.step3Grill.xValue} / 600 cm`);
      lines.push(`• Grill Price: ${result.step3Grill.grillLength.toFixed(3)} × ₹${result.step3Grill.xValue} = ₹${result.step3Grill.grillPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step4Shutter) {
      const sh = result.step4Shutter;
      lines.push(``);
      lines.push(`*STEP 4: SHUTTER CALCULATION*`);
      lines.push(`• Outer Profile: ${sh.outerProfileInches}" − 0.5" = ${sh.consideredInches}" (Considered for Shutter)`);
      lines.push(`• Deduction: ${sh.consideredInches}" × 2 × 2.54 = ${sh.deductionCm.toFixed(2)} cm`);
      lines.push(`• Net Shutter Dimensions: ${sh.shutterWidth.toFixed(2)} cm (W) × ${sh.shutterHeight.toFixed(2)} cm (H)`);
      lines.push(`• Main Horizontal Legs: ${sh.horizontalLegs} × ${sh.shutterWidth.toFixed(2)} cm = ${sh.horizontalLength.toFixed(2)} cm`);
      lines.push(`• Main Vertical Legs: ${sh.verticalLegs} × ${sh.shutterHeight.toFixed(2)} cm = ${sh.verticalLength.toFixed(2)} cm`);

      if (sh.subLegs && sh.subLegs.length > 0) {
        lines.push(`• Additional Sub Legs (${sh.subLegs.length}):`);
        sh.subLegs.forEach((sub, i) => {
          lines.push(`   ${i + 1}. ${sub.name}: ${sub.legs} × ${sub.lengthCm.toFixed(2)} cm = ${sub.totalLengthCm.toFixed(2)} cm`);
        });
        lines.push(`   Sub Legs Total Length: ${sh.totalSubLegsLength.toFixed(2)} cm`);
      }

      lines.push(`• Total Running Length: ${sh.totalRunningLength.toFixed(2)} cm (${sh.length.toFixed(4)} units of 600 cm)`);
      lines.push(`• Shutter Rate (X Value): ₹${sh.xValue} / 600 cm`);
      lines.push(`• Shutter Price: ${sh.length.toFixed(4)} × ₹${sh.xValue} = ₹${sh.shutterPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step5Beeding) {
      const bd = result.step5Beeding;
      lines.push(``);
      lines.push(`*STEP 5: BEEDING CALCULATION*`);
      lines.push(`• Outer Profile: ${bd.outerProfileInches}" − 0.5" = ${bd.consideredInches}" (Considered for Beeding)`);
      lines.push(`• Deduction: ${bd.consideredInches}" × 2 × 2.54 = ${bd.deductionCm.toFixed(2)} cm`);
      lines.push(`• Net Beeding Dimensions: ${bd.beedingWidth.toFixed(2)} cm (W) × ${bd.beedingHeight.toFixed(2)} cm (H)`);
      lines.push(`• Main Horizontal Legs: ${bd.horizontalLegs} × ${bd.beedingWidth.toFixed(2)} cm = ${bd.horizontalLength.toFixed(2)} cm`);
      lines.push(`• Main Vertical Legs: ${bd.verticalLegs} × ${bd.beedingHeight.toFixed(2)} cm = ${bd.verticalLength.toFixed(2)} cm`);

      if (bd.subLegs && bd.subLegs.length > 0) {
        lines.push(`• Additional Sub Legs (${bd.subLegs.length}):`);
        bd.subLegs.forEach((sub, i) => {
          lines.push(`   ${i + 1}. ${sub.name}: ${sub.legs} × ${sub.lengthCm.toFixed(2)} cm = ${sub.totalLengthCm.toFixed(2)} cm`);
        });
        lines.push(`   Sub Legs Total Length: ${bd.totalSubLegsLength.toFixed(2)} cm`);
      }

      lines.push(`• Total Running Length: ${bd.totalRunningLength.toFixed(2)} cm (${bd.beedingLength.toFixed(4)} units of 600 cm)`);
      lines.push(`• Beeding Rate (X Value): ₹${bd.xValue} / 600 cm`);
      lines.push(`• Beeding Price: ${bd.beedingLength.toFixed(4)} × ₹${bd.xValue} = ₹${bd.beedingPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step6Screws) {
      const sc = result.step6Screws;
      lines.push(``);
      lines.push(`*STEP 6: SCREWS CALCULATION*`);
      lines.push(`• Outer Profile: ${sc.outerProfileInches}" − 0.5" = ${sc.consideredSize}" (Considered Frame Size)`);
      lines.push(`• Deduction: ${sc.deductionPerSide.toFixed(2)} cm per side (Total: ${sc.totalDeduction.toFixed(2)} cm)`);
      lines.push(`• Shutter Dimensions: ${sc.shutterWidth.toFixed(2)} cm (W) × ${sc.shutterHeight.toFixed(2)} cm (H)`);
      lines.push(`• Horizontal Length: ${sc.horizontalLegs} × ${sc.shutterWidth.toFixed(2)} cm = ${sc.horizontalLength.toFixed(2)} cm`);
      lines.push(`• Vertical Length: ${sc.verticalLegs} × ${sc.shutterHeight.toFixed(2)} cm = ${sc.verticalLength.toFixed(2)} cm`);

      if (sc.subLegs && sc.subLegs.length > 0) {
        lines.push(`• Additional Sub Legs (${sc.subLegs.length}): Total ${sc.totalSubLegsLength.toFixed(2)} cm`);
      }

      lines.push(`• Total Running Length: ${sc.totalRunningLength.toFixed(2)} cm (${(sc.totalRunningLength / 100).toFixed(2)} meters)`);
      lines.push(`• Screw Rule: ${sc.screwsPerMeter} screws / meter`);
      lines.push(`• Total Screws: ${sc.totalScrews.toFixed(2)} screws (≈ ${Math.ceil(sc.totalScrews)} pcs)`);
      lines.push(`• Screw Rate (X Value): ₹${sc.xValue} / screw`);
      lines.push(`• Screw Price: ${sc.totalScrews.toFixed(2)} × ₹${sc.xValue} = ₹${sc.screwPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step7_12mmBeeding) {
      const b12 = result.step7_12mmBeeding;
      lines.push(``);
      lines.push(`*STEP 7: 12MM BEEDING CALCULATION*`);
      lines.push(`• Outer Profile: ${b12.outerProfileInches}" − 0.5" = ${b12.consideredFrameSize}" (Considered Frame Size)`);
      lines.push(`• Frame Deduction: ${b12.consideredFrameSize}" × 2 × 2.54 = ${b12.frameDeduction.toFixed(2)} cm (Both sides)`);
      lines.push(`• Box Deduction: ${b12.boxCount} boxes × 2.0" × 2.54 = ${b12.boxDeduction.toFixed(2)} cm (Width only)`);
      lines.push(`• Net 12mm Beeding Dimensions: ${b12.finalWidth.toFixed(2)} cm (W) × ${b12.finalHeight.toFixed(2)} cm (H)`);
      lines.push(`• Horizontal Legs: ${b12.horizontalLegs} × ${b12.finalWidth.toFixed(2)} cm = ${b12.horizontalLength.toFixed(2)} cm`);
      lines.push(`• Vertical Legs: ${b12.verticalLegs} × ${b12.finalHeight.toFixed(2)} cm = ${b12.verticalLength.toFixed(2)} cm`);

      if (b12.subLegs && b12.subLegs.length > 0) {
        lines.push(`• Additional Sub Legs (${b12.subLegs.length}):`);
        b12.subLegs.forEach((sub, i) => {
          lines.push(`   ${i + 1}. ${sub.name}: ${sub.legs} × ${sub.lengthCm.toFixed(2)} cm = ${sub.totalLengthCm.toFixed(2)} cm`);
        });
        lines.push(`   Sub Legs Total Length: ${b12.totalSubLegsLength.toFixed(2)} cm`);
      }

      lines.push(`• Total Running Length: ${b12.totalRunningLength.toFixed(2)} cm (${b12.length.toFixed(4)} units of 600 cm)`);
      lines.push(`• 12mm Beeding Rate (X Value): ₹${b12.xValue} / 600 cm`);
      lines.push(`• 12mm Beeding Price: ${b12.length.toFixed(4)} × ₹${b12.xValue} = ₹${b12.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step8Pipe) {
      const p = result.step8Pipe;
      lines.push(``);
      lines.push(`*STEP 8: PIPE CALCULATION*`);
      lines.push(`• Outer Profile: ${p.frameOuterSize}" − 0.5" = ${p.consideredFrameSize}" (Considered Frame Size)`);
      lines.push(`• Frame Deduction: ${p.consideredFrameSize}" × 2 × 2.54 = ${p.widthDeduction.toFixed(2)} cm (Both sides)`);
      lines.push(`• Net Pipe Dimensions: ${p.finalWidth.toFixed(2)} cm (W) × ${p.finalHeight.toFixed(2)} cm (H)`);
      lines.push(`• Pipe Category: ${p.pipeCategory}`);
      lines.push(`• Horizontal Count: ${p.horizontalCount} × ${p.finalWidth.toFixed(2)} cm = ${p.horizontalLength.toFixed(2)} cm`);
      lines.push(`• Vertical Count: ${p.verticalCount} × ${p.finalHeight.toFixed(2)} cm = ${p.verticalLength.toFixed(2)} cm`);

      if (p.subLegs && p.subLegs.length > 0) {
        lines.push(`• Additional Sub Legs (${p.subLegs.length}):`);
        p.subLegs.forEach((sub, i) => {
          lines.push(`   ${i + 1}. ${sub.name}: ${sub.legs} × ${sub.lengthCm.toFixed(2)} cm = ${sub.totalLengthCm.toFixed(2)} cm`);
        });
        lines.push(`   Sub Legs Total Length: ${p.totalSubLegsLength.toFixed(2)} cm`);
      }

      lines.push(`• Total Pipe Length: ${p.totalLengthCm.toFixed(2)} cm (${p.totalLengthMetres.toFixed(3)} metres)`);
      lines.push(`• Pipe Rate (X Value): ₹${p.xValue} / metre`);
      lines.push(`• Pipe Price: ${p.totalLengthMetres.toFixed(3)} m × ₹${p.xValue} = ₹${p.totalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step9HookAndStopper) {
      const hs = result.step9HookAndStopper;
      lines.push(``);
      lines.push(`*STEP 9: HARDWARE CALCULATION (HOOK, STOPPER, HANDLE, LOCK, TOWER BOLT)*`);
      if (hs.hook.qty > 0) {
        lines.push(`• Hook: ${hs.hook.qty} pcs × ₹${hs.hook.xValue} = ₹${hs.hook.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      }
      if (hs.stopper.qty > 0) {
        lines.push(`• Stopper: ${hs.stopper.qty} pcs × ₹${hs.stopper.xValue} = ₹${hs.stopper.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      }
      if (hs.handle.qty > 0) {
        lines.push(`• Handle: ${hs.handle.qty} pcs × ₹${hs.handle.xValue} = ₹${hs.handle.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      }
      if (hs.lock.qty > 0) {
        lines.push(`• Lock: ${hs.lock.qty} pcs × ₹${hs.lock.xValue} = ₹${hs.lock.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      }
      if (hs.towerBolt.qty > 0) {
        lines.push(`• Tower Bolt: ${hs.towerBolt.qty} pcs × ₹${hs.towerBolt.xValue} = ₹${hs.towerBolt.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      }
      lines.push(`• Hardware Grand Total: ₹${hs.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step10Hinges) {
      const hg = result.step10Hinges;
      lines.push(``);
      lines.push(`*STEP 10: HINGES CALCULATION*`);
      hg.hinges.forEach((item, idx) => {
        lines.push(`• ${idx + 1}. ${item.category}: ${item.qty} pcs × ₹${item.xValue} = ₹${item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      });
      lines.push(`• Hinges Grand Total: ₹${hg.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step11Hole) {
      const hl = result.step11Hole;
      lines.push(``);
      lines.push(`*STEP 11: HOLE CALCULATION*`);
      lines.push(`• Number of Holes: ${hl.numberOfHoles}`);
      lines.push(`• Number of Rungs: ${hl.numberOfRungs}`);
      lines.push(`• Hole Rate (X Value): ₹${hl.xValue} / hole`);
      lines.push(`• Hole Price: ${hl.numberOfHoles} holes × ${hl.numberOfRungs} rungs × ₹${hl.xValue} = ₹${hl.holeAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step12Labour) {
      const lb = result.step12Labour;
      lines.push(``);
      lines.push(`*STEP 12: LABOUR CALCULATION*`);
      lines.push(`• Welding Labour: ₹${lb.weldingLabour.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      lines.push(`• Putty & Painting Labour (40%): ₹${lb.puttyPaintingLabour.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      lines.push(`• Total Labour: ₹${lb.totalLabour.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    if (result.step13Patta) {
      const pt = result.step13Patta;
      lines.push(``);
      lines.push(`*STEP 13: PATTA CALCULATION*`);
      lines.push(`• Patta Length: ${pt.lengthCm.toFixed(2)} cm${pt.pieces > 1 ? ` × ${pt.pieces} pcs = ${pt.totalLengthCm.toFixed(2)} cm` : ''}`);
      lines.push(`• Standard 600 cm Units: (${pt.totalLengthCm.toFixed(2)} ÷ 600) = ${pt.units600cm.toFixed(4)} units`);
      lines.push(`• Patta Rate (X Value): ₹${pt.xValue} / 600 cm`);
      lines.push(`• Patta Cost: (${pt.totalLengthCm.toFixed(2)} ÷ 600) × ₹${pt.xValue} = ₹${pt.pattaCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }

    lines.push(`----------------------------------------`);
    if (result.costingPercentage > 0) {
      const divisor = Number((100 - result.costingPercentage).toFixed(2));
      lines.push(`Base Subtotal: ₹${result.subtotalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      lines.push(`Costing Percentage (${result.costingPercentage}% -> Base ÷ ${divisor} × 100): +₹${result.costingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    }
    lines.push(`FINAL CALCULATED PRICE: ₹${result.finalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

    const textToCopy = lines.join('\n');
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
        success = true;
      }
    } catch {
      // fallback
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.left = '-999999px';
        textarea.style.top = '-999999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        success = document.execCommand('copy');
        textarea.remove();
      } catch (err) {
        console.error('Copy fallback failed', err);
      }
    }

    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const isBoxAvailableForFrame = Boolean(BOX_WEIGHTS[frameSize]);

  return (
    <div className="space-y-6">
      {/* Title & Banner Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/80 to-slate-900 p-5 sm:p-6 border border-indigo-500/30 shadow-2xl relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/20 ring-1 ring-white/20">
              <Scale className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight m-0">
                  ST-A Custom Calculation Workspace
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                  STEP 1: FRAME
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
                  STEP 2: BOX
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                  STEP 3: GRILL
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-800">
                  STEP 4: SHUTTER + SUB LEGS
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-teal-950 text-teal-300 border border-teal-800">
                  STEP 5: BEEDING
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800">
                  STEP 6: SCREWS
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-violet-950 text-violet-300 border border-violet-800">
                  STEP 7: 12MM BEEDING
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-800">
                  STEP 8: PIPE
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800">
                  STEP 9: HOOK & STOPPER
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-950 text-sky-300 border border-sky-800">
                  STEP 10: HINGES
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-teal-950 text-teal-300 border border-teal-800">
                  STEP 11: HOLE
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-950 text-orange-300 border border-orange-800">
                  STEP 12: LABOUR
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-lime-950 text-lime-300 border border-lime-800">
                  STEP 13: PATTA
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-900 border border-slate-700 text-slate-300">
                  {isLocked ? <Lock className="h-3 w-3 text-amber-400" /> : <Unlock className="h-3 w-3 text-emerald-400" />}
                  <span>{isLocked ? 'MASTER LOCKED' : 'MASTER UNLOCKED'}</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Custom steel frame weight + box members + C-Value price + window grill + shutter profile & beeding + screws + 12mm beeding + GP pipe + hardware + hinges + hole + labour + patta
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadStep13Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-lime-950/90 to-emerald-950/90 hover:from-lime-900 hover:to-emerald-900 px-3.5 py-2 text-xs font-semibold text-lime-200 hover:text-white border border-lime-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 13 Patta Example (Height 250 cm ÷ 600 × ₹200 -> ₹83.33)"
            >
              <Sparkles className="h-3.5 w-3.5 text-lime-400" />
              <span>Step 13 (Patta 250×200)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep12Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-950/90 to-amber-950/90 hover:from-orange-900 hover:to-amber-900 px-3.5 py-2 text-xs font-semibold text-orange-200 hover:text-white border border-orange-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 12 Labour Example (Welding ₹1000 + 40% Putty/Painting ₹400 -> Total ₹1400)"
            >
              <Sparkles className="h-3.5 w-3.5 text-orange-400" />
              <span>Step 12 (Labour ₹1000)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep11Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-950/90 to-emerald-950/90 hover:from-teal-900 hover:to-emerald-900 px-3.5 py-2 text-xs font-semibold text-teal-200 hover:text-white border border-teal-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 11 Hole Example (2 holes × 8 rungs @ ₹5/hole -> Total 80)"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-400" />
              <span>Step 11 (2 Holes × 8 Rungs)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep10Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-950/90 to-blue-950/90 hover:from-sky-900 hover:to-blue-900 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:text-white border border-sky-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 10 Hinges Example (Cat 1: 4@10, Cat 2: 2@15, Cat 3: 6@20 -> Total 190)"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>Step 10 (Hinges)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep9Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-950/90 to-yellow-950/90 hover:from-amber-900 hover:to-yellow-900 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:text-white border border-amber-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 9 Hook & Stopper Example (Hook: 10@5, Stopper: 4@12 -> Total 98)"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Step 9 (Hook & Stopper)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep8Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-950/90 to-pink-950/90 hover:from-rose-900 hover:to-pink-900 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:text-white border border-rose-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 8 Pipe Example (200x210, 4x3 Frame 3', 2H+2V Pipes, 20x20 GP PIPE, Rate=60/m)"
            >
              <Sparkles className="h-3.5 w-3.5 text-rose-400" />
              <span>Step 8 (200×210 Pipe)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep7Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-950/90 to-purple-950/90 hover:from-violet-900 hover:to-purple-900 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:text-white border border-violet-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 7 12mm Beeding Example (200x150, 4x2.5 Frame 2.5', 4 Boxes, 2H+8V Legs, X=150)"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              <span>Step 7 (200×150 12mm Beeding)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep6Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-950/90 to-orange-950/90 hover:from-amber-900 hover:to-orange-900 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:text-white border border-amber-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 6 Screws Example (300x180, 4x3 Frame, 2H+6V Legs, X=2, 10 screws/m)"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Step 6 (300×180 Screws)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep5Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-950/90 to-emerald-950/90 hover:from-teal-900 hover:to-emerald-900 px-3.5 py-2 text-xs font-semibold text-teal-200 hover:text-white border border-teal-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 5 Beeding Example (150x140, 4x3 Frame, 2H+6V Beeding, X=150)"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-400" />
              <span>Step 5 (4×3 Beeding)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadUserScreenshotExample}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-950/90 to-indigo-950/90 hover:from-cyan-900 hover:to-indigo-900 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:text-white border border-cyan-700/60 transition-all shadow-sm active:scale-95"
              title="Load exact screenshot setup (150x140, 2H @ 137.30cm, 6V @ 127.30cm)"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span>Screenshot Setup (2H + 6V)</span>
            </button>
            <button
              type="button"
              onClick={handleLoadStep4Example}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-950/90 to-indigo-950/90 hover:from-fuchsia-900 hover:to-indigo-900 px-3.5 py-2 text-xs font-semibold text-fuchsia-200 hover:text-white border border-fuchsia-700/60 transition-all shadow-sm active:scale-95"
              title="Load Step 4 W3 Example (150x140, 6x4 Frame, 6H+2V Legs, X=200, C=122)"
            >
              <span>6×4 Example</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 transition-all shadow-sm active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              disabled={!result}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition-all shadow-md active:scale-95 ${copied
                ? 'bg-emerald-950 text-emerald-300 border-emerald-600 shadow-emerald-950/50'
                : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white border-transparent hover:opacity-95'
                }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>Copied Text!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Text</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Compact Notification & Active Loaded Product Reuse Strip (Full Library is in the separate Saved Products Tab) */}
      {(productSaveToast || activeSavedProduct) && (
        <div className="space-y-3">
          {productSaveToast && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 shadow">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0" />
                <span>{productSaveToast}</span>
              </div>
              {onOpenSavedProductsTab && (
                <button
                  type="button"
                  onClick={onOpenSavedProductsTab}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span>Open Saved Products Tab ({savedCustomProducts.length})</span>
                </button>
              )}
            </div>
          )}

          {activeSavedProduct && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/70 via-slate-950 to-indigo-950/70 border border-cyan-500/50 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-bold text-[10px]">
                    ACTIVE PRODUCT
                  </span>
                  <strong className="text-white text-sm">{activeSavedProduct.productName}</strong>
                  <span className="text-[11px] font-mono text-slate-400">
                    (Saved Ref: {activeSavedProduct.width}×{activeSavedProduct.height} cm • ₹{activeSavedProduct.savedFinalPrice.toLocaleString('en-IN')})
                  </span>
                </div>
                <p className="text-[11px] text-cyan-200/80 m-0">
                  Use this exact same product for your next custom measurement — enter new Width & Height below and all 12 steps will recalculate automatically:
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-cyan-700/60 font-mono text-xs">
                  <span className="text-cyan-400 font-bold">W:</span>
                  <NumericInput
                    type="number"
                    min={1}
                    value={nextMeasureWidth}
                    onChange={(e) => setNextMeasureWidth(e.target.value)}
                    className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white font-bold focus:outline-none focus:border-cyan-400"
                    title="New Outer Width (cm)"
                  />
                  <span className="text-slate-500">×</span>
                  <span className="text-cyan-400 font-bold">H:</span>
                  <NumericInput
                    type="number"
                    min={1}
                    value={nextMeasureHeight}
                    onChange={(e) => setNextMeasureHeight(e.target.value)}
                    className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white font-bold focus:outline-none focus:border-cyan-400"
                    title="New Outer Height (cm)"
                  />
                  <span className="text-[10px] text-slate-400">cm</span>
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoSyncBoxAndGrill}
                    onChange={(e) => setAutoSyncBoxAndGrill(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-cyan-500 h-3.5 w-3.5"
                  />
                  <span>Auto-sync Box & Grill</span>
                </label>

                <button
                  type="button"
                  onClick={handleApplyNextCustomMeasurement}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow transition-all active:scale-95"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Apply New Size</span>
                </button>

                {onOpenSavedProductsTab && (
                  <button
                    type="button"
                    onClick={onOpenSavedProductsTab}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-700/60 text-xs font-bold transition-colors"
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    <span>All Saved ({savedCustomProducts.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveSavedProduct(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                  title="Close active product bar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column: STEP 1, STEP 2, STEP 3 & STEP 4 Inputs (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* STEP 1: Dimensions & Frame Selection */}
          <div className="tint-blue rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Ruler className="h-4 w-4 text-cyan-400" />
                <span>Step 1: Frame Outer Dimensions & Section</span>
              </span>
              <span className="text-[11px] text-cyan-400 font-mono font-bold">
                Length = 2 × (W + H)
              </span>
            </div>

            {/* Width & Height */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">Outer Width (cm)</label>
                  <span className="font-mono text-cyan-400 font-bold">{width} cm</span>
                </div>
                <NumericInput
                  type="number"
                  min="1"
                  step="1"
                  value={width}
                  onChange={(e) => setWidth(Math.max(1, parseFloat(e.target.value) || 0))}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white font-mono font-bold focus:border-cyan-500 focus:outline-none"
                />
                <div className="flex gap-1.5 pt-1">
                  {[100, 150, 180, 200, 240, 280].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWidth(preset)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${width === preset
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-bold'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">Outer Height (cm)</label>
                  <span className="font-mono text-cyan-400 font-bold">{height} cm</span>
                </div>
                <NumericInput
                  type="number"
                  min="1"
                  step="1"
                  value={height}
                  onChange={(e) => setHeight(Math.max(1, parseFloat(e.target.value) || 0))}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white font-mono font-bold focus:border-cyan-500 focus:outline-none"
                />
                <div className="flex gap-1.5 pt-1">
                  {[100, 135, 140, 180, 210, 290].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setHeight(preset)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${height === preset
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-bold'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Frame Size Selection */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Frame Section Size:</span>
                </label>
                <span className="text-[11px] text-cyan-300 font-mono font-bold">
                  Selected: {frameSize} ({FRAME_WEIGHTS[frameSize]?.toFixed(3)} kg/10cm • Outer: {FRAME_OUTER_PROFILES[frameSize] ?? 2.5}")
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {Object.entries(FRAME_WEIGHTS).map(([size, weightRate]) => {
                  const isSelected = frameSize === size;
                  const hasBox = Boolean(BOX_WEIGHTS[size]);
                  const outerInches = FRAME_OUTER_PROFILES[size] ?? 2.5;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setFrameSize(size)}
                      className={`p-2.5 rounded-xl border text-left transition-all relative overflow-hidden ${isSelected
                        ? 'bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 border-cyan-500 shadow-md ring-1 ring-cyan-500/50'
                        : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-mono font-black ${isSelected ? 'text-cyan-300' : 'text-white'}`}>
                          {size}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[9px] px-1 rounded bg-slate-800 text-slate-300 font-mono">
                            {outerInches}"
                          </span>
                          {hasBox ? (
                            <span className="text-[9px] px-1 rounded bg-indigo-950 text-indigo-300 font-mono border border-indigo-800">
                              +BOX
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono block mt-1">
                        {weightRate.toFixed(3)} kg/10cm
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* STEP 2: Box + Covering Section */}
          <div className="tint-emerald rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="h-4 w-4 text-indigo-400" />
                <span>Step 2: Box + Covering Members</span>
              </span>
              <div className="flex items-center gap-2">
                {isBoxAvailableForFrame ? (
                  <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/80">
                    Box: {BOX_WEIGHTS[frameSize].box.toFixed(3)} + Cov: {BOX_WEIGHTS[frameSize].covering.toFixed(3)} = {(BOX_WEIGHTS[frameSize].box + BOX_WEIGHTS[frameSize].covering).toFixed(3)} kg/10cm
                  </span>
                ) : (
                  <span className="text-[11px] font-mono text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/80">
                    No BOX rate for {frameSize}
                  </span>
                )}
              </div>
            </div>

            {/* Box Pieces List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Configured Box Pieces ({boxLengths.length}): Total Length = {boxLengths.reduce((a, b) => a + b, 0)} cm
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBoxLengths([height, height])}
                    className="text-[10px] font-mono text-cyan-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded border border-slate-700"
                    title="Set 2 vertical boxes equal to window height"
                  >
                    2 × Height ({height}cm)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBoxPiece(height)}
                    className="text-[10px] font-mono font-bold text-white bg-cyan-600 hover:bg-cyan-500 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Box Piece</span>
                  </button>
                </div>
              </div>

              {boxLengths.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                  <p className="text-xs text-slate-500 m-0">No Box pieces added. Window will be calculated with frame only.</p>
                  <button
                    type="button"
                    onClick={() => handleAddBoxPiece(height)}
                    className="mt-2 text-xs font-semibold text-cyan-400 hover:underline"
                  >
                    + Add first Box piece ({height} cm)
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {boxLengths.map((length, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-slate-500 w-5">#{idx + 1}</span>
                        <span className="text-xs text-slate-300 font-semibold">Box Member:</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <NumericInput
                          type="number"
                          min="1"
                          step="1"
                          value={length}
                          onChange={(e) => handleUpdateBoxPiece(idx, parseFloat(e.target.value) || 0)}
                          className="w-20 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-cyan-300 text-right focus:outline-none focus:border-cyan-500"
                        />
                        <span className="text-[11px] text-slate-400 font-mono">cm</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBoxPiece(idx)}
                          className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                          title="Remove piece"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* STEP 3: Window Grill & C-Value Section */}
          <div className="tint-violet rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Grid className="h-4 w-4 text-emerald-400" />
                <span>Step 3: Window Grill & C Value Rate</span>
              </span>
              <span className="text-[11px] text-emerald-400 font-mono font-bold">
                (Total Grill cm ÷ 600) × X Value
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Window Grill Rungs & Rate */}
              <div className="space-y-3.5 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">Number of Grill Rungs</label>
                  <span className="font-mono text-cyan-400 font-bold">{grillRungs} Rungs</span>
                </div>
                <NumericInput
                  type="number"
                  min="0"
                  step="1"
                  value={grillRungs}
                  onChange={(e) => setGrillRungs(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white font-mono font-bold focus:border-cyan-500 focus:outline-none"
                />
                <div className="flex gap-1.5">
                  {[0, 8, 10, 12, 14, 16].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGrillRungs(preset)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${grillRungs === preset
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-bold'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                {/* CUSTOM CM PER RUNG */}
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-300 flex items-center gap-1">
                      <span>Grill Rung Length (Custom cm)</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 font-mono border border-emerald-800/60">
                        Custom CM
                      </span>
                    </label>
                    <span className="font-mono text-emerald-400 font-bold">{grillRungLength} cm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <NumericInput
                      type="number"
                      min="1"
                      step="0.1"
                      value={grillRungLength}
                      onChange={(e) => setGrillRungLength(Math.max(1, parseFloat(e.target.value) || 0))}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-cyan-300 font-mono font-bold focus:border-cyan-500 focus:outline-none"
                    />
                    <span className="text-xs text-slate-400 font-mono font-bold">cm</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setGrillRungLength(width)}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700"
                    >
                      Width ({width}cm)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGrillRungLength(height)}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700"
                    >
                      Height ({height}cm)
                    </button>
                    {currentShutterWidth > 0 && (
                      <button
                        type="button"
                        onClick={() => setGrillRungLength(Math.round(currentShutterWidth * 100) / 100)}
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700"
                      >
                        Net ({currentShutterWidth.toFixed(1)}cm)
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Main Grill Length: <strong className="text-white">{grillRungs} × {grillRungLength} cm = {(grillRungs * grillRungLength).toFixed(1)} cm</strong>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-300">Grill X Value (Rate / 600cm)</label>
                    <span className="font-mono text-emerald-400 font-bold">₹{grillXValue}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="text-xs font-bold text-slate-400 font-mono">₹</span>
                    <NumericInput
                      type="number"
                      min="0"
                      step="5"
                      value={grillXValue}
                      onChange={(e) => setGrillXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* C Value Rate (₹/kg) */}
              <div className="space-y-3 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-300">Custom C Value (Rate / kg)</label>
                    <span className="font-mono text-emerald-400 font-bold">₹{cValue} / kg</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    KG-to-Price multiplier applied to combined Frame + Box total weight
                  </p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-xs font-bold text-slate-400 font-mono">₹</span>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={cValue}
                      onChange={(e) => setCValue(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white font-mono font-bold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCValue(122)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-center"
                  >
                    Reset Default ₹122 / kg
                  </button>
                </div>
              </div>
            </div>

            {/* ADDITIONAL CUSTOM GRILL PIECES (CUSTOM CM LIST) */}
            <div className="rounded-xl bg-slate-950/60 p-3.5 border border-emerald-900/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-200">
                    Additional Custom Grill Pieces (Custom CM)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                    {customGrillPieces.length} pieces
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddCustomGrillPiece()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border border-emerald-700 transition-all active:scale-95"
                  title="Add custom grill piece with custom cm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>+ Add Custom CM Piece</span>
                </button>
              </div>

              {customGrillPieces.length === 0 ? (
                <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800/80 text-center flex items-center justify-between px-4">
                  <span className="text-xs text-slate-500 font-mono">No extra custom grill pieces added.</span>
                  <button
                    type="button"
                    onClick={() => handleAddCustomGrillPiece()}
                    className="text-[11px] text-emerald-400 hover:underline font-mono"
                  >
                    + Add Custom CM Grill Piece
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {customGrillPieces.map((p, idx) => {
                    const itemTotal = p.rungs * p.lengthCm;
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/90 border border-emerald-900/40 shadow-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold text-emerald-400 w-5">#{idx + 1}</span>
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => handleUpdateCustomGrillPiece(p.id, { name: e.target.value })}
                            className="w-36 bg-slate-900 border border-slate-700 px-2 py-1 rounded text-xs text-white font-medium focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                            <span className="text-[10px] text-slate-400 font-mono">Rungs:</span>
                            <NumericInput
                              type="number"
                              min="1"
                              step="1"
                              value={p.rungs}
                              onChange={(e) => handleUpdateCustomGrillPiece(p.id, { rungs: Math.max(1, parseInt(e.target.value) || 0) })}
                              className="w-12 bg-transparent text-xs font-mono font-bold text-white text-right focus:outline-none"
                            />
                          </div>

                          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                            <span className="text-[10px] text-slate-400 font-mono">Length:</span>
                            <NumericInput
                              type="number"
                              min="1"
                              step="0.1"
                              value={p.lengthCm}
                              onChange={(e) => handleUpdateCustomGrillPiece(p.id, { lengthCm: Math.max(0.1, parseFloat(e.target.value) || 0) })}
                              className="w-16 bg-transparent text-xs font-mono font-bold text-cyan-300 text-right focus:outline-none"
                            />
                            <span className="text-[10px] text-slate-400 font-mono">cm</span>
                          </div>

                          <div className="text-[11px] font-mono text-emerald-300 font-bold min-w-[120px] text-right">
                            = {p.rungs} × {p.lengthCm.toFixed(1)} cm
                            <span className="block text-[10px] text-slate-400 font-normal">
                              ({itemTotal.toFixed(1)} cm)
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveCustomGrillPiece(p.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                            title="Remove custom grill piece"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {result && (
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs font-mono">
                  <div className="text-slate-400">
                    Total Grill Length: <strong className="text-white">{result.step3Grill.totalLengthCm.toFixed(1)} cm</strong> ({result.step3Grill.grillLength.toFixed(3)} units)
                  </div>
                  <div className="text-emerald-400 font-bold">
                    Grill Price: ₹{result.step3Grill.grillPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* STEP 4: Shutter Profile Calculation with ADDITIONAL SUB LEGS */}
          <div className="tint-amber rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-fuchsia-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Square className="h-4 w-4 text-fuchsia-400" />
                  <span>Step 4: Shutter Calculation</span>
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-800">
                  Outer: {activeOuterInches}" − 0.5" = {activeConsideredInches}" Considered ({activeDeductionCm.toFixed(2)} cm deduction)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShutterEnabled(!shutterEnabled)}
                className={`px-3 py-1 rounded-xl text-xs font-bold font-mono border transition-all ${shutterEnabled
                  ? 'bg-fuchsia-600/20 text-fuchsia-300 border-fuchsia-500/50 shadow-sm'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
              >
                {shutterEnabled ? 'SHUTTER: ACTIVE' : 'SHUTTER: DISABLED'}
              </button>
            </div>

            {shutterEnabled ? (
              <div className="space-y-4">
                {/* Deduction Information Banner */}
                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                    <div className="flex flex-wrap items-center gap-2 text-slate-300">
                      <span className="text-slate-400">Actual Outer Frame:</span>
                      <strong className="text-white font-bold">{activeOuterInches}"</strong>
                      <span className="text-slate-500">− 0.5" =</span>
                      <span className="text-slate-400">Size Considered for Shutter:</span>
                      <strong className="text-fuchsia-300 font-bold">{activeConsideredInches}"</strong>
                    </div>
                    <div className="text-[10px] text-fuchsia-400 bg-fuchsia-950/60 px-2 py-0.5 rounded border border-fuchsia-800/60">
                      Rule: Deduct 0.5" before calculating size
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-slate-300 pt-0.5">
                    <div>
                      <span className="text-slate-400">Deduction Formula: </span>
                      <strong className="text-fuchsia-300">{activeConsideredInches}" × 2 × 2.54 = {activeDeductionCm.toFixed(2)} cm</strong>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1 bg-fuchsia-950/80 px-2 py-1 rounded-lg border border-fuchsia-700/60 shadow-inner">
                        <span className="text-fuchsia-300 font-bold">W:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={customShutterWidth !== undefined ? customShutterWidth : formulaShutterWidth.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustomShutterWidth(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-fuchsia-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net shutter width (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      <span className="text-slate-500 font-bold">×</span>

                      <div className="flex items-center gap-1 bg-fuchsia-950/80 px-2 py-1 rounded-lg border border-fuchsia-700/60 shadow-inner">
                        <span className="text-fuchsia-300 font-bold">H:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={customShutterHeight !== undefined ? customShutterHeight : formulaShutterHeight.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustomShutterHeight(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-fuchsia-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net shutter height (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      {(customShutterWidth !== undefined || customShutterHeight !== undefined) && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomShutterWidth(undefined);
                            setCustomShutterHeight(undefined);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-fuchsia-300 hover:text-white bg-fuchsia-900/60 hover:bg-fuchsia-800 px-2 py-1 rounded border border-fuchsia-700/60 transition-colors"
                          title="Reset shutter dimensions to auto formula"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Reference Rule Table */}
                  <div className="pt-2 border-t border-slate-800/60">
                    <div className="text-[10px] text-slate-400 mb-1 font-semibold flex items-center justify-between">
                      <span>Rule Standard Matrix:</span>
                      <span className="text-fuchsia-400">Selected: {activeOuterInches}" Frame → {activeConsideredInches}" Deduction Size</span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[10px] text-center">
                      {[
                        { actual: '2.5"', considered: '2"' },
                        { actual: '3"', considered: '2.5"' },
                        { actual: '4"', considered: '3.5"' },
                        { actual: '5"', considered: '4.5"' },
                        { actual: '6"', considered: '5.5"' },
                        { actual: '7"', considered: '6.5"' },
                      ].map((item) => {
                        const isMatch = activeOuterInches.toString() === item.actual.replace('"', '');
                        return (
                          <div
                            key={item.actual}
                            className={`p-1 rounded border transition-colors ${isMatch
                              ? 'bg-fuchsia-950 text-fuchsia-300 border-fuchsia-600 font-bold ring-1 ring-fuchsia-500/50'
                              : 'bg-slate-900/60 text-slate-400 border-slate-800/80'
                              }`}
                          >
                            <div className="text-[9px] text-slate-400">Outer {item.actual}</div>
                            <div className={isMatch ? 'text-white' : 'text-slate-300'}>↳ {item.considered}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Main Horizontal & Vertical Legs + Shutter X Value */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <label className="text-xs font-semibold text-slate-300 block">Horizontal Legs</label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={horizontalLegs}
                      onChange={(e) => setHorizontalLegs(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white font-mono font-bold focus:border-fuchsia-500 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-400 font-mono block font-bold">
                      = {horizontalLegs} × {currentShutterWidth.toFixed(2)} cm
                    </span>
                  </div>

                  <div className="space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <label className="text-xs font-semibold text-slate-300 block">Vertical Legs</label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={verticalLegs}
                      onChange={(e) => setVerticalLegs(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white font-mono font-bold focus:border-fuchsia-500 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-400 font-mono block font-bold">
                      = {verticalLegs} × {currentShutterHeight.toFixed(2)} cm
                    </span>
                  </div>

                  <div className="space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <label className="text-xs font-semibold text-slate-300 block">Shutter Rate (X Value)</label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-400 font-mono">₹</span>
                      <NumericInput
                        type="number"
                        min="0"
                        step="10"
                        value={shutterXValue}
                        onChange={(e) => setShutterXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white font-mono font-bold focus:border-fuchsia-500 focus:outline-none"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block">
                      Per 600 cm unit
                    </span>
                  </div>
                </div>

                {/* Quick Presets for Main Legs */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-400 font-mono">Quick Leg Presets:</span>
                  {[
                    { label: '2H + 6V (Screenshot)', h: 2, v: 6 },
                    { label: '6H + 2V (3-Shutter Example)', h: 6, v: 2 },
                    { label: '4H + 2V (2-Shutter)', h: 4, v: 2 },
                    { label: '2H + 2V (1-Shutter)', h: 2, v: 2 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setHorizontalLegs(preset.h);
                        setVerticalLegs(preset.v);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border transition-colors ${horizontalLegs === preset.h && verticalLegs === preset.v
                        ? 'bg-fuchsia-600/20 text-fuchsia-300 border-fuchsia-500/50 font-bold'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* ADDITIONAL SUB LEGS SECTION (ADDITIONAL SUB LEGS WILL COME ADD +) */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-fuchsia-300 flex items-center gap-1.5 uppercase tracking-wider">
                        <Plus className="h-3.5 w-3.5" />
                        <span>Additional Sub Legs ({subLegs.length})</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Add intermediate partition dividers, cross bars, or custom sash members
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAddSubLeg('horizontal')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-950/90 hover:bg-fuchsia-900 border border-fuchsia-700/60 text-fuchsia-200 text-[11px] font-mono font-bold transition-all shadow-sm active:scale-95"
                        title={`Add Horizontal Sub Leg (${currentShutterWidth.toFixed(2)} cm)`}
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Horizontal Sub Leg</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddSubLeg('vertical')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-950/90 hover:bg-fuchsia-900 border border-fuchsia-700/60 text-fuchsia-200 text-[11px] font-mono font-bold transition-all shadow-sm active:scale-95"
                        title={`Add Vertical Sub Leg (${currentShutterHeight.toFixed(2)} cm)`}
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Vertical Sub Leg</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddSubLeg('custom')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-mono font-bold transition-all shadow-sm active:scale-95"
                        title="Add Custom Length Sub Leg"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Custom Sub Leg</span>
                      </button>
                    </div>
                  </div>

                  {/* Sub Legs List */}
                  {subLegs.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800/80 text-center flex items-center justify-between px-4">
                      <span className="text-xs text-slate-500 font-mono">No additional sub legs added.</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddSubLeg('horizontal')}
                          className="text-[11px] text-fuchsia-400 hover:underline font-mono"
                        >
                          + Add Sub Horizontal ({currentShutterWidth.toFixed(2)} cm)
                        </button>
                        <span className="text-slate-600">•</span>
                        <button
                          type="button"
                          onClick={() => handleAddSubLeg('vertical')}
                          className="text-[11px] text-fuchsia-400 hover:underline font-mono"
                        >
                          + Add Sub Vertical ({currentShutterHeight.toFixed(2)} cm)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {subLegs.map((sub, idx) => {
                        const itemTotal = sub.legs * sub.lengthCm;
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/90 border border-fuchsia-900/40 shadow-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-fuchsia-400 w-5">#{idx + 1}</span>
                              <input
                                type="text"
                                value={sub.name}
                                onChange={(e) => handleUpdateSubLeg(sub.id, { name: e.target.value })}
                                className="w-32 bg-slate-900 border border-slate-700 px-2 py-1 rounded text-xs text-white font-medium focus:outline-none focus:border-fuchsia-500 font-mono"
                              />
                              <div className="flex gap-1">
                                {(['horizontal', 'vertical', 'custom'] as const).map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => {
                                      const newLen = t === 'horizontal'
                                        ? currentShutterWidth
                                        : t === 'vertical'
                                          ? currentShutterHeight
                                          : sub.lengthCm;
                                      handleUpdateSubLeg(sub.id, {
                                        type: t,
                                        lengthCm: Math.round(newLen * 100) / 100,
                                      });
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono capitalize border ${sub.type === t
                                      ? 'bg-fuchsia-600/30 text-fuchsia-300 border-fuchsia-500 font-bold'
                                      : 'bg-slate-900 text-slate-500 border-slate-800'
                                      }`}
                                  >
                                    {t === 'horizontal' ? 'H' : t === 'vertical' ? 'V' : 'Custom'}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                                <span className="text-[10px] text-slate-400 font-mono">Legs:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={sub.legs}
                                  onChange={(e) => handleUpdateSubLeg(sub.id, { legs: Math.max(0, parseInt(e.target.value) || 0) })}
                                  className="w-12 bg-transparent text-xs font-mono font-bold text-white text-right focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                                <span className="text-[10px] text-slate-400 font-mono">Length:</span>
                                <NumericInput
                                  type="number"
                                  min="1"
                                  step="0.01"
                                  value={sub.lengthCm}
                                  onChange={(e) => handleUpdateSubLeg(sub.id, { lengthCm: Math.max(0.1, parseFloat(e.target.value) || 0) })}
                                  className="w-16 bg-transparent text-xs font-mono font-bold text-cyan-300 text-right focus:outline-none"
                                />
                                <span className="text-[10px] text-slate-400 font-mono">cm</span>
                              </div>

                              <div className="text-[11px] font-mono text-fuchsia-300 font-bold min-w-[120px] text-right">
                                = {sub.legs} × {sub.lengthCm.toFixed(2)} cm
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  ({itemTotal.toFixed(2)} cm)
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveSubLeg(sub.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                                title="Remove sub leg"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Shutter calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* STEP 5: WINDOW BEEDING CALCULATION                             */}
          {/* ============================================================== */}
          <div className="tint-rose rounded-2xl bg-slate-900/90 p-5 border border-teal-500/30 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-950 text-teal-400 border border-teal-800">
                  <Grid className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-teal-300 uppercase tracking-wider">
                      STEP 5: Window Beeding Calculation
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-teal-950 text-teal-300 border border-teal-800 font-bold">
                      Rate / 600 cm
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Outer: {activeOuterInches}" − 0.5" = {activeConsideredInches}" Considered ({activeDeductionCm.toFixed(2)} cm deduction) → Net Beeding Size: {currentBeedingWidth.toFixed(2)} × {currentBeedingHeight.toFixed(2)} cm
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLegsFromShutter}
                  disabled={!beedingEnabled}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 transition-all disabled:opacity-50"
                  title="Copy leg counts and sub-legs from Shutter"
                >
                  Copy Legs from Shutter
                </button>
                <button
                  type="button"
                  onClick={() => setBeedingEnabled(!beedingEnabled)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border ${beedingEnabled
                    ? 'bg-teal-950 text-teal-300 border-teal-700 shadow-sm'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                >
                  {beedingEnabled ? 'Beeding Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            {beedingEnabled ? (
              <div className="space-y-4">
                {/* Profile Deduction Visual Bar */}
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-teal-900/40 text-xs space-y-2 font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-900/30 pb-2">
                    <div className="flex flex-wrap items-center gap-2 text-slate-300">
                      <span className="text-slate-400">Actual Outer Frame:</span>
                      <strong className="text-white font-bold">{activeOuterInches}"</strong>
                      <span className="text-slate-500">− 0.5" =</span>
                      <span className="text-slate-400">Size Considered for Beeding:</span>
                      <strong className="text-teal-300 font-bold">{activeConsideredInches}"</strong>
                    </div>
                    <div className="text-[10px] text-teal-400 bg-teal-950/60 px-2 py-0.5 rounded border border-teal-800/60">
                      Rule: Deduct 0.5" before calculating size
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-slate-300 pt-0.5">
                    <div>
                      <span className="text-slate-400">Deduction Formula: </span>
                      <strong className="text-teal-300 font-mono">{activeConsideredInches}" × 2 × 2.54 = {activeDeductionCm.toFixed(2)} cm</strong>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-slate-400">Net Beeding:</span>
                      <div className="flex items-center gap-1 bg-teal-950/80 px-2 py-1 rounded-lg border border-teal-700/60 shadow-inner">
                        <span className="text-teal-300 font-bold">W:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={customBeedingWidth !== undefined ? customBeedingWidth : formulaBeedingWidth.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustomBeedingWidth(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-teal-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net beeding width (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      <span className="text-slate-500 font-bold">×</span>

                      <div className="flex items-center gap-1 bg-teal-950/80 px-2 py-1 rounded-lg border border-teal-700/60 shadow-inner">
                        <span className="text-teal-300 font-bold">H:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={customBeedingHeight !== undefined ? customBeedingHeight : formulaBeedingHeight.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustomBeedingHeight(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-teal-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net beeding height (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      {(customBeedingWidth !== undefined || customBeedingHeight !== undefined) && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomBeedingWidth(undefined);
                            setCustomBeedingHeight(undefined);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-teal-300 hover:text-white bg-teal-900/60 hover:bg-teal-800 px-2 py-1 rounded border border-teal-700/60 transition-colors"
                          title="Reset beeding dimensions to auto formula"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Main Horizontal & Vertical Legs & Rate */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Horizontal Legs */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Horizontal Legs</span>
                      <span className="text-[10px] text-teal-400 font-mono">
                        {beedingHorizontalLegs} × {currentBeedingWidth.toFixed(2)} cm
                      </span>
                    </label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={beedingHorizontalLegs}
                      onChange={(e) => setBeedingHorizontalLegs(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-teal-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = <strong className="text-teal-300">{(beedingHorizontalLegs * currentBeedingWidth).toFixed(2)} cm</strong>
                    </div>
                  </div>

                  {/* Vertical Legs */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Vertical Legs</span>
                      <span className="text-[10px] text-teal-400 font-mono">
                        {beedingVerticalLegs} × {currentBeedingHeight.toFixed(2)} cm
                      </span>
                    </label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={beedingVerticalLegs}
                      onChange={(e) => setBeedingVerticalLegs(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-teal-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = <strong className="text-teal-300">{(beedingVerticalLegs * currentBeedingHeight).toFixed(2)} cm</strong>
                    </div>
                  </div>

                  {/* Beeding Rate (X Value) */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Beeding Rate (X)</span>
                      <span className="text-[10px] text-teal-400 font-mono">₹/600cm</span>
                    </label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={beedingXValue}
                      onChange={(e) => setBeedingXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-teal-400 font-mono font-bold focus:outline-none focus:border-teal-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      Per 600 cm bar unit
                    </div>
                  </div>
                </div>

                {/* ADDITIONAL SUB LEGS SECTION FOR BEEDING */}
                <div className="rounded-xl bg-slate-950/60 p-3.5 border border-teal-900/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        Additional Sub Legs (Beeding)
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-950 text-teal-300 border border-teal-800">
                        {beedingSubLegs.length} configured
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAddBeedingSubLeg('horizontal')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-950/80 hover:bg-teal-900 text-teal-300 border border-teal-700 transition-all active:scale-95"
                        title={`Add horizontal sub leg (${currentBeedingWidth.toFixed(2)} cm)`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Horizontal ({currentBeedingWidth.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddBeedingSubLeg('vertical')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-950/80 hover:bg-teal-900 text-teal-300 border border-teal-700 transition-all active:scale-95"
                        title={`Add vertical sub leg (${currentBeedingHeight.toFixed(2)} cm)`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Vertical ({currentBeedingHeight.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddBeedingSubLeg('custom')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all active:scale-95"
                        title="Add custom length sub leg"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Custom</span>
                      </button>
                    </div>
                  </div>

                  {/* Beeding Sub Legs List */}
                  {beedingSubLegs.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800/80 text-center flex items-center justify-between px-4">
                      <span className="text-xs text-slate-500 font-mono">No additional beeding sub legs added.</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddBeedingSubLeg('horizontal')}
                          className="text-[11px] text-teal-400 hover:underline font-mono"
                        >
                          + Add Sub Horizontal ({currentBeedingWidth.toFixed(2)} cm)
                        </button>
                        <span className="text-slate-600">•</span>
                        <button
                          type="button"
                          onClick={() => handleAddBeedingSubLeg('vertical')}
                          className="text-[11px] text-teal-400 hover:underline font-mono"
                        >
                          + Add Sub Vertical ({currentBeedingHeight.toFixed(2)} cm)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {beedingSubLegs.map((sub, idx) => {
                        const itemTotal = sub.legs * sub.lengthCm;
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/90 border border-teal-900/40 shadow-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-teal-400 w-5">#{idx + 1}</span>
                              <input
                                type="text"
                                value={sub.name}
                                onChange={(e) => handleUpdateBeedingSubLeg(sub.id, { name: e.target.value })}
                                className="w-32 bg-slate-900 border border-slate-700 px-2 py-1 rounded text-xs text-white font-medium focus:outline-none focus:border-teal-500 font-mono"
                              />
                              <div className="flex gap-1">
                                {(['horizontal', 'vertical', 'custom'] as const).map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => {
                                      const newLen = t === 'horizontal'
                                        ? currentBeedingWidth
                                        : t === 'vertical'
                                          ? currentBeedingHeight
                                          : sub.lengthCm;
                                      handleUpdateBeedingSubLeg(sub.id, {
                                        type: t,
                                        lengthCm: Math.round(newLen * 100) / 100,
                                      });
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono capitalize border ${sub.type === t
                                      ? 'bg-teal-600/30 text-teal-300 border-teal-500 font-bold'
                                      : 'bg-slate-900 text-slate-500 border-slate-800'
                                      }`}
                                  >
                                    {t === 'horizontal' ? 'H' : t === 'vertical' ? 'V' : 'Custom'}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                                <span className="text-[10px] text-slate-400 font-mono">Legs:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={sub.legs}
                                  onChange={(e) => handleUpdateBeedingSubLeg(sub.id, { legs: Math.max(0, parseInt(e.target.value) || 0) })}
                                  className="w-12 bg-transparent text-xs font-mono font-bold text-white text-right focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                                <span className="text-[10px] text-slate-400 font-mono">Length:</span>
                                <NumericInput
                                  type="number"
                                  min="1"
                                  step="0.01"
                                  value={sub.lengthCm}
                                  onChange={(e) => handleUpdateBeedingSubLeg(sub.id, { lengthCm: Math.max(0.1, parseFloat(e.target.value) || 0) })}
                                  className="w-16 bg-transparent text-xs font-mono font-bold text-cyan-300 text-right focus:outline-none"
                                />
                                <span className="text-[10px] text-slate-400 font-mono">cm</span>
                              </div>

                              <div className="text-[11px] font-mono text-teal-300 font-bold min-w-[120px] text-right">
                                = {sub.legs} × {sub.lengthCm.toFixed(2)} cm
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  ({itemTotal.toFixed(2)} cm)
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveBeedingSubLeg(sub.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                                title="Remove sub leg"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Beeding calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 6: Screws Calculation with ADDITIONAL SUB LEGS */}
          <div className="tint-cyan rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                      STEP 6: Window Screws Calculation
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950 text-amber-300 border border-amber-800 font-bold">
                      10 Screws / Meter
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Outer: {activeOuterInches}" − 0.5" = {activeConsideredInches}" Considered ({activeDeductionCm.toFixed(2)} cm deduction) → Net Shutter Size: {currentShutterWidth.toFixed(2)} × {currentShutterHeight.toFixed(2)} cm
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLegsToScrews}
                  disabled={!screwsEnabled}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition-all disabled:opacity-50"
                  title="Copy leg counts and sub-legs from Shutter"
                >
                  Copy Legs from Shutter
                </button>
                <button
                  type="button"
                  onClick={() => setScrewsEnabled(!screwsEnabled)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border ${screwsEnabled
                    ? 'bg-amber-950 text-amber-300 border-amber-700 shadow-sm'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                >
                  {screwsEnabled ? 'Screws Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            {screwsEnabled ? (
              <div className="space-y-4">
                {/* Profile Deduction Visual Bar */}
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-900/40 text-xs space-y-2 font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/30 pb-2">
                    <div className="flex flex-wrap items-center gap-2 text-slate-300">
                      <span className="text-slate-400">Actual Outer Frame:</span>
                      <strong className="text-white font-bold">{activeOuterInches}"</strong>
                      <span className="text-slate-500">− 0.5" =</span>
                      <span className="text-slate-400">Size Considered for Screws:</span>
                      <strong className="text-amber-300 font-bold">{activeConsideredInches}"</strong>
                    </div>
                    <div className="text-[10px] text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
                      Rule: Deduct 0.5" before calculating size
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-slate-300 pt-0.5">
                    <div>
                      <span className="text-slate-400">Deduction: </span>
                      <strong className="text-amber-300 font-mono">Per side: {(activeConsideredInches * 2.54).toFixed(2)} cm • Total: {activeDeductionCm.toFixed(2)} cm</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Shutter Size:</span>
                      <span className="px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-700/60 font-bold">
                        {currentShutterWidth.toFixed(2)} cm (W) × {currentShutterHeight.toFixed(2)} cm (H)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Main Horizontal & Vertical Legs, Screws/Meter & Rate */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  {/* Horizontal Legs */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Horizontal Legs</span>
                      <span className="text-[10px] text-amber-400 font-mono">
                        {screwHorizontalLegs} × {currentShutterWidth.toFixed(2)} cm
                      </span>
                    </label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={screwHorizontalLegs}
                      onChange={(e) => setScrewHorizontalLegs(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = {(screwHorizontalLegs * currentShutterWidth).toFixed(2)} cm
                    </div>
                  </div>

                  {/* Vertical Legs */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Vertical Legs</span>
                      <span className="text-[10px] text-amber-400 font-mono">
                        {screwVerticalLegs} × {currentShutterHeight.toFixed(2)} cm
                      </span>
                    </label>
                    <NumericInput
                      type="number"
                      min="0"
                      step="1"
                      value={screwVerticalLegs}
                      onChange={(e) => setScrewVerticalLegs(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = {(screwVerticalLegs * currentShutterHeight).toFixed(2)} cm
                    </div>
                  </div>

                  {/* Screws / Meter (Standard 10) */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Screws / Meter</span>
                      <span className="text-[10px] text-amber-400 font-mono font-bold bg-amber-950/80 px-1.5 py-0.5 rounded border border-amber-800/60">
                        Standard 10
                      </span>
                    </label>
                    <NumericInput
                      type="number"
                      min="1"
                      step="1"
                      value={screwsPerMeter}
                      onChange={(e) => setScrewsPerMeter(Math.max(1, parseInt(e.target.value) || 10))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                      placeholder="10"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      (Length ÷ 100) × {screwsPerMeter}
                    </div>
                  </div>

                  {/* Total Screws Quantity - AUTOMATICALLY CALCULATED */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-amber-900/50 space-y-1.5 shadow-sm">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span className="text-amber-300 font-bold">Total Screws</span>
                      <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800/60">
                        Auto Calc
                      </span>
                    </label>
                    <div className="w-full bg-slate-900 border border-amber-500/50 rounded-lg px-2.5 py-2 flex items-baseline justify-between shadow-inner">
                      <span className="text-sm sm:text-base text-amber-300 font-mono font-black">
                        {currentTotalScrews.toFixed(1)} <span className="text-[10px] font-normal text-amber-400/80">screws</span>
                      </span>
                      <span className="text-[11px] font-mono font-bold text-white bg-amber-950 px-1.5 py-0.5 rounded border border-amber-700 shrink-0">
                        ≈ {Math.ceil(currentTotalScrews)} pcs
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate" title={`= (${currentScrewTotalRunningLength.toFixed(1)} cm ÷ 100) × ${effectiveScrewsPerMeter}`}>
                      = ({currentScrewTotalRunningLength.toFixed(1)} ÷ 100) × {effectiveScrewsPerMeter}
                    </div>
                  </div>

                  {/* Price per screw (X Value) */}
                  <div className="rounded-xl bg-slate-950/60 p-3 border border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Screw Price (X)</span>
                      <span className="text-[10px] text-amber-400 font-mono font-bold">₹{screwXValue}/pc</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-400 font-mono">₹</span>
                      <NumericInput
                        type="number"
                        min="0"
                        step="0.5"
                        value={screwXValue}
                        onChange={(e) => setScrewXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        placeholder="0"
                      />
                    </div>
                    <div className="text-[11px] text-amber-300/90 font-mono font-semibold">
                      = ₹{(currentTotalScrews * screwXValue).toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Quick Presets for Screws */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-400 font-mono">Quick Leg Presets:</span>
                  {[
                    { label: '2H + 6V (Example)', h: 2, v: 6 },
                    { label: '6H + 2V (3-Shutter)', h: 6, v: 2 },
                    { label: '4H + 2V (2-Shutter)', h: 4, v: 2 },
                    { label: '2H + 2V (1-Shutter)', h: 2, v: 2 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setScrewHorizontalLegs(preset.h);
                        setScrewVerticalLegs(preset.v);
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* ADDITIONAL SUB LEGS FOR SCREWS */}
                <div className="pt-2 border-t border-slate-800/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                        Additional Sub Legs for Screws
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800">
                        {screwSubLegs.length} pieces
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAddScrewSubLeg('horizontal')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-700 transition-all active:scale-95"
                        title={`Add horizontal sub leg (${currentShutterWidth.toFixed(2)} cm)`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Horizontal ({currentShutterWidth.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddScrewSubLeg('vertical')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-700 transition-all active:scale-95"
                        title={`Add vertical sub leg (${currentShutterHeight.toFixed(2)} cm)`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Vertical ({currentShutterHeight.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddScrewSubLeg('custom')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all active:scale-95"
                        title="Add custom length sub leg"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Custom</span>
                      </button>
                    </div>
                  </div>

                  {/* Screw Sub Legs List */}
                  {screwSubLegs.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800/80 text-center flex items-center justify-between px-4">
                      <span className="text-xs text-slate-500 font-mono">No additional screw sub legs added.</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddScrewSubLeg('horizontal')}
                          className="text-[11px] text-amber-400 hover:underline font-mono"
                        >
                          + Add Sub Horizontal ({currentShutterWidth.toFixed(2)} cm)
                        </button>
                        <span className="text-slate-600">•</span>
                        <button
                          type="button"
                          onClick={() => handleAddScrewSubLeg('vertical')}
                          className="text-[11px] text-amber-400 hover:underline font-mono"
                        >
                          + Add Sub Vertical ({currentShutterHeight.toFixed(2)} cm)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {screwSubLegs.map((sub, idx) => {
                        const itemTotal = sub.legs * sub.lengthCm;
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/90 border border-amber-900/40 shadow-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-amber-400 w-5">#{idx + 1}</span>
                              <input
                                type="text"
                                value={sub.name}
                                onChange={(e) => handleUpdateScrewSubLeg(sub.id, { name: e.target.value })}
                                className="w-32 bg-slate-900 border border-slate-700 px-2 py-1 rounded text-xs text-white font-medium focus:outline-none focus:border-amber-500 font-mono"
                              />
                              <div className="flex gap-1">
                                {(['horizontal', 'vertical', 'custom'] as const).map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => {
                                      const defaultLen = t === 'horizontal'
                                        ? currentShutterWidth
                                        : t === 'vertical'
                                          ? currentShutterHeight
                                          : sub.lengthCm;
                                      handleUpdateScrewSubLeg(sub.id, {
                                        type: t,
                                        lengthCm: Math.round(defaultLen * 100) / 100,
                                      });
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold border transition-colors ${sub.type === t
                                      ? 'bg-amber-600 text-white border-amber-500'
                                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                                      }`}
                                  >
                                    {t.substr(0, 4)}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                                <span className="text-[10px] text-slate-400 font-mono">Legs:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={sub.legs}
                                  onChange={(e) => handleUpdateScrewSubLeg(sub.id, { legs: Math.max(0, parseInt(e.target.value) || 0) })}
                                  className="w-12 bg-transparent text-xs font-mono font-bold text-white text-right focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                                <span className="text-[10px] text-slate-400 font-mono">Length:</span>
                                <NumericInput
                                  type="number"
                                  min="1"
                                  step="0.01"
                                  value={sub.lengthCm}
                                  onChange={(e) => handleUpdateScrewSubLeg(sub.id, { lengthCm: Math.max(0.1, parseFloat(e.target.value) || 0) })}
                                  className="w-16 bg-transparent text-xs font-mono font-bold text-cyan-300 text-right focus:outline-none"
                                />
                                <span className="text-[10px] text-slate-400 font-mono">cm</span>
                              </div>

                              <div className="text-[11px] font-mono text-amber-300 font-bold min-w-[120px] text-right">
                                = {sub.legs} × {sub.lengthCm.toFixed(2)} cm
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  ({itemTotal.toFixed(2)} cm)
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveScrewSubLeg(sub.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                                title="Remove sub leg"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Screws calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 7: 12mm Beeding Calculation with ADDITIONAL SUB LEGS */}
          <div className="tint-blue rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Grid className="h-4 w-4 text-violet-400" />
                  <span>STEP 7: 12mm Beeding Calculation</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-violet-950 text-violet-300 border border-violet-800">
                  (Total Length ÷ 600) × X
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-400 font-medium">Enable 12mm Beeding:</label>
                <input
                  type="checkbox"
                  checked={beeding12mmEnabled}
                  onChange={(e) => setBeeding12mmEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-violet-600 focus:ring-violet-500 h-4 w-4"
                />
              </div>
            </div>

            {beeding12mmEnabled ? (
              <div className="space-y-4">
                {/* 12mm Beeding Deduction Summary Banner */}
                <div className="p-3.5 rounded-xl bg-violet-950/30 border border-violet-800/60 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-violet-200">
                      Outer Profile {activeOuterInches}" − 0.5" = <strong className="text-white">{activeConsideredInches}"</strong> (Frame Deduction)
                    </span>
                    <span className="font-mono text-cyan-300 text-[11px]">
                      Frame: {activeConsideredInches}" × 2 × 2.54 = {current12mmFrameDeduction.toFixed(2)} cm
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-violet-200">
                      BOX Deduction (Width Only): {effective12mmBoxCount} boxes × 2.0" × 2.54 = <strong className="text-white">{current12mmBoxDeduction.toFixed(2)} cm</strong>
                    </span>
                    <span className="font-mono text-purple-300 text-[11px]">
                      {effective12mmBoxCount} × 5.08 cm
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-violet-900/60 font-mono text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-slate-400">Net 12mm Beeding Dimensions:</span>

                      {/* Editable Width Input */}
                      <div className="flex items-center gap-1 bg-violet-950/80 px-2 py-1 rounded-lg border border-violet-700/60 shadow-inner">
                        <span className="text-violet-300 font-bold">W:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={custom12mmWidth !== undefined ? custom12mmWidth : formula12mmWidth.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustom12mmWidth(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-violet-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net 12mm beeding width (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      <span className="text-slate-500 font-bold">×</span>

                      {/* Editable Height Input */}
                      <div className="flex items-center gap-1 bg-violet-950/80 px-2 py-1 rounded-lg border border-violet-700/60 shadow-inner">
                        <span className="text-violet-300 font-bold">H:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={custom12mmHeight !== undefined ? custom12mmHeight : formula12mmHeight.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustom12mmHeight(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-violet-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net 12mm beeding height (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      <span className="text-[10px] text-slate-400">
                        {custom12mmWidth !== undefined || custom12mmHeight !== undefined ? (
                          <span className="text-amber-400 font-semibold">(Custom Dimension Active)</span>
                        ) : (
                          `(W = ${width} − ${current12mmFrameDeduction.toFixed(2)} − ${current12mmBoxDeduction.toFixed(2)} cm, H = ${height} − ${current12mmFrameDeduction.toFixed(2)} cm)`
                        )}
                      </span>
                    </div>

                    {(custom12mmWidth !== undefined || custom12mmHeight !== undefined) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustom12mmWidth(undefined);
                          setCustom12mmHeight(undefined);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-violet-300 hover:text-white bg-violet-900/60 hover:bg-violet-800 px-2 py-1 rounded border border-violet-700/60 transition-colors"
                        title="Reset 12mm beeding dimensions to auto formula"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset to Auto Formula</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Box Count Configuration for 12mm Beeding */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Box className="h-3.5 w-3.5 text-violet-400" />
                      <span>BOX Count for 12mm Beeding (2.0" / 5.08 cm deduction on Width each)</span>
                    </label>
                    <span className="text-[11px] font-mono font-bold text-violet-300">
                      {effective12mmBoxCount} Boxes (= {current12mmBoxDeduction.toFixed(2)} cm deduction)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <NumericInput
                      type="number"
                      min="0"
                      value={effective12mmBoxCount}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setBeeding12mmBoxCount(isNaN(val) || val < 0 ? 0 : val);
                      }}
                      className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-violet-500"
                    />
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2, 3, 4, 6].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setBeeding12mmBoxCount(cnt)}
                          className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${effective12mmBoxCount === cnt
                            ? 'bg-violet-900/80 text-violet-200 border-violet-500 font-bold'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                        >
                          {cnt}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setBeeding12mmBoxCount(boxLengths.length)}
                        className="px-2.5 py-1 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors ml-1"
                        title="Sync with Step 2 Box pieces"
                      >
                        Sync Step 2 ({boxLengths.length})
                      </button>
                    </div>
                  </div>
                </div>

                {/* Main Legs Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-slate-300">Horizontal Legs</label>
                      <span className="text-[11px] text-violet-300 font-mono">
                        {beeding12mmHorizontalLegs} × {current12mmWidth.toFixed(2)} cm
                      </span>
                    </div>
                    <NumericInput
                      type="number"
                      min="0"
                      value={beeding12mmHorizontalLegs}
                      onChange={(e) => setBeeding12mmHorizontalLegs(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-violet-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = {(beeding12mmHorizontalLegs * current12mmWidth).toFixed(2)} cm
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-slate-300">Vertical Legs</label>
                      <span className="text-[11px] text-violet-300 font-mono">
                        {beeding12mmVerticalLegs} × {current12mmHeight.toFixed(2)} cm
                      </span>
                    </div>
                    <NumericInput
                      type="number"
                      min="0"
                      value={beeding12mmVerticalLegs}
                      onChange={(e) => setBeeding12mmVerticalLegs(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-violet-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = {(beeding12mmVerticalLegs * current12mmHeight).toFixed(2)} cm
                    </div>
                  </div>
                </div>

                {/* 12mm Beeding Rate (X Value) */}
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-200">
                        12mm Beeding X Value (Rate / 600 cm)
                      </label>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Price per standard 600 cm beeding profile
                      </p>
                    </div>
                    <span className="text-sm font-mono font-bold text-violet-300">
                      ₹{beeding12mmXValue} / 600cm
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-44">
                      <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-mono">₹</span>
                      <NumericInput
                        type="number"
                        min="0"
                        value={beeding12mmXValue}
                        onChange={(e) => setBeeding12mmXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-violet-500"
                        placeholder="0"
                      />
                    </div>
                    <div className="text-[11px] text-violet-300/90 font-mono font-semibold">
                      = {current12mmLength.toFixed(4)} of 600cm × ₹{beeding12mmXValue} = ₹{current12mmPrice.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Quick Presets for 12mm Beeding */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-400 font-mono">Quick Leg Presets:</span>
                  {[
                    { label: '2H + 8V (Example)', h: 2, v: 8 },
                    { label: '2H + 6V (3-Shutter)', h: 2, v: 6 },
                    { label: '4H + 2V (2-Shutter)', h: 4, v: 2 },
                    { label: '2H + 2V (1-Shutter)', h: 2, v: 2 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setBeeding12mmHorizontalLegs(preset.h);
                        setBeeding12mmVerticalLegs(preset.v);
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* ADDITIONAL SUB LEGS FOR 12MM BEEDING */}
                <div className="pt-2 border-t border-slate-800/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                        Additional Sub Legs for 12mm Beeding
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-violet-950 text-violet-300 border border-violet-800">
                        + Sub Legs
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAdd12mmBeedingSubLeg('horizontal')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-violet-300 border border-slate-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Horizontal ({current12mmWidth.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdd12mmBeedingSubLeg('vertical')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-violet-300 border border-slate-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Vertical ({current12mmHeight.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdd12mmBeedingSubLeg('custom')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Custom Piece</span>
                      </button>
                      {subLegs.length > 0 && (
                        <button
                          type="button"
                          onClick={handleCopyLegsTo12mmBeeding}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-violet-950/80 hover:bg-violet-900 text-violet-200 border border-violet-700 transition-colors"
                          title="Copy Shutter main legs and sub legs to 12mm Beeding"
                        >
                          <span>Copy from Shutter</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {beeding12mmSubLegs.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                      <span className="text-xs text-slate-500">
                        No additional sub legs added. Click above to add extra horizontal, vertical, or custom 12mm beeding members.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {beeding12mmSubLegs.map((sub, index) => {
                        const totalLen = (sub.legs || 0) * (sub.lengthCm || 0);
                        return (
                          <div
                            key={sub.id}
                            className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-[140px]">
                              <span className="font-mono text-slate-500 font-bold">{index + 1}.</span>
                              <input
                                type="text"
                                value={sub.name}
                                onChange={(e) => handleUpdate12mmBeedingSubLeg(sub.id, { name: e.target.value })}
                                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-semibold focus:outline-none focus:border-violet-500 w-32"
                              />
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-mono font-bold ${sub.type === 'horizontal'
                                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                                  : sub.type === 'vertical'
                                    ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                                    : 'bg-violet-950 text-violet-300 border border-violet-800'
                                  }`}
                              >
                                {sub.type}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400">Legs:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  value={sub.legs}
                                  onChange={(e) =>
                                    handleUpdate12mmBeedingSubLeg(sub.id, {
                                      legs: Math.max(0, parseInt(e.target.value, 10) || 0),
                                    })
                                  }
                                  className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono font-bold focus:outline-none focus:border-violet-500"
                                />
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400">Length:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={sub.lengthCm}
                                  onChange={(e) =>
                                    handleUpdate12mmBeedingSubLeg(sub.id, {
                                      lengthCm: Math.max(0, parseFloat(e.target.value) || 0),
                                    })
                                  }
                                  className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono font-bold focus:outline-none focus:border-violet-500"
                                />
                                <span className="text-slate-500 font-mono">cm</span>
                              </div>

                              <div className="font-mono text-violet-300 font-semibold min-w-[90px] text-right">
                                = {totalLen.toFixed(2)} cm
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemove12mmBeedingSubLeg(sub.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                                title="Remove sub leg"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">12mm Beeding calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 8: Pipe Calculation with ADDITIONAL SUB LEGS */}
          <div className="tint-emerald rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Square className="h-4 w-4 text-rose-400" />
                  <span>STEP 8: Window Pipe Calculation</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-800">
                  (Total Length cm ÷ 600) × Rate
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-400 font-medium">Enable Pipe:</label>
                <input
                  type="checkbox"
                  checked={pipeEnabled}
                  onChange={(e) => setPipeEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-rose-600 focus:ring-rose-500 h-4 w-4"
                />
              </div>
            </div>

            {pipeEnabled ? (
              <div className="space-y-4">
                {/* Pipe Deduction Summary Banner */}
                <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-800/60 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-rose-200">
                      Outer Profile {activeOuterInches}" − 0.5" = <strong className="text-white">{activeConsideredInches}"</strong> (Frame Deduction Only)
                    </span>
                    <span className="font-mono text-cyan-300 text-[11px]">
                      Deduction: {activeConsideredInches}" × 2 × 2.54 = {currentPipeFrameDeduction.toFixed(2)} cm
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-rose-900/60 font-mono text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-slate-400">Net Pipe Dimensions:</span>

                      {/* Editable Width Input */}
                      <div className="flex items-center gap-1 bg-rose-950/80 px-2 py-1 rounded-lg border border-rose-700/60 shadow-inner">
                        <span className="text-rose-300 font-bold">W:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={customPipeWidth !== undefined ? customPipeWidth : formulaPipeWidth.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustomPipeWidth(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-rose-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net pipe width (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      <span className="text-slate-500 font-bold">×</span>

                      {/* Editable Height Input */}
                      <div className="flex items-center gap-1 bg-rose-950/80 px-2 py-1 rounded-lg border border-rose-700/60 shadow-inner">
                        <span className="text-rose-300 font-bold">H:</span>
                        <NumericInput
                          type="number"
                          step="0.01"
                          min="1"
                          value={customPipeHeight !== undefined ? customPipeHeight : formulaPipeHeight.toFixed(2)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCustomPipeHeight(!isNaN(val) && val > 0 ? val : undefined);
                          }}
                          className="w-20 bg-slate-900 border border-rose-600/70 rounded px-1.5 py-0.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400"
                          title="Edit net pipe height (cm)"
                        />
                        <span className="text-[11px] text-slate-400">cm</span>
                      </div>

                      <span className="text-[10px] text-slate-400">
                        {customPipeWidth !== undefined || customPipeHeight !== undefined ? (
                          <span className="text-amber-400 font-semibold">(Custom Dimension Active)</span>
                        ) : (
                          `(${width} − ${currentPipeFrameDeduction.toFixed(2)} cm × ${height} − ${currentPipeFrameDeduction.toFixed(2)} cm)`
                        )}
                      </span>
                    </div>

                    {(customPipeWidth !== undefined || customPipeHeight !== undefined) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomPipeWidth(undefined);
                          setCustomPipeHeight(undefined);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-rose-300 hover:text-white bg-rose-900/60 hover:bg-rose-800 px-2 py-1 rounded border border-rose-700/60 transition-colors"
                        title="Reset pipe dimensions to auto formula (Width - Frame Deduction)"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset to Auto Formula</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Pipe Category Selection & Rate Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-slate-200">Pipe Category</label>
                      <span className="text-[10px] text-rose-300 font-mono font-bold">GP Pipe</span>
                    </div>
                    <select
                      value={pipeCategory}
                      onChange={(e) => {
                        const newCat = e.target.value;
                        setPipeCategory(newCat);
                        if (pipeRates[newCat] !== undefined && pipeRates[newCat] > 0) {
                          setPipeRate(pipeRates[newCat]);
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-rose-500"
                    >
                      {Object.keys(pipeRates).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat} {pipeRates[cat] > 0 ? `(₹${pipeRates[cat]}/Length)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-slate-200">Pipe Rate (₹ / Length · 6m)</label>
                      <span className="text-xs font-mono font-bold text-rose-300">₹{currentPipeXValue} / Length</span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                      <NumericInput
                        type="number"
                        min="0"
                        step="0.1"
                        value={pipeRate === 0 ? '' : pipeRate}
                        onChange={(e) => {
                          const val = Math.max(0, parseFloat(e.target.value) || 0);
                          setPipeRate(val);
                          setPipeRates((prev) => ({ ...prev, [pipeCategory]: val }));
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-rose-500"
                        placeholder="0"
                      />
                    </div>
                    <div className="text-[11px] text-rose-300/90 font-mono font-semibold">
                      = {currentPipeTotalLengthCm.toFixed(2)} cm ÷ 600 = {currentPipeTotalLengths.toFixed(4)} Length × ₹{currentPipeXValue} = ₹{currentPipePrice.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Main Pipe Counts Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-slate-300">Horizontal Pipe Count</label>
                      <span className="text-[11px] text-rose-300 font-mono">
                        {pipeHorizontalCount} × {currentPipeWidth.toFixed(2)} cm
                      </span>
                    </div>
                    <NumericInput
                      type="number"
                      min="0"
                      value={pipeHorizontalCount}
                      onChange={(e) => setPipeHorizontalCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-rose-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = {(pipeHorizontalCount * currentPipeWidth).toFixed(2)} cm
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-slate-300">Vertical Pipe Count</label>
                      <span className="text-[11px] text-rose-300 font-mono">
                        {pipeVerticalCount} × {currentPipeHeight.toFixed(2)} cm
                      </span>
                    </div>
                    <NumericInput
                      type="number"
                      min="0"
                      value={pipeVerticalCount}
                      onChange={(e) => setPipeVerticalCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-rose-500"
                    />
                    <div className="text-[11px] text-slate-400 font-mono">
                      = {(pipeVerticalCount * currentPipeHeight).toFixed(2)} cm
                    </div>
                  </div>
                </div>

                {/* Quick Presets for Pipes */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-400 font-mono">Quick Presets:</span>
                  {[
                    { label: '2H + 2V (Example)', h: 2, v: 2 },
                    { label: '2H + 4V', h: 2, v: 4 },
                    { label: '3H + 3V', h: 3, v: 3 },
                    { label: '4H + 2V', h: 4, v: 2 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setPipeHorizontalCount(preset.h);
                        setPipeVerticalCount(preset.v);
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* ADDITIONAL SUB LEGS FOR PIPES */}
                <div className="pt-2 border-t border-slate-800/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                        Additional Sub Pipes / Pieces
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-800">
                        + Sub Pipes
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAddPipeSubLeg('horizontal')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Horizontal ({currentPipeWidth.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddPipeSubLeg('vertical')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Vertical ({currentPipeHeight.toFixed(1)} cm)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddPipeSubLeg('custom')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        <span>+ Custom Pipe</span>
                      </button>
                      {subLegs.length > 0 && (
                        <button
                          type="button"
                          onClick={handleCopyLegsToPipe}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-700 transition-colors"
                          title="Copy Shutter main legs and sub legs to Pipe"
                        >
                          <span>Copy from Shutter</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {pipeSubLegs.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                      <span className="text-xs text-slate-500">
                        No additional sub pipes added. Click above to add extra horizontal, vertical, or custom pipe members.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {pipeSubLegs.map((sub, index) => {
                        const totalLen = (sub.legs || 0) * (sub.lengthCm || 0);
                        return (
                          <div
                            key={sub.id}
                            className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-[140px]">
                              <span className="font-mono text-slate-500 font-bold">{index + 1}.</span>
                              <input
                                type="text"
                                value={sub.name}
                                onChange={(e) => handleUpdatePipeSubLeg(sub.id, { name: e.target.value })}
                                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-semibold focus:outline-none focus:border-rose-500 w-32"
                              />
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-mono font-bold ${sub.type === 'horizontal'
                                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                                  : sub.type === 'vertical'
                                    ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                                    : 'bg-rose-950 text-rose-300 border border-rose-800'
                                  }`}
                              >
                                {sub.type}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400">Pipes:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  value={sub.legs}
                                  onChange={(e) =>
                                    handleUpdatePipeSubLeg(sub.id, {
                                      legs: Math.max(0, parseInt(e.target.value, 10) || 0),
                                    })
                                  }
                                  className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono font-bold focus:outline-none focus:border-rose-500"
                                />
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400">Length:</span>
                                <NumericInput
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={sub.lengthCm}
                                  onChange={(e) =>
                                    handleUpdatePipeSubLeg(sub.id, {
                                      lengthCm: Math.max(0, parseFloat(e.target.value) || 0),
                                    })
                                  }
                                  className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono font-bold focus:outline-none focus:border-rose-500"
                                />
                                <span className="text-slate-500 font-mono">cm</span>
                              </div>

                              <div className="font-mono text-rose-300 font-semibold min-w-[90px] text-right">
                                = {totalLen.toFixed(2)} cm
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemovePipeSubLeg(sub.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                                title="Remove sub leg"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Pipe calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 9: Hardware Calculation (Hook, Stopper, Handle, Lock, Tower Bolt) */}
          <div className="tint-violet rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Wrench className="h-4 w-4 text-amber-400" />
                  <span>STEP 9: Hardware (Hook, Stopper, Handle, Lock, Tower Bolt)</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800">
                  Units × Rate
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-400 font-medium">Enable Step 9 Hardware:</label>
                <input
                  type="checkbox"
                  checked={hookAndStopperEnabled}
                  onChange={(e) => setHookAndStopperEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-amber-600 focus:ring-amber-500 h-4 w-4"
                />
              </div>
            </div>

            {hookAndStopperEnabled ? (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300">
                    <div>
                      Hook: <strong className="text-amber-300">{hookQty}×₹{hookXValue} = ₹{(hookQty * hookXValue).toFixed(2)}</strong>
                    </div>
                    <span>•</span>
                    <div>
                      Stopper: <strong className="text-amber-300">{stopperQty}×₹{stopperXValue} = ₹{(stopperQty * stopperXValue).toFixed(2)}</strong>
                    </div>
                    <span>•</span>
                    <div>
                      Handle: <strong className="text-amber-300">{handleQty}×₹{handleXValue} = ₹{(handleQty * handleXValue).toFixed(2)}</strong>
                    </div>
                    <span>•</span>
                    <div>
                      Lock: <strong className="text-amber-300">{lockQty}×₹{lockXValue} = ₹{(lockQty * lockXValue).toFixed(2)}</strong>
                    </div>
                    <span>•</span>
                    <div>
                      Tower Bolt: <strong className="text-amber-300">{towerBoltQty}×₹{towerBoltXValue} = ₹{(towerBoltQty * towerBoltXValue).toFixed(2)}</strong>
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-amber-900/60 text-white font-bold border border-amber-600/60 shrink-0">
                    Grand Total: ₹{(
                      (hookQty * hookXValue) +
                      (stopperQty * stopperXValue) +
                      (handleQty * handleXValue) +
                      (lockQty * lockXValue) +
                      (towerBoltQty * towerBoltXValue)
                    ).toFixed(2)}
                  </div>
                </div>

                {/* Inputs for Hook, Stopper, Handle, Lock & Tower Bolt */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Hook Card */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-amber-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-amber-300">Hook Item</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{(hookQty * hookXValue).toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Hook Quantity (pcs)</label>
                        <span className="font-mono text-amber-400 font-bold">{hookQty} pcs</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={hookQty}
                        onChange={(e) => setHookQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Hook Price (X Value)</label>
                        <span className="font-mono text-amber-400 font-bold">₹{hookXValue} / pc</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="0.5"
                          value={hookXValue}
                          onChange={(e) => setHookXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stopper Card */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-amber-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-amber-300">Stopper Item</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{(stopperQty * stopperXValue).toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Stopper Quantity (pcs)</label>
                        <span className="font-mono text-amber-400 font-bold">{stopperQty} pcs</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={stopperQty}
                        onChange={(e) => setStopperQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Stopper Price (X Value)</label>
                        <span className="font-mono text-amber-400 font-bold">₹{stopperXValue} / pc</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="0.5"
                          value={stopperXValue}
                          onChange={(e) => setStopperXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Handle Card */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-amber-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-amber-300">Handle Item</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{(handleQty * handleXValue).toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Handle Quantity (pcs)</label>
                        <span className="font-mono text-amber-400 font-bold">{handleQty} pcs</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={handleQty}
                        onChange={(e) => setHandleQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Handle Price (X Value)</label>
                        <span className="font-mono text-amber-400 font-bold">₹{handleXValue} / pc</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="1"
                          value={handleXValue}
                          onChange={(e) => setHandleXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Lock Card */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-amber-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-amber-300">Lock Item</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{(lockQty * lockXValue).toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Lock Quantity (pcs)</label>
                        <span className="font-mono text-amber-400 font-bold">{lockQty} pcs</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={lockQty}
                        onChange={(e) => setLockQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Lock Price (X Value)</label>
                        <span className="font-mono text-amber-400 font-bold">₹{lockXValue} / pc</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="1"
                          value={lockXValue}
                          onChange={(e) => setLockXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tower Bolt Card */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-amber-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-amber-300">Tower Bolt Item</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{(towerBoltQty * towerBoltXValue).toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Tower Bolt Quantity (pcs)</label>
                        <span className="font-mono text-amber-400 font-bold">{towerBoltQty} pcs</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={towerBoltQty}
                        onChange={(e) => setTowerBoltQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Tower Bolt Price (X Value)</label>
                        <span className="font-mono text-amber-400 font-bold">₹{towerBoltXValue} / pc</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="1"
                          value={towerBoltXValue}
                          onChange={(e) => setTowerBoltXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Step 9 Hardware calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 10: Hinges Calculation */}
          <div className="tint-amber rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-sky-400" />
                  <span>STEP 10: Hinges Calculation</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-950 text-sky-300 border border-sky-800">
                  Multiple Categories Rate Chart
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-400 font-medium">Enable Hinges:</label>
                <input
                  type="checkbox"
                  checked={hingesEnabled}
                  onChange={(e) => setHingesEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-sky-600 focus:ring-sky-500 h-4 w-4"
                />
              </div>
            </div>

            {hingesEnabled ? (
              <div className="space-y-4">
                {/* Header Actions & Summary */}
                <div className="p-3.5 rounded-xl bg-sky-950/30 border border-sky-800/60 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                  <div className="text-slate-300">
                    Categories Count: <strong className="text-white">{hingeCategories.length}</strong> • Total Pieces: <strong className="text-sky-300">{hingeCategories.reduce((acc, c) => acc + (c.qty || 0), 0)} pcs</strong>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-900/60 text-white font-bold border border-sky-600/60">
                      Grand Total: ₹{hingeCategories.reduce((acc, c) => acc + ((c.qty || 0) * (c.xValue || 0)), 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={handleAddHingeCategory}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Category</span>
                    </button>
                  </div>
                </div>

                {/* Hinge Categories List */}
                <div className="space-y-2.5">
                  {hingeCategories.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                      No hinge categories added. Click "+ Add Category" to specify hinge categories and rates.
                    </div>
                  ) : (
                    hingeCategories.map((item, index) => {
                      const amount = (item.qty || 0) * (item.xValue || 0);
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition-colors text-xs"
                        >
                          {/* Category Name */}
                          <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                            <span className="text-[11px] font-mono text-slate-400 font-bold">{index + 1}.</span>
                            <input
                              type="text"
                              value={item.category}
                              onChange={(e) => handleUpdateHingeCategory(item.id, { category: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white font-semibold focus:outline-none focus:border-sky-500"
                              placeholder="e.g. Category 1"
                            />
                          </div>

                          {/* Quantity */}
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">Qty:</span>
                            <NumericInput
                              type="number"
                              min="0"
                              step="1"
                              value={item.qty}
                              onChange={(e) =>
                                handleUpdateHingeCategory(item.id, {
                                  qty: Math.max(0, parseInt(e.target.value, 10) || 0),
                                })
                              }
                              className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono font-bold focus:outline-none focus:border-sky-500"
                            />
                          </div>

                          {/* Rate (X Value) */}
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">Rate:</span>
                            <span className="text-slate-500 font-mono">₹</span>
                            <NumericInput
                              type="number"
                              min="0"
                              step="0.5"
                              value={item.xValue}
                              onChange={(e) =>
                                handleUpdateHingeCategory(item.id, {
                                  xValue: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono font-bold focus:outline-none focus:border-sky-500"
                            />
                          </div>

                          {/* Subtotal */}
                          <div className="font-mono text-sky-300 font-bold min-w-[90px] text-right">
                            = ₹{amount.toFixed(2)}
                          </div>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveHingeCategory(item.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                            title="Remove category"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Hinges calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 11: Hole Calculation */}
          <div className="tint-rose rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Grid className="h-4 w-4 text-teal-400" />
                  <span>STEP 11: Hole Calculation</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-teal-950 text-teal-300 border border-teal-800">
                  Holes × Rungs × Hole Rate
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-400 font-medium">Enable Hole:</label>
                <input
                  type="checkbox"
                  checked={holeEnabled}
                  onChange={(e) => setHoleEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-teal-600 focus:ring-teal-500 h-4 w-4"
                />
              </div>
            </div>

            {holeEnabled ? (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div className="p-3.5 rounded-xl bg-teal-950/30 border border-teal-800/60 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                  <div className="text-slate-300">
                    Formula: <strong className="text-teal-300">{numberOfHoles} holes</strong> × <strong className="text-white">{effectiveHoleRungs} rungs</strong> × <strong className="text-teal-300">₹{holeXValue}</strong> = <strong className="text-emerald-300">₹{currentHoleAmount.toFixed(2)}</strong>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-teal-900/60 text-white font-bold border border-teal-600/60">
                    Hole Amount: ₹{currentHoleAmount.toFixed(2)}
                  </div>
                </div>

                {/* Inputs for Hole Calculation: 3 Columns */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Number of Holes */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-teal-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-teal-300">Number of Holes</span>
                      <span className="text-[10px] font-mono text-teal-400 font-bold bg-teal-950 px-1.5 py-0.5 rounded border border-teal-800">
                        per rung
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Holes Count</label>
                        <span className="font-mono text-teal-400 font-bold">{numberOfHoles} holes</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={numberOfHoles}
                        onChange={(e) => setNumberOfHoles(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-teal-500"
                        placeholder="2"
                      />
                      <div className="text-[10px] text-slate-400 font-mono">
                        (Total holes = {numberOfHoles * effectiveHoleRungs})
                      </div>
                    </div>
                  </div>

                  {/* Number of Rungs */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-teal-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-teal-300">Number of Rungs</span>
                      <button
                        type="button"
                        onClick={() => setHoleRungs(grillRungs)}
                        className="text-[10px] text-teal-400 hover:text-white bg-teal-950 px-2 py-0.5 rounded border border-teal-800 transition-colors"
                        title="Use Window Grill Rungs"
                      >
                        Grill ({grillRungs})
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Rungs Count</label>
                        <span className="font-mono text-teal-400 font-bold">{effectiveHoleRungs} rungs</span>
                      </div>
                      <NumericInput
                        type="number"
                        min="0"
                        step="1"
                        value={holeRungs !== undefined ? holeRungs : grillRungs}
                        onChange={(e) => setHoleRungs(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-teal-500"
                        placeholder="0"
                      />
                      <div className="text-[10px] text-slate-400 font-mono">
                        {holeRungs !== undefined ? '(Custom rungs value)' : '(Auto from Step 3 Grill)'}
                      </div>
                    </div>
                  </div>

                  {/* Hole Price (X Value) */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-teal-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-teal-300">Hole Rate (X Value)</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{holeXValue} / hole
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Rate per Hole (₹)</label>
                        <span className="font-mono text-teal-400 font-bold">₹{holeXValue}</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="0.5"
                          value={holeXValue}
                          onChange={(e) => setHoleXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-teal-500"
                          placeholder="0"
                        />
                      </div>
                      <div className="text-[10px] text-teal-300/90 font-mono">
                        = {numberOfHoles} × {effectiveHoleRungs} × ₹{holeXValue} = ₹{currentHoleAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Hole calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 12: Labour Calculation */}
          <div className="tint-cyan rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Wrench className="h-4 w-4 text-orange-400" />
                  <span>STEP 12: Labour Calculation</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-950 text-orange-300 border border-orange-800">
                  Welding + 40% Putty & Painting
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-400 font-medium">Enable Labour:</label>
                <input
                  type="checkbox"
                  checked={labourEnabled}
                  onChange={(e) => setLabourEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-orange-600 focus:ring-orange-500 h-4 w-4"
                />
              </div>
            </div>

            {labourEnabled ? (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div className="p-3.5 rounded-xl bg-orange-950/30 border border-orange-800/60 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                  <div className="flex flex-wrap items-center gap-3 text-slate-300">
                    <div>
                      Welding: <strong className="text-white">₹{weldingLabour.toFixed(2)}</strong>
                    </div>
                    <span>+</span>
                    <div>
                      Putty & Painting (40%): <strong className="text-orange-300">₹{currentPuttyPaintingLabour.toFixed(2)}</strong>
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-orange-900/60 text-white font-bold border border-orange-600/60">
                    Total Labour: ₹{currentTotalLabour.toFixed(2)}
                  </div>
                </div>

                {/* Inputs & Breakdown Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Welding Labour Input */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-orange-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-orange-300">Welding Labour</span>
                      <span className="text-[11px] font-mono text-cyan-300 font-bold">
                        ₹{weldingLabour.toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Welding Amount (₹)</label>
                        <span className="font-mono text-orange-400 font-bold">₹{weldingLabour}</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono">₹</span>
                        <NumericInput
                          type="number"
                          min="0"
                          step="50"
                          value={weldingLabour}
                          onChange={(e) => setWeldingLabour(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-orange-500"
                          placeholder="1000"
                        />
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        {[500, 800, 1000, 1500, 2000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setWeldingLabour(preset)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${weldingLabour === preset
                              ? 'bg-orange-500/20 text-orange-300 border-orange-500/50 font-bold'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                              }`}
                          >
                            ₹{preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Putty & Painting Labour (40%) */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-orange-900/40 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-orange-300">Putty & Painting Labour</span>
                      <span className="text-[10px] font-mono text-orange-400 font-bold bg-orange-950 px-1.5 py-0.5 rounded border border-orange-800">
                        40% Rule
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-slate-300 font-medium">Calculated Painting (₹)</label>
                        <span className="font-mono text-orange-400 font-bold">₹{currentPuttyPaintingLabour.toFixed(2)}</span>
                      </div>
                      <div className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 flex items-baseline justify-between shadow-inner">
                        <span className="text-base text-orange-300 font-mono font-black">
                          ₹{currentPuttyPaintingLabour.toFixed(2)}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-400">
                          (40% of ₹{weldingLabour})
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Total Labour = ₹{weldingLabour} + ₹{currentPuttyPaintingLabour.toFixed(2)} = ₹{currentTotalLabour.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Labour calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

          {/* STEP 13: PATTA CALCULATION */}
          <div className="tint-blue rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-lime-400" />
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  STEP 13: PATTA CALCULATION
                </span>
                <span className="text-[11px] font-mono text-lime-300 bg-lime-950/80 px-2.5 py-0.5 rounded-full border border-lime-800">
                  (Length ÷ 600) × X Value
                </span>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs text-slate-400">Enable Patta:</span>
                <input
                  type="checkbox"
                  checked={pattaEnabled}
                  onChange={(e) => setPattaEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-lime-500 focus:ring-lime-500 accent-lime-500 cursor-pointer"
                />
              </label>
            </div>

            {pattaEnabled ? (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div className="rounded-xl bg-lime-950/30 border border-lime-800/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono text-slate-300 flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-400">Patta Formula:</span>
                    <span className="text-lime-300 font-bold">
                      ({currentPattaTotalLength.toFixed(2)} cm ÷ 600)
                    </span>
                    <span className="text-slate-500">=</span>
                    <span className="text-cyan-300 font-bold">{currentPattaUnits.toFixed(4)} units</span>
                    <span className="text-slate-500">×</span>
                    <span className="text-amber-300 font-bold">₹{pattaXValue}</span>
                  </div>
                  <div className="font-mono font-bold text-lime-300 bg-lime-950/80 px-2.5 py-1 rounded-lg border border-lime-700/60">
                    Patta Cost: ₹{currentPattaCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>

                {/* Input Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Patta Length (cm) */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-lime-900/40 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-lime-300">Patta Length (cm)</span>
                      <span className="text-[10px] font-mono text-cyan-300 font-bold">
                        {pattaLength === undefined ? `Auto: Height (${height} cm)` : `${effectivePattaLength} cm`}
                      </span>
                    </div>

                    <NumericInput
                      type="number"
                      min={0}
                      step="any"
                      value={pattaLength !== undefined ? pattaLength : height}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setPattaLength(Number.isFinite(val) ? Math.max(0, val) : 0);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-lime-500"
                      placeholder={String(height)}
                    />

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setPattaLength(undefined)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${pattaLength === undefined
                          ? 'bg-lime-500/20 text-lime-300 border-lime-500/50 font-bold'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                      >
                        Height ({height}cm)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPattaLength(width)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${pattaLength !== undefined && Math.abs(pattaLength - width) < 0.01
                          ? 'bg-lime-500/20 text-lime-300 border-lime-500/50 font-bold'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                      >
                        Width ({width}cm)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPattaLength(250)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${pattaLength === 250
                          ? 'bg-lime-500/20 text-lime-300 border-lime-500/50 font-bold'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                      >
                        250 cm
                      </button>
                    </div>
                  </div>

                  {/* Pieces / Count */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-lime-900/40 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-lime-300">Pieces / Count</span>
                      <span className="text-[10px] font-mono text-slate-300 font-bold">
                        Total: {currentPattaTotalLength.toFixed(1)} cm
                      </span>
                    </div>

                    <NumericInput
                      type="number"
                      min={1}
                      step={1}
                      value={pattaPieces}
                      onChange={(e) => setPattaPieces(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-lime-500"
                      placeholder="1"
                    />

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {[1, 2, 3, 4].map((pcs) => (
                        <button
                          key={pcs}
                          type="button"
                          onClick={() => setPattaPieces(pcs)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${pattaPieces === pcs
                            ? 'bg-lime-500/20 text-lime-300 border-lime-500/50 font-bold'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                            }`}
                        >
                          {pcs} pc{pcs > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* X Value (₹ / 600 cm) */}
                  <div className="rounded-xl bg-slate-950/60 p-4 border border-lime-900/40 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-xs font-bold text-lime-300">Patta Rate (X Value)</span>
                      <span className="text-[10px] font-mono text-amber-300 font-bold">₹ / 600 cm</span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm">₹</span>
                      <NumericInput
                        type="number"
                        min={0}
                        step="any"
                        value={pattaXValue}
                        onChange={(e) => setPattaXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-lime-500"
                        placeholder="200"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {[150, 200, 250, 300].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPattaXValue(preset)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${pattaXValue === preset
                            ? 'bg-lime-500/20 text-lime-300 border-lime-500/50 font-bold'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                            }`}
                        >
                          ₹{preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center">
                <span className="text-xs text-slate-500">Patta calculation is currently disabled for this window.</span>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Step-by-Step Calculation Engine & Live Price Summary (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="tint-emerald rounded-2xl bg-slate-900/90 p-5 border border-slate-800 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <span>Evaluation Audit Pipeline</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                100% Approved Formula
              </span>
            </div>

            {calculationError ? (
              <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-start gap-2">
                <Info className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <div>{calculationError}</div>
              </div>
            ) : result ? (
              <div className="space-y-4 font-mono text-xs">

                {/* STEP 1: FRAME WEIGHT */}
                <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-cyan-300">STEP 1: FRAME WEIGHT</span>
                    <span className="text-slate-400">Rate: {result.step1Frame.rate.toFixed(3)} kg/10cm</span>
                  </div>
                  <div className="text-slate-300 text-[11px] space-y-0.5">
                    <div>Length: 2 × ({width} + {height}) = <strong className="text-white">{result.step1Frame.totalLength.toFixed(1)} cm</strong></div>
                    <div>Units: {result.step1Frame.totalLength.toFixed(1)} ÷ 10 = <strong className="text-white">{result.step1Frame.units10cm.toFixed(2)} units</strong></div>
                    <div className="pt-1 flex justify-between border-t border-slate-800/80 font-bold">
                      <span className="text-slate-400">Frame Weight:</span>
                      <span className="text-cyan-400">{result.step1Frame.weight.toFixed(3)} kg</span>
                    </div>
                  </div>
                </div>

                {/* STEP 2: BOX WEIGHT */}
                <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-indigo-300">STEP 2: BOX + COVERING WEIGHT</span>
                    <span className="text-slate-400">Pieces: {result.step2Box.pieces}</span>
                  </div>
                  {result.step2Box.pieces > 0 ? (
                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>Lengths: {result.step2Box.individualLengths.map((l) => `${l}cm`).join(' + ')} = <strong className="text-white">{result.step2Box.totalLength.toFixed(1)} cm</strong></div>
                      <div>Units: {result.step2Box.totalLength.toFixed(1)} ÷ 10 = <strong className="text-white">{(result.step2Box.totalLength / 10).toFixed(2)} units</strong></div>
                      <div>Rate: {result.step2Box.boxRate.toFixed(3)} + {result.step2Box.coveringRate.toFixed(3)} = <strong className="text-white">{result.step2Box.actualBoxRate.toFixed(3)} kg/10cm</strong></div>
                      <div className="pt-1 flex justify-between border-t border-slate-800/80 font-bold">
                        <span className="text-slate-400">Box Total Weight:</span>
                        <span className="text-indigo-400">{result.step2Box.weight.toFixed(3)} kg</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500 italic py-1">
                      No box pieces configured (0.000 kg)
                    </div>
                  )}
                </div>

                {/* COMBINED WEIGHT & WEIGHT PRICE */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-indigo-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">
                        TOTAL WEIGHT (FRAME + BOX)
                      </span>
                      <div className="text-lg font-black text-white font-mono mt-0.5">
                        {result.totalWeight.toFixed(3)} <span className="text-xs font-normal text-slate-400">kg</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">
                        WEIGHT PRICE (× ₹{cValue})
                      </span>
                      <div className="text-base font-bold text-cyan-300 font-mono mt-0.5">
                        ₹{result.weightPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* STEP 3: WINDOW GRILL */}
                <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-emerald-400">STEP 3: WINDOW GRILL</span>
                    <span className="text-slate-400">Rate: ₹{result.step3Grill.xValue}/600cm</span>
                  </div>
                  <div className="text-slate-300 text-[11px] space-y-0.5">
                    <div>
                      Main Rungs: <span className="text-white">{result.step3Grill.numberOfRungs} × {result.step3Grill.rungLengthCm.toFixed(1)} cm = </span><strong className="text-emerald-300">{result.step3Grill.mainLengthCm.toFixed(1)} cm</strong>
                    </div>

                    {result.step3Grill.customPieces.length > 0 && (
                      <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                        <span className="text-emerald-400 font-bold">Custom Grill Pieces ({result.step3Grill.customPieces.length}):</span>
                        {result.step3Grill.customPieces.map((p) => (
                          <div key={p.id} className="text-slate-400 pl-2">
                            • {p.name}: {p.rungs} × {p.lengthCm.toFixed(1)} = <strong className="text-white">{p.totalLengthCm.toFixed(1)} cm</strong>
                          </div>
                        ))}
                        <div className="text-slate-300 font-semibold pl-2">
                          Total Custom Grill: <strong className="text-cyan-300">{result.step3Grill.totalCustomLengthCm.toFixed(1)} cm</strong>
                        </div>
                      </div>
                    )}

                    <div className="pt-1 flex justify-between border-t border-slate-800/80">
                      <span className="text-slate-400">Total Length:</span>
                      <strong className="text-cyan-300">{result.step3Grill.totalLengthCm.toFixed(1)} cm ({result.step3Grill.grillLength.toFixed(3)} units)</strong>
                    </div>
                    <div className="pt-1 flex justify-between border-t border-slate-800/80 font-bold">
                      <span className="text-slate-400">Grill Price:</span>
                      <span className="text-emerald-400">₹{result.step3Grill.grillPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {/* STEP 4: SHUTTER + SUB LEGS */}
                {result.step4Shutter && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-fuchsia-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-fuchsia-300">STEP 4: SHUTTER PROFILE</span>
                      <span className="text-slate-400">Rate: ₹{result.step4Shutter.xValue}/600cm</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>
                        Deduction: <strong className="text-white">{result.step4Shutter.consideredInches}" × 2 × 2.54 = {result.step4Shutter.deductionCm.toFixed(2)} cm</strong>
                        <div className="text-[10px] text-slate-400 pl-1">
                          ↳ Outer {result.step4Shutter.outerProfileInches}" − 0.5" = <strong className="text-fuchsia-300">{result.step4Shutter.consideredInches}" considered</strong>
                        </div>
                      </div>
                      <div>Shutter Size: <strong className="text-white">{result.step4Shutter.shutterWidth.toFixed(2)} × {result.step4Shutter.shutterHeight.toFixed(2)} cm</strong></div>
                      <div>Horizontal: <span className="text-white">{result.step4Shutter.horizontalLegs} × {result.step4Shutter.shutterWidth.toFixed(2)} = </span><strong className="text-fuchsia-300">{result.step4Shutter.horizontalLength.toFixed(2)} cm</strong></div>
                      <div>Vertical: <span className="text-white">{result.step4Shutter.verticalLegs} × {result.step4Shutter.shutterHeight.toFixed(2)} = </span><strong className="text-fuchsia-300">{result.step4Shutter.verticalLength.toFixed(2)} cm</strong></div>

                      {result.step4Shutter.subLegs.length > 0 && (
                        <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                          <span className="text-fuchsia-400 font-bold">Sub Legs ({result.step4Shutter.subLegs.length}):</span>
                          {result.step4Shutter.subLegs.map((sub) => (
                            <div key={sub.id} className="text-slate-400 pl-2">
                              • {sub.name}: {sub.legs} × {sub.lengthCm.toFixed(2)} = <strong className="text-white">{sub.totalLengthCm.toFixed(2)} cm</strong>
                            </div>
                          ))}
                          <div className="text-slate-300 font-semibold pl-2">
                            Total Sub Legs: <strong className="text-cyan-300">{result.step4Shutter.totalSubLegsLength.toFixed(2)} cm</strong>
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 flex justify-between border-t border-slate-800/80 font-bold">
                        <span className="text-slate-400">Total Running Length:</span>
                        <span className="text-cyan-300">{result.step4Shutter.totalRunningLength.toFixed(2)} cm ({result.step4Shutter.length.toFixed(4)} units)</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span className="text-slate-400">Shutter Price:</span>
                        <span className="text-fuchsia-400">₹{result.step4Shutter.shutterPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 5: BEEDING + SUB LEGS */}
                {result.step5Beeding && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-teal-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-teal-300">STEP 5: BEEDING PROFILE</span>
                      <span className="text-slate-400">Rate: ₹{result.step5Beeding.xValue}/600cm</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>
                        Deduction: <strong className="text-white">{result.step5Beeding.consideredInches}" × 2 × 2.54 = {result.step5Beeding.deductionCm.toFixed(2)} cm</strong>
                        <div className="text-[10px] text-slate-400 pl-1">
                          ↳ Outer {result.step5Beeding.outerProfileInches}" − 0.5" = <strong className="text-teal-300">{result.step5Beeding.consideredInches}" considered</strong>
                        </div>
                      </div>
                      <div>Beeding Size: <strong className="text-white">{result.step5Beeding.beedingWidth.toFixed(2)} × {result.step5Beeding.beedingHeight.toFixed(2)} cm</strong></div>
                      <div>Horizontal: <span className="text-white">{result.step5Beeding.horizontalLegs} × {result.step5Beeding.beedingWidth.toFixed(2)} = </span><strong className="text-teal-300">{result.step5Beeding.horizontalLength.toFixed(2)} cm</strong></div>
                      <div>Vertical: <span className="text-white">{result.step5Beeding.verticalLegs} × {result.step5Beeding.beedingHeight.toFixed(2)} = </span><strong className="text-teal-300">{result.step5Beeding.verticalLength.toFixed(2)} cm</strong></div>

                      {result.step5Beeding.subLegs.length > 0 && (
                        <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                          <span className="text-teal-400 font-bold">Sub Legs ({result.step5Beeding.subLegs.length}):</span>
                          {result.step5Beeding.subLegs.map((sub) => (
                            <div key={sub.id} className="text-slate-400 pl-2">
                              • {sub.name}: {sub.legs} × {sub.lengthCm.toFixed(2)} = <strong className="text-white">{sub.totalLengthCm.toFixed(2)} cm</strong>
                            </div>
                          ))}
                          <div className="text-slate-300 font-semibold pl-2">
                            Total Sub Legs: <strong className="text-cyan-300">{result.step5Beeding.totalSubLegsLength.toFixed(2)} cm</strong>
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 flex justify-between border-t border-slate-800/80 font-bold">
                        <span className="text-slate-400">Total Running Length:</span>
                        <span className="text-cyan-300">{result.step5Beeding.totalRunningLength.toFixed(2)} cm ({result.step5Beeding.beedingLength.toFixed(4)} units)</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span className="text-slate-400">Beeding Price:</span>
                        <span className="text-teal-400">₹{result.step5Beeding.beedingPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 6: SCREWS + SUB LEGS */}
                {result.step6Screws && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-amber-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-amber-300">STEP 6: SCREWS (10 / METER)</span>
                      <span className="text-slate-400">Rate: ₹{result.step6Screws.xValue}/screw</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>
                        Deduction: <strong className="text-white">{result.step6Screws.consideredSize}" × 2 × 2.54 = {result.step6Screws.totalDeduction.toFixed(2)} cm</strong>
                        <div className="text-[10px] text-slate-400 pl-1">
                          ↳ Outer {result.step6Screws.outerProfileInches}" − 0.5" = <strong className="text-amber-300">{result.step6Screws.consideredSize}" considered</strong>
                        </div>
                      </div>
                      <div>Shutter Size: <strong className="text-white">{result.step6Screws.shutterWidth.toFixed(2)} × {result.step6Screws.shutterHeight.toFixed(2)} cm</strong></div>
                      <div>Horizontal: <span className="text-white">{result.step6Screws.horizontalLegs} × {result.step6Screws.shutterWidth.toFixed(2)} = </span><strong className="text-amber-300">{result.step6Screws.horizontalLength.toFixed(2)} cm</strong></div>
                      <div>Vertical: <span className="text-white">{result.step6Screws.verticalLegs} × {result.step6Screws.shutterHeight.toFixed(2)} = </span><strong className="text-amber-300">{result.step6Screws.verticalLength.toFixed(2)} cm</strong></div>

                      {result.step6Screws.subLegs.length > 0 && (
                        <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                          <span className="text-amber-400 font-bold">Sub Legs ({result.step6Screws.subLegs.length}):</span>
                          {result.step6Screws.subLegs.map((sub) => (
                            <div key={sub.id} className="text-slate-400 pl-2">
                              • {sub.name}: {sub.legs} × {sub.lengthCm.toFixed(2)} = <strong className="text-white">{sub.totalLengthCm.toFixed(2)} cm</strong>
                            </div>
                          ))}
                          <div className="text-slate-300 font-semibold pl-2">
                            Total Sub Legs: <strong className="text-cyan-300">{result.step6Screws.totalSubLegsLength.toFixed(2)} cm</strong>
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 flex justify-between border-t border-slate-800/80 font-bold">
                        <span className="text-slate-400">Total Running Length:</span>
                        <span className="text-cyan-300">{result.step6Screws.totalRunningLength.toFixed(2)} cm ({(result.step6Screws.totalRunningLength / 100).toFixed(2)} m)</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span className="text-slate-400">Total Screws ({result.step6Screws.screwsPerMeter}/m):</span>
                        <span className="text-amber-300">{result.step6Screws.totalScrews.toFixed(2)} screws (≈ {Math.ceil(result.step6Screws.totalScrews)} pcs)</span>
                      </div>
                      <div className="flex justify-between font-bold pt-0.5 border-t border-slate-800/80">
                        <span className="text-slate-400">Screws Price:</span>
                        <span className="text-amber-400">₹{result.step6Screws.screwPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 7: 12MM BEEDING + SUB LEGS */}
                {result.step7_12mmBeeding && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-violet-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-violet-300">STEP 7: 12MM BEEDING</span>
                      <span className="text-slate-400">Rate: ₹{result.step7_12mmBeeding.xValue} / 600cm</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>
                        Frame Deduction: <strong className="text-white">{result.step7_12mmBeeding.consideredFrameSize}" × 2 × 2.54 = {result.step7_12mmBeeding.frameDeduction.toFixed(2)} cm</strong>
                        <div className="text-[10px] text-slate-400 pl-1">
                          ↳ Outer {result.step7_12mmBeeding.outerProfileInches}" − 0.5" = <strong className="text-violet-300">{result.step7_12mmBeeding.consideredFrameSize}" considered</strong>
                        </div>
                      </div>
                      <div>
                        BOX Deduction: <strong className="text-white">{result.step7_12mmBeeding.boxCount} boxes × 2.0" × 2.54 = {result.step7_12mmBeeding.boxDeduction.toFixed(2)} cm</strong>
                        <span className="text-[10px] text-violet-400 pl-1">(Width only)</span>
                      </div>
                      <div>Net Dimensions: <strong className="text-white">{result.step7_12mmBeeding.finalWidth.toFixed(2)} × {result.step7_12mmBeeding.finalHeight.toFixed(2)} cm</strong></div>
                      <div>Horizontal: <span className="text-white">{result.step7_12mmBeeding.horizontalLegs} × {result.step7_12mmBeeding.finalWidth.toFixed(2)} = </span><strong className="text-violet-300">{result.step7_12mmBeeding.horizontalLength.toFixed(2)} cm</strong></div>
                      <div>Vertical: <span className="text-white">{result.step7_12mmBeeding.verticalLegs} × {result.step7_12mmBeeding.finalHeight.toFixed(2)} = </span><strong className="text-violet-300">{result.step7_12mmBeeding.verticalLength.toFixed(2)} cm</strong></div>

                      {result.step7_12mmBeeding.subLegs.length > 0 && (
                        <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                          <span className="text-violet-400 font-bold">Sub Legs ({result.step7_12mmBeeding.subLegs.length}):</span>
                          {result.step7_12mmBeeding.subLegs.map((sub) => (
                            <div key={sub.id} className="text-slate-400 pl-2">
                              • {sub.name}: {sub.legs} × {sub.lengthCm.toFixed(2)} = <strong className="text-white">{sub.totalLengthCm.toFixed(2)} cm</strong>
                            </div>
                          ))}
                          <div className="text-slate-300 font-semibold pl-2">
                            Total Sub Legs: <strong className="text-cyan-300">{result.step7_12mmBeeding.totalSubLegsLength.toFixed(2)} cm</strong>
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 flex justify-between border-t border-slate-800/80 font-bold">
                        <span className="text-slate-400">Total Running Length:</span>
                        <span className="text-cyan-300">{result.step7_12mmBeeding.totalRunningLength.toFixed(2)} cm ({result.step7_12mmBeeding.length.toFixed(4)} of 600cm)</span>
                      </div>
                      <div className="flex justify-between font-bold pt-0.5 border-t border-slate-800/80">
                        <span className="text-slate-400">12mm Beeding Price:</span>
                        <span className="text-violet-400">₹{result.step7_12mmBeeding.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 8: PIPE + SUB LEGS */}
                {result.step8Pipe && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-rose-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-rose-300">STEP 8: PIPE ({result.step8Pipe.pipeCategory})</span>
                      <span className="text-slate-400">Rate: ₹{result.step8Pipe.xValue} / m</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>
                        Frame Deduction: <strong className="text-white">{result.step8Pipe.consideredFrameSize}" × 2 × 2.54 = {result.step8Pipe.widthDeduction.toFixed(2)} cm</strong>
                        <div className="text-[10px] text-slate-400 pl-1">
                          ↳ Outer {result.step8Pipe.frameOuterSize}" − 0.5" = <strong className="text-rose-300">{result.step8Pipe.consideredFrameSize}" considered</strong>
                        </div>
                      </div>
                      <div>Net Pipe Dimensions: <strong className="text-white">{result.step8Pipe.finalWidth.toFixed(2)} × {result.step8Pipe.finalHeight.toFixed(2)} cm</strong></div>
                      <div>Horizontal: <span className="text-white">{result.step8Pipe.horizontalCount} × {result.step8Pipe.finalWidth.toFixed(2)} = </span><strong className="text-rose-300">{result.step8Pipe.horizontalLength.toFixed(2)} cm</strong></div>
                      <div>Vertical: <span className="text-white">{result.step8Pipe.verticalCount} × {result.step8Pipe.finalHeight.toFixed(2)} = </span><strong className="text-rose-300">{result.step8Pipe.verticalLength.toFixed(2)} cm</strong></div>

                      {result.step8Pipe.subLegs.length > 0 && (
                        <div className="pt-1 border-t border-slate-800/80 text-[10px] space-y-0.5">
                          <span className="text-rose-400 font-bold">Sub Pipes ({result.step8Pipe.subLegs.length}):</span>
                          {result.step8Pipe.subLegs.map((sub) => (
                            <div key={sub.id} className="text-slate-400 pl-2">
                              • {sub.name}: {sub.legs} × {sub.lengthCm.toFixed(2)} = <strong className="text-white">{sub.totalLengthCm.toFixed(2)} cm</strong>
                            </div>
                          ))}
                          <div className="text-slate-300 font-semibold pl-2">
                            Total Sub Pipes: <strong className="text-cyan-300">{result.step8Pipe.totalSubLegsLength.toFixed(2)} cm</strong>
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 flex justify-between border-t border-slate-800/80 font-bold">
                        <span className="text-slate-400">Total Running Length:</span>
                        <span className="text-cyan-300">{result.step8Pipe.totalLengthCm.toFixed(2)} cm ({result.step8Pipe.totalLengthMetres.toFixed(3)} m)</span>
                      </div>
                      <div className="flex justify-between font-bold pt-0.5 border-t border-slate-800/80">
                        <span className="text-slate-400">Pipe Total Price:</span>
                        <span className="text-rose-400">₹{result.step8Pipe.totalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 9: HARDWARE (HOOK, STOPPER, HANDLE, LOCK, TOWER BOLT) */}
                {result.step9HookAndStopper && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-amber-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-amber-300">STEP 9: HARDWARE ITEMS</span>
                      <span className="text-slate-400 font-bold">Total: ₹{result.step9HookAndStopper.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span>Hook ({result.step9HookAndStopper.hook.qty} pcs × ₹{result.step9HookAndStopper.hook.xValue}):</span>
                        <strong className="text-amber-300">₹{result.step9HookAndStopper.hook.amount.toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Stopper ({result.step9HookAndStopper.stopper.qty} pcs × ₹{result.step9HookAndStopper.stopper.xValue}):</span>
                        <strong className="text-amber-300">₹{result.step9HookAndStopper.stopper.amount.toFixed(2)}</strong>
                      </div>
                      {result.step9HookAndStopper.handle.qty > 0 && (
                        <div className="flex justify-between">
                          <span>Handle ({result.step9HookAndStopper.handle.qty} pcs × ₹{result.step9HookAndStopper.handle.xValue}):</span>
                          <strong className="text-amber-300">₹{result.step9HookAndStopper.handle.amount.toFixed(2)}</strong>
                        </div>
                      )}
                      {result.step9HookAndStopper.lock.qty > 0 && (
                        <div className="flex justify-between">
                          <span>Lock ({result.step9HookAndStopper.lock.qty} pcs × ₹{result.step9HookAndStopper.lock.xValue}):</span>
                          <strong className="text-amber-300">₹{result.step9HookAndStopper.lock.amount.toFixed(2)}</strong>
                        </div>
                      )}
                      {result.step9HookAndStopper.towerBolt.qty > 0 && (
                        <div className="flex justify-between">
                          <span>Tower Bolt ({result.step9HookAndStopper.towerBolt.qty} pcs × ₹{result.step9HookAndStopper.towerBolt.xValue}):</span>
                          <strong className="text-amber-300">₹{result.step9HookAndStopper.towerBolt.amount.toFixed(2)}</strong>
                        </div>
                      )}
                      <div className="flex justify-between font-bold pt-1 border-t border-slate-800/80">
                        <span className="text-slate-400">Step 9 Hardware Total:</span>
                        <span className="text-amber-400">₹{result.step9HookAndStopper.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 10: HINGES */}
                {result.step10Hinges && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-sky-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-sky-300">STEP 10: HINGES ({result.step10Hinges.hinges.length} Categories)</span>
                      <span className="text-slate-400 font-bold">Total: ₹{result.step10Hinges.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-1">
                      {result.step10Hinges.hinges.map((h, i) => (
                        <div key={h.id || i} className="flex justify-between">
                          <span className="text-slate-400">• {h.category} ({h.qty} pcs × ₹{h.xValue}):</span>
                          <strong className="text-sky-300">₹{h.amount.toFixed(2)}</strong>
                        </div>
                      ))}
                      <div className="flex justify-between font-bold pt-1 border-t border-slate-800/80">
                        <span className="text-slate-400">Hinges Total Price:</span>
                        <span className="text-sky-400">₹{result.step10Hinges.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 11: HOLE */}
                {result.step11Hole && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-teal-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-teal-300">STEP 11: HOLE CALCULATION</span>
                      <span className="text-slate-400 font-bold">Total: ₹{result.step11Hole.holeAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span>Holes Formula:</span>
                        <strong className="text-white">
                          {result.step11Hole.numberOfHoles} holes × {result.step11Hole.numberOfRungs} rungs × ₹{result.step11Hole.xValue}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Holes Count:</span>
                        <span className="text-teal-300 font-bold">{result.step11Hole.numberOfHoles * result.step11Hole.numberOfRungs} holes</span>
                      </div>
                      <div className="flex justify-between font-bold pt-1 border-t border-slate-800/80">
                        <span className="text-slate-400">Hole Total Price:</span>
                        <span className="text-teal-400">₹{result.step11Hole.holeAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 12: LABOUR */}
                {result.step12Labour && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-orange-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-orange-300">STEP 12: LABOUR CALCULATION</span>
                      <span className="text-slate-400 font-bold">Total: ₹{result.step12Labour.totalLabour.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span>Welding Labour:</span>
                        <strong className="text-white">₹{result.step12Labour.weldingLabour.toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Putty & Painting Labour (40%):</span>
                        <strong className="text-orange-300">₹{result.step12Labour.puttyPaintingLabour.toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between font-bold pt-1 border-t border-slate-800/80">
                        <span className="text-slate-400">Total Labour Price:</span>
                        <span className="text-orange-400">₹{result.step12Labour.totalLabour.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 13: PATTA */}
                {result.step13Patta && (
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-lime-800/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-lime-300">STEP 13: PATTA CALCULATION</span>
                      <span className="text-slate-400 font-bold">Rate: ₹{result.step13Patta.xValue}/600cm</span>
                    </div>

                    <div className="text-slate-300 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span>Patta Length:</span>
                        <strong className="text-white">
                          {result.step13Patta.pieces > 1
                            ? `${result.step13Patta.pieces} × ${result.step13Patta.lengthCm.toFixed(2)} cm = ${result.step13Patta.totalLengthCm.toFixed(2)} cm`
                            : `${result.step13Patta.lengthCm.toFixed(2)} cm`}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>600 cm Units:</span>
                        <strong className="text-cyan-300">
                          {result.step13Patta.totalLengthCm.toFixed(2)} ÷ 600 = {result.step13Patta.units600cm.toFixed(4)} units
                        </strong>
                      </div>
                      <div className="flex justify-between font-bold pt-1 border-t border-slate-800/80">
                        <span className="text-slate-400">Patta Cost:</span>
                        <span className="text-lime-400">₹{result.step13Patta.pattaCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* FINAL MATERIAL PRICE ACCUMULATOR */}
                <div className="rounded-2xl bg-gradient-to-br from-emerald-950/80 via-slate-900 to-indigo-950/90 p-4 sm:p-5 border-2 border-emerald-500/60 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider">
                        FINAL CALCULATED PRICE
                      </span>
                      <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono mt-1">
                        ₹{result.finalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      {result.costingPercentage > 0 && (
                        <div className="text-[11px] font-mono text-emerald-200/80 mt-0.5">
                          ₹{result.subtotalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ÷ {Number((100 - result.costingPercentage).toFixed(2))} × 100 (+₹{result.costingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {onSendToEstimation && (
                        <button
                          type="button"
                          onClick={() => {
                            const parsedCustomFinal = parseFloat(customFinalPriceInput);
                            const unitPrice =
                              Number.isFinite(parsedCustomFinal) && parsedCustomFinal > 0
                                ? parsedCustomFinal
                                : result.finalPrice;
                            const label = productNameInput.trim()
                              ? `${productNameInput.trim()} (${frameSize})`
                              : activeSavedProduct
                                ? `${activeSavedProduct.productName} (${frameSize})`
                                : `ST-A Custom Window (${frameSize})`;
                            onSendToEstimation({
                              name: label,
                              width,
                              height,
                              qty: 1,
                              price: Number(unitPrice.toFixed(2)),
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md active:scale-95 transition-all"
                          title="Send this calculated product straight to NMF01 Estimation tab"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Estimation</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCopyText}
                        className="p-2.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-600 text-emerald-300 shadow-md active:scale-95 transition-all"
                        title="Copy complete quotation text"
                      >
                        {copied ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  {/* COSTING PERCENTAGE: Base ÷ (100 - X) × 100 (e.g. 15% -> Base / 85 * 100) */}
                  <div className="pt-3 border-t border-emerald-800/60 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-cyan-300">
                        Costing Percentage ({result.costingPercentage}%)
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {result.costingPercentage > 0
                          ? `Base ÷ ${Number((100 - result.costingPercentage).toFixed(2))} × 100`
                          : 'Base ÷ (100 - X) × 100'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-28">
                        <NumericInput
                          type="number"
                          min={0}
                          max={99}
                          step="any"
                          value={costingPercentage}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setCostingPercentage(Number.isFinite(val) ? Math.min(99.99, Math.max(0, val)) : 0);
                          }}
                          className="w-full rounded-lg bg-slate-950 border border-cyan-700/70 focus:border-cyan-400 pl-3 pr-7 py-1.5 text-xs font-mono font-bold text-cyan-300 focus:outline-none"
                          placeholder="0"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-cyan-400">%</span>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {[0, 10, 15, 20, 25, 30].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setCostingPercentage(pct)}
                            className={`px-2 py-1 rounded-md text-[10px] font-mono border transition-colors ${
                              costingPercentage === pct
                                ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400 font-bold'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>

                      <div className="ml-auto font-mono text-xs font-bold text-cyan-300">
                        +₹{result.costingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  {/* SAVE FINAL PRICE WITH PRODUCT NAME (Permanent 13-Step Template) */}
                  <div className="pt-3 border-t border-emerald-800/60 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5">
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        <span>Save Final Price & All 13 Steps with Product Name</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {frameSize} • {width}×{height} cm
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={productNameInput}
                        onChange={(e) => {
                          setProductNameInput(e.target.value);
                          setDuplicateNameConfirm(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveCurrentProduct();
                          }
                        }}
                        placeholder='Product Name (e.g. "Bedroom 3-Panel Window")'
                        className="sm:col-span-6 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none font-semibold"
                      />

                      <div className="sm:col-span-3 relative flex items-center">
                        <span className="absolute left-2.5 text-xs font-mono font-bold text-emerald-400">₹</span>
                        <NumericInput
                          type="number"
                          step="any"
                          min={0}
                          value={customFinalPriceInput}
                          onChange={(e) => setCustomFinalPriceInput(e.target.value)}
                          placeholder={result.finalPrice.toFixed(2)}
                          className="w-full rounded-lg bg-slate-950 border border-slate-700 focus:border-emerald-400 pl-6 pr-2 py-2 text-xs font-mono font-bold text-emerald-300 placeholder-slate-500 focus:outline-none"
                          title="Leave blank to save exact Final Calculated Price, or type custom final price"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={!productNameInput.trim()}
                        onClick={() => handleSaveCurrentProduct()}
                        className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-xs shadow transition-all active:scale-95"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>Save Product</span>
                      </button>
                    </div>

                    {/* Update vs Save As New confirmation when product name already exists */}
                    {duplicateNameConfirm && (
                      <div className="p-2.5 rounded-xl bg-amber-950/75 border border-amber-500/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-start gap-2 text-amber-100">
                          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-amber-300">"{duplicateNameConfirm.productName}"</strong> already exists (₹{duplicateNameConfirm.savedFinalPrice.toLocaleString('en-IN')} • {duplicateNameConfirm.width}×{duplicateNameConfirm.height} cm). Update it or save as a new copy?
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => handleSaveCurrentProduct('update')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
                          >
                            Update Existing
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveCurrentProduct('new')}
                            className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px]"
                          >
                            Save as New
                          </button>
                          <button
                            type="button"
                            onClick={() => setDuplicateNameConfirm(null)}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-emerald-900/60 text-[11px] text-slate-300 font-mono space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Weight Price (Frame + Box):</span>
                      <span className="text-white font-bold">₹{result.weightPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    {result.step3Grill.grillPrice > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Window Grill Price:</span>
                        <span className="text-emerald-300 font-bold">+₹{result.step3Grill.grillPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step4Shutter && result.step4Shutter.shutterPrice > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Shutter Price (Main + Sub Legs):</span>
                        <span className="text-fuchsia-300 font-bold">+₹{result.step4Shutter.shutterPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step5Beeding && result.step5Beeding.beedingPrice > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Beeding Price (Main + Sub Legs):</span>
                        <span className="text-teal-300 font-bold">+₹{result.step5Beeding.beedingPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step6Screws && result.step6Screws.screwPrice > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Window Screws Price ({result.step6Screws.totalScrews.toFixed(0)} pcs):</span>
                        <span className="text-amber-300 font-bold">+₹{result.step6Screws.screwPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step7_12mmBeeding && result.step7_12mmBeeding.price > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">12mm Beeding Price (Main + Sub Legs):</span>
                        <span className="text-violet-300 font-bold">+₹{result.step7_12mmBeeding.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step8Pipe && result.step8Pipe.totalPrice > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Pipe Price ({result.step8Pipe.pipeCategory}):</span>
                        <span className="text-rose-300 font-bold">+₹{result.step8Pipe.totalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step9HookAndStopper && result.step9HookAndStopper.grandTotal > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hardware Price (Hook, Stopper, Handle, Lock, Tower Bolt):</span>
                        <span className="text-amber-300 font-bold">+₹{result.step9HookAndStopper.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step10Hinges && result.step10Hinges.grandTotal > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hinges Price ({result.step10Hinges.hinges.length} categories):</span>
                        <span className="text-sky-300 font-bold">+₹{result.step10Hinges.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step11Hole && result.step11Hole.holeAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hole Price ({result.step11Hole.numberOfHoles} holes × {result.step11Hole.numberOfRungs} rungs):</span>
                        <span className="text-teal-300 font-bold">+₹{result.step11Hole.holeAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step12Labour && result.step12Labour.totalLabour > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Labour Price (Welding + 40% Putty/Painting):</span>
                        <span className="text-orange-300 font-bold">+₹{result.step12Labour.totalLabour.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.step13Patta && result.step13Patta.pattaCost > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">
                          Patta Price ({result.step13Patta.totalLengthCm.toFixed(0)} cm ÷ 600 × ₹{result.step13Patta.xValue}):
                        </span>
                        <span className="text-lime-300 font-bold">+₹{result.step13Patta.pattaCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {result.costingPercentage > 0 && (
                      <>
                        <div className="flex justify-between pt-1.5 mt-1.5 border-t border-emerald-900/60">
                          <span className="text-slate-300 font-semibold">Subtotal (Base Cost):</span>
                          <span className="text-white font-bold">₹{result.subtotalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-cyan-300 font-semibold">
                            Costing ({result.costingPercentage}% • ÷ {Number((100 - result.costingPercentage).toFixed(2))} × 100):
                          </span>
                          <span className="text-cyan-300 font-bold">+₹{result.costingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

              </div>
            ) : null}

          </div>
        </div>

      </div>
    </div>
  );
};

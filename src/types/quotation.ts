export type ProductCategory =
  | 'window'          // Standard Window (W1, W2, W3, W4, W5+)
  | 'kitchen_window'  // Kitchen Window (KW1, KW2, KW3...)
  | 'french_window'   // French Window (FW1, FW2, FW3...)
  | 'ventilator'      // Ventilators (V1, V2, VF)
  | 'door_frame'      // Door Frames (D1, DS, MD)
  | 'custom';         // Custom Mode (Independent Custom Items)

export type ShutterType = 'with_shutter' | 'without_shutter';

export interface BoxPartitionItem {
  id: string;
  lengthCm: number;
  qty: number;
}

export interface CustomAccessoryRates {
  boxPartitionRatePerCm?: number;
  splitPartitionRatePerCm?: number;
  louverDesignRatePerCm?: number;
  checkDesignRatePerCm?: number;
  simpleDesignRatePerCm?: number;
  splitPartitionRate?: number;
  louverDesignRate?: number;
  checkDesignRate?: number;
  simpleDesignRate?: number;
}

export interface AccessoriesSelection {
  boxPartition: number;
  boxPartitionCm?: number;
  boxPartitions?: BoxPartitionItem[];
  splitPartition: number;
  splitPartitions?: BoxPartitionItem[];
  louverDesign: number;
  louverDesigns?: BoxPartitionItem[];
  checkDesign: number;
  checkDesigns?: BoxPartitionItem[];
  simpleDesign: number;
  simpleDesigns?: BoxPartitionItem[];
  customRates?: CustomAccessoryRates;
}

export interface AccessoryBreakdownItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface ColumnPartitionSection {
  id: string;
  name: string; // e.g. "Upper Section", "Middle Section", "Lower Section"
  rawHeightCm: number; // e.g. 50 cm
  calculatedHeightCm: number; // e.g. 36.90 cm
  shutterType?: 'opening' | 'fixed_glass'; // Opening shutter vs Fixed Glass section
}

export interface ColumnPartitionConfig {
  id: string;
  name: string; // e.g. "Left Column", "Centre Column", "Right Column"
  customWidthCm?: number; // independent custom shutter width for this column
  hasPartition: boolean; // independent partition status per column
  sections: ColumnPartitionSection[]; // 1 section if no partition, multiple if partitioned
}

export interface FertechPoliSectionCalculated {
  columnName: string;
  sectionName: string;
  widthCm: number;
  heightCm: number;
  verticalMembersCount: number; // 2
  horizontalMembersCount: number; // 2
  verticalLengthCm: number;
  horizontalLengthCm: number;
  totalLengthCm: number;
}

export interface FertechPoliConfig {
  enabled: boolean;
  rate: number; // default ₹200 / 600 cm
  hasPartition: boolean;
  columnsCount?: number; // number of vertical columns (e.g., 3 for W3)
  columns?: ColumnPartitionConfig[]; // per-column independent configuration
  upperHeightCm?: number; // for quick benchmark
  lowerHeightCm?: number; // for quick benchmark
  shutterCount: number; // default = panelCount
}

export type GrillBarCategoryKey =
  | 'squareRod'
  | 'roundRod'
  | 'squarePipe'
  | 'roundPipe'
  | 'ss304SquarePipe'
  | 'ss304RoundPipe';

export type GrillBarOptionKey =
  | 'rod12mm'
  | 'rod16mm'
  | 'rod20mm'
  | 'ss304RoundTube'
  | 'squareRod12mm'
  | 'squareRod16mm'
  | 'squareRod20mm'
  | 'roundRod12mm'
  | 'roundRod16mm'
  | 'roundRod20mm'
  | 'squarePipe16mm'
  | 'squarePipe20mm'
  | 'roundPipe16mm'
  | 'roundPipe20mm'
  | 'ss304SquarePipe16mm'
  | 'ss304SquarePipe20mm'
  | 'ss304RoundPipe16mm'
  | 'ss304RoundPipe20mm';

export interface GrillBarOptionSelection {
  enabled: boolean;
  rate: number;
}

export interface GrillBarOptionCalculated {
  key: GrillBarOptionKey;
  label: string;
  enabled: boolean;
  rungs: number;
  xValue: number;
  rate: number;
  total: number;
}

export interface ItemConfigInput {
  category: ProductCategory;
  code?: string;
  panelCount: number;
  width: number;
  height: number;
  shutterType: ShutterType;
  doorSection?: string;
  withSill?: boolean;
  ss304Enabled: boolean;
  ss304Rate: number;
  extraGrillOptions?: Partial<Record<GrillBarOptionKey, GrillBarOptionSelection>>;
  fertechPoliEnabled?: boolean;
  fertechPoliRate?: number;
  fertechPoliShutters?: number;
  fertechPoliConfig?: FertechPoliConfig;
  pattaKambiEnabled?: boolean;
  pattaKambiXValue?: number;
  patta?: {
    totalCm: number;
    xValue: number;
    qty: number;
    amount: number;
  };
  accessories: AccessoriesSelection;
  quantity: number;
  priceIncreasePercentage?: number;
  priceMaster?: import('./priceMaster').FixedPriceMasterState;
}

export interface CalculationBreakdown {
  matchedCatalogCode: string;
  matchedBaseSize: { width: number; height: number };
  basePrice: number;
  panelFormulaNote: string | null;
  heightDiff: number;
  heightAdjStepRate: number;
  heightAdjTotal: number;
  widthDiff: number;
  widthAdjMatchedHeight: number;
  widthAdjStepRate: number;
  widthAdjTotal: number;
  doorFrameAdjTotal: number;
  ss304Enabled: boolean;
  ss304Rungs: number;
  ss304XValue: number;
  ss304RateY: number;
  ss304Total: number;
  extraGrillBreakdowns?: GrillBarOptionCalculated[];
  extraGrillTotal?: number;
  fertechPoliEnabled?: boolean;
  fertechPoliShutters?: number;
  fertechPoliRunningLength?: number;
  fertechPoliRate?: number;
  fertechPoliTotal?: number;
  fertechPoliDetails?: {
    hasPartition: boolean;
    sectionsCount: number;
    shutterWidth?: number;
    upperHeight?: number;
    lowerHeight?: number;
    upperVerticalLength?: number;
    lowerVerticalLength?: number;
    totalVerticalLength: number;
    totalHorizontalLength: number;
    frameDeductionCm?: number; // 12.70
    clearanceDeductionCm?: number; // 0.40 per shutter
    sectionsList?: FertechPoliSectionCalculated[];
  };
  accessoriesTotal: number;
  accessoriesList: AccessoryBreakdownItem[];
  priceIncreasePercentage: number;
  priceIncreaseAmount: number;
  rawUnitPrice: number;
  rule11OriginalLastDigit: number;
  rule11RoundedLastDigit: number;
  rule11Adjustment: number;
  finalUnitPrice: number;
  totalPrice: number;
  pattaKambiSqft: number;
  sqft: number;
  pattaKambiEnabled?: boolean;
  pattaKambiXValue?: number;
  pattaKambiAmount?: number;
  pattaKambiCost?: {
    sqft: string;
    xValue: number;
    amount: string;
  };
}

export interface QuotationLineItem {
  id: string;
  category: ProductCategory;
  code: string;
  title: string;
  panelCount: number;
  width: number;
  height: number;
  shutterType: ShutterType;
  doorSection?: string;
  withSill?: boolean;
  ss304Enabled: boolean;
  ss304Rate: number;
  extraGrillOptions?: Partial<Record<GrillBarOptionKey, GrillBarOptionSelection>>;
  fertechPoliEnabled?: boolean;
  fertechPoliRate?: number;
  fertechPoliShutters?: number;
  fertechPoliConfig?: FertechPoliConfig;
  pattaKambiEnabled?: boolean;
  pattaKambiXValue?: number;
  patta?: {
    totalCm: number;
    xValue: number;
    qty: number;
    amount: number;
  };
  accessories: AccessoriesSelection;
  quantity: number;
  priceIncreasePercentage?: number;
  breakdown: CalculationBreakdown;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface QuotationMeta {
  estimationNo: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  projectLocation: string;
  date: string;
  validUntil: string;
  salesPerson: string;
  notes: string;
}

export type AdjustmentType = 'discount' | 'markup';

export interface CommercialTerms {
  advancePercentage: number;
  balancePercentage: number;
  deliveryWeeks: number;
  gstRate: number;
  includeGst: boolean;
  warrantyYears: number;
  adjustmentType: AdjustmentType;
  adjustmentPercentage: number;
  standardTerms: string[];
}


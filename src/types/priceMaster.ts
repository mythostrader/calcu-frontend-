export type PriceMasterTab =
  | 'price_master'
  | 'saved_custom_products'
  | 'product_rates'
  | 'grill_x_values'
  | 'frame_box_rates'
  | 'accessories_rates'
  | 'pricing_history'
  | 'ask_ai'
  | 'whatsapp_api'
  | 'admin_security';

/**
 * Complete 13-step ST-A custom measurement configuration saved under a Product Name.
 * Clicking the saved product restores all 13 steps and lets the user immediately
 * change Outer Width & Height to calculate the next custom measurement for the same product.
 */
export interface SavedCustomProductConfig {
  width: number;
  height: number;
  frameSize: string;
  boxLengths: number[];
  cValue: number;
  grillRungs: number;
  grillRungLength: number;
  customGrillPieces: Array<{ id: string; name: string; count: number; lengthCm: number }>;
  grillXValue: number;
  shutterEnabled: boolean;
  horizontalLegs: number;
  verticalLegs: number;
  subLegs: Array<{ id: string; name: string; type: 'horizontal' | 'vertical' | 'custom'; legs: number; lengthCm: number }>;
  shutterXValue: number;
  customShutterWidth?: number;
  customShutterHeight?: number;
  beedingEnabled: boolean;
  beedingHorizontalLegs: number;
  beedingVerticalLegs: number;
  beedingSubLegs: Array<{ id: string; name: string; type: 'horizontal' | 'vertical' | 'custom'; legs: number; lengthCm: number }>;
  beedingXValue: number;
  customBeedingWidth?: number;
  customBeedingHeight?: number;
  screwsEnabled: boolean;
  screwHorizontalLegs: number;
  screwVerticalLegs: number;
  screwSubLegs: Array<{ id: string; name: string; type: 'horizontal' | 'vertical' | 'custom'; legs: number; lengthCm: number }>;
  screwXValue: number;
  screwsPerMeter: number;
  beeding12mmEnabled: boolean;
  beeding12mmBoxCount?: number;
  beeding12mmHorizontalLegs: number;
  beeding12mmVerticalLegs: number;
  beeding12mmSubLegs: Array<{ id: string; name: string; type: 'horizontal' | 'vertical' | 'custom'; legs: number; lengthCm: number }>;
  beeding12mmXValue: number;
  custom12mmWidth?: number;
  custom12mmHeight?: number;
  pipeEnabled: boolean;
  pipeCategory: string;
  pipeHorizontalCount: number;
  pipeVerticalCount: number;
  pipeSubLegs: Array<{ id: string; name: string; type: 'horizontal' | 'vertical' | 'custom'; legs: number; lengthCm: number }>;
  pipeRate: number;
  customPipeWidth?: number;
  customPipeHeight?: number;
  hookAndStopperEnabled: boolean;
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
  hingesEnabled: boolean;
  hingeCategories: Array<{ id: string; category: string; qty: number; xValue: number }>;
  holeEnabled: boolean;
  numberOfHoles: number;
  holeRungs?: number;
  holeXValue: number;
  labourEnabled: boolean;
  weldingLabour: number;
  pattaEnabled?: boolean;
  pattaLength?: number;
  pattaPieces?: number;
  pattaXValue?: number;
  costingPercentage?: number;
}

export interface SavedCustomProduct {
  id: string;
  productName: string;
  savedFinalPrice: number;
  calculatedPrice: number;
  frameSize: string;
  width: number;
  height: number;
  config: SavedCustomProductConfig;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SavedProductHistoryEntry {
  id: string;
  productId: string;
  productName: string;
  action: 'created' | 'updated' | 'deleted';
  previousPrice: number | null;
  newPrice: number | null;
  dimensions: string;
  frameSize: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SavedEstimationItem {
  id: string;
  sourceItemId?: string;
  catalogCode?: string;
  catalogCategory?: 'window' | 'ventilator' | 'kitchen_window' | 'french_window' | 'door_frame';
  shutterType?: 'with_shutter' | 'without_shutter';
  panelCount?: number;
  doorSection?: string;
  withSill?: boolean;
  name: string;
  width: number;
  height: number;
  qty: number;
  price: number;
  basePrice?: number;
  marginPct?: number;
  marginAmount?: number;
  accessoriesNote?: string;
  accessoriesList?: Array<{
    id: string;
    name: string;
    qty: number;
    unitPrice: number;
    total: number;
  }>;
}

export interface SavedEstimationRecord {
  id: string;
  owner_id?: string;
  owner_name?: string;
  estNo: string;
  client: string;
  phone: string;
  location: string;
  sales: string;
  date: string;
  termsTitle: string;
  termsItems?: string[];
  discount: number;
  discountAmount: number;
  roundOff: boolean;
  description: string;
  imageDataUrl?: string;
  imageName?: string;
  documentName?: string;
  items: SavedEstimationItem[];
  totalQty: number;
  subtotal: number;
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavedSaleOrderItem {
  id: string;
  name: string;
  width: number;
  height: number;
  widthHeightText?: string;
  qty: number;
  unit: string;
  price: number;
  basePrice?: number;
  marginPct?: number;
  marginAmount?: number;
  discountPct: number;
  discountAmt: number;
  accessoriesNote?: string;
}

export interface SaleOrderPaymentEntry {
  id: string;
  stage: 'Advance' | 'Delivery / Final' | 'Installment';
  amount: number;
  date: string;
  paymentType: string;
  note?: string;
  enteredBy: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface SavedSaleOrderRecord {
  id: string;
  owner_id?: string;
  owner_name?: string;
  orderNo: string;
  sourceEstId?: string;
  sourceEstNo?: string;
  client: string;
  phone: string;
  location: string;
  salesRep?: string;
  orderDate: string;
  dueDate: string;
  paymentType: string;
  advancePaid: number;
  balanceDue: number;
  advanceVerificationStatus?: 'pending' | 'verified' | 'rejected';
  advanceVerifiedBy?: string;
  advanceVerifiedAt?: string;
  advanceReportedBy?: string;
  paymentHistory?: SaleOrderPaymentEntry[];
  termsTitle: string;
  termsDescription: string;
  discountPct: number;
  discountAmt: number;
  roundOff: boolean;
  roundOffDiff: number;
  description: string;
  imageDataUrl?: string;
  imageName?: string;
  documentName?: string;
  items: SavedSaleOrderItem[];
  totalQty: number;
  totalItemDiscount: number;
  subtotal: number;
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface PriceHistoryEntry {
  id: string;
  rateId: string;
  rateName: string;
  category: string;
  previousPrice: number;
  newPrice: number;
  unit: string;
  updatedAt: string;
  updatedBy: string;
  note?: string;
}

export interface MasterRateFieldConfig {
  id: string;
  name: string;
  category: 'price_master' | 'product_rates' | 'grill_x_values' | 'frame_box_rates' | 'accessories_rates' | 'labour_rates';
  unit: string;
  step?: number;
  min?: number;
  description: string;
}

export interface FixedPriceMasterState {
  // Quick Master & Core Rates
  kgRate: number;                 // Frame + Box C-Value (₹/kg)
  shutterRate: number;            // Step 4 Shutter Profile Rate (₹/600 cm)
  grillXValue: number;            // Grill X Value (₹/600 cm)
  defaultGrillRate: number;       // Default Grill Rate (₹/600 cm)
  boxPieceRate: number;           // Box Piece Rate (₹/box)
  fertechPoliRate: number;        // Fertech Poli Shutter Rate (₹/600 cm)
  beedingRate: number;            // Beeding Rate (₹/600 cm)
  beeding12mmRate: number;        // 12mm Beeding Rate (₹/600 cm)
  screwUnitPrice: number;         // Screw unit rate (₹/screw)
  screwsPerMeter: number;         // Screws per meter (pcs/m)
  ss304Rate: number;              // SS304 Square Tube Rate (₹/m)
  rod12mmRate?: number;           // 12mm Rod Rate (₹/m)
  rod16mmRate?: number;           // 16mm Rod Rate (₹/m)
  rod20mmRate?: number;           // 20mm Rod Rate (₹/m)
  ss304RoundTubeRate?: number;    // SS304 Round Tube Rate (₹/m)
  weldingLabourRate: number;      // Welding Labour Base (₹)
  puttyPaintingPercentage: number;// Putty & Painting Labour (%)
  holeRate: number;               // Hole calculation rate (₹/hole)
  hookRate: number;               // Hook rate (₹/piece)
  stopperRate: number;            // Stopper rate (₹/piece)
  handleRate: number;             // Handle rate (₹/piece)
  lockRate: number;               // Lock rate (₹/piece)
  towerBoltRate: number;          // Tower Bolt rate (₹/piece)
  pattaKambiRate: number;         // Patta Kambi X Value (₹/sq.ft)
  pattaRate: number;              // Step 13 Patta Rate (₹/600 cm)
  costingPercentage: number;      // Final Costing Percentage Markup (%)

  // Step 8 GP Pipe Rates (₹/meter)
  pipeRates: Record<string, number>;

  // Step 10 Hinge Category Rates (₹/piece)
  hingeRates: Array<{ id: string; category: string; xValue: number }>;

  // Standard Accessories (₹/unit)
  accessories: {
    boxPartition: number;
    splitPartition: number;
    louverDesign: number;
    checkDesign: number;
    simpleDesign: number;
  };

  // Door Frame Section Rates (₹/10cm step)
  doorFrameSectionRates: Record<string, { withoutSillRate: number; withSillRate: number }>;

  // Catalog product price overrides: key -> price
  productPriceOverrides: Record<string, number>;

  // Metadata timestamps
  lastUpdated: string;
  fieldTimestamps: Record<string, string>;
}

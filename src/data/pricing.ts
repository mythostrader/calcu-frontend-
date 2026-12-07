export interface BaseCatalogItem {
  code: string;       // e.g. W1, W2, W3, W4, V1, V2, VF
  fullName: string;   // e.g. Single Panel Window
  width: number;      // in cm
  height: number;     // in cm
  price: number;      // ₹
}

export interface DoorFrameBaseItem {
  code: string;          // e.g. D1, DS, MD
  fullName: string;      // e.g. Single Door Frame
  width: number;         // in cm
  height: number;        // in cm
  section: string;       // e.g. 4"x2½", 6"x4", 9"x4"
  withSill: boolean;
  price: number;         // ₹
}

export interface DoorFrameSectionRate {
  section: string;
  withoutSillRate: number; // ₹ per 10cm step
  withSillRate: number;    // ₹ per 10cm step
}

export interface HeightAdjustmentRates {
  [code: string]: {
    increase: number; // ₹ per 10cm step
    reduce: number;   // ₹ per 10cm step
  };
}

export interface WidthAdjustmentRow {
  height: number;
  increaseWS: number; // ₹ per 10cm step
  reduceWS: number;   // ₹ per 10cm step
}

export interface AccessoryCatalogItem {
  id: string;
  name: string;
  unit: string;
  pricePerUnit: number;
}

// -------------------------------------------------------------
// A. Base Price Catalog (W02 – Wholesale Without Panel / Without Shutter)
// -------------------------------------------------------------
export const W02_CATALOG: BaseCatalogItem[] = [
  // W1 Single Panel Window (Width: 60cm)
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 100, price: 2260 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 110, price: 2410 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 135, price: 2820 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 140, price: 2870 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 150, price: 3100 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 180, price: 3540 },

  // W2 Double Panel Window (Width: 100cm)
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 100, price: 4000 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 110, price: 4240 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 135, price: 4910 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 140, price: 4980 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 150, price: 5410 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 180, price: 6200 },

  // W3 Triple Panel Window (Width: 150cm)
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 100, price: 5910 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 110, price: 6280 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 135, price: 7250 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 140, price: 7380 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 150, price: 7910 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 180, price: 9000 },

  // W4 Four Panel Window (Width: 200cm)
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 100, price: 7790 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 110, price: 8300 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 135, price: 9660 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 140, price: 9850 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 150, price: 10610 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 180, price: 12060 },

  // Ventilators
  { code: 'V1', fullName: 'Single Panel Ventilator', width: 60, height: 45, price: 1570 },
  { code: 'V2', fullName: 'Double Panel Ventilator', width: 60, height: 45, price: 2510 },
  { code: 'V2', fullName: 'Double Panel Ventilator', width: 70, height: 50, price: 2750 },
  { code: 'VF', fullName: 'Ventilator with Fan Provision', width: 60, height: 45, price: 1970 },
  { code: 'VF', fullName: 'Ventilator with Fan Provision', width: 70, height: 50, price: 2020 },
];

// -------------------------------------------------------------
// B. Base Price Catalog (W02W – Wholesale With Panel / With Shutter)
// -------------------------------------------------------------
export const W02W_CATALOG: BaseCatalogItem[] = [
  // W1 Single Panel Window (Width: 60cm)
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 100, price: 2980 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 110, price: 3170 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 135, price: 3650 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 140, price: 3700 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 150, price: 3970 },
  { code: 'W1', fullName: 'Single Panel Window', width: 60, height: 180, price: 4480 },

  // W2 Double Panel Window (Width: 100cm)
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 100, price: 5380 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 110, price: 5680 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 135, price: 6350 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 140, price: 6450 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 150, price: 7070 },
  { code: 'W2', fullName: 'Double Panel Window', width: 100, height: 180, price: 8030 },

  // W3 Triple Panel Window (Width: 150cm)
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 100, price: 7900 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 110, price: 8330 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 135, price: 9300 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 140, price: 9430 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 150, price: 10070 },
  { code: 'W3', fullName: 'Triple Panel Window', width: 150, height: 180, price: 11800 },

  // W4 Four Panel Window (Width: 200cm)
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 100, price: 10090 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 110, price: 10920 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 135, price: 12690 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 140, price: 12920 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 150, price: 13630 },
  { code: 'W4', fullName: 'Four Panel Window', width: 200, height: 180, price: 15560 },

  // Ventilators
  { code: 'V1', fullName: 'Single Panel Ventilator', width: 60, height: 45, price: 1970 },
  { code: 'V2', fullName: 'Double Panel Ventilator', width: 60, height: 45, price: 2890 },
  { code: 'V2', fullName: 'Double Panel Ventilator', width: 70, height: 50, price: 3090 },
  { code: 'VF', fullName: 'Ventilator with Fan Provision', width: 60, height: 45, price: 2320 },
  { code: 'VF', fullName: 'Ventilator with Fan Provision', width: 70, height: 50, price: 2400 },
];

// -------------------------------------------------------------
// D. Door Frame Base Prices & Running Rate Table
// -------------------------------------------------------------
export const DOOR_FRAME_BASE_CATALOG: DoorFrameBaseItem[] = [
  // 1. 90x210 (4"x2½")
  { code: 'D1', fullName: 'Door Frame (4"x2½")', width: 90, height: 210, section: '4"x2½"', withSill: false, price: 2720 },
  { code: 'DS', fullName: 'Door Frame (4"x2½" With Sill)', width: 90, height: 210, section: '4"x2½"', withSill: true, price: 3020 },

  // 2. 100x210 (4"x2½")
  { code: 'D1', fullName: 'Door Frame (4"x2½")', width: 100, height: 210, section: '4"x2½"', withSill: false, price: 2800 },
  { code: 'DS', fullName: 'Door Frame (4"x2½" With Sill)', width: 100, height: 210, section: '4"x2½"', withSill: true, price: 3110 },

  // 3. 90x210 (4"x3")
  { code: 'D1', fullName: 'Door Frame (4"x3")', width: 90, height: 210, section: '4"x3"', withSill: false, price: 2980 },
  { code: 'DS', fullName: 'Door Frame (4"x3" With Sill)', width: 90, height: 210, section: '4"x3"', withSill: true, price: 3270 },

  // 4. 100x210 (4"x3")
  { code: 'D1', fullName: 'Door Frame (4"x3")', width: 100, height: 210, section: '4"x3"', withSill: false, price: 3060 },
  { code: 'DS', fullName: 'Door Frame (4"x3" With Sill)', width: 100, height: 210, section: '4"x3"', withSill: true, price: 3390 },

  // 5. 90x210 (5"x3")
  { code: 'D1', fullName: 'Door Frame (5"x3")', width: 90, height: 210, section: '5"x3"', withSill: false, price: 3430 },
  { code: 'DS', fullName: 'Door Frame (5"x3" With Sill)', width: 90, height: 210, section: '5"x3"', withSill: true, price: 3790 },

  // 6. 100x210 (5"x3")
  { code: 'D1', fullName: 'Door Frame (5"x3")', width: 100, height: 210, section: '5"x3"', withSill: false, price: 3480 },
  { code: 'DS', fullName: 'Door Frame (5"x3" With Sill)', width: 100, height: 210, section: '5"x3"', withSill: true, price: 3830 },

  // 7. 90x210 (6"x3") - MD
  { code: 'MD', fullName: 'Main Door Frame (6"x3")', width: 90, height: 210, section: '6"x3"', withSill: false, price: 3650 },
  { code: 'MD', fullName: 'Main Door Frame (6"x3" With Sill)', width: 90, height: 210, section: '6"x3"', withSill: true, price: 4030 },

  // 8. 100x210 (6"x3") - MD
  { code: 'MD', fullName: 'Main Door Frame (6"x3")', width: 100, height: 210, section: '6"x3"', withSill: false, price: 3710 },
  { code: 'MD', fullName: 'Main Door Frame (6"x3" With Sill)', width: 100, height: 210, section: '6"x3"', withSill: true, price: 4150 },

  // 9. 110x210 (6"x3") - MD
  { code: 'MD', fullName: 'Main Door Frame (6"x3")', width: 110, height: 210, section: '6"x3"', withSill: false, price: 3800 },
  { code: 'MD', fullName: 'Main Door Frame (6"x3" With Sill)', width: 110, height: 210, section: '6"x3"', withSill: true, price: 4280 },

  // 10. 100x210 (6"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (6"x4")', width: 100, height: 210, section: '6"x4"', withSill: false, price: 4180 },
  { code: 'MD', fullName: 'Main Door Frame (6"x4" With Sill)', width: 100, height: 210, section: '6"x4"', withSill: true, price: 4670 },

  // 11. 110x210 (6"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (6"x4")', width: 110, height: 210, section: '6"x4"', withSill: false, price: 4790 },
  { code: 'MD', fullName: 'Main Door Frame (6"x4" With Sill)', width: 110, height: 210, section: '6"x4"', withSill: true, price: 5330 },

  // 12. 120x210 (6"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (6"x4")', width: 120, height: 210, section: '6"x4"', withSill: false, price: 4900 },
  { code: 'MD', fullName: 'Main Door Frame (6"x4" With Sill)', width: 120, height: 210, section: '6"x4"', withSill: true, price: 5500 },

  // 13. 110x210 (7"x3") - MD
  { code: 'MD', fullName: 'Main Door Frame (7"x3")', width: 110, height: 210, section: '7"x3"', withSill: false, price: 4790 },
  { code: 'MD', fullName: 'Main Door Frame (7"x3" With Sill)', width: 110, height: 210, section: '7"x3"', withSill: true, price: 5330 },

  // 14. 120x210 (7"x3") - MD
  { code: 'MD', fullName: 'Main Door Frame (7"x3")', width: 120, height: 210, section: '7"x3"', withSill: false, price: 4900 },
  { code: 'MD', fullName: 'Main Door Frame (7"x3" With Sill)', width: 120, height: 210, section: '7"x3"', withSill: true, price: 5500 },

  // 15. 110x210 (7"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (7"x4")', width: 110, height: 210, section: '7"x4"', withSill: false, price: 5120 },
  { code: 'MD', fullName: 'Main Door Frame (7"x4" With Sill)', width: 110, height: 210, section: '7"x4"', withSill: true, price: 5740 },

  // 16. 120x210 (7"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (7"x4")', width: 120, height: 210, section: '7"x4"', withSill: false, price: 5240 },
  { code: 'MD', fullName: 'Main Door Frame (7"x4" With Sill)', width: 120, height: 210, section: '7"x4"', withSill: true, price: 5880 },

  // 17. 110x210 (8"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (8"x4")', width: 110, height: 210, section: '8"x4"', withSill: false, price: 5480 },
  { code: 'MD', fullName: 'Main Door Frame (8"x4" With Sill)', width: 110, height: 210, section: '8"x4"', withSill: true, price: 6140 },

  // 18. 120x210 (8"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (8"x4")', width: 120, height: 210, section: '8"x4"', withSill: false, price: 5600 },
  { code: 'MD', fullName: 'Main Door Frame (8"x4" With Sill)', width: 120, height: 210, section: '8"x4"', withSill: true, price: 6290 },

  // 19. 130x210 (8"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (8"x4")', width: 130, height: 210, section: '8"x4"', withSill: false, price: 5740 },
  { code: 'MD', fullName: 'Main Door Frame (8"x4" With Sill)', width: 130, height: 210, section: '8"x4"', withSill: true, price: 6470 },

  // 20. 110x210 (9"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (9"x4")', width: 110, height: 210, section: '9"x4"', withSill: false, price: 6150 },
  { code: 'MD', fullName: 'Main Door Frame (9"x4" With Sill)', width: 110, height: 210, section: '9"x4"', withSill: true, price: 6960 },

  // 21. 120x210 (9"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (9"x4")', width: 120, height: 210, section: '9"x4"', withSill: false, price: 6270 },
  { code: 'MD', fullName: 'Main Door Frame (9"x4" With Sill)', width: 120, height: 210, section: '9"x4"', withSill: true, price: 7230 },

  // 22. 130x210 (9"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (9"x4")', width: 130, height: 210, section: '9"x4"', withSill: false, price: 6410 },
  { code: 'MD', fullName: 'Main Door Frame (9"x4" With Sill)', width: 130, height: 210, section: '9"x4"', withSill: true, price: 7460 },

  // 23. 130x210 (10"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (10"x4")', width: 130, height: 210, section: '10"x4"', withSill: false, price: 7080 },
  { code: 'MD', fullName: 'Main Door Frame (10"x4" With Sill)', width: 130, height: 210, section: '10"x4"', withSill: true, price: 8260 },

  // 24. 140x210 (10"x4") - MD
  { code: 'MD', fullName: 'Main Door Frame (10"x4")', width: 140, height: 210, section: '10"x4"', withSill: false, price: 7190 },
  { code: 'MD', fullName: 'Main Door Frame (10"x4" With Sill)', width: 140, height: 210, section: '10"x4"', withSill: true, price: 8400 },
];

export const DOOR_FRAME_RATES: DoorFrameSectionRate[] = [
  { section: '4"x2½"', withoutSillRate: 82, withSillRate: 103 },
  { section: '4"x3"',   withoutSillRate: 93, withSillRate: 113 },
  { section: '5"x3"',   withoutSillRate: 103, withSillRate: 124 },
  { section: '6"x3"',   withoutSillRate: 113, withSillRate: 134 },
  { section: '6"x4"',   withoutSillRate: 134, withSillRate: 155 },
  { section: '7"x3"',   withoutSillRate: 134, withSillRate: 155 },
  { section: '7"x4"',   withoutSillRate: 155, withSillRate: 175 },
  { section: '8"x4"',   withoutSillRate: 165, withSillRate: 185 },
  { section: '9"x4"',   withoutSillRate: 185, withSillRate: 206 },
  { section: '10"x4"',  withoutSillRate: 206, withSillRate: 227 },
];

export interface WidthAdjustmentRowFull {
  height: number;
  increaseWS: number;
  increaseRT: number;
  reduceWS: number;
  reduceRT: number;
}

export interface HeightAdjustmentRatesFull {
  [code: string]: {
    increaseWS: number;
    increaseRT: number;
    reduceWS: number;
    reduceRT: number;
  };
}

// -------------------------------------------------------------
// E. Without Shutter Height Adjustment Tables (ST-TABLES 7 & 8)
// -------------------------------------------------------------
export const WITHOUT_SHUTTER_HEIGHT_ADJ: HeightAdjustmentRates = {
  W1: { increase: 180, reduce: 140 },
  W2: { increase: 280, reduce: 230 },
  W3: { increase: 460, reduce: 360 },
  W4: { increase: 630, reduce: 500 },
};

export const WITHOUT_SHUTTER_HEIGHT_ADJ_FULL: HeightAdjustmentRatesFull = {
  W1: { increaseWS: 180, increaseRT: 210, reduceWS: 140, reduceRT: 160 },
  W2: { increaseWS: 280, increaseRT: 330, reduceWS: 230, reduceRT: 270 },
  W3: { increaseWS: 460, increaseRT: 540, reduceWS: 360, reduceRT: 430 },
  W4: { increaseWS: 630, increaseRT: 670, reduceWS: 500, reduceRT: 590 },
};

// -------------------------------------------------------------
// ST-TABLES 3 & 4: WITHOUT SHUTTER WIDTH ADJUSTMENT TABLES
// -------------------------------------------------------------
export const WITHOUT_SHUTTER_WIDTH_ADJ: WidthAdjustmentRow[] = [
  { height: 50,  increaseWS: 30,  reduceWS: 10 },
  { height: 60,  increaseWS: 60,  reduceWS: 20 },
  { height: 70,  increaseWS: 70,  reduceWS: 50 },
  { height: 80,  increaseWS: 110, reduceWS: 60 },
  { height: 90,  increaseWS: 130, reduceWS: 100 },
  { height: 100, increaseWS: 160, reduceWS: 120 },
  { height: 110, increaseWS: 180, reduceWS: 140 },
  { height: 120, increaseWS: 200, reduceWS: 150 },
  { height: 130, increaseWS: 230, reduceWS: 160 },
  { height: 135, increaseWS: 250, reduceWS: 170 },
  { height: 140, increaseWS: 260, reduceWS: 180 },
  { height: 150, increaseWS: 280, reduceWS: 190 },
  { height: 160, increaseWS: 300, reduceWS: 210 },
  { height: 170, increaseWS: 330, reduceWS: 230 },
  { height: 180, increaseWS: 350, reduceWS: 250 },
  { height: 190, increaseWS: 410, reduceWS: 270 },
  { height: 200, increaseWS: 450, reduceWS: 290 },
  { height: 210, increaseWS: 530, reduceWS: 310 },
  { height: 220, increaseWS: 620, reduceWS: 320 },
  { height: 230, increaseWS: 640, reduceWS: 340 },
  { height: 240, increaseWS: 660, reduceWS: 360 },
];

export const WITHOUT_SHUTTER_WIDTH_ADJ_FULL: WidthAdjustmentRowFull[] = [
  { height: 50,  increaseWS: 30,  increaseRT: 40,  reduceWS: 10,  reduceRT: 20  },
  { height: 60,  increaseWS: 60,  increaseRT: 70,  reduceWS: 20,  reduceRT: 40  },
  { height: 70,  increaseWS: 70,  increaseRT: 100, reduceWS: 50,  reduceRT: 60  },
  { height: 80,  increaseWS: 110, increaseRT: 140, reduceWS: 60,  reduceRT: 80  },
  { height: 90,  increaseWS: 130, increaseRT: 160, reduceWS: 100, reduceRT: 120 },
  { height: 100, increaseWS: 160, increaseRT: 190, reduceWS: 120, reduceRT: 140 },
  { height: 110, increaseWS: 180, increaseRT: 220, reduceWS: 140, reduceRT: 160 },
  { height: 120, increaseWS: 200, increaseRT: 260, reduceWS: 150, reduceRT: 170 },
  { height: 130, increaseWS: 230, increaseRT: 290, reduceWS: 160, reduceRT: 180 },
  { height: 135, increaseWS: 250, increaseRT: 300, reduceWS: 170, reduceRT: 190 },
  { height: 140, increaseWS: 260, increaseRT: 310, reduceWS: 180, reduceRT: 210 },
  { height: 150, increaseWS: 280, increaseRT: 340, reduceWS: 190, reduceRT: 250 },
  { height: 160, increaseWS: 300, increaseRT: 370, reduceWS: 210, reduceRT: 270 },
  { height: 170, increaseWS: 330, increaseRT: 410, reduceWS: 230, reduceRT: 290 },
  { height: 180, increaseWS: 350, increaseRT: 440, reduceWS: 250, reduceRT: 310 },
  { height: 190, increaseWS: 410, increaseRT: 500, reduceWS: 270, reduceRT: 330 },
  { height: 200, increaseWS: 450, increaseRT: 560, reduceWS: 290, reduceRT: 350 },
  { height: 210, increaseWS: 530, increaseRT: 660, reduceWS: 310, reduceRT: 370 },
  { height: 220, increaseWS: 620, increaseRT: 760, reduceWS: 320, reduceRT: 390 },
  { height: 230, increaseWS: 640, increaseRT: 790, reduceWS: 340, reduceRT: 420 },
  { height: 240, increaseWS: 660, increaseRT: 830, reduceWS: 360, reduceRT: 440 },
];

// -------------------------------------------------------------
// F. With Shutter Adjustment Tables (ST-TABLES 5 & 6)
// -------------------------------------------------------------
export const WITH_SHUTTER_HEIGHT_ADJ: HeightAdjustmentRates = {
  W1: { increase: 200, reduce: 160 },
  W2: { increase: 340, reduce: 280 },
  W3: { increase: 530, reduce: 420 },
  W4: { increase: 730, reduce: 580 },
};

export const WITH_SHUTTER_HEIGHT_ADJ_FULL: HeightAdjustmentRatesFull = {
  W1: { increaseWS: 200, increaseRT: 260, reduceWS: 160, reduceRT: 200 },
  W2: { increaseWS: 340, increaseRT: 430, reduceWS: 280, reduceRT: 340 },
  W3: { increaseWS: 530, increaseRT: 660, reduceWS: 420, reduceRT: 510 },
  W4: { increaseWS: 730, increaseRT: 910, reduceWS: 580, reduceRT: 730 },
};

// -------------------------------------------------------------
// ST-TABLES 1 & 2: WITH SHUTTER WIDTH ADJUSTMENT TABLES
// -------------------------------------------------------------
export const WITH_SHUTTER_WIDTH_ADJ: WidthAdjustmentRow[] = [
  { height: 50,  increaseWS: 40,  reduceWS: 40 },
  { height: 60,  increaseWS: 70,  reduceWS: 50 },
  { height: 70,  increaseWS: 100, reduceWS: 70 },
  { height: 80,  increaseWS: 120, reduceWS: 100 },
  { height: 90,  increaseWS: 140, reduceWS: 110 },
  { height: 100, increaseWS: 170, reduceWS: 130 },
  { height: 110, increaseWS: 200, reduceWS: 150 },
  { height: 120, increaseWS: 220, reduceWS: 160 },
  { height: 130, increaseWS: 250, reduceWS: 175 },
  { height: 135, increaseWS: 270, reduceWS: 180 },
  { height: 140, increaseWS: 280, reduceWS: 190 },
  { height: 150, increaseWS: 310, reduceWS: 210 },
  { height: 160, increaseWS: 330, reduceWS: 230 },
  { height: 170, increaseWS: 360, reduceWS: 260 },
  { height: 180, increaseWS: 380, reduceWS: 280 },
  { height: 190, increaseWS: 440, reduceWS: 300 },
  { height: 200, increaseWS: 490, reduceWS: 320 },
  { height: 210, increaseWS: 590, reduceWS: 340 },
  { height: 220, increaseWS: 610, reduceWS: 360 },
  { height: 230, increaseWS: 690, reduceWS: 380 },
  { height: 240, increaseWS: 780, reduceWS: 410 },
];

export const WITH_SHUTTER_WIDTH_ADJ_FULL: WidthAdjustmentRowFull[] = [
  { height: 50,  increaseWS: 40,  increaseRT: 50,  reduceWS: 40,  reduceRT: 50  },
  { height: 60,  increaseWS: 70,  increaseRT: 80,  reduceWS: 50,  reduceRT: 70  },
  { height: 70,  increaseWS: 100, increaseRT: 120, reduceWS: 70,  reduceRT: 100 },
  { height: 80,  increaseWS: 120, increaseRT: 150, reduceWS: 100, reduceRT: 120 },
  { height: 90,  increaseWS: 140, increaseRT: 180, reduceWS: 110, reduceRT: 140 },
  { height: 100, increaseWS: 170, increaseRT: 210, reduceWS: 130, reduceRT: 160 },
  { height: 110, increaseWS: 200, increaseRT: 250, reduceWS: 150, reduceRT: 180 },
  { height: 120, increaseWS: 220, increaseRT: 280, reduceWS: 160, reduceRT: 200 },
  { height: 130, increaseWS: 250, increaseRT: 310, reduceWS: 175, reduceRT: 220 },
  { height: 135, increaseWS: 270, increaseRT: 330, reduceWS: 180, reduceRT: 230 },
  { height: 140, increaseWS: 280, increaseRT: 340, reduceWS: 190, reduceRT: 240 },
  { height: 150, increaseWS: 310, increaseRT: 380, reduceWS: 210, reduceRT: 270 },
  { height: 160, increaseWS: 330, increaseRT: 420, reduceWS: 230, reduceRT: 290 },
  { height: 170, increaseWS: 360, increaseRT: 450, reduceWS: 260, reduceRT: 310 },
  { height: 180, increaseWS: 380, increaseRT: 480, reduceWS: 280, reduceRT: 340 },
  { height: 190, increaseWS: 440, increaseRT: 540, reduceWS: 300, reduceRT: 380 },
  { height: 200, increaseWS: 490, increaseRT: 610, reduceWS: 320, reduceRT: 420 },
  { height: 210, increaseWS: 590, increaseRT: 730, reduceWS: 340, reduceRT: 460 },
  { height: 220, increaseWS: 610, increaseRT: 760, reduceWS: 360, reduceRT: 510 },
  { height: 230, increaseWS: 690, increaseRT: 870, reduceWS: 380, reduceRT: 550 },
  { height: 240, increaseWS: 780, increaseRT: 980, reduceWS: 410, reduceRT: 590 },
];

// -------------------------------------------------------------
// G. Rungs & SS304 Table
// -------------------------------------------------------------
export const RUNGS_MAP: { [height: number]: number } = {
  80: 5,   90: 6,   100: 7,  110: 8,  120: 9,  130: 9,  140: 10,
  150: 12, 160: 13, 170: 14, 180: 14, 190: 16, 200: 17, 210: 18,
  220: 19, 230: 20, 240: 21, 250: 22, 260: 23, 270: 24, 280: 25
};

// -------------------------------------------------------------
// H. Accessories Catalog
// -------------------------------------------------------------
export const ACCESSORIES_CATALOG: AccessoryCatalogItem[] = [
  { id: 'boxPartition',   name: 'Box Partition',   unit: 'partition', pricePerUnit: 600 },
  { id: 'splitPartition', name: 'Split Partition', unit: 'partition', pricePerUnit: 400 },
  { id: 'louverDesign',   name: 'Louver Design',   unit: 'column',    pricePerUnit: 550 },
  { id: 'checkDesign',    name: 'Check Design',    unit: 'column',    pricePerUnit: 450 },
  { id: 'simpleDesign',   name: 'Simple Design',   unit: 'column',    pricePerUnit: 200 },
];

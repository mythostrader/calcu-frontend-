import type {
  SavedCustomProduct,
  SavedEstimationRecord,
  SavedSaleOrderRecord,
} from '../types/priceMaster';

export const ERP_STORAGE_KEY = 'NSDW_ERP_STATE_V1';
export const ERP_BACKUPS_KEY = 'NSDW_ERP_AUTO_BACKUPS_V1';
export const ERP_UPDATE_EVENT = 'nsdw-erp-state-updated';
export const ERP_AUTH_SESSION_KEY = 'NSDW_ERP_AUTH_SESSION_V1';

export type ErpUserRole = 'Admin' | 'Owner' | 'Manager' | 'Sales' | 'Accountant';

export interface ErpRolePermissions {
  canEditPrices: boolean;
  canDeleteRecords: boolean;
  canManageFirms: boolean;
  canExportBackup: boolean;
  canCreateOrders: boolean;
  canViewReports: boolean;
  canManageSettings: boolean;
}

export interface ErpUser {
  id: string;
  name: string;
  username?: string;
  pin?: string;
  gender?: 'male' | 'female';
  email: string;
  phone: string;
  role: ErpUserRole;
  active: boolean;
  permissions: ErpRolePermissions;
  lastLogin: string;
}

export interface ErpLoginConfig {
  requireLoginOnStartup: boolean;
  requirePinOnSwitch: boolean;
}

export interface ErpLoginHistoryEntry {
  id: string;
  userId: string;
  userName: string;
  role: ErpUserRole;
  timestamp: string;
  device: string;
  status: 'Success' | 'Switched' | 'Failed' | 'Logged Out';
}

export interface ErpAuditEntry {
  id: string;
  timestamp: string;
  user: string;
  role: ErpUserRole;
  module: string;
  action: string;
  details: string;
  firmId: string;
}

export interface ErpFirm {
  id: string;
  name: string;
  tagline: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  bankName: string;
  accountNo: string;
  ifsc: string;
  upiId: string;
  estimationPrefix: string;
  saleOrderPrefix: string;
  invoicePrefix: string;
  isDefault: boolean;
  createdAt: string;
}

export interface ErpParty {
  id: string;
  firmId: string;
  owner_id?: string;
  owner_name?: string;
  name: string;
  type: 'customer' | 'supplier' | 'dealer' | 'wholesale';
  phone: string;
  email: string;
  address: string;
  gstin: string;
  openingBalance: number;
  creditLimit: number;
  createdAt: string;
}

export interface ErpPurchaseExpense {
  id: string;
  firmId: string;
  type: 'purchase' | 'expense' | 'purchase_return';
  partyName: string;
  phone: string;
  category: string;
  billNo: string;
  date: string;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentMode: string;
  paymentStatus?: 'Paid' | 'Pending';
  rewardClaimId?: string;
  sourceOrderId?: string;
  sourceOrderNo?: string;
  sourceReturnId?: string;
  saleOrderTotal?: number;
  notes: string;
  createdAt: string;
}

export interface ErpBankAccount {
  id: string;
  firmId: string;
  name: string;
  bankName?: string;
  accountHolderName?: string;
  accountNo: string;
  ifsc: string;
  upiId?: string;
  asOfDate?: string;
  openingBalance: number;
  isDefault: boolean;
}

export interface ErpCashBankTx {
  id: string;
  firmId: string;
  type:
  | 'add_cash'
  | 'reduce_cash'
  | 'cash_to_bank'
  | 'bank_to_cash'
  | 'bank_to_bank'
  | 'bank_adjust_add'
  | 'bank_adjust_reduce';
  fromAccountId?: string; // 'cash' or bank.id
  toAccountId?: string;   // 'cash' or bank.id
  amount: number;
  date: string;
  description: string;
  imageDataUrl?: string;
  createdAt: string;
}

export type ErpEnquiryStatus =
  | 'new'
  | 'contacted'
  | 'follow_up_pending'
  | 'follow_up_completed'
  | 'quoted'
  | 'converted'
  | 'lost';

export interface ErpEnquiry {
  id: string;
  firmId: string;
  owner_id: string;
  owner_name: string;
  clientName: string;
  phone: string;
  source: string;
  status: ErpEnquiryStatus;
  estimatedValue: number;
  followUpDate: string;
  followUpsCompleted: number;
  notes: string;
  lostReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ErpSalesTarget {
  id: string;
  firmId: string;
  userId: string;
  month: string; // YYYY-MM
  targetAmount: number;
  marginRewardSharePct?: number; // Default 40% of extra margin earned above base rate
  rewardPercent?: number;
  targetBonus?: number;
  updatedAt: string;
}

export type ErpRewardClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ErpRewardClaim {
  id: string;
  firmId: string;
  staff_id: string;
  staff_name: string;
  claim_amount: number;
  available_balance: number;
  message: string;
  status: ErpRewardClaimStatus;
  requested_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
  reviewed_by_name?: string;
  admin_note?: string;
  expense_id?: string;
  payment_status?: 'Paid' | 'Pending';
}

export interface ErpNotification {
  id: string;
  firmId: string;
  recipientUserId: string; // staff_id or 'ADMIN_ALL'
  title: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

export interface ErpSaleSubEntry {
  id: string;
  firmId: string;
  owner_id?: string;
  owner_name?: string;
  kind: 'proforma_invoice' | 'payment_in' | 'payment_out' | 'sale_return';
  refNo: string;
  partyName: string;
  phone: string;
  date: string;
  amount: number;
  paymentMode: string;
  paymentStatus?: 'Paid' | 'Pending';
  rewardClaimId?: string;
  sourceOrderId?: string;
  sourceOrderNo?: string;
  returnedItems?: Array<{
    itemName: string;
    soldQty: number;
    returnQty: number;
    unitPrice: number;
    returnAmount: number;
  }>;
  returnVerificationStatus?: 'pending' | 'verified' | 'rejected';
  returnVerifiedBy?: string;
  returnVerifiedAt?: string;
  notes: string;
  createdAt: string;
}

export interface ErpPrintSettings {
  paperSize: 'A4' | 'A5' | 'Letter';
  orientation: 'portrait' | 'landscape';
  showCompanyHeader: boolean;
  showBankDetails: boolean;
  showSignatureFooter: boolean;
  compactHorizontalTerms: boolean;
  defaultCopies: number;
  marginMm: number;
  colorPrint: boolean;
  makeRegularPrinterDefault: boolean;
  repeatHeaderAllPages: boolean;
  showCompanyName: boolean;
  companyName: string;
  showCompanyLogo: boolean;
  companyLogoDataUrl: string;
  showAddress: boolean;
  address: string;
  showEmail: boolean;
  email: string;
  showPhoneNumber: boolean;
  phoneNumber: string;
  showTinOnSale: boolean;
  tinOnSale: string;
}

export interface ErpSettings {
  general: {
    currencySymbol: string;
    dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'DD-MM-YYYY';
    decimalPlaces: 0 | 2;
    autoSaveDrafts: boolean;
    compactDashboard: boolean;
    autoBackupEnabled: boolean;
    autoBackupIntervalHours: number;
    lastBackupAt: string | null;
  };
  transaction: {
    defaultEstimationTemplate: 'nmf01' | 'nmf02';
    defaultTermsPreset: 'T01 - Terms & Conditions' | 'T02 - Terms & Conditions';
    defaultQuoteValidityDays: number;
    autoRoundOff: boolean;
    enableItemDiscount: boolean;
    quotationFormatCode: string; // ST-QF
    workflowCode: string; // ST-WF
    invoiceDueDays: number;
    estimationPrefix: string;
    estimationStartNo: number;
    saleOrderPrefix: string;
    saleOrderStartNo: number;
    invoicePrefix: string;
    invoiceStartNo: number;
    purchasePrefix: string;
    purchaseStartNo: number;
  };
  print: ErpPrintSettings;
  saleOrderPrint: ErpPrintSettings;
  taxes: {
    enableGst: boolean;
    defaultGstRate: number;
    taxMode: 'exclusive' | 'inclusive';
    defaultHsnCode: string;
    enableCgstSgstSplit: boolean;
    showTaxBreakupOnPdf: boolean;
    eWayBillThreshold: number;
  };
  party: {
    requirePhoneOnSave: boolean;
    autoSaveNewClientsToPartyList: boolean;
    enableCreditLimitWarning: boolean;
    defaultCreditLimit: number;
  };
  item: {
    defaultUnit: 'NOS' | 'PCS' | 'SQFT' | 'SET';
    defaultWindowHeightCm: number;
    enableStockTracking: boolean;
    lowStockThreshold: number;
    categories: string[];
  };
  accounting: {
    cashOpeningBalance: number;
    enabledPaymentModes: string[];
    defaultPaymentMode: string;
    autoPostSaleOrderToLedger: boolean;
  };
}

export interface ErpTaxInvoiceItem {
  id: string;
  name: string;
  width?: number;
  height?: number;
  widthHeightText: string;
  qty: number;
  unit: string;
  price: number;
  discountPct: number;
  discountAmt: number;
}

export interface ErpTaxInvoice {
  id: string;
  firmId: string;
  owner_id?: string;
  owner_name?: string;
  invoiceNo: string;
  sourceOrderId?: string;
  sourceOrderNo?: string;
  saleMode: 'Credit' | 'Cash';
  client: string;
  phone: string;
  location?: string;
  invoiceDate: string;
  paymentType: string;
  receivedAmount: number;
  balanceDue: number;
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
  items: ErpTaxInvoiceItem[];
  totalQty: number;
  totalItemDiscount: number;
  subtotal: number;
  grandTotal: number;
  youSaved: number;
  createdAt: string;
  updatedAt: string;
}

export interface ErpOrderRewardApproval {
  orderId: string;
  orderNo: string;
  staffId: string;
  staffName: string;
  rewardAmount: number;
  status: 'APPROVED' | 'REJECTED';
  reviewedBy: string;
  reviewedByName: string;
  reviewedAt: string;
  note?: string;
}

export type StationeryUnit = 'Pieces' | 'Books' | 'Boxes' | 'Reams' | 'Packets';

export interface ErpStationeryItem {
  id: string;
  firmId: string;
  name: string;
  item_code?: string;
  category?: string;
  unit: StationeryUnit;
  purchase_price?: number;
  stock: number;
  damage_pending?: number;
  minimum_stock: number;
  createdAt: string;
  updatedAt: string;
}

export type ErpStationeryDamageStatus = 'pending' | 'approved' | 'usable' | 'rejected';

export interface ErpStationeryDamageReport {
  id: string;
  report_no: number;
  firmId: string;
  item_id: string;
  item_name: string;
  unit: StationeryUnit;
  reported_qty: number;
  confirmed_damaged_qty: number;
  usable_returned_qty: number;
  reported_date: string;
  verified_date?: string;
  reported_by_id: string;
  reported_by_name: string;
  verified_by_name?: string;
  status: ErpStationeryDamageStatus;
  note?: string;
  photo_data_url?: string;
  rejection_reason?: string;
}

export type StationeryPurchaseStatus = 'draft' | 'received';

export interface ErpStationeryPurchase {
  id: string;
  firmId: string;
  item_id: string;
  item_name: string;
  unit: StationeryUnit;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  supplier: string;
  bill_no: string;
  status?: StationeryPurchaseStatus;
  stock_applied?: boolean;
  purchased_at: string;
  received_at?: string;
  recorded_by: string;
}

export interface ErpStationerySettings {
  storeTitle: string;
  defaultMinStock: number;
  allowLowStockAlert: boolean;
}

export interface ErpStationeryRequestLine {
  item_id: string;
  item_name: string;
  unit: StationeryUnit;
  quantity: number;
}

export type ErpStationeryRequestStatus = 'pending' | 'issued' | 'rejected';

export interface ErpStationeryRequest {
  id: string;
  request_no: number;
  firmId: string;
  staff_id: string;
  staff_name: string;
  status: ErpStationeryRequestStatus;
  items: ErpStationeryRequestLine[];
  created_at: string;
  reviewed_at?: string;
  reviewed_by_name?: string;
  received_at?: string;
  note?: string;
}

export interface ErpLeadCostTransaction {
  id: string;
  firmId: string;
  transactionType: string;
  amount: number;
  platform: string;
  campaign: string;
  date: string;
  paymentMethod: string;
  reference: string;
  createdAt: string;
  recordedBy: string;
}

export interface ErpComplaint {
  id: string;
  firmId: string;
  owner_id: string;
  owner_name: string;
  complaintNo: string;
  date: string;
  partyName: string;
  phone: string;
  place?: string;
  sourceOrderId?: string;
  sourceOrderNo?: string;
  defectCategory: string;
  defectIssue: string;
  defectItems?: Array<{ category: string; issue: string }>;
  affectedItems?: Array<{
    itemName: string;
    soldQty: number;
    affectedQty: number;
    unitPrice: number;
    affectedAmount: number;
  }>;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  resolutionAction?: string;
  notes: string;
  images?: string[];
  createdAt: string;
  updatedAt?: string;
}

export const COMPLAINT_DEFECT_CATEGORIES: Array<{
  category: string;
  issues: string[];
}> = [
  {
    category: 'Manufacturing Defect',
    issues: [
      'Welding problem',
      'Wrong dimensions',
      'Improper alignment',
      'Shutter fitting problem',
    ],
  },
  {
    category: 'Material Defect',
    issues: [
      'Rusting',
      'GI sheet damage',
      'Material thickness issue',
      'Surface damage',
    ],
  },
  {
    category: 'Hardware Defect',
    issues: [
      'Hinge failure',
      'Lock failure',
      'Handle damage',
      'Accessories missing',
    ],
  },
  {
    category: 'Finishing Defect',
    issues: [
      'Paint peeling',
      'Uneven painting',
      'Scratches',
      'Colour mismatch',
    ],
  },
];

export interface ErpState {
  activeFirmId: string;
  activeUserId: string;
  firms: ErpFirm[];
  firmRecordMap: Record<string, string>; // recordId -> firmId for multi-firm isolation
  parties: ErpParty[];
  purchases: ErpPurchaseExpense[];
  ignoredOrderPurchaseIds?: string[];
  saleEntries: ErpSaleSubEntry[];
  taxInvoices?: ErpTaxInvoice[];
  complaints?: ErpComplaint[];
  enquiries?: ErpEnquiry[];
  salesTargets?: ErpSalesTarget[];
  rewardClaims?: ErpRewardClaim[];
  orderRewardApprovals?: Record<string, ErpOrderRewardApproval>;
  stationeryItems?: ErpStationeryItem[];
  stationeryRequests?: ErpStationeryRequest[];
  stationeryDamageReports?: ErpStationeryDamageReport[];
  stationeryCategories?: string[];
  stationeryPurchases?: ErpStationeryPurchase[];
  stationerySettings?: ErpStationerySettings;
  leadCostTransactions?: ErpLeadCostTransaction[];
  notifications?: ErpNotification[];
  bankAccounts: ErpBankAccount[];
  cashBankTxs: ErpCashBankTx[];
  users: ErpUser[];
  loginConfig?: ErpLoginConfig;
  loginHistory: ErpLoginHistoryEntry[];
  auditTrail: ErpAuditEntry[];
  settingsByFirm: Record<string, ErpSettings>;
}

export interface ErpBackupSnapshot {
  id: string;
  createdAt: string;
  label: string;
  firmName: string;
  createdBy: string;
  counts: {
    estimations: number;
    saleOrders: number;
    purchases: number;
    parties: number;
    firms: number;
  };
  erpState: ErpState;
}

export const DEFAULT_ROLE_PERMISSIONS: Record<ErpUserRole, ErpRolePermissions> = {
  Admin: {
    canEditPrices: true,
    canDeleteRecords: true,
    canManageFirms: true,
    canExportBackup: true,
    canCreateOrders: true,
    canViewReports: true,
    canManageSettings: true,
  },
  Owner: {
    canEditPrices: false,
    canDeleteRecords: false,
    canManageFirms: false,
    canExportBackup: false,
    canCreateOrders: true,
    canViewReports: true,
    canManageSettings: false,
  },
  Manager: {
    canEditPrices: true,
    canDeleteRecords: false,
    canManageFirms: false,
    canExportBackup: true,
    canCreateOrders: true,
    canViewReports: true,
    canManageSettings: true,
  },
  Sales: {
    canEditPrices: false,
    canDeleteRecords: false,
    canManageFirms: false,
    canExportBackup: false,
    canCreateOrders: true,
    canViewReports: true,
    canManageSettings: false,
  },
  Accountant: {
    canEditPrices: false,
    canDeleteRecords: false,
    canManageFirms: false,
    canExportBackup: true,
    canCreateOrders: true,
    canViewReports: true,
    canManageSettings: false,
  },
};

export const createDefaultErpSettings = (): ErpSettings => ({
  general: {
    currencySymbol: '₹',
    dateFormat: 'YYYY-MM-DD',
    decimalPlaces: 2,
    autoSaveDrafts: true,
    compactDashboard: false,
    autoBackupEnabled: true,
    autoBackupIntervalHours: 24,
    lastBackupAt: null,
  },
  transaction: {
    defaultEstimationTemplate: 'nmf01',
    defaultTermsPreset: 'T01 - Terms & Conditions',
    defaultQuoteValidityDays: 7,
    autoRoundOff: true,
    enableItemDiscount: true,
    quotationFormatCode: 'ST-QF',
    workflowCode: 'ST-WF',
    invoiceDueDays: 15,
    estimationPrefix: 'NMF',
    estimationStartNo: 1,
    saleOrderPrefix: 'SO-',
    saleOrderStartNo: 1,
    invoicePrefix: 'INV-',
    invoiceStartNo: 1,
    purchasePrefix: 'PUR-',
    purchaseStartNo: 1,
  },
  print: {
    paperSize: 'A4',
    orientation: 'portrait',
    showCompanyHeader: true,
    showBankDetails: true,
    showSignatureFooter: true,
    compactHorizontalTerms: true,
    defaultCopies: 1,
    marginMm: 7,
    colorPrint: true,
    makeRegularPrinterDefault: true,
    repeatHeaderAllPages: true,
    showCompanyName: true,
    companyName: 'National Steel Doors & Windows',
    showCompanyLogo: false,
    companyLogoDataUrl: '',
    showAddress: true,
    address: 'Kaalapoot ground, Mavandiyoor - Karekad Road Near karekkad, Valanchery',
    showEmail: false,
    email: '',
    showPhoneNumber: true,
    phoneNumber: '9567672267',
    showTinOnSale: false,
    tinOnSale: '',
  },
  saleOrderPrint: {
    paperSize: 'A4',
    orientation: 'portrait',
    showCompanyHeader: true,
    showBankDetails: true,
    showSignatureFooter: true,
    compactHorizontalTerms: true,
    defaultCopies: 1,
    marginMm: 7,
    colorPrint: true,
    makeRegularPrinterDefault: true,
    repeatHeaderAllPages: true,
    showCompanyName: true,
    companyName: 'National Steel Doors & Windows',
    showCompanyLogo: false,
    companyLogoDataUrl: '',
    showAddress: true,
    address: 'Kaalapoot ground, Mavandiyoor - Karekad Road Near karekkad, Valanchery',
    showEmail: false,
    email: '',
    showPhoneNumber: true,
    phoneNumber: '9567672267',
    showTinOnSale: false,
    tinOnSale: '',
  },
  taxes: {
    enableGst: false,
    defaultGstRate: 18,
    taxMode: 'exclusive',
    defaultHsnCode: '7308',
    enableCgstSgstSplit: true,
    showTaxBreakupOnPdf: true,
    eWayBillThreshold: 50000,
  },
  party: {
    requirePhoneOnSave: false,
    autoSaveNewClientsToPartyList: true,
    enableCreditLimitWarning: true,
    defaultCreditLimit: 250000,
  },
  item: {
    defaultUnit: 'NOS',
    defaultWindowHeightCm: 140,
    enableStockTracking: true,
    lowStockThreshold: 5,
    categories: [
      'W1–W10 Window Series',
      'KW Kitchen Window Series',
      'FW French Window Series',
      'Door Frame Series (D1/DS/MD)',
      'Ventilator Series (V1/V2/VF)',
      'ST-A Custom Fabrication',
    ],
  },
  accounting: {
    cashOpeningBalance: 0,
    enabledPaymentModes: ['Cash', 'UPI / GPay', 'Bank Transfer', 'Cheque', 'Card'],
    defaultPaymentMode: 'Cash',
    autoPostSaleOrderToLedger: true,
  },
});

export const createDefaultErpState = (): ErpState => {
  const now = new Date().toISOString();
  const defaultFirmId = 'firm-nsdw-main';
  const adminId = 'user-admin-1';

  return {
    activeFirmId: defaultFirmId,
    activeUserId: adminId,
    firms: [
      {
        id: defaultFirmId,
        name: 'National Steel Doors & Windows',
        tagline: '',
        gstin: '',
        phone: '',
        email: '',
        address: '',
        state: '',
        bankName: '',
        accountNo: '',
        ifsc: '',
        upiId: '',
        estimationPrefix: 'NMF',
        saleOrderPrefix: 'SO-',
        invoicePrefix: 'INV-',
        isDefault: true,
        createdAt: now,
      },
    ],
    firmRecordMap: {},
    parties: [],
    purchases: [],
    ignoredOrderPurchaseIds: [],
    saleEntries: [],
    taxInvoices: [],
    enquiries: [],
    salesTargets: [],
    rewardClaims: [],
    notifications: [],
    bankAccounts: [],
    cashBankTxs: [],
    users: [
      {
        id: adminId,
        name: 'Admin 1',
        username: 'admin1',
        pin: '1234',
        email: '',
        phone: '',
        role: 'Owner',
        active: true,
        permissions: { ...DEFAULT_ROLE_PERMISSIONS.Owner },
        lastLogin: now,
      },
      {
        id: 'user-owner-2',
        name: 'Admin 2',
        username: 'admin2',
        pin: '2222',
        email: '',
        phone: '',
        role: 'Owner',
        active: true,
        permissions: { ...DEFAULT_ROLE_PERMISSIONS.Owner },
        lastLogin: now,
      },
      {
        id: 'user-owner-3',
        name: 'Admin 3',
        username: 'admin3',
        pin: '3333',
        email: '',
        phone: '',
        role: 'Admin',
        active: true,
        permissions: { ...DEFAULT_ROLE_PERMISSIONS.Admin },
        lastLogin: now,
      },
    ],
    loginConfig: {
      requireLoginOnStartup: true,
      requirePinOnSwitch: true,
    },
    loginHistory: [
      {
        id: `login-${Date.now()}`,
        userId: adminId,
        userName: 'Admin 1',
        role: 'Admin',
        timestamp: now,
        device: typeof navigator !== 'undefined' ? navigator.platform || 'macOS Desktop' : 'Desktop',
        status: 'Success',
      },
    ],
    auditTrail: [
      {
        id: `audit-${Date.now()}`,
        timestamp: now,
        user: 'Admin 1',
        role: 'Admin',
        module: 'ERP System',
        action: 'Initialized',
        details: 'ERP Dashboard & Advanced Settings connected to National Steel Doors & Windows database.',
        firmId: defaultFirmId,
      },
    ],
    settingsByFirm: {
      [defaultFirmId]: createDefaultErpSettings(),
    },
  };
};

export const loadErpState = (): ErpState => {
  try {
    const raw = localStorage.getItem(ERP_STORAGE_KEY);
    if (!raw) return createDefaultErpState();
    const parsed = JSON.parse(raw) as Partial<ErpState>;
    const fallback = createDefaultErpState();

    const firms = Array.isArray(parsed.firms) && parsed.firms.length > 0 ? parsed.firms : fallback.firms;
    const activeFirmId =
      parsed.activeFirmId && firms.some((f) => f.id === parsed.activeFirmId)
        ? parsed.activeFirmId
        : firms[0].id;
    const rawUsers = Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : fallback.users;
    const users: ErpUser[] = rawUsers.map((u) => ({
      ...u,
      username:
        u.username ||
        (u.id === 'user-admin-1'
          ? 'admin'
          : u.id === 'user-sales-1'
            ? 'sales'
            : u.id === 'user-acc-1'
              ? 'accounts'
              : u.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user'),
      pin:
        u.pin !== undefined
          ? u.pin
          : u.id === 'user-admin-1'
            ? '1234'
            : u.id === 'user-sales-1'
              ? '1111'
              : u.id === 'user-acc-1'
                ? '2222'
                : '',
    }));
    // One-time migration: rename default 'Owner / Admin' -> 'Admin 1' and seed Admin 2 & Admin 3 (Owner)
    if (
      !users.some((u) => u.role === 'Owner') &&
      users.some((u) => u.id === 'user-admin-1' && u.name === 'Owner / Admin')
    ) {
      const nowIso = new Date().toISOString();
      for (let i = 0; i < users.length; i += 1) {
        if (users[i].id === 'user-admin-1' && users[i].name === 'Owner / Admin') {
          users[i] = {
            ...users[i],
            name: 'Admin 1',
            role: 'Owner',
            permissions: { ...DEFAULT_ROLE_PERMISSIONS.Owner },
          };
        }
      }
      if (!users.some((u) => u.id === 'user-owner-2')) {
        users.push({
          id: 'user-owner-2',
          name: 'Admin 2',
          username: 'admin2',
          pin: '2222',
          email: '',
          phone: '',
          role: 'Owner',
          active: true,
          permissions: { ...DEFAULT_ROLE_PERMISSIONS.Owner },
          lastLogin: nowIso,
        });
      }
      if (!users.some((u) => u.id === 'user-owner-3')) {
        users.push({
          id: 'user-owner-3',
          name: 'Admin 3',
          username: 'admin3',
          pin: '3333',
          email: '',
          phone: '',
          role: 'Admin',
          active: true,
          permissions: { ...DEFAULT_ROLE_PERMISSIONS.Admin },
          lastLogin: nowIso,
        });
      }
    }
    // One-time migration: swap Admin 1 (Admin -> Owner, matching Admin 2) and Admin 3 (Owner -> Admin)
    const admin1User = users.find((u) => u.id === 'user-admin-1' && u.name === 'Admin 1');
    const admin3User = users.find((u) => u.id === 'user-owner-3' && u.name === 'Admin 3');
    if (admin1User?.role === 'Admin' && admin3User?.role === 'Owner') {
      for (let i = 0; i < users.length; i += 1) {
        if (users[i].id === 'user-admin-1') {
          users[i] = {
            ...users[i],
            role: 'Owner',
            permissions: { ...DEFAULT_ROLE_PERMISSIONS.Owner },
          };
        } else if (users[i].id === 'user-owner-3') {
          users[i] = {
            ...users[i],
            role: 'Admin',
            permissions: { ...DEFAULT_ROLE_PERMISSIONS.Admin },
          };
        }
      }
    }
    const activeUserId =
      parsed.activeUserId && users.some((u) => u.id === parsed.activeUserId)
        ? parsed.activeUserId
        : users[0].id;
    const loginConfig: ErpLoginConfig = {
      requireLoginOnStartup: parsed.loginConfig?.requireLoginOnStartup ?? true,
      requirePinOnSwitch: parsed.loginConfig?.requirePinOnSwitch ?? true,
    };

    const settingsByFirm: Record<string, ErpSettings> = { ...fallback.settingsByFirm };
    if (parsed.settingsByFirm) {
      for (const [fId, s] of Object.entries(parsed.settingsByFirm)) {
        const def = createDefaultErpSettings();
        settingsByFirm[fId] = {
          general: { ...def.general, ...(s?.general || {}) },
          transaction: { ...def.transaction, ...(s?.transaction || {}) },
          print: { ...def.print, ...(s?.print || {}) },
          saleOrderPrint: { ...def.saleOrderPrint, ...(s?.saleOrderPrint || s?.print || {}) },
          taxes: { ...def.taxes, ...(s?.taxes || {}) },
          party: { ...def.party, ...(s?.party || {}) },
          item: { ...def.item, ...(s?.item || {}) },
          accounting: { ...def.accounting, ...(s?.accounting || {}) },
        };
      }
    }
    if (!settingsByFirm[activeFirmId]) {
      settingsByFirm[activeFirmId] = createDefaultErpSettings();
    }

    return syncStationeryPurchasesToExpenses({
      activeFirmId,
      activeUserId,
      firms,
      firmRecordMap: parsed.firmRecordMap || {},
      parties: Array.isArray(parsed.parties) ? parsed.parties : fallback.parties,
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
      ignoredOrderPurchaseIds: Array.isArray(parsed.ignoredOrderPurchaseIds)
        ? parsed.ignoredOrderPurchaseIds
        : [],
      saleEntries: Array.isArray(parsed.saleEntries) ? parsed.saleEntries : [],
      taxInvoices: Array.isArray(parsed.taxInvoices) ? parsed.taxInvoices : [],
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      salesTargets: Array.isArray(parsed.salesTargets) ? parsed.salesTargets : [],
      rewardClaims: Array.isArray(parsed.rewardClaims) ? parsed.rewardClaims : [],
      orderRewardApprovals:
        parsed.orderRewardApprovals && typeof parsed.orderRewardApprovals === 'object'
          ? parsed.orderRewardApprovals
          : {},
      stationeryItems: Array.isArray(parsed.stationeryItems) ? parsed.stationeryItems : [],
      stationeryRequests: Array.isArray(parsed.stationeryRequests) ? parsed.stationeryRequests : [],
      stationeryDamageReports: Array.isArray(parsed.stationeryDamageReports)
        ? parsed.stationeryDamageReports
        : [],
      stationeryCategories: Array.isArray(parsed.stationeryCategories)
        ? parsed.stationeryCategories
        : ['Paper & Books', 'Writing & Pens', 'Filing & Folders', 'Desk Supplies', 'Packaging & Other'],
      stationeryPurchases: Array.isArray(parsed.stationeryPurchases) ? parsed.stationeryPurchases : [],
      leadCostTransactions: Array.isArray(parsed.leadCostTransactions) ? parsed.leadCostTransactions : [],
      stationerySettings: {
        storeTitle: parsed.stationerySettings?.storeTitle || 'Store Pro',
        defaultMinStock: parsed.stationerySettings?.defaultMinStock ?? 5,
        allowLowStockAlert: parsed.stationerySettings?.allowLowStockAlert ?? true,
      },
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      bankAccounts: Array.isArray(parsed.bankAccounts)
        ? parsed.bankAccounts
        : [],
      cashBankTxs: Array.isArray(parsed.cashBankTxs) ? parsed.cashBankTxs : [],
      users,
      loginConfig,
      loginHistory: Array.isArray(parsed.loginHistory) ? parsed.loginHistory : fallback.loginHistory,
      auditTrail: Array.isArray(parsed.auditTrail) ? parsed.auditTrail : fallback.auditTrail,
      settingsByFirm,
    });
  } catch {
    return createDefaultErpState();
  }
};

export const syncStationeryPurchasesToExpenses = (state: ErpState): ErpState => {
  const stationeryPurchases = state.stationeryPurchases || [];
  const leadCosts = state.leadCostTransactions || [];
  const nonAutoPurchases = (state.purchases || []).filter(
    (p) => !p.id.startsWith('exp_st_') && !p.id.startsWith('exp_lc_')
  );
  const syncedExpenses: ErpPurchaseExpense[] = stationeryPurchases
    .filter((sp) => sp.status !== 'draft' && (Number(sp.total_cost) || 0) > 0)
    .map((sp) => ({
      id: `exp_st_${sp.id}`,
      firmId: sp.firmId || state.activeFirmId,
      type: 'expense' as const,
      partyName: sp.supplier || 'Local Stationery Supplier',
      phone: '',
      category: 'STATIONARY',
      billNo: sp.bill_no || '-',
      date: (sp.received_at || sp.purchased_at).slice(0, 10),
      totalAmount: Number(sp.total_cost) || 0,
      paidAmount: Number(sp.total_cost) || 0,
      balanceDue: 0,
      paymentMode: 'Cash',
      paymentStatus: 'Paid' as const,
      notes: `Stationery Purchase: ${sp.item_name} (${sp.quantity} ${sp.unit} @ ₹${sp.unit_cost})`,
      createdAt: sp.purchased_at,
    }));

  const syncedLeadExpenses: ErpPurchaseExpense[] = leadCosts
    .filter((lc) => (Number(lc.amount) || 0) > 0)
    .map((lc) => ({
      id: `exp_lc_${lc.id}`,
      firmId: lc.firmId || state.activeFirmId,
      type: 'expense' as const,
      partyName: lc.platform || 'Meta Ads',
      phone: '',
      category: 'LEAD / AD SPEND',
      billNo: lc.reference || '-',
      date: lc.date || lc.createdAt.slice(0, 10),
      totalAmount: Number(lc.amount) || 0,
      paidAmount: Number(lc.amount) || 0,
      balanceDue: 0,
      paymentMode: lc.paymentMethod || 'UPI',
      paymentStatus: 'Paid' as const,
      notes: `${lc.transactionType}: ${lc.platform}${lc.campaign ? ` — ${lc.campaign}` : ''}`,
      createdAt: lc.createdAt,
    }));

  return {
    ...state,
    purchases: [...syncedExpenses, ...syncedLeadExpenses, ...nonAutoPurchases],
  };
};

export const saveErpState = (state: ErpState): void => {
  try {
    const synced = syncStationeryPurchasesToExpenses(state);
    localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify(synced));
    window.dispatchEvent(new CustomEvent(ERP_UPDATE_EVENT));
  } catch (err) {
    console.warn('[ERP Store] Save failed:', err);
  }
};

export const getActiveFirm = (state: ErpState): ErpFirm =>
  state.firms.find((f) => f.id === state.activeFirmId) || state.firms[0];

export const getActiveUser = (state: ErpState): ErpUser =>
  state.users.find((u) => u.id === state.activeUserId) || state.users[0];

export const getActiveFirmSettings = (state: ErpState): ErpSettings =>
  state.settingsByFirm[state.activeFirmId] || createDefaultErpSettings();

export const appendAuditLog = (
  state: ErpState,
  module: string,
  action: string,
  details: string
): ErpState => {
  const user = getActiveUser(state);
  const entry: ErpAuditEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    user: user.name,
    role: user.role,
    module,
    action,
    details,
    firmId: state.activeFirmId,
  };
  return {
    ...state,
    auditTrail: [entry, ...state.auditTrail].slice(0, 250),
  };
};

/**
 * Filter saved estimations or sale orders by the active firm (records created before multi-firm
 * default to the primary default firm so zero existing data is lost).
 */
export const filterRecordsByFirm = <T extends { id: string }>(
  records: T[],
  state: ErpState
): T[] => {
  const defaultFirm = state.firms.find((f) => f.isDefault) || state.firms[0];
  return records.filter((rec) => {
    const ownerFirmId = state.firmRecordMap[rec.id] || defaultFirm.id;
    return ownerFirmId === state.activeFirmId;
  });
};

export const loadBackupSnapshots = (): ErpBackupSnapshot[] => {
  try {
    const raw = localStorage.getItem(ERP_BACKUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const createBackupSnapshot = (
  state: ErpState,
  label: string,
  counts: { estimations: number; saleOrders: number; customProducts?: number }
): { nextState: ErpState; snapshot: ErpBackupSnapshot } => {
  const firm = getActiveFirm(state);
  const user = getActiveUser(state);
  const now = new Date().toISOString();
  const snapshot: ErpBackupSnapshot = {
    id: `bkp-${Date.now()}`,
    createdAt: now,
    label,
    firmName: firm.name,
    createdBy: user.name,
    counts: {
      estimations: counts.estimations,
      saleOrders: counts.saleOrders,
      purchases: state.purchases.length,
      parties: state.parties.length,
      firms: state.firms.length,
    },
    erpState: state,
  };

  const existing = loadBackupSnapshots();
  const nextList = [snapshot, ...existing].slice(0, 15);
  try {
    localStorage.setItem(ERP_BACKUPS_KEY, JSON.stringify(nextList));
  } catch {
    // ignore quota errors
  }

  const curSettings = getActiveFirmSettings(state);
  let nextState: ErpState = {
    ...state,
    settingsByFirm: {
      ...state.settingsByFirm,
      [state.activeFirmId]: {
        ...curSettings,
        general: {
          ...curSettings.general,
          lastBackupAt: now,
        },
      },
    },
  };
  nextState = appendAuditLog(nextState, 'Backup & History', 'Backup Created', `${label} (${firm.name})`);
  saveErpState(nextState);
  return { nextState, snapshot };
};

export const resetErpTransactionsKeepSettings = (state: ErpState): ErpState => {
  const nextSettingsByFirm: Record<string, ErpSettings> = {};
  for (const [firmId, settings] of Object.entries(state.settingsByFirm)) {
    nextSettingsByFirm[firmId] = {
      ...settings,
      accounting: {
        ...settings.accounting,
        cashOpeningBalance: 0,
      },
    };
  }

  const cleared: ErpState = {
    ...state,
    firmRecordMap: {},
    parties: [],
    purchases: [],
    ignoredOrderPurchaseIds: [],
    saleEntries: [],
    taxInvoices: [],
    enquiries: [],
    rewardClaims: [],
    orderRewardApprovals: {},
    notifications: [],
    cashBankTxs: [],
    stationeryItems: [],
    stationeryRequests: [],
    stationeryDamageReports: [],
    stationeryPurchases: [],
    bankAccounts: state.bankAccounts.map((b) => ({ ...b, openingBalance: 0 })),
    settingsByFirm: nextSettingsByFirm,
  };

  const withAudit = appendAuditLog(
    cleared,
    'System Reset',
    'Full Data Reset',
    'Cleared all Estimations, Sale Orders, Purchases, Parties, Stationery Store & Cash balances to ₹0.00 (kept Pricing, Company Logo & Settings).'
  );
  saveErpState(withAudit);
  return withAudit;
};

export const downloadJsonBackupFile = (
  state: ErpState,
  extra: {
    savedEstimations: SavedEstimationRecord[];
    savedSaleOrders: SavedSaleOrderRecord[];
    savedCustomProducts: SavedCustomProduct[];
  }
) => {
  const firm = getActiveFirm(state);
  const payload = {
    app: 'National Steel Doors & Windows ERP',
    exportedAt: new Date().toISOString(),
    firmName: firm.name,
    erpState: state,
    estimations: extra.savedEstimations,
    saleOrders: extra.savedSaleOrders,
    customProducts: extra.savedCustomProducts,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `NSDW_ERP_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
};

export const getAuthSessionUserId = (): string | null => {
  try {
    return sessionStorage.getItem(ERP_AUTH_SESSION_KEY);
  } catch {
    return null;
  }
};

export const setAuthSessionUserId = (userId: string | null): void => {
  try {
    if (userId) {
      sessionStorage.setItem(ERP_AUTH_SESSION_KEY, userId);
    } else {
      sessionStorage.removeItem(ERP_AUTH_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

export const authenticateErpUser = (
  state: ErpState,
  userId: string,
  enteredPin: string,
  mode: 'login' | 'switch' = 'login'
): { ok: boolean; error?: string; nextState: ErpState } => {
  const target = state.users.find((u) => u.id === userId);
  const now = new Date().toISOString();
  const device = typeof navigator !== 'undefined' ? navigator.platform || 'Desktop' : 'Desktop';

  if (!target) {
    return { ok: false, error: 'Account not found.', nextState: state };
  }
  if (!target.active) {
    return { ok: false, error: 'This user account is disabled. Contact Admin.', nextState: state };
  }

  const expectedPin = (target.pin || '').trim();
  const providedPin = (enteredPin || '').trim();

  if (expectedPin && providedPin !== expectedPin) {
    const failedEntry: ErpLoginHistoryEntry = {
      id: `login-${Date.now()}`,
      userId: target.id,
      userName: target.name,
      role: target.role,
      timestamp: now,
      device,
      status: 'Failed',
    };
    const nextFailed: ErpState = {
      ...state,
      loginHistory: [failedEntry, ...(state.loginHistory || [])].slice(0, 100),
    };
    saveErpState(nextFailed);
    return { ok: false, error: 'Incorrect Password / PIN. Please try again.', nextState: nextFailed };
  }

  const entry: ErpLoginHistoryEntry = {
    id: `login-${Date.now()}`,
    userId: target.id,
    userName: target.name,
    role: target.role,
    timestamp: now,
    device,
    status: mode === 'switch' ? 'Switched' : 'Success',
  };

  let next: ErpState = {
    ...state,
    activeUserId: target.id,
    users: state.users.map((u) => (u.id === target.id ? { ...u, lastLogin: now } : u)),
    loginHistory: [entry, ...(state.loginHistory || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Security',
    mode === 'switch' ? 'Switched User (Verified)' : 'User Login',
    `${target.name} (${target.role}) signed in`
  );
  saveErpState(next);
  setAuthSessionUserId(target.id);
  return { ok: true, nextState: next };
};

export const logoutErpSession = (state: ErpState): ErpState => {
  const user = getActiveUser(state);
  const now = new Date().toISOString();
  const device = typeof navigator !== 'undefined' ? navigator.platform || 'Desktop' : 'Desktop';
  const entry: ErpLoginHistoryEntry = {
    id: `login-${Date.now()}`,
    userId: user.id,
    userName: user.name,
    role: user.role,
    timestamp: now,
    device,
    status: 'Logged Out',
  };
  let next: ErpState = {
    ...state,
    loginHistory: [entry, ...(state.loginHistory || [])].slice(0, 100),
  };
  next = appendAuditLog(next, 'Security', 'User Signed Out', `${user.name} (${user.role}) locked session`);
  saveErpState(next);
  setAuthSessionUserId(null);
  return next;
};

// =========================================================================
// RBAC & INDIVIDUAL RECORD OWNERSHIP GUARDS (SINGLE COMPANY DB ISOLATION)
// =========================================================================

export const isAdminUser = (user: ErpUser | null | undefined): boolean =>
  user?.role === 'Admin';

export const isOwnerOrAdminUser = (user: ErpUser | null | undefined): boolean =>
  user?.role === 'Admin' || user?.role === 'Owner';

export const isSalesIsolatedUser = (user: ErpUser | null | undefined): boolean =>
  user?.role === 'Sales';

/**
 * Determines whether the authenticated user can READ a record.
 * - Admin / Manager / Accountant: unrestricted company-wide read access.
 * - Sales: strict isolation — can ONLY read records where record.owner_id === user.id.
 */
export const canUserAccessRecord = (
  user: ErpUser | null | undefined,
  ownerId?: string
): boolean => {
  if (!user) return false;
  if (user.role === 'Sales') {
    return Boolean(ownerId) && ownerId === user.id;
  }
  return true;
};

/**
 * Determines whether the authenticated user can EDIT or DELETE a record.
 * - Admin: full unrestricted write/delete access to all records.
 * - Sales: can ONLY edit/delete records belonging to their own authenticated user.id.
 */
export const canUserModifyRecord = (
  user: ErpUser | null | undefined,
  ownerId?: string
): boolean => {
  if (!user) return false;
  if (user.role === 'Admin') return true;
  if (user.role === 'Sales') {
    return Boolean(ownerId) && ownerId === user.id;
  }
  return user.permissions.canCreateOrders;
};

export const filterRecordsByOwner = <T extends { owner_id?: string }>(
  records: T[],
  user: ErpUser | null | undefined
): T[] => {
  if (!user) return [];
  if (user.role === 'Sales') {
    return records.filter((r) => Boolean(r.owner_id) && r.owner_id === user.id);
  }
  return records;
};

// =========================================================================
// REWARD CLAIM REQUESTS & IN-APP NOTIFICATIONS (ATOMIC + RBAC PROTECTED)
// =========================================================================

export const getUserNotifications = (state: ErpState, user: ErpUser): ErpNotification[] => {
  const all = (state.notifications || []).filter((n) => n.firmId === state.activeFirmId);
  if (user.role === 'Admin') {
    return all.filter((n) => n.recipientUserId === 'ADMIN_ALL' || n.recipientUserId === user.id);
  }
  return all.filter((n) => n.recipientUserId === user.id);
};

export const markNotificationsReadForUser = (state: ErpState): ErpState => {
  const user = getActiveUser(state);
  const next: ErpState = {
    ...state,
    notifications: (state.notifications || []).map((n) => {
      if (n.firmId !== state.activeFirmId) return n;
      const isRecipient =
        n.recipientUserId === user.id || (user.role === 'Admin' && n.recipientUserId === 'ADMIN_ALL');
      return isRecipient ? { ...n, read: true } : n;
    }),
  };
  saveErpState(next);
  return next;
};

export const submitRewardClaimRequest = (
  state: ErpState,
  input: {
    claimAmount: number;
    availableBalance: number;
    message?: string;
  }
): { ok: boolean; error?: string; nextState: ErpState; claim?: ErpRewardClaim } => {
  // Always derive staff_id strictly from authenticated session user (never trust caller input)
  const authUser = getActiveUser(state);
  if (!authUser || !authUser.active) {
    return { ok: false, error: 'Authenticated active user required.', nextState: state };
  }

  const claimAmount = Number(Number(input.claimAmount || 0).toFixed(2));
  const availableBalance = Number(Math.max(0, Number(input.availableBalance || 0)).toFixed(2));
  if (!Number.isFinite(claimAmount) || claimAmount <= 0) {
    return { ok: false, error: 'Claim amount must be greater than ₹0.00.', nextState: state };
  }

  const existingClaims = (state.rewardClaims || []).filter(
    (c) => c.firmId === state.activeFirmId && c.staff_id === authUser.id
  );
  const pendingTotal = existingClaims
    .filter((c) => c.status === 'PENDING')
    .reduce((s, c) => s + (Number(c.claim_amount) || 0), 0);
  const claimableNow = Number(Math.max(0, availableBalance - pendingTotal).toFixed(2));

  if (claimAmount > availableBalance) {
    return {
      ok: false,
      error: `Insufficient reward balance. Available: ₹${availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}.`,
      nextState: state,
    };
  }
  if (claimAmount > claimableNow) {
    return {
      ok: false,
      error: `You already have ₹${pendingTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })} in pending claim requests. Max claimable now: ₹${claimableNow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}.`,
      nextState: state,
    };
  }

  // Prevent rapid duplicate submissions (same user + same amount within 10 seconds)
  const nowMs = Date.now();
  const recentDup = existingClaims.find(
    (c) =>
      c.status === 'PENDING' &&
      Math.abs((Number(c.claim_amount) || 0) - claimAmount) < 0.01 &&
      nowMs - new Date(c.requested_at).getTime() < 10000
  );
  if (recentDup) {
    return {
      ok: false,
      error: 'Duplicate claim request blocked. Your request is already pending Admin review.',
      nextState: state,
    };
  }

  const nowIso = new Date().toISOString();
  const claim: ErpRewardClaim = {
    id: `claim-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    firmId: state.activeFirmId,
    staff_id: authUser.id,
    staff_name: authUser.name,
    claim_amount: claimAmount,
    available_balance: availableBalance,
    message: (input.message || '').trim(),
    status: 'PENDING',
    requested_at: nowIso,
  };

  const adminNotif: ErpNotification = {
    id: `notif-${nowMs}-adm`,
    firmId: state.activeFirmId,
    recipientUserId: 'ADMIN_ALL',
    title: 'New Reward Claim Request',
    message: `${authUser.name} requested ₹${claimAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (Available: ₹${availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}).`,
    kind: 'warning',
    read: false,
    createdAt: nowIso,
  };
  const staffNotif: ErpNotification = {
    id: `notif-${nowMs}-stf`,
    firmId: state.activeFirmId,
    recipientUserId: authUser.id,
    title: 'Reward Claim Submitted',
    message: `Your claim request for ₹${claimAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} has been sent to Admin for approval.`,
    kind: 'info',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...state,
    rewardClaims: [claim, ...(state.rewardClaims || [])],
    notifications: [adminNotif, staffNotif, ...(state.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Reward Claims',
    'Claim Requested',
    `${authUser.name} requested ₹${claimAmount.toFixed(2)} (Status: PENDING)`
  );
  saveErpState(next);
  return { ok: true, nextState: next, claim };
};

export const approveRewardClaimRequest = (
  state: ErpState,
  input: {
    claimId: string;
    liveAvailableBalance: number;
    adminNote?: string;
    paymentStatus?: 'Paid' | 'Pending';
    paymentMode?: string;
  }
): { ok: boolean; error?: string; nextState: ErpState } => {
  // Always verify Admin role strictly from authenticated store
  const authUser = getActiveUser(state);
  if (!authUser || authUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: Only Admin can approve reward claims.', nextState: state };
  }

  // Re-read latest persisted state to atomically prevent double approval / double deduction
  const freshState = loadErpState();
  const target = (freshState.rewardClaims || []).find(
    (c) => c.id === input.claimId && c.firmId === freshState.activeFirmId
  );
  if (!target) {
    return { ok: false, error: 'Reward claim request not found.', nextState: freshState };
  }
  if (target.status !== 'PENDING') {
    return {
      ok: false,
      error: `Request already ${target.status.toLowerCase()}. Double approval prevented.`,
      nextState: freshState,
    };
  }

  const liveAvail = Number(Math.max(0, Number(input.liveAvailableBalance || 0)).toFixed(2));
  if (target.claim_amount > liveAvail + 0.01) {
    return {
      ok: false,
      error: `Insufficient reward balance for ${target.staff_name}. Available: ₹${liveAvail.toLocaleString('en-IN', { minimumFractionDigits: 2 })}, Requested: ₹${target.claim_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}.`,
      nextState: freshState,
    };
  }

  const nowIso = new Date().toISOString();
  const note = (input.adminNote || '').trim();
  const payStatus: 'Paid' | 'Pending' = input.paymentStatus === 'Pending' ? 'Pending' : 'Paid';
  const payMode = input.paymentMode || 'Cash';
  const expenseId = `exp-claim-${target.id}`;

  // Automatically create Company Expense entry (idempotent: never count the same claim twice)
  const existingExpense = (freshState.purchases || []).find(
    (p) => p.rewardClaimId === target.id || p.id === expenseId
  );
  const nextPurchases: ErpPurchaseExpense[] = existingExpense
    ? freshState.purchases
    : [
      {
        id: expenseId,
        firmId: freshState.activeFirmId,
        type: 'expense',
        partyName: target.staff_name,
        phone: '',
        category: 'SALES STAFF REWARD',
        billNo: target.id,
        rewardClaimId: target.id,
        date: nowIso.slice(0, 10),
        totalAmount: target.claim_amount,
        paidAmount: payStatus === 'Paid' ? target.claim_amount : 0,
        balanceDue: payStatus === 'Paid' ? 0 : target.claim_amount,
        paymentStatus: payStatus,
        paymentMode: payMode,
        notes: `Sales Staff Reward Claim (${target.id})${target.message ? ` • ${target.message}` : ''}${note ? ` • Note: ${note}` : ''}`,
        createdAt: nowIso,
      },
      ...(freshState.purchases || []),
    ];

  const updatedClaims = (freshState.rewardClaims || []).map((c) =>
    c.id === target.id
      ? {
        ...c,
        status: 'APPROVED' as const,
        reviewed_at: nowIso,
        reviewed_by: authUser.id,
        reviewed_by_name: authUser.name,
        admin_note: note || `Approved (${payStatus} via ${payMode})`,
        expense_id: expenseId,
        payment_status: payStatus,
      }
      : c
  );

  const staffNotif: ErpNotification = {
    id: `notif-${Date.now()}-app`,
    firmId: freshState.activeFirmId,
    recipientUserId: target.staff_id,
    title: 'Reward Claim Approved',
    message: `Your claim of ₹${target.claim_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} was approved by ${authUser.name} (${payStatus}).${note ? ` Note: ${note}` : ''}`,
    kind: 'success',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    purchases: nextPurchases,
    rewardClaims: updatedClaims,
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Reward Claims & Expenses',
    'Claim Approved & Expensed',
    `Approved ₹${target.claim_amount.toFixed(2)} for ${target.staff_name} → Auto-posted to Company Expenses [SALES STAFF REWARD] (${payStatus}, Ref: ${target.id})`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const rejectRewardClaimRequest = (
  state: ErpState,
  input: {
    claimId: string;
    reason: string;
  }
): { ok: boolean; error?: string; nextState: ErpState } => {
  const authUser = getActiveUser(state);
  if (!authUser || authUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: Only Admin can reject reward claims.', nextState: state };
  }

  const cleanReason = (input.reason || '').trim();
  if (!cleanReason) {
    return { ok: false, error: 'Rejection reason is required.', nextState: state };
  }

  const freshState = loadErpState();
  const target = (freshState.rewardClaims || []).find(
    (c) => c.id === input.claimId && c.firmId === freshState.activeFirmId
  );
  if (!target) {
    return { ok: false, error: 'Reward claim request not found.', nextState: freshState };
  }
  if (target.status !== 'PENDING') {
    return {
      ok: false,
      error: `Request already ${target.status.toLowerCase()}.`,
      nextState: freshState,
    };
  }

  const nowIso = new Date().toISOString();
  const updatedClaims = (freshState.rewardClaims || []).map((c) =>
    c.id === target.id
      ? {
        ...c,
        status: 'REJECTED' as const,
        reviewed_at: nowIso,
        reviewed_by: authUser.id,
        reviewed_by_name: authUser.name,
        admin_note: cleanReason,
      }
      : c
  );

  const staffNotif: ErpNotification = {
    id: `notif-${Date.now()}-rej`,
    firmId: freshState.activeFirmId,
    recipientUserId: target.staff_id,
    title: 'Reward Claim Rejected',
    message: `Your claim of ₹${target.claim_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} was rejected by ${authUser.name}. Reason: ${cleanReason}`,
    kind: 'error',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    rewardClaims: updatedClaims,
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Reward Claims',
    'Claim Rejected',
    `Rejected ₹${target.claim_amount.toFixed(2)} for ${target.staff_name} — Reason: ${cleanReason}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

/**
 * Compute the total Base Price (= Factory Purchase Price) of a converted Sale Order.
 * Uses each line item's stored `basePrice` (before sales margin %), with fallback to
 * `marginAmount` / `marginPct` or item selling price if no margin was applied.
 */
export const computeOrderBasePrice = (order: {
  items?: Array<{
    qty?: number;
    price?: number;
    basePrice?: number;
    marginPct?: number;
    marginAmount?: number;
  }>;
  grandTotal?: number;
}): number => {
  const items = order.items || [];
  if (items.length === 0) return Number(order.grandTotal) || 0;
  let totalBase = 0;
  for (const it of items) {
    const qty = Number(it.qty) || 0;
    const sellPrice = Number(it.price) || 0;
    let unitBase = sellPrice;
    if (it.basePrice !== undefined && Number(it.basePrice) > 0) {
      unitBase = Number(it.basePrice);
    } else if (it.marginAmount !== undefined && Number(it.marginAmount) > 0) {
      unitBase = Math.max(0, sellPrice - Number(it.marginAmount));
    } else if (it.marginPct !== undefined && Number(it.marginPct) > 0) {
      const pct = Math.min(99.99, Number(it.marginPct));
      unitBase = sellPrice * ((100 - pct) / 100);
    }
    totalBase += unitBase * qty;
  }
  return Number(totalBase.toFixed(2));
};

/**
 * Automatically connects every converted/saved Sale Order's Base Price as a Purchase Bill
 * (`type: 'purchase'`) in `erpState.purchases`. Idempotent & RBAC-safe (only upserts;
 * preserves manual bills and Paid status).
 */
export const syncSaleOrdersToPurchaseBills = (
  state: ErpState,
  orders: Array<{
    id: string;
    orderNo: string;
    sourceEstNo?: string;
    client: string;
    phone?: string;
    orderDate?: string;
    grandTotal: number;
    createdAt: string;
    items?: Array<{
      qty?: number;
      price?: number;
      basePrice?: number;
      marginPct?: number;
      marginAmount?: number;
    }>;
  }>
): { changed: boolean; nextState: ErpState } => {
  const existingPurchases = [...(state.purchases || [])];
  let changed = false;

  for (const ord of orders) {
    if (!ord?.id) continue;
    const baseTotal = computeOrderBasePrice(ord);
    if (baseTotal <= 0) continue;

    const orderFirmId = state.firmRecordMap[ord.id] || state.activeFirmId;
    const billId = `pb-so-${ord.id}`;
    const billNo = `PB-${ord.orderNo || ord.id.slice(-4)}`;
    const orderDate = ord.orderDate || (ord.createdAt || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    const partyName = `Order Base Cost — ${ord.client || 'Walk-in Client'}`;
    const saleTotal = Number(ord.grandTotal) || 0;
    const notes = `Auto-linked Base Price from Sale Order ${ord.orderNo}${ord.sourceEstNo ? ` (Est: ${ord.sourceEstNo})` : ''
      } • Sale Total: ₹${saleTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    const idx = existingPurchases.findIndex(
      (p) => p.id === billId || (p.type === 'purchase' && p.sourceOrderId && p.sourceOrderId === ord.id)
    );

    if (idx === -1) {
      const newBill: ErpPurchaseExpense = {
        id: billId,
        firmId: orderFirmId,
        type: 'purchase',
        partyName,
        phone: ord.phone || '',
        category: 'Order Base Price (Auto)',
        billNo,
        date: orderDate,
        totalAmount: baseTotal,
        paidAmount: baseTotal,
        balanceDue: 0,
        paymentMode: 'Cash',
        paymentStatus: 'Paid',
        sourceOrderId: ord.id,
        sourceOrderNo: ord.orderNo,
        saleOrderTotal: saleTotal,
        notes,
        createdAt: ord.createdAt || new Date().toISOString(),
      };
      existingPurchases.unshift(newBill);
      changed = true;
    } else {
      const cur = existingPurchases[idx];
      if (
        cur.totalAmount !== baseTotal ||
        cur.paidAmount !== baseTotal ||
        cur.balanceDue !== 0 ||
        cur.paymentStatus !== 'Paid' ||
        cur.partyName !== partyName ||
        cur.billNo !== billNo ||
        cur.date !== orderDate ||
        cur.saleOrderTotal !== saleTotal
      ) {
        existingPurchases[idx] = {
          ...cur,
          firmId: orderFirmId,
          partyName,
          phone: ord.phone || cur.phone || '',
          billNo,
          date: orderDate,
          totalAmount: baseTotal,
          paidAmount: baseTotal,
          balanceDue: 0,
          paymentStatus: 'Paid',
          sourceOrderNo: ord.orderNo,
          saleOrderTotal: saleTotal,
          notes,
        };
        changed = true;
      }
    }
  }

  if (!changed) return { changed: false, nextState: state };

  const nextState: ErpState = {
    ...state,
    purchases: existingPurchases,
  };
  saveErpState(nextState);
  return { changed: true, nextState };
};

export const createAutoPurchaseReturnFromSaleReturn = (
  state: ErpState,
  saleReturn: ErpSaleSubEntry,
  linkedOrder?: {
    id: string;
    orderNo?: string;
    client?: string;
    phone?: string;
    grandTotal: number;
    items?: Array<{
      qty?: number;
      price?: number;
      basePrice?: number;
      marginPct?: number;
      marginAmount?: number;
    }>;
  }
): ErpPurchaseExpense | null => {
  if (!linkedOrder) return null;
  const prId = `pr-${saleReturn.id}`;
  if ((state.purchases || []).some((p) => p.id === prId || p.sourceReturnId === saleReturn.id)) {
    return null;
  }
  const orderBaseTotal = computeOrderBasePrice(linkedOrder);
  const orderGrandTotal = Number(linkedOrder.grandTotal) || 0;
  const returnSaleAmt = Number(saleReturn.amount) || 0;
  if (orderBaseTotal <= 0 || orderGrandTotal <= 0 || returnSaleAmt <= 0) return null;
  const returnBaseCost = Number(
    Math.min(orderBaseTotal, returnSaleAmt * (orderBaseTotal / orderGrandTotal)).toFixed(2)
  );
  if (returnBaseCost <= 0) return null;
  return {
    id: prId,
    firmId: saleReturn.firmId || state.activeFirmId,
    type: 'purchase_return',
    partyName: `Order Base Return — ${linkedOrder.client || saleReturn.partyName || 'Walk-in Client'}`,
    phone: linkedOrder.phone || saleReturn.phone || '',
    category: 'Purchase Return (Auto from Sale Return)',
    billNo: linkedOrder.orderNo
      ? `PR-${linkedOrder.orderNo}`
      : `PR-${saleReturn.refNo || 'RET'}`,
    date: saleReturn.date || new Date().toISOString().slice(0, 10),
    totalAmount: returnBaseCost,
    paidAmount: returnBaseCost,
    balanceDue: 0,
    paymentMode: saleReturn.paymentMode || 'Cash',
    paymentStatus: 'Paid',
    sourceOrderId: linkedOrder.id,
    sourceOrderNo: linkedOrder.orderNo || saleReturn.sourceOrderNo,
    sourceReturnId: saleReturn.id,
    notes: `Auto Purchase Return from Sale Return ${saleReturn.refNo} (${linkedOrder.orderNo || ''}) • Sale Return: ₹${returnSaleAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
    createdAt: new Date().toISOString(),
  };
};

/**
 * Admin-only: Approve a Sale Order's earned reward so it credits into the Sales Staff's
 * Rewards Wallet (anti-manipulation gate).
 */
export const approveOrderReward = (
  state: ErpState,
  input: {
    orderId: string;
    orderNo: string;
    staffId: string;
    staffName: string;
    rewardAmount: number;
  }
): { ok: boolean; error?: string; nextState: ErpState } => {
  const authUser = getActiveUser(state);
  if (!authUser || authUser.role !== 'Admin') {
    return { ok: false, error: 'Only Admin can approve order rewards.', nextState: state };
  }
  const freshState = loadErpState();
  const existing = freshState.orderRewardApprovals?.[input.orderId];
  if (existing) {
    return {
      ok: false,
      error: `Order ${input.orderNo} reward is already ${existing.status.toLowerCase()} by ${existing.reviewedByName}.`,
      nextState: freshState,
    };
  }
  const nowIso = new Date().toISOString();
  const approval: ErpOrderRewardApproval = {
    orderId: input.orderId,
    orderNo: input.orderNo,
    staffId: input.staffId,
    staffName: input.staffName,
    rewardAmount: Number((Number(input.rewardAmount) || 0).toFixed(2)),
    status: 'APPROVED',
    reviewedBy: authUser.id,
    reviewedByName: authUser.name,
    reviewedAt: nowIso,
  };
  const staffNotif: ErpNotification = {
    id: `notif-${Date.now()}-ord-rew-ok`,
    firmId: freshState.activeFirmId,
    recipientUserId: input.staffId,
    title: `Order Reward Approved (${input.orderNo})`,
    message: `Admin ${authUser.name} verified & approved ₹${approval.rewardAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} reward for Sale Order ${input.orderNo}. It is now available in your Rewards Wallet.`,
    kind: 'success',
    read: false,
    createdAt: nowIso,
  };
  let next: ErpState = {
    ...freshState,
    orderRewardApprovals: {
      ...(freshState.orderRewardApprovals || {}),
      [input.orderId]: approval,
    },
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Reward Approvals',
    'Order Reward Approved',
    `${input.orderNo} (${input.staffName}) — ₹${approval.rewardAmount.toFixed(2)}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

/**
 * Admin-only: Reject a Sale Order's reward (e.g. suspected manipulation or cancelled/invalid margin).
 */
export const rejectOrderReward = (
  state: ErpState,
  input: {
    orderId: string;
    orderNo: string;
    staffId: string;
    staffName: string;
    rewardAmount: number;
    reason: string;
  }
): { ok: boolean; error?: string; nextState: ErpState } => {
  const authUser = getActiveUser(state);
  if (!authUser || authUser.role !== 'Admin') {
    return { ok: false, error: 'Only Admin can reject order rewards.', nextState: state };
  }
  const cleanReason = (input.reason || '').trim() || 'Rejected by Admin';
  const freshState = loadErpState();
  const existing = freshState.orderRewardApprovals?.[input.orderId];
  if (existing) {
    return {
      ok: false,
      error: `Order ${input.orderNo} reward is already ${existing.status.toLowerCase()} by ${existing.reviewedByName}.`,
      nextState: freshState,
    };
  }
  const nowIso = new Date().toISOString();
  const rejection: ErpOrderRewardApproval = {
    orderId: input.orderId,
    orderNo: input.orderNo,
    staffId: input.staffId,
    staffName: input.staffName,
    rewardAmount: Number((Number(input.rewardAmount) || 0).toFixed(2)),
    status: 'REJECTED',
    reviewedBy: authUser.id,
    reviewedByName: authUser.name,
    reviewedAt: nowIso,
    note: cleanReason,
  };
  const staffNotif: ErpNotification = {
    id: `notif-${Date.now()}-ord-rew-rej`,
    firmId: freshState.activeFirmId,
    recipientUserId: input.staffId,
    title: `Order Reward Rejected (${input.orderNo})`,
    message: `Admin ${authUser.name} rejected the ₹${rejection.rewardAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} reward for Sale Order ${input.orderNo}. Reason: ${cleanReason}`,
    kind: 'error',
    read: false,
    createdAt: nowIso,
  };
  let next: ErpState = {
    ...freshState,
    orderRewardApprovals: {
      ...(freshState.orderRewardApprovals || {}),
      [input.orderId]: rejection,
    },
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  saveErpState(next);
  return { ok: true, nextState: next };
};

/**
 * Admin-only: Edit an already reviewed (APPROVED or REJECTED) order reward decision
 * (e.g. switch Approved <-> Rejected or update rejection reason). Requires explicit Edit action.
 */
export const updateOrderRewardApproval = (
  state: ErpState,
  input: {
    orderId: string;
    orderNo: string;
    staffId: string;
    staffName: string;
    rewardAmount: number;
    status: 'APPROVED' | 'REJECTED';
    reason?: string;
  }
): { ok: boolean; error?: string; nextState: ErpState } => {
  const authUser = getActiveUser(state);
  if (!authUser || authUser.role !== 'Admin') {
    return { ok: false, error: 'Only Admin can edit order reward approvals.', nextState: state };
  }
  const freshState = loadErpState();
  const nowIso = new Date().toISOString();
  const cleanReason = input.status === 'REJECTED' ? (input.reason || '').trim() || 'Updated by Admin' : undefined;
  const updated: ErpOrderRewardApproval = {
    orderId: input.orderId,
    orderNo: input.orderNo,
    staffId: input.staffId,
    staffName: input.staffName,
    rewardAmount: Number((Number(input.rewardAmount) || 0).toFixed(2)),
    status: input.status,
    reviewedBy: authUser.id,
    reviewedByName: authUser.name,
    reviewedAt: nowIso,
    note: cleanReason,
  };
  const staffNotif: ErpNotification = {
    id: `notif-${Date.now()}-ord-rew-edit`,
    firmId: freshState.activeFirmId,
    recipientUserId: input.staffId,
    title: `Order Reward Updated (${input.orderNo})`,
    message:
      input.status === 'APPROVED'
        ? `Admin ${authUser.name} updated Sale Order ${input.orderNo} reward to APPROVED (₹${updated.rewardAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}).`
        : `Admin ${authUser.name} updated Sale Order ${input.orderNo} reward to REJECTED. Reason: ${cleanReason}`,
    kind: input.status === 'APPROVED' ? 'success' : 'error',
    read: false,
    createdAt: nowIso,
  };
  let next: ErpState = {
    ...freshState,
    orderRewardApprovals: {
      ...(freshState.orderRewardApprovals || {}),
      [input.orderId]: updated,
    },
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Reward Approvals',
    'Order Reward Edited',
    `${input.orderNo} (${input.staffName}) -> ${input.status}${cleanReason ? ` (${cleanReason})` : ''}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const addStationeryItem = (input: {
  name: string;
  item_code?: string;
  category?: string;
  unit: StationeryUnit;
  purchase_price?: number;
  stock: number;
  minimum_stock: number;
}): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const cleanName = input.name.trim();
  if (!cleanName) return { ok: false, error: 'Item name is required.' };
  const stock = Math.max(0, Math.floor(Number(input.stock) || 0));
  const minimum_stock = Math.max(0, Math.floor(Number(input.minimum_stock) || 0));
  const purchasePrice = Math.max(0, Number(input.purchase_price) || 0);
  const nowIso = new Date().toISOString();
  const item: ErpStationeryItem = {
    id: `st_item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    firmId: freshState.activeFirmId,
    name: cleanName,
    item_code: input.item_code?.trim() || undefined,
    category: input.category?.trim() || 'Desk Supplies',
    unit: input.unit,
    purchase_price: purchasePrice,
    stock,
    minimum_stock,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const autoOpeningPurchase: ErpStationeryPurchase | null =
    stock > 0
      ? {
        id: `st_pur_open_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        firmId: freshState.activeFirmId,
        item_id: item.id,
        item_name: item.name,
        unit: item.unit,
        quantity: stock,
        unit_cost: purchasePrice,
        total_cost: stock * purchasePrice,
        supplier: 'Opening Stock',
        bill_no: `OPEN-${String(Date.now()).slice(-6)}`,
        status: 'received',
        stock_applied: true,
        purchased_at: nowIso,
        received_at: nowIso,
        recorded_by: getActiveUser(freshState).name,
      }
      : null;
  let next: ErpState = {
    ...freshState,
    stationeryItems: [...(freshState.stationeryItems || []), item],
    stationeryPurchases: autoOpeningPurchase
      ? [autoOpeningPurchase, ...(freshState.stationeryPurchases || [])]
      : freshState.stationeryPurchases || [],
  };
  next = appendAuditLog(next, 'Stationery Store', 'Add Item', `${cleanName} [${item.category}] (${stock} ${input.unit})`);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const updateStationeryItemStock = (
  itemId: string,
  newStock: number
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const authUser = getActiveUser(freshState);
  const stock = Math.max(0, Math.floor(Number(newStock) || 0));
  const nowIso = new Date().toISOString();
  const target = (freshState.stationeryItems || []).find((i) => i.id === itemId);
  if (!target) return { ok: false, error: 'Stationery item not found.' };

  const addedQty = stock - target.stock;
  const unitCost = Math.max(0, Number(target.purchase_price) || 0);
  const autoPurchase: ErpStationeryPurchase | null =
    addedQty > 0
      ? {
        id: `st_pur_stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        firmId: freshState.activeFirmId,
        item_id: target.id,
        item_name: target.name,
        unit: target.unit,
        quantity: addedQty,
        unit_cost: unitCost,
        total_cost: addedQty * unitCost,
        supplier: 'Stock Update',
        bill_no: `STK-${String(Date.now()).slice(-6)}`,
        status: 'received',
        stock_applied: true,
        purchased_at: nowIso,
        received_at: nowIso,
        recorded_by: authUser.name,
      }
      : null;

  let next: ErpState = {
    ...freshState,
    stationeryItems: (freshState.stationeryItems || []).map((i) =>
      i.id === itemId ? { ...i, stock, updatedAt: nowIso } : i
    ),
    stationeryPurchases: autoPurchase
      ? [autoPurchase, ...(freshState.stationeryPurchases || [])]
      : freshState.stationeryPurchases || [],
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Update Stock',
    `${target.name}: ${target.stock} -> ${stock} ${target.unit}${autoPurchase ? ` (Auto-recorded ${autoPurchase.bill_no})` : ''}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const submitStationeryRequest = (input: {
  lines: Array<{ item_id: string; quantity: number }>;
  note?: string;
}): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const activeUser = getActiveUser(freshState);
  const storeItems = freshState.stationeryItems || [];

  if (!input.lines.length) {
    return { ok: false, error: 'Please select at least one item.' };
  }

  const resolvedLines: ErpStationeryRequestLine[] = [];
  for (const line of input.lines) {
    const qty = Number(line.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: 'Enter valid whole-number quantities.' };
    }
    const found = storeItems.find((i) => i.id === line.item_id);
    if (!found) {
      return { ok: false, error: 'Selected stationery item was not found.' };
    }
    const usable = Math.max(0, found.stock - (found.damage_pending || 0));
    if (qty > usable) {
      return {
        ok: false,
        error: `Not enough usable stock: ${found.name} (Usable: ${usable}${found.damage_pending ? `, ${found.damage_pending} Damage Pending` : ''})`,
      };
    }
    resolvedLines.push({
      item_id: found.id,
      item_name: found.name,
      unit: found.unit,
      quantity: qty,
    });
  }

  const existingReqs = freshState.stationeryRequests || [];
  const nextNo = existingReqs.reduce((max, r) => Math.max(max, r.request_no || 0), 0) + 1;
  const nowIso = new Date().toISOString();

  const request: ErpStationeryRequest = {
    id: `st_req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    request_no: nextNo,
    firmId: freshState.activeFirmId,
    staff_id: activeUser.id,
    staff_name: activeUser.name,
    status: 'pending',
    items: resolvedLines,
    created_at: nowIso,
    note: input.note?.trim() || undefined,
  };

  const adminNotif: ErpNotification = {
    id: `notif_st_req_${Date.now()}`,
    firmId: freshState.activeFirmId,
    recipientUserId: 'ADMIN_ALL',
    title: `New Stationery Request #${nextNo}`,
    message: `${activeUser.name} requested ${resolvedLines.map((l) => `${l.item_name} (${l.quantity} ${l.unit})`).join(', ')}.`,
    kind: 'info',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    stationeryRequests: [request, ...existingReqs],
    notifications: [adminNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Submit Request', `Request #${nextNo} by ${activeUser.name}`);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const issueStationeryRequest = (
  requestId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const authUser = getActiveUser(freshState);
  if (authUser.role !== 'Admin') {
    return { ok: false, error: 'Only Admin can approve and issue stationery requests.' };
  }

  const reqs = freshState.stationeryRequests || [];
  const target = reqs.find((r) => r.id === requestId);
  if (!target) return { ok: false, error: 'Request not found.' };
  if (target.status !== 'pending') {
    return { ok: false, error: `Request #${target.request_no} is already ${target.status}.` };
  }

  const storeItems = [...(freshState.stationeryItems || [])];
  for (const line of target.items) {
    const idx = storeItems.findIndex((i) => i.id === line.item_id);
    if (idx === -1) {
      return { ok: false, error: `Item "${line.item_name}" no longer exists.` };
    }
    const usable = Math.max(0, storeItems[idx].stock - (storeItems[idx].damage_pending || 0));
    if (usable < line.quantity) {
      return {
        ok: false,
        error: `Insufficient usable stock for ${storeItems[idx].name} (Usable: ${usable}, Requested: ${line.quantity}).`,
      };
    }
  }

  const nowIso = new Date().toISOString();
  for (const line of target.items) {
    const idx = storeItems.findIndex((i) => i.id === line.item_id);
    storeItems[idx] = {
      ...storeItems[idx],
      stock: storeItems[idx].stock - line.quantity,
      updatedAt: nowIso,
    };
  }

  const updatedReqs = reqs.map((r) =>
    r.id === requestId
      ? { ...r, status: 'issued' as const, reviewed_at: nowIso, reviewed_by_name: authUser.name }
      : r
  );

  const staffNotif: ErpNotification = {
    id: `notif_st_issue_${Date.now()}`,
    firmId: freshState.activeFirmId,
    recipientUserId: target.staff_id,
    title: `Stationery Request #${target.request_no} Issued`,
    message: `Admin ${authUser.name} approved and issued your stationery request.`,
    kind: 'success',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    stationeryItems: storeItems,
    stationeryRequests: updatedReqs,
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Issue Request', `Request #${target.request_no} issued to ${target.staff_name}`);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const rejectStationeryRequest = (
  requestId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const authUser = getActiveUser(freshState);
  if (authUser.role !== 'Admin') {
    return { ok: false, error: 'Only Admin can reject stationery requests.' };
  }

  const reqs = freshState.stationeryRequests || [];
  const target = reqs.find((r) => r.id === requestId);
  if (!target) return { ok: false, error: 'Request not found.' };
  if (target.status !== 'pending') {
    return { ok: false, error: `Request #${target.request_no} is already ${target.status}.` };
  }

  const nowIso = new Date().toISOString();
  const updatedReqs = reqs.map((r) =>
    r.id === requestId
      ? { ...r, status: 'rejected' as const, reviewed_at: nowIso, reviewed_by_name: authUser.name }
      : r
  );

  const staffNotif: ErpNotification = {
    id: `notif_st_rej_${Date.now()}`,
    firmId: freshState.activeFirmId,
    recipientUserId: target.staff_id,
    title: `Stationery Request #${target.request_no} Rejected`,
    message: `Admin ${authUser.name} rejected your stationery request.`,
    kind: 'error',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    stationeryRequests: updatedReqs,
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Reject Request', `Request #${target.request_no} (${target.staff_name}) rejected`);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const addStationeryCategory = (
  categoryName: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const clean = categoryName.trim();
  if (!clean) return { ok: false, error: 'Category name is required.' };
  const existing = freshState.stationeryCategories || [];
  if (existing.some((c) => c.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, error: 'Category already exists.' };
  }
  let next: ErpState = {
    ...freshState,
    stationeryCategories: [...existing, clean],
  };
  next = appendAuditLog(next, 'Stationery Store', 'Add Category', clean);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const recordStationeryPurchase = (input: {
  item_id: string;
  quantity: number;
  unit_cost: number;
  supplier: string;
  bill_no?: string;
  status?: StationeryPurchaseStatus;
}): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can record purchases.' };
  }
  const authUser = getActiveUser(freshState);
  const cleanBillNo = (input.bill_no || '').trim();
  const qty = Math.floor(Number(input.quantity) || 0);
  const unitCost = Math.max(0, Number(input.unit_cost) || 0);
  if (qty <= 0) return { ok: false, error: 'Purchase quantity must be greater than 0.' };
  const target = (freshState.stationeryItems || []).find((i) => i.id === input.item_id);
  if (!target) {
    return { ok: false, error: 'Selected item not found in Master Catalogue (Items & Categories).' };
  }

  const status: StationeryPurchaseStatus = input.status || 'received';
  const isReceived = status === 'received';
  const nowIso = new Date().toISOString();
  const purchase: ErpStationeryPurchase = {
    id: `st_pur_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    firmId: freshState.activeFirmId,
    item_id: target.id,
    item_name: target.name,
    unit: target.unit,
    quantity: qty,
    unit_cost: unitCost,
    total_cost: qty * unitCost,
    supplier: input.supplier.trim() || 'Local Stationery Supplier',
    bill_no: cleanBillNo,
    status,
    stock_applied: isReceived,
    purchased_at: nowIso,
    received_at: isReceived ? nowIso : undefined,
    recorded_by: authUser.name,
  };

  let next: ErpState = {
    ...freshState,
    stationeryItems: isReceived
      ? (freshState.stationeryItems || []).map((i) =>
        i.id === target.id ? { ...i, stock: i.stock + qty, updatedAt: nowIso } : i
      )
      : freshState.stationeryItems || [],
    stationeryPurchases: [purchase, ...(freshState.stationeryPurchases || [])],
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    isReceived ? 'Purchase Received' : 'Draft Purchase Saved',
    `Inv #${cleanBillNo} · ${target.name} (${qty} ${target.unit}) from ${purchase.supplier}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const receiveStationeryPurchase = (
  purchaseId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can mark purchases as received.' };
  }
  const existing = (freshState.stationeryPurchases || []).find((p) => p.id === purchaseId);
  if (!existing) return { ok: false, error: 'Purchase record not found.' };

  // Rule 7: The same purchase cannot increase stock twice.
  if (existing.status === 'received' || existing.stock_applied === true) {
    return { ok: false, error: 'Stock already applied for this purchase. Cannot increase stock twice.' };
  }

  const targetItem = (freshState.stationeryItems || []).find((i) => i.id === existing.item_id);
  if (!targetItem) {
    return { ok: false, error: 'Linked Master Catalogue item no longer exists.' };
  }

  const nowIso = new Date().toISOString();
  let next: ErpState = {
    ...freshState,
    stationeryItems: (freshState.stationeryItems || []).map((item) =>
      item.id === existing.item_id
        ? { ...item, stock: item.stock + existing.quantity, updatedAt: nowIso }
        : item
    ),
    stationeryPurchases: (freshState.stationeryPurchases || []).map((p) =>
      p.id === purchaseId
        ? { ...p, status: 'received', stock_applied: true, received_at: nowIso }
        : p
    ),
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Purchase Received',
    `Inv #${existing.bill_no || '-'} · +${existing.quantity} ${existing.unit} ${existing.item_name}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const updateStationerySettings = (
  patch: Partial<ErpStationerySettings>
): { ok: boolean; nextState: ErpState } => {
  const freshState = loadErpState();
  const current: ErpStationerySettings = {
    storeTitle: freshState.stationerySettings?.storeTitle || 'Store Pro',
    defaultMinStock: freshState.stationerySettings?.defaultMinStock ?? 5,
    allowLowStockAlert: freshState.stationerySettings?.allowLowStockAlert ?? true,
  };
  let next: ErpState = {
    ...freshState,
    stationerySettings: { ...current, ...patch },
  };
  next = appendAuditLog(next, 'Stationery Store', 'Update Settings', JSON.stringify(patch));
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const confirmStationeryReceived = (
  requestId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const activeUser = getActiveUser(freshState);
  const reqs = freshState.stationeryRequests || [];
  const target = reqs.find((r) => r.id === requestId);
  if (!target) return { ok: false, error: 'Request not found.' };
  if (target.status !== 'issued') {
    return { ok: false, error: 'Only issued requests can be confirmed as received.' };
  }
  if (target.received_at) {
    return { ok: false, error: 'Already confirmed as received.' };
  }

  const nowIso = new Date().toISOString();
  const updatedReqs = reqs.map((r) =>
    r.id === requestId ? { ...r, received_at: nowIso } : r
  );

  const adminNotif: ErpNotification = {
    id: `notif_st_recv_${Date.now()}`,
    firmId: freshState.activeFirmId,
    recipientUserId: 'ADMIN_ALL',
    title: `Stationery Request #${target.request_no} Collected`,
    message: `${activeUser.name} confirmed receiving Request #${target.request_no}.`,
    kind: 'success',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    stationeryRequests: updatedReqs,
    notifications: [adminNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Confirm Received',
    `Request #${target.request_no} collected by ${activeUser.name}`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const renameStationeryCategory = (
  oldName: string,
  newName: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can edit categories.' };
  }
  const cleanNew = newName.trim();
  if (!cleanNew) return { ok: false, error: 'Category name is required.' };
  const existing = freshState.stationeryCategories || [
    'Paper & Books',
    'Writing & Pens',
    'Filing & Folders',
    'Desk Supplies',
    'Packaging & Other',
  ];
  if (
    oldName.toLowerCase() !== cleanNew.toLowerCase() &&
    existing.some((c) => c.toLowerCase() === cleanNew.toLowerCase())
  ) {
    return { ok: false, error: 'Category name already exists.' };
  }

  let next: ErpState = {
    ...freshState,
    stationeryCategories: existing.map((c) => (c === oldName ? cleanNew : c)),
    stationeryItems: (freshState.stationeryItems || []).map((item) =>
      (item.category || 'Desk Supplies') === oldName ? { ...item, category: cleanNew } : item
    ),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Rename Category', `${oldName} -> ${cleanNew}`);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const deleteStationeryCategory = (
  categoryName: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can delete categories.' };
  }
  const existing = freshState.stationeryCategories || [];
  if (existing.length <= 1) {
    return { ok: false, error: 'At least one category must remain.' };
  }
  const remaining = existing.filter((c) => c !== categoryName);
  const fallbackCat = remaining[0] || 'Desk Supplies';
  let next: ErpState = {
    ...freshState,
    stationeryCategories: remaining,
    stationeryItems: (freshState.stationeryItems || []).map((item) =>
      (item.category || 'Desk Supplies') === categoryName ? { ...item, category: fallbackCat } : item
    ),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Delete Category', categoryName);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const updateStationeryItem = (
  itemId: string,
  patch: {
    name: string;
    item_code?: string;
    category: string;
    unit: StationeryUnit;
    purchase_price?: number;
    minimum_stock: number;
  }
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can edit items.' };
  }
  const cleanName = patch.name.trim();
  if (!cleanName) return { ok: false, error: 'Item name is required.' };
  const nowIso = new Date().toISOString();
  let next: ErpState = {
    ...freshState,
    stationeryItems: (freshState.stationeryItems || []).map((item) =>
      item.id === itemId
        ? {
          ...item,
          name: cleanName,
          item_code: patch.item_code !== undefined ? patch.item_code.trim() || undefined : item.item_code,
          category: patch.category,
          unit: patch.unit,
          purchase_price:
            patch.purchase_price !== undefined
              ? Math.max(0, Number(patch.purchase_price) || 0)
              : item.purchase_price,
          minimum_stock: Math.max(0, Math.floor(Number(patch.minimum_stock) || 0)),
          updatedAt: nowIso,
        }
        : item
    ),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Edit Item', `${cleanName} [${patch.category}]`);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const deleteStationeryItem = (
  itemId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can delete items.' };
  }
  const target = (freshState.stationeryItems || []).find((i) => i.id === itemId);
  if (!target) return { ok: false, error: 'Item not found.' };
  let next: ErpState = {
    ...freshState,
    stationeryItems: (freshState.stationeryItems || []).filter((i) => i.id !== itemId),
  };
  next = appendAuditLog(next, 'Stationery Store', 'Delete Item', target.name);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const updateStationeryPurchase = (
  purchaseId: string,
  patch: { item_id: string; quantity: number; unit_cost: number; supplier: string; bill_no?: string }
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can edit purchases.' };
  }
  const existing = (freshState.stationeryPurchases || []).find((p) => p.id === purchaseId);
  if (!existing) return { ok: false, error: 'Purchase record not found.' };

  const cleanBillNo = patch.bill_no !== undefined ? patch.bill_no.trim() : existing.bill_no;

  const newQty = Math.floor(Number(patch.quantity) || 0);
  const newUnitCost = Math.max(0, Number(patch.unit_cost) || 0);
  if (newQty <= 0) return { ok: false, error: 'Quantity must be greater than 0.' };

  const newItem = (freshState.stationeryItems || []).find((i) => i.id === patch.item_id);
  if (!newItem) return { ok: false, error: 'Selected stationery item not found in Master Catalogue.' };

  const wasStockApplied = existing.status !== 'draft' && existing.stock_applied !== false;
  const nowIso = new Date().toISOString();
  const updatedItems = wasStockApplied
    ? (freshState.stationeryItems || []).map((item) => {
      let stock = item.stock;
      if (item.id === existing.item_id) {
        stock = Math.max(0, stock - existing.quantity);
      }
      if (item.id === newItem.id) {
        stock = stock + newQty;
      }
      return item.id === existing.item_id || item.id === newItem.id
        ? { ...item, stock, updatedAt: nowIso }
        : item;
    })
    : freshState.stationeryItems || [];

  const updatedPurchase: ErpStationeryPurchase = {
    ...existing,
    item_id: newItem.id,
    item_name: newItem.name,
    unit: newItem.unit,
    quantity: newQty,
    unit_cost: newUnitCost,
    total_cost: newQty * newUnitCost,
    supplier: patch.supplier.trim() || 'Local Stationery Supplier',
    bill_no: cleanBillNo,
  };

  let next: ErpState = {
    ...freshState,
    stationeryItems: updatedItems,
    stationeryPurchases: (freshState.stationeryPurchases || []).map((p) =>
      p.id === purchaseId ? updatedPurchase : p
    ),
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Edit Purchase',
    `Inv #${cleanBillNo} · ${newItem.name} (${newQty} ${newItem.unit}, ₹${updatedPurchase.total_cost.toLocaleString('en-IN')})`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const deleteStationeryPurchase = (
  purchaseId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can delete purchases.' };
  }
  const existing = (freshState.stationeryPurchases || []).find((p) => p.id === purchaseId);
  if (!existing) return { ok: false, error: 'Purchase record not found.' };

  const wasStockApplied = existing.status !== 'draft' && existing.stock_applied !== false;
  const nowIso = new Date().toISOString();
  const updatedItems = wasStockApplied
    ? (freshState.stationeryItems || []).map((item) =>
      item.id === existing.item_id
        ? { ...item, stock: Math.max(0, item.stock - existing.quantity), updatedAt: nowIso }
        : item
    )
    : freshState.stationeryItems || [];

  let next: ErpState = {
    ...freshState,
    stationeryItems: updatedItems,
    stationeryPurchases: (freshState.stationeryPurchases || []).filter((p) => p.id !== purchaseId),
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Delete Purchase',
    `${existing.item_name} (-${existing.quantity} ${existing.unit})`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const getUsableStationeryStock = (item: Pick<ErpStationeryItem, 'stock' | 'damage_pending'>): number =>
  Math.max(0, (item.stock || 0) - (item.damage_pending || 0));

export const submitStationeryDamageReport = (input: {
  item_id: string;
  quantity: number;
  reported_date?: string;
  note?: string;
  photo_data_url?: string;
}): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const activeUser = getActiveUser(freshState);
  const qty = Math.floor(Number(input.quantity) || 0);
  if (qty <= 0) return { ok: false, error: 'Damaged quantity must be greater than 0.' };

  const target = (freshState.stationeryItems || []).find((i) => i.id === input.item_id);
  if (!target) return { ok: false, error: 'Selected stationery item not found.' };

  const usable = getUsableStationeryStock(target);
  if (qty > usable) {
    return {
      ok: false,
      error: `Cannot report ${qty} ${target.unit} damaged — only ${usable} ${target.unit} usable stock available.`,
    };
  }

  const existingReports = freshState.stationeryDamageReports || [];
  const nextNo = existingReports.reduce((max, r) => Math.max(max, r.report_no || 0), 0) + 1;
  const nowIso = new Date().toISOString();
  const reportedDate = input.reported_date ? new Date(input.reported_date).toISOString() : nowIso;

  const report: ErpStationeryDamageReport = {
    id: `st_dmg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    report_no: nextNo,
    firmId: freshState.activeFirmId,
    item_id: target.id,
    item_name: target.name,
    unit: target.unit,
    reported_qty: qty,
    confirmed_damaged_qty: 0,
    usable_returned_qty: 0,
    reported_date: reportedDate,
    reported_by_id: activeUser.id,
    reported_by_name: activeUser.name,
    status: 'pending',
    note: input.note?.trim() || undefined,
    photo_data_url: input.photo_data_url || undefined,
  };

  const adminNotif: ErpNotification = {
    id: `notif_st_dmg_${Date.now()}`,
    firmId: freshState.activeFirmId,
    recipientUserId: 'ADMIN_ALL',
    title: `Damage Report #${nextNo}`,
    message: `${activeUser.name} reported ${qty} ${target.unit} of ${target.name} as damaged (Pending verification).`,
    kind: 'warning',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    stationeryItems: (freshState.stationeryItems || []).map((i) =>
      i.id === target.id
        ? { ...i, damage_pending: (i.damage_pending || 0) + qty, updatedAt: nowIso }
        : i
    ),
    stationeryDamageReports: [report, ...existingReports],
    notifications: [adminNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Damage Reported',
    `Report #${nextNo} · ${qty} ${target.unit} ${target.name} (Damage Pending)`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const verifyStationeryDamageReport = (
  reportId: string,
  input: {
    decision: 'confirm_damaged' | 'usable' | 'reject';
    confirmed_damaged_qty?: number;
    rejection_reason?: string;
  }
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const authUser = getActiveUser(freshState);
  if (authUser.role !== 'Admin') {
    return { ok: false, error: 'Only Admin can verify damage reports.' };
  }

  const reports = freshState.stationeryDamageReports || [];
  const target = reports.find((r) => r.id === reportId);
  if (!target) return { ok: false, error: 'Damage report not found.' };
  if (target.status !== 'pending') {
    return { ok: false, error: `Damage Report #${target.report_no} is already ${target.status}.` };
  }

  let confirmedDamaged = 0;
  let nextStatus: ErpStationeryDamageStatus = 'approved';

  if (input.decision === 'confirm_damaged') {
    confirmedDamaged = Math.floor(Number(input.confirmed_damaged_qty) ?? target.reported_qty);
    if (confirmedDamaged < 0 || confirmedDamaged > target.reported_qty) {
      return {
        ok: false,
        error: `Confirmed damaged quantity must be between 0 and ${target.reported_qty}.`,
      };
    }
    nextStatus = confirmedDamaged === 0 ? 'usable' : 'approved';
  } else if (input.decision === 'usable') {
    confirmedDamaged = 0;
    nextStatus = 'usable';
  } else {
    confirmedDamaged = 0;
    nextStatus = 'rejected';
  }

  const usableReturned = target.reported_qty - confirmedDamaged;
  const nowIso = new Date().toISOString();

  const updatedItems = (freshState.stationeryItems || []).map((item) => {
    if (item.id !== target.item_id) return item;
    return {
      ...item,
      damage_pending: Math.max(0, (item.damage_pending || 0) - target.reported_qty),
      stock: Math.max(0, item.stock - confirmedDamaged),
      updatedAt: nowIso,
    };
  });

  const updatedReports = reports.map((r) =>
    r.id === reportId
      ? {
        ...r,
        status: nextStatus,
        confirmed_damaged_qty: confirmedDamaged,
        usable_returned_qty: usableReturned,
        verified_date: nowIso,
        verified_by_name: authUser.name,
        rejection_reason: input.rejection_reason?.trim() || undefined,
      }
      : r
  );

  const staffNotif: ErpNotification = {
    id: `notif_st_dmg_ver_${Date.now()}`,
    firmId: freshState.activeFirmId,
    recipientUserId: target.reported_by_id,
    title: `Damage Report #${target.report_no} Verified`,
    message:
      nextStatus === 'rejected'
        ? `Admin ${authUser.name} rejected Damage Report #${target.report_no}.`
        : `Report #${target.report_no}: ${confirmedDamaged} ${target.unit} confirmed damaged, ${usableReturned} ${target.unit} returned to usable stock.`,
    kind: nextStatus === 'rejected' ? 'error' : 'info',
    read: false,
    createdAt: nowIso,
  };

  let next: ErpState = {
    ...freshState,
    stationeryItems: updatedItems,
    stationeryDamageReports: updatedReports,
    notifications: [staffNotif, ...(freshState.notifications || [])].slice(0, 100),
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Damage Verified',
    `Report #${target.report_no} (${target.item_name}) -> ${nextStatus}: ${confirmedDamaged} damaged, ${usableReturned} usable`
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const addLeadCostTransaction = (input: {
  transactionType: string;
  amount: number;
  platform: string;
  campaign: string;
  date: string;
  paymentMethod: string;
  reference: string;
}): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const authUser = getActiveUser(freshState);
  const amount = Math.max(0, Number(input.amount) || 0);
  if (amount <= 0) return { ok: false, error: 'Amount must be greater than 0.' };

  const nowIso = new Date().toISOString();
  const tx: ErpLeadCostTransaction = {
    id: `lc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    firmId: freshState.activeFirmId,
    transactionType: input.transactionType.trim() || 'Ad Spend',
    amount,
    platform: input.platform.trim() || 'Meta Ads',
    campaign: input.campaign.trim(),
    date: input.date || nowIso.slice(0, 10),
    paymentMethod: input.paymentMethod.trim() || 'UPI',
    reference: input.reference.trim(),
    createdAt: nowIso,
    recordedBy: authUser.name,
  };

  let next: ErpState = {
    ...freshState,
    leadCostTransactions: [tx, ...(freshState.leadCostTransactions || [])],
  };
  next = appendAuditLog(
    next,
    'Lead Distribution',
    'Add Lead Cost',
    `${tx.platform}${tx.campaign ? ` (${tx.campaign})` : ''} — ₹${amount.toLocaleString('en-IN')}`
  );
  next = syncStationeryPurchasesToExpenses(next);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const deleteLeadCostTransaction = (
  txId: string
): { ok: boolean; error?: string; nextState?: ErpState } => {
  const freshState = loadErpState();
  const target = (freshState.leadCostTransactions || []).find((t) => t.id === txId);
  if (!target) return { ok: false, error: 'Transaction not found.' };

  let next: ErpState = {
    ...freshState,
    leadCostTransactions: (freshState.leadCostTransactions || []).filter((t) => t.id !== txId),
  };
  next = appendAuditLog(
    next,
    'Lead Distribution',
    'Delete Lead Cost',
    `${target.platform} — ₹${target.amount.toLocaleString('en-IN')}`
  );
  next = syncStationeryPurchasesToExpenses(next);
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const factoryResetStationeryStore = (): {
  ok: boolean;
  error?: string;
  nextState?: ErpState;
} => {
  const freshState = loadErpState();
  if (getActiveUser(freshState).role !== 'Admin') {
    return { ok: false, error: 'Only Admin can perform a Stationery Store factory reset.' };
  }

  let next: ErpState = {
    ...freshState,
    stationeryItems: [],
    stationeryRequests: [],
    stationeryDamageReports: [],
    stationeryPurchases: [],
    stationeryCategories: [
      'Paper & Books',
      'Writing & Pens',
      'Filing & Folders',
      'Desk Supplies',
      'Packaging & Other',
    ],
    stationerySettings: {
      storeTitle: 'Store Pro',
      defaultMinStock: 5,
      allowLowStockAlert: true,
    },
  };
  next = appendAuditLog(
    next,
    'Stationery Store',
    'Factory Reset',
    'Cleared all stationery items, stock, purchases, requests, and damage reports'
  );
  saveErpState(next);
  return { ok: true, nextState: next };
};

export const syncCrmLeadStatusOnEstimation = (
  phone: string,
  estNo?: string
): number => {
  const cleanDigits = (val: string) => (val || '').replace(/\D/g, '').slice(-10);
  const target = cleanDigits(phone);
  if (target.length < 6) return 0;

  let updatedCount = 0;

  // 1. Update CRM leads in localStorage ('leads') where status is 'New' -> 'Quote Sended'
  try {
    const raw = localStorage.getItem('leads');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        let changed = false;
        const nextLeads = parsed.map((lead: Record<string, unknown>) => {
          const leadDigits = cleanDigits(String(lead.phone || ''));
          const statusNorm = String(lead.status || '').trim().toLowerCase();
          if (leadDigits === target && statusNorm === 'new') {
            changed = true;
            updatedCount += 1;
            return {
              ...lead,
              status: 'Quote Sended',
              lastActivity: estNo ? `Estimation ${estNo} created` : 'Estimation created',
            };
          }
          return lead;
        });
        if (changed) {
          localStorage.setItem('leads', JSON.stringify(nextLeads));
          window.dispatchEvent(new CustomEvent('nsdw-crm-leads-updated'));
        }
      }
    }
  } catch {
    // ignore localStorage parse errors
  }

  // 2. Also update matching ERP enquiries (status 'new' -> 'quoted')
  try {
    const st = loadErpState();
    let erpChanged = false;
    const nextEnquiries = (st.enquiries || []).map((enq) => {
      if (cleanDigits(enq.phone || '') === target && enq.status === 'new') {
        erpChanged = true;
        return {
          ...enq,
          status: 'quoted' as const,
          updatedAt: new Date().toISOString(),
        };
      }
      return enq;
    });
    if (erpChanged) {
      saveErpState({ ...st, enquiries: nextEnquiries });
    }
  } catch {
    // ignore
  }

  return updatedCount;
};

/**
 * When a Sale Order's Advance payment is verified by Admin, automatically mark any
 * matching CRM lead (by normalized 10-digit phone) as `Closed` (if not already
 * Closed / Dead Lead / Fake Lead) and convert matching ERP enquiries.
 */
export const syncCrmLeadStatusOnAdvanceVerified = (
  phone: string,
  orderNo?: string
): number => {
  const cleanDigits = (val: string) => (val || '').replace(/\D/g, '').slice(-10);
  const target = cleanDigits(phone);
  if (target.length < 6) return 0;

  let updatedCount = 0;
  const terminalStatuses = new Set(['closed', 'dead lead', 'fake lead']);

  try {
    const raw = localStorage.getItem('leads');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        let changed = false;
        const nextLeads = parsed.map((lead: Record<string, unknown>) => {
          const leadDigits = cleanDigits(String(lead.phone || ''));
          const statusNorm = String(lead.status || '').trim().toLowerCase();
          if (leadDigits === target && !terminalStatuses.has(statusNorm)) {
            changed = true;
            updatedCount += 1;
            return {
              ...lead,
              status: 'Closed',
              lastActivity: orderNo ? `Advance verified (${orderNo})` : 'Advance verified',
            };
          }
          return lead;
        });
        if (changed) {
          localStorage.setItem('leads', JSON.stringify(nextLeads));
          window.dispatchEvent(new CustomEvent('nsdw-crm-leads-updated'));
        }
      }
    }
  } catch {
    // ignore localStorage parse errors
  }

  try {
    const st = loadErpState();
    let erpChanged = false;
    const nextEnquiries = (st.enquiries || []).map((enq) => {
      if (
        cleanDigits(enq.phone || '') === target &&
        enq.status !== 'converted' &&
        enq.status !== 'lost'
      ) {
        erpChanged = true;
        return {
          ...enq,
          status: 'converted' as const,
          updatedAt: new Date().toISOString(),
        };
      }
      return enq;
    });
    if (erpChanged) {
      saveErpState({ ...st, enquiries: nextEnquiries });
    }
  } catch {
    // ignore
  }

  return updatedCount;
};

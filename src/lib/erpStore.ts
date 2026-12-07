import type {
  SavedCustomProduct,
  SavedEstimationRecord,
  SavedSaleOrderRecord,
} from '../types/priceMaster';

export const ERP_STORAGE_KEY = 'NSDW_ERP_STATE_V1';
export const ERP_BACKUPS_KEY = 'NSDW_ERP_AUTO_BACKUPS_V1';
export const ERP_UPDATE_EVENT = 'nsdw-erp-state-updated';
export const ERP_AUTH_SESSION_KEY = 'NSDW_ERP_AUTH_SESSION_V1';

export type ErpUserRole = 'Admin' | 'Manager' | 'Sales' | 'Accountant';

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
  type: 'customer' | 'supplier';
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
  type: 'purchase' | 'expense';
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
  enquiries?: ErpEnquiry[];
  salesTargets?: ErpSalesTarget[];
  rewardClaims?: ErpRewardClaim[];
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
        name: 'Owner / Admin',
        username: 'admin',
        pin: '1234',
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
        userName: 'Owner / Admin',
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
        user: 'Owner / Admin',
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

    return {
      activeFirmId,
      activeUserId,
      firms,
      firmRecordMap: parsed.firmRecordMap || {},
      parties: Array.isArray(parsed.parties) ? parsed.parties : fallback.parties,
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
      saleEntries: Array.isArray(parsed.saleEntries) ? parsed.saleEntries : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      salesTargets: Array.isArray(parsed.salesTargets) ? parsed.salesTargets : [],
      rewardClaims: Array.isArray(parsed.rewardClaims) ? parsed.rewardClaims : [],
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
    };
  } catch {
    return createDefaultErpState();
  }
};

export const saveErpState = (state: ErpState): void => {
  try {
    localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify(state));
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
    notifications: [],
    cashBankTxs: [],
    bankAccounts: state.bankAccounts.map((b) => ({ ...b, openingBalance: 0 })),
    settingsByFirm: nextSettingsByFirm,
  };

  const withAudit = appendAuditLog(
    cleared,
    'System Reset',
    'Full Data Reset',
    'Cleared all Estimations, Sale Orders, Purchases, Parties & Cash balances to ₹0.00 (kept Pricing, Company Logo & Settings).'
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
    const notes = `Auto-linked Base Price from Sale Order ${ord.orderNo}${
      ord.sourceEstNo ? ` (Est: ${ord.sourceEstNo})` : ''
    } • Sale Total: ₹${saleTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    const idx = existingPurchases.findIndex(
      (p) => p.id === billId || (p.sourceOrderId && p.sourceOrderId === ord.id)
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

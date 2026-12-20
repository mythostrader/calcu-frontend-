export interface FreelancerPermissions {
  canManageCustomers: boolean;
  canCreateEstimations: boolean;
  canConvertSales: boolean;
  canExportReports: boolean;
}

export const DEFAULT_FREELANCER_PERMISSIONS: FreelancerPermissions = {
  canManageCustomers: true,
  canCreateEstimations: true,
  canConvertSales: true,
  canExportReports: true,
};

export interface FreelancerAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  phone: string;
  location: string;
  roleLabel?: 'Freelancer' | 'Senior Freelancer' | 'Partner';
  permissions?: FreelancerPermissions;
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface FreelancerCustomer {
  id: string;
  freelancerId: string;
  name: string;
  phone: string;
  location: string;
  notes?: string;
  createdAt: string;
}

export interface FreelancerLineItem {
  id: string;
  name: string;
  width: number;
  height: number;
  qty: number;
  basePrice: number;
  sellPrice: number;
}

export interface FreelancerEstimation {
  id: string;
  freelancerId: string;
  estNo: string;
  customerId?: string;
  customerName: string;
  phone: string;
  location: string;
  date: string;
  items: FreelancerLineItem[];
  totalBaseCost: number;
  totalSellAmount: number;
  fullMarginEarnings: number;
  status: 'Draft' | 'Sent' | 'Converted';
  verifiedStatus?: 'pending' | 'verified';
  verifiedBy?: string;
  verifiedAt?: string;
  nmfDraft?: Record<string, unknown>;
  createdAt: string;
}

export interface FreelancerSale {
  id: string;
  freelancerId: string;
  orderNo: string;
  sourceEstId?: string;
  customerName: string;
  phone: string;
  location: string;
  date: string;
  items: FreelancerLineItem[];
  totalBaseCost: number;
  totalSellAmount: number;
  fullMarginEarnings: number;
  receivedFromCustomer: number;
  paymentMode: string;
  verifiedStatus?: 'pending' | 'verified';
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface FreelancerCommissionPayment {
  id: string;
  freelancerId: string;
  amount: number;
  date: string;
  paymentMode: string;
  reference: string;
  notes?: string;
  paidByAdmin: string;
  createdAt: string;
}

export interface FreelancerStoreState {
  accounts: FreelancerAccount[];
  customers: FreelancerCustomer[];
  estimations: FreelancerEstimation[];
  sales: FreelancerSale[];
  commissions: FreelancerCommissionPayment[];
  authorizedVerifierUserIds?: string[];
}

const FREELANCER_STORAGE_KEY = 'NSDW_FREELANCER_PORTAL_V1';

const DEFAULT_STORE: FreelancerStoreState = {
  accounts: [],
  customers: [],
  estimations: [],
  sales: [],
  commissions: [],
};

export function loadFreelancerStore(): FreelancerStoreState {
  try {
    const raw = localStorage.getItem(FREELANCER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE };
    const parsed = JSON.parse(raw);
    return {
      accounts: Array.isArray(parsed?.accounts) ? parsed.accounts : [],
      customers: Array.isArray(parsed?.customers) ? parsed.customers : [],
      estimations: Array.isArray(parsed?.estimations) ? parsed.estimations : [],
      sales: Array.isArray(parsed?.sales) ? parsed.sales : [],
      commissions: Array.isArray(parsed?.commissions) ? parsed.commissions : [],
      authorizedVerifierUserIds: Array.isArray(parsed?.authorizedVerifierUserIds)
        ? parsed.authorizedVerifierUserIds
        : [],
    };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

export function saveFreelancerStore(next: FreelancerStoreState): void {
  try {
    localStorage.setItem(FREELANCER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function authenticateFreelancer(
  username: string,
  password: string
): { ok: true; account: FreelancerAccount } | { ok: false; error: string } {
  const store = loadFreelancerStore();
  const u = username.trim().toLowerCase();
  const account = store.accounts.find(
    (a) => a.username.trim().toLowerCase() === u && a.active
  );
  if (!account) {
    return { ok: false, error: 'Freelancer account not found or inactive.' };
  }
  if (account.password !== password) {
    return { ok: false, error: 'Invalid password.' };
  }
  return { ok: true, account };
}

export function getFreelancerMetrics(
  store: FreelancerStoreState,
  freelancerId?: string
) {
  const customers = freelancerId
    ? store.customers.filter((c) => c.freelancerId === freelancerId)
    : store.customers;
  const estimations = freelancerId
    ? store.estimations.filter((e) => e.freelancerId === freelancerId)
    : store.estimations;
  const sales = freelancerId
    ? store.sales.filter((s) => s.freelancerId === freelancerId)
    : store.sales;
  const commissions = freelancerId
    ? store.commissions.filter((c) => c.freelancerId === freelancerId)
    : store.commissions;

  const totalSalesAmount = sales.reduce((s, x) => s + (Number(x.totalSellAmount) || 0), 0);
  const totalBaseCost = sales.reduce((s, x) => s + (Number(x.totalBaseCost) || 0), 0);
  const verifiedSales = sales.filter((x) => x.verifiedStatus !== 'pending');
  const totalFullMargin = verifiedSales.reduce((s, x) => s + (Number(x.fullMarginEarnings) || 0), 0);
  const totalCommissionPaid = commissions.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const pendingCommission = Math.max(0, totalFullMargin - totalCommissionPaid);

  return {
    customerCount: customers.length,
    estimationCount: estimations.length,
    salesCount: sales.length,
    totalSalesAmount,
    totalBaseCost,
    totalFullMargin,
    totalCommissionPaid,
    pendingCommission,
  };
}

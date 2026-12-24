import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  X,
  LayoutDashboard,
  Users,
  Box,
  ClipboardList,
  ShoppingCart,
  Warehouse,
  BarChart3,
  History,
  Settings,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  Sparkles,
  Search,
  Package,
  Home,
  Bell,
  User,
  Clock,
  Minus,
  Pencil,
  Trash2,
  ShieldAlert,
  Camera,
  Download,
  FileText,
  FileSpreadsheet,
  ChevronRight,
} from 'lucide-react';
import nationalLogoUrl from '../assets/national-logo.png';import { NumericInput } from './NumericInput';

import {
  addStationeryCategory,
  addStationeryItem,
  confirmStationeryReceived,
  deleteStationeryCategory,
  deleteStationeryItem,
  deleteStationeryPurchase,
  factoryResetStationeryStore,
  getUsableStationeryStock,
  issueStationeryRequest,
  receiveStationeryPurchase,
  recordStationeryPurchase,
  rejectStationeryRequest,
  renameStationeryCategory,
  submitStationeryDamageReport,
  submitStationeryRequest,
  updateStationeryItem,
  updateStationeryItemStock,
  updateStationeryPurchase,
  updateStationerySettings,
  verifyStationeryDamageReport,
  type ErpState,
  type ErpUser,
  type StationeryUnit,
} from '../lib/erpStore';

interface StationeryStoreModuleProps {
  erpState: ErpState;
  activeUser: ErpUser;
  onErpStateUpdated: (next: ErpState) => void;
  onClose?: () => void;
}

type StationeryTabId =
  | 'dashboard'
  | 'staff'
  | 'items'
  | 'requests'
  | 'purchases'
  | 'stock'
  | 'damage'
  | 'reports'
  | 'audit'
  | 'settings';

const UNITS: StationeryUnit[] = ['Pieces', 'Books', 'Boxes', 'Reams', 'Packets'];

const SAMPLE_ITEMS: Array<{
  name: string;
  category: string;
  unit: StationeryUnit;
  stock: number;
  minimum_stock: number;
}> = [
  { name: 'A4 Paper (75 GSM)', category: 'Paper & Books', unit: 'Reams', stock: 20, minimum_stock: 5 },
  { name: 'Blue Ball Pen', category: 'Writing & Pens', unit: 'Boxes', stock: 12, minimum_stock: 3 },
  { name: 'Bill / Receipt Book', category: 'Paper & Books', unit: 'Books', stock: 15, minimum_stock: 4 },
  { name: 'Box File', category: 'Filing & Folders', unit: 'Pieces', stock: 18, minimum_stock: 5 },
  { name: 'Stapler Pins (No.10)', category: 'Desk Supplies', unit: 'Packets', stock: 25, minimum_stock: 6 },
];

export const StationeryStoreModule: React.FC<StationeryStoreModuleProps> = ({
  erpState,
  activeUser,
  onErpStateUpdated,
  onClose,
}) => {
  const isAdmin = activeUser.role === 'Admin';
  const [activeTab, setActiveTab] = useState<StationeryTabId>('dashboard');
  const [staffTab, setStaffTab] = useState<'home' | 'items' | 'requests' | 'damage' | 'profile'>('home');
  const [damageSubTab, setDamageSubTab] = useState<'reports' | 'pending' | 'approved' | 'rejected' | 'summary'>('pending');
  const [damageForm, setDamageForm] = useState({
    item_id: '',
    quantity: '1',
    reported_date: new Date().toISOString().slice(0, 10),
    note: '',
    photo_data_url: '',
  });
  const [verifyQtyMap, setVerifyQtyMap] = useState<Record<string, string>>({});
  const [staffSearch, setStaffSearch] = useState('');
  const [showStaffNotifs, setShowStaffNotifs] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [requestNote, setRequestNote] = useState('');
  const [requestFilter, setRequestFilter] = useState<'all' | 'pending' | 'issued' | 'rejected'>('all');
  const [stockSearch, setStockSearch] = useState('');
  const [stockCategoryFilter, setStockCategoryFilter] = useState('All');
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [reportStaffFilter, setReportStaffFilter] = useState<string>('ALL');

  const categories = useMemo(
    () =>
      erpState.stationeryCategories && erpState.stationeryCategories.length > 0
        ? erpState.stationeryCategories
        : ['Paper & Books', 'Writing & Pens', 'Filing & Folders', 'Desk Supplies', 'Packaging & Other'],
    [erpState.stationeryCategories]
  );

  const settings = erpState.stationerySettings || {
    storeTitle: 'Store Pro',
    defaultMinStock: 5,
    allowLowStockAlert: true,
  };

  const [newCategoryName, setNewCategoryName] = useState('');
  const [addItemSubTab, setAddItemSubTab] = useState<'pricing' | 'stock'>('pricing');
  const [newItem, setNewItem] = useState<{
    name: string;
    item_code: string;
    category: string;
    unit: StationeryUnit;
    purchase_price: string;
    stock: string;
    minimum_stock: string;
  }>({
    name: '',
    item_code: '',
    category: categories[0] || 'Desk Supplies',
    unit: 'Pieces',
    purchase_price: '',
    stock: '0',
    minimum_stock: String(settings.defaultMinStock ?? 5),
  });

  const [purchaseForm, setPurchaseForm] = useState({
    item_id: '',
    quantity: '',
    unit_cost: '',
    supplier: '',
    bill_no: '',
  });
  const [stockEntryForm, setStockEntryForm] = useState({
    item_id: '',
    quantity: '',
    unit_cost: '',
    supplier: '',
    bill_no: '',
  });

  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [editingStockVal, setEditingStockVal] = useState<string>('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatVal, setEditingCatVal] = useState<string>('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(null);
  const [editingPurchaseForm, setEditingPurchaseForm] = useState<{
    item_id: string;
    quantity: string;
    unit_cost: string;
    supplier: string;
    bill_no: string;
  }>({ item_id: '', quantity: '', unit_cost: '', supplier: '', bill_no: '' });
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [stationeryReportSection, setStationeryReportSection] = useState<'dashboard' | 'center'>('dashboard');
  const [stationeryReportId, setStationeryReportId] = useState<
    'purchases' | 'stock' | 'requests' | 'damage' | 'category'
  >('purchases');
  const [stationeryDatePreset, setStationeryDatePreset] = useState<
    'today' | 'week' | 'month' | 'year' | 'all' | 'custom'
  >('month');
  const [stationeryFromDate, setStationeryFromDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [stationeryToDate, setStationeryToDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [stationeryReportSearch, setStationeryReportSearch] = useState('');

  const items = useMemo(() => {
    const list = (erpState.stationeryItems || []).filter(
      (i) => !i.firmId || i.firmId === erpState.activeFirmId
    );
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [erpState.stationeryItems, erpState.activeFirmId]);

  const requests = useMemo(() => {
    const list = (erpState.stationeryRequests || []).filter(
      (r) => !r.firmId || r.firmId === erpState.activeFirmId
    );
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [erpState.stationeryRequests, erpState.activeFirmId]);

  const purchases = useMemo(() => {
    const list = (erpState.stationeryPurchases || []).filter(
      (p) => !p.firmId || p.firmId === erpState.activeFirmId
    );
    return [...list].sort(
      (a, b) => new Date(b.purchased_at).getTime() - new Date(a.purchased_at).getTime()
    );
  }, [erpState.stationeryPurchases, erpState.activeFirmId]);

  const auditLogs = useMemo(
    () => (erpState.auditTrail || []).filter((a) => a.module === 'Stationery Store'),
    [erpState.auditTrail]
  );

  const damageReports = useMemo(() => {
    const list = (erpState.stationeryDamageReports || []).filter(
      (d) => !d.firmId || d.firmId === erpState.activeFirmId
    );
    return [...list].sort(
      (a, b) => new Date(b.reported_date).getTime() - new Date(a.reported_date).getTime()
    );
  }, [erpState.stationeryDamageReports, erpState.activeFirmId]);

  const pendingDamageReports = useMemo(
    () => damageReports.filter((d) => d.status === 'pending'),
    [damageReports]
  );
  const approvedDamageReports = useMemo(
    () => damageReports.filter((d) => d.status === 'approved' || d.status === 'usable'),
    [damageReports]
  );
  const rejectedDamageReports = useMemo(
    () => damageReports.filter((d) => d.status === 'rejected'),
    [damageReports]
  );

  const expenditureAnalytics = useMemo(() => {
    const itemById = new Map(items.map((it) => [it.id, it]));
    const avgCostByItem = new Map<string, number>();
    const costAcc = new Map<string, { sum: number; qty: number }>();
    for (const p of purchases) {
      const prev = costAcc.get(p.item_id) || { sum: 0, qty: 0 };
      prev.sum += Number(p.total_cost) || 0;
      prev.qty += Number(p.quantity) || 0;
      costAcc.set(p.item_id, prev);
    }
    costAcc.forEach((v, k) => {
      if (v.qty > 0) avgCostByItem.set(k, v.sum / v.qty);
    });

    const getUnitCost = (itemId: string) => {
      const it = itemById.get(itemId);
      const p = Number(it?.purchase_price) || 0;
      if (p > 0) return p;
      return avgCostByItem.get(itemId) || 0;
    };

    const totalPurchaseExpenditure = purchases.reduce(
      (s, p) => s + (Number(p.total_cost) || 0),
      0
    );
    const totalStockValue = items.reduce(
      (s, it) => s + (Number(it.stock) || 0) * getUnitCost(it.id),
      0
    );

    let totalIssuedValue = 0;
    const allIssuedRequests = requests.filter((r) => r.status === 'issued');
    const issuedRequests =
      reportStaffFilter === 'ALL'
        ? allIssuedRequests
        : allIssuedRequests.filter((r) => r.staff_id === reportStaffFilter);
    const staffMap = new Map<
      string,
      { staffId: string; staffName: string; issuedRequestsCount: number; issuedUnits: number; issuedValue: number }
    >();
    for (const u of erpState.users || []) {
      staffMap.set(u.id, {
        staffId: u.id,
        staffName: u.name,
        issuedRequestsCount: 0,
        issuedUnits: 0,
        issuedValue: 0,
      });
    }
    const catIssuedMap = new Map<string, number>();

    for (const req of allIssuedRequests) {
      const sEntry = staffMap.get(req.staff_id) || {
        staffId: req.staff_id,
        staffName: req.staff_name || 'Staff',
        issuedRequestsCount: 0,
        issuedUnits: 0,
        issuedValue: 0,
      };
      sEntry.issuedRequestsCount += 1;
      for (const line of req.items || []) {
        const qty = Number(line.quantity) || 0;
        const val = qty * getUnitCost(line.item_id);
        sEntry.issuedUnits += qty;
        sEntry.issuedValue += val;
        if (reportStaffFilter === 'ALL' || req.staff_id === reportStaffFilter) {
          totalIssuedValue += val;
          const cat = itemById.get(line.item_id)?.category || 'Desk Supplies';
          catIssuedMap.set(cat, (catIssuedMap.get(cat) || 0) + val);
        }
      }
      staffMap.set(req.staff_id, sEntry);
    }

    const scopedApprovedDamageReports =
      reportStaffFilter === 'ALL'
        ? approvedDamageReports
        : approvedDamageReports.filter((d) => d.reported_by_id === reportStaffFilter);

    let totalDamageLossValue = 0;
    const catDamageMap = new Map<string, number>();
    for (const dmg of scopedApprovedDamageReports) {
      const qty = Number(dmg.confirmed_damaged_qty) || 0;
      const val = qty * getUnitCost(dmg.item_id);
      totalDamageLossValue += val;
      const cat = itemById.get(dmg.item_id)?.category || 'Desk Supplies';
      catDamageMap.set(cat, (catDamageMap.get(cat) || 0) + val);
    }

    // Month-over-Month Expenditure Comparison
    const monthMap = new Map<string, { month: string; count: number; spend: number }>();
    for (const p of purchases) {
      const month = (p.purchased_at || '').slice(0, 7) || 'Unknown';
      const entry = monthMap.get(month) || { month, count: 0, spend: 0 };
      entry.count += 1;
      entry.spend += Number(p.total_cost) || 0;
      monthMap.set(month, entry);
    }
    const sortedMonthsAsc = Array.from(monthMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );
    const monthlyComparison = sortedMonthsAsc
      .map((m, idx) => {
        const prevSpend = idx > 0 ? sortedMonthsAsc[idx - 1].spend : 0;
        const delta = idx > 0 ? m.spend - prevSpend : 0;
        const deltaPct = idx > 0 && prevSpend > 0 ? (delta / prevSpend) * 100 : null;
        return { ...m, delta, deltaPct };
      })
      .reverse();

    // Category-Wise Expenditure Comparison
    const catPurchaseMap = new Map<string, number>();
    for (const p of purchases) {
      const cat = itemById.get(p.item_id)?.category || 'Desk Supplies';
      catPurchaseMap.set(cat, (catPurchaseMap.get(cat) || 0) + (Number(p.total_cost) || 0));
    }
    const allCats = Array.from(
      new Set([
        ...categories,
        ...items.map((i) => i.category || 'Desk Supplies'),
        ...Array.from(catPurchaseMap.keys()),
      ])
    );
    const categoryComparison = allCats
      .map((cat) => {
        const catItems = items.filter((i) => (i.category || 'Desk Supplies') === cat);
        const stockUnits = catItems.reduce((s, i) => s + (Number(i.stock) || 0), 0);
        const stockValue = catItems.reduce(
          (s, i) => s + (Number(i.stock) || 0) * getUnitCost(i.id),
          0
        );
        return {
          category: cat,
          itemCount: catItems.length,
          stockUnits,
          stockValue,
          purchaseSpend: catPurchaseMap.get(cat) || 0,
          issuedValue: catIssuedMap.get(cat) || 0,
          damageValue: catDamageMap.get(cat) || 0,
        };
      })
      .sort((a, b) => b.purchaseSpend - a.purchaseSpend || b.stockValue - a.stockValue);

    const staffComparison = Array.from(staffMap.values()).sort(
      (a, b) => b.issuedValue - a.issuedValue
    );

    return {
      totalPurchaseExpenditure,
      totalStockValue,
      totalIssuedValue,
      totalDamageLossValue,
      issuedRequestsCount: issuedRequests.length,
      damageReportsCount: scopedApprovedDamageReports.length,
      monthlyComparison,
      categoryComparison,
      staffComparison,
    };
  }, [items, purchases, requests, approvedDamageReports, categories, reportStaffFilter]);

  const myRequests = useMemo(
    () => requests.filter((r) => r.staff_id === activeUser.id),
    [requests, activeUser.id]
  );

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === 'pending').length,
    [requests]
  );

  const lowStockItems = useMemo(
    () => items.filter((i) => i.stock <= i.minimum_stock),
    [items]
  );

  const totalPurchaseSpend = useMemo(
    () =>
      purchases
        .filter((p) => p.status !== 'draft')
        .reduce((sum, p) => sum + (Number(p.total_cost) || 0), 0),
    [purchases]
  );

  const filteredRequests = useMemo(() => {
    const base = isAdmin ? requests : myRequests;
    if (requestFilter === 'all') return base;
    return base.filter((r) => r.status === requestFilter);
  }, [isAdmin, requests, myRequests, requestFilter]);

  const stationeryDateRange = useMemo(() => {
    const now = new Date();
    const toIsoDate = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = toIsoDate(now);
    if (stationeryDatePreset === 'today') return { from: today, to: today, label: 'Today' };
    if (stationeryDatePreset === 'week') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { from: toIsoDate(start), to: today, label: 'This Week' };
    }
    if (stationeryDatePreset === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: toIsoDate(start), to: today, label: 'This Month' };
    }
    if (stationeryDatePreset === 'year') {
      const start = new Date(now.getFullYear(), 0, 1);
      return { from: toIsoDate(start), to: today, label: 'This Year' };
    }
    if (stationeryDatePreset === 'custom') {
      return {
        from: stationeryFromDate,
        to: stationeryToDate,
        label: `${stationeryFromDate || '...'} to ${stationeryToDate || '...'}`,
      };
    }
    return { from: '', to: '', label: 'All Time' };
  }, [stationeryDatePreset, stationeryFromDate, stationeryToDate]);

  const stationeryReportRows = useMemo(() => {
    const inRange = (d?: string) => {
      const ds = (d || '').slice(0, 10);
      if (!ds) return true;
      if (stationeryDateRange.from && ds < stationeryDateRange.from) return false;
      if (stationeryDateRange.to && ds > stationeryDateRange.to) return false;
      return true;
    };
    const itemById = new Map(items.map((it) => [it.id, it]));
    const rows: Array<{
      id: string;
      date: string;
      type: string;
      refCode: string;
      partyItem: string;
      amount: number;
      status: string;
    }> = [];

    if (stationeryReportId === 'purchases') {
      for (const p of purchases) {
        if (p.status === 'draft' || !inRange(p.purchased_at)) continue;
        rows.push({
          id: p.id,
          date: (p.purchased_at || '').slice(0, 10),
          type: 'Purchase',
          refCode: p.bill_no || 'PUR',
          partyItem: `${p.item_name} (${p.quantity} × ₹${(Number(p.unit_cost) || 0).toFixed(2)})${p.supplier ? ` · ${p.supplier}` : ''}`,
          amount: Number(p.total_cost) || 0,
          status: (p.status || 'received').toUpperCase(),
        });
      }
    } else if (stationeryReportId === 'stock') {
      for (const it of items) {
        const val = (Number(it.stock) || 0) * (Number(it.purchase_price) || 0);
        rows.push({
          id: it.id,
          date: (it.updatedAt || '').slice(0, 10),
          type: it.category || 'Stationery',
          refCode: it.item_code || '-',
          partyItem: `${it.name} (${it.stock} ${it.unit})`,
          amount: val,
          status: it.stock <= it.minimum_stock ? 'LOW STOCK' : 'IN STOCK',
        });
      }
    } else if (stationeryReportId === 'requests') {
      for (const r of requests) {
        if (!inRange(r.issued_at || r.created_at)) continue;
        if (reportStaffFilter !== 'ALL' && r.staff_id !== reportStaffFilter) continue;
        const it = itemById.get(r.item_id);
        const unitCost = Number(it?.purchase_price) || 0;
        rows.push({
          id: r.id,
          date: (r.issued_at || r.created_at || '').slice(0, 10),
          type: r.status === 'issued' ? 'Issued' : r.status === 'pending' ? 'Pending' : 'Rejected',
          refCode: r.staff_name,
          partyItem: `${r.item_name} × ${r.quantity} ${it?.unit || 'pcs'}`,
          amount: (Number(r.quantity) || 0) * unitCost,
          status: r.status.toUpperCase(),
        });
      }
    } else if (stationeryReportId === 'damage') {
      for (const d of damageReports) {
        if (!inRange(d.reported_date)) continue;
        if (reportStaffFilter !== 'ALL' && d.reported_by_id !== reportStaffFilter) continue;
        const it = itemById.get(d.item_id);
        const unitCost = Number(it?.purchase_price) || 0;
        rows.push({
          id: d.id,
          date: (d.reported_date || '').slice(0, 10),
          type: 'Damage Report',
          refCode: `#${d.report_no}`,
          partyItem: `${d.item_name} (${d.reported_by_name}) · Reported: ${d.reported_qty}, Damaged: ${d.confirmed_damaged_qty}`,
          amount: (Number(d.confirmed_damaged_qty) || 0) * unitCost,
          status: d.status.toUpperCase(),
        });
      }
    } else {
      for (const cat of expenditureAnalytics.categoryComparison) {
        rows.push({
          id: cat.category,
          date: new Date().toISOString().slice(0, 10),
          type: 'Category',
          refCode: `${cat.itemCount} items`,
          partyItem: `${cat.category} (${cat.stockUnits} units in stock)`,
          amount: cat.purchaseSpend,
          status: `Stock: ₹${cat.stockValue.toFixed(0)} · Issued: ₹${cat.issuedValue.toFixed(0)}`,
        });
      }
    }
    return rows;
  }, [
    stationeryReportId,
    stationeryDateRange,
    purchases,
    items,
    requests,
    damageReports,
    reportStaffFilter,
    expenditureAnalytics.categoryComparison,
  ]);

  const filteredStockItems = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (stockCategoryFilter !== 'All' && (item.category || 'Desk Supplies') !== stockCategoryFilter) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !(item.category || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, stockSearch, stockCategoryFilter]);

  const staffStats = useMemo(() => {
    return (erpState.users || []).map((u) => {
      const userReqs = requests.filter((r) => r.staff_id === u.id);
      const issuedReqs = userReqs.filter((r) => r.status === 'issued');
      const totalIssuedQty = issuedReqs.reduce(
        (sum, r) => sum + r.items.reduce((s, l) => s + l.quantity, 0),
        0
      );
      return {
        user: u,
        totalRequests: userReqs.length,
        pendingRequests: userReqs.filter((r) => r.status === 'pending').length,
        issuedRequests: issuedReqs.length,
        totalIssuedQty,
      };
    });
  }, [erpState.users, requests]);

  const handleSubmitRequest = () => {
    const selected = items
      .map((item) => ({ item, qty: Number(quantities[item.id]) }))
      .filter(({ qty }) => qty > 0);

    if (!selected.length) {
      setFeedback({ kind: 'error', text: 'Please select at least one item.' });
      return;
    }
    for (const { item, qty } of selected) {
      if (!Number.isInteger(qty) || qty <= 0) {
        setFeedback({ kind: 'error', text: 'Enter valid whole-number quantities.' });
        return;
      }
      if (qty > item.stock) {
        setFeedback({ kind: 'error', text: `Not enough stock: ${item.name}` });
        return;
      }
    }

    const res = submitStationeryRequest({
      lines: selected.map(({ item, qty }) => ({ item_id: item.id, quantity: qty })),
      note: requestNote,
    });
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Failed to submit request.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setQuantities({});
    setRequestNote('');
    setFeedback({ kind: 'success', text: 'Stationery request submitted successfully!' });
  };

  const resetNewItemForm = (categoryOverride?: string) => {
    setEditingItemId(null);
    setNewItem({
      name: '',
      item_code: '',
      category: categoryOverride || (categories.includes(newItem.category) ? newItem.category : categories[0] || 'Desk Supplies'),
      unit: 'Pieces',
      purchase_price: '',
      stock: '0',
      minimum_stock: String(settings.defaultMinStock ?? 5),
    });
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategory = categories.includes(newItem.category)
      ? newItem.category
      : categories[0] || 'Desk Supplies';

    if (editingItemId) {
      const existing = items.find((i) => i.id === editingItemId);
      let res = updateStationeryItem(editingItemId, {
        name: newItem.name,
        item_code: newItem.item_code,
        category: resolvedCategory,
        unit: newItem.unit,
        purchase_price: Number(newItem.purchase_price) || 0,
        minimum_stock: Number(newItem.minimum_stock),
      });
      if (!res.ok || !res.nextState) {
        setFeedback({ kind: 'error', text: res.error || 'Could not update stationery item.' });
        return;
      }
      const nextStockNum = Math.max(0, Math.floor(Number(newItem.stock) || 0));
      if (existing && nextStockNum !== existing.stock) {
        const stockRes = updateStationeryItemStock(editingItemId, nextStockNum);
        if (stockRes.ok && stockRes.nextState) {
          res = stockRes;
        }
      }
      onErpStateUpdated(res.nextState!);
      resetNewItemForm(resolvedCategory);
      setFeedback({ kind: 'success', text: 'Stationery item updated!' });
      return;
    }

    const res = addStationeryItem({
      name: newItem.name,
      item_code: newItem.item_code,
      category: resolvedCategory,
      unit: newItem.unit,
      purchase_price: Number(newItem.purchase_price) || 0,
      stock: Number(newItem.stock),
      minimum_stock: Number(newItem.minimum_stock),
    });
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Could not add stationery item.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    const addedList = res.nextState.stationeryItems || [];
    const created = addedList[addedList.length - 1];
    if (created) {
      setPurchaseForm((p) => ({
        ...p,
        item_id: created.id,
        unit_cost: created.purchase_price ? String(created.purchase_price) : p.unit_cost,
      }));
    }
    resetNewItemForm(resolvedCategory);
    setFeedback({ kind: 'success', text: 'New stationery item added and ready in Purchase Management!' });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addStationeryCategory(newCategoryName);
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Could not add category.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setNewCategoryName('');
    setFeedback({ kind: 'success', text: 'Category added!' });
  };

  const submitPurchase = (status: 'draft' | 'received') => {
    const res = recordStationeryPurchase({
      item_id: purchaseForm.item_id,
      quantity: Number(purchaseForm.quantity),
      unit_cost: Number(purchaseForm.unit_cost),
      supplier: purchaseForm.supplier,
      bill_no: purchaseForm.bill_no,
      status,
    });
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Failed to record purchase.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setPurchaseForm({ item_id: '', quantity: '', unit_cost: '', supplier: '', bill_no: '' });
    setFeedback({
      kind: 'success',
      text:
        status === 'draft'
          ? 'Draft purchase saved (stock unchanged).'
          : 'Purchase received and stock increased!',
    });
  };

  const handleRecordPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    submitPurchase('received');
  };

  const handleLoadSamples = () => {
    let latest: ErpState | undefined;
    for (const sample of SAMPLE_ITEMS) {
      const res = addStationeryItem(sample);
      if (res.ok && res.nextState) latest = res.nextState;
    }
    if (latest) {
      onErpStateUpdated(latest);
      setFeedback({ kind: 'success', text: 'Sample office stationery items added!' });
    }
  };

  const handleIssueRequest = (id: string) => {
    const res = issueStationeryRequest(id);
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Failed to issue request.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setFeedback({ kind: 'success', text: 'Items issued and stock updated!' });
  };

  const handleRejectRequest = (id: string) => {
    const res = rejectStationeryRequest(id);
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Failed to reject request.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setFeedback({ kind: 'success', text: 'Request rejected.' });
  };

  const handleSaveStock = (itemId: string) => {
    const prevItem = items.find((i) => i.id === itemId);
    const nextQty = Math.max(0, Math.floor(Number(editingStockVal) || 0));
    const res = updateStationeryItemStock(itemId, nextQty);
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Failed to update stock.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setEditingStockId(null);
    setFeedback({
      kind: 'success',
      text:
        prevItem && nextQty > prevItem.stock
          ? `Stock updated (+${nextQty - prevItem.stock} ${prevItem.unit}) & automatically recorded in Purchase Management!`
          : 'Stock updated!',
    });
  };

  const renderStatusBadge = (status: 'pending' | 'issued' | 'rejected') => {
    if (status === 'issued') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-3 w-3" /> Issued
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
          <XCircle className="h-3 w-3" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">
        Pending
      </span>
    );
  };

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDamageForm((p) => ({ ...p, photo_data_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitDamageReport = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitStationeryDamageReport({
      item_id: damageForm.item_id,
      quantity: Number(damageForm.quantity),
      reported_date: damageForm.reported_date,
      note: damageForm.note,
      photo_data_url: damageForm.photo_data_url || undefined,
    });
    if (!res.ok || !res.nextState) {
      setFeedback({ kind: 'error', text: res.error || 'Could not submit damage report.' });
      return;
    }
    onErpStateUpdated(res.nextState);
    setDamageForm({
      item_id: '',
      quantity: '1',
      reported_date: new Date().toISOString().slice(0, 10),
      note: '',
      photo_data_url: '',
    });
    setFeedback({
      kind: 'success',
      text: 'Damage report submitted! Reported pieces moved to Damage Pending (cannot be issued).',
    });
  };

  const formatVerificationDuration = (reportedIso: string, verifiedIso?: string) => {
    if (!verifiedIso) return '-';
    const diffMs = Math.max(0, new Date(verifiedIso).getTime() - new Date(reportedIso).getTime());
    const hrs = Math.round(diffMs / (1000 * 60 * 60));
    if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'}`;
    const days = Math.round(hrs / 24);
    return `${days} day${days === 1 ? '' : 's'}`;
  };

  const navItems: Array<{
    id: StationeryTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    adminOnly?: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'staff', label: 'Staff Management', icon: Users, adminOnly: true },
    { id: 'items', label: 'Items & Categories', icon: Box, adminOnly: true },
    {
      id: 'requests',
      label: 'Stationery Requests',
      icon: ClipboardList,
      badge: pendingCount > 0 ? String(pendingCount) : undefined,
    },
    { id: 'purchases', label: 'Purchase Management', icon: ShoppingCart, adminOnly: true },
    {
      id: 'stock',
      label: 'Stock Management',
      icon: Warehouse,
      badge: lowStockItems.length > 0 ? String(lowStockItems.length) : undefined,
    },
    {
      id: 'damage',
      label: 'Damage Management',
      icon: ShieldAlert,
      badge: pendingDamageReports.length > 0 ? String(pendingDamageReports.length) : undefined,
      adminOnly: true,
    },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, adminOnly: true },
    { id: 'audit', label: 'Audit History', icon: History, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
  ];

  const visibleNavItems = navItems.filter((n) => isAdmin || !n.adminOnly);

  if (!isAdmin) {
    const myPendingCount = myRequests.filter((r) => r.status === 'pending').length;
    const readyToCollect = myRequests.filter((r) => r.status === 'issued' && !r.received_at);
    const staffNotifications = (erpState.notifications || []).filter(
      (n) => n.recipientUserId === activeUser.id
    );
    const filteredStaffItems = items.filter((item) => {
      const q = staffSearch.trim().toLowerCase();
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || (item.category || '').toLowerCase().includes(q);
    });
    const selectedEntries = items
      .map((item) => ({ item, qty: Number(quantities[item.id] || 0) }))
      .filter(({ qty }) => qty > 0);
    const totalSelectedQty = selectedEntries.reduce((s, x) => s + x.qty, 0);

    const handleConfirmReceived = (reqId: string) => {
      const res = confirmStationeryReceived(reqId);
      if (!res.ok || !res.nextState) {
        setFeedback({ kind: 'error', text: res.error || 'Could not confirm receipt.' });
        return;
      }
      onErpStateUpdated(res.nextState);
      setFeedback({ kind: 'success', text: 'Collection confirmed! Thank you.' });
    };

    const pad2 = (n: number) => String(n).padStart(2, '0');

    return (
      <div className="min-h-screen bg-[#f6f8fb] text-[#182235] pb-24">
        {/* Staff Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-[#116b4c] flex items-center justify-center text-white">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-extrabold text-[#182235]">
                    {settings.storeTitle || 'Office Stationery Store'}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Staff portal
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{activeUser.name}</p>
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to ERP
              </button>
            )}
          </div>
        </header>

        <main className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
          {feedback && (
            <div
              className={`px-4 py-3 rounded-xl text-sm font-semibold flex items-center justify-between ${
                feedback.kind === 'success'
                  ? 'bg-[#e3f5e9] text-[#176b50] border border-[#176b50]/20'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs font-bold opacity-70 hover:opacity-100"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* 1. STAFF HOME */}
          {staffTab === 'home' && (
            <div className="space-y-5">
              <section className="grid grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <ClipboardList className="h-5 w-5 text-slate-600" />
                  <div className="text-3xl font-extrabold text-[#182235]">
                    {pad2(myRequests.length)}
                  </div>
                  <div className="text-xs text-slate-500 font-medium">My Requests</div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <Clock className="h-5 w-5 text-amber-600" />
                  <div className="text-3xl font-extrabold text-[#182235]">
                    {pad2(myPendingCount)}
                  </div>
                  <div className="text-xs text-slate-500 font-medium">Pending</div>
                </div>
              </section>

              <button
                type="button"
                onClick={() => setStaffTab('items')}
                className="w-full py-5 px-6 rounded-2xl bg-[#116b4c] hover:bg-[#0e5a3f] text-white shadow-sm transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-6 w-6" />
                <span className="text-base font-extrabold tracking-wide">
                  REQUEST STATIONERY
                </span>
                <span className="text-xs text-emerald-100">
                  Select items and submit your request
                </span>
              </button>

              {/* Collection Confirmation Cards */}
              {readyToCollect.map((req) => (
                <section
                  key={req.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#182235]">
                      Request #{req.request_no}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Ready to collect
                    </span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                    {req.items.map((l, i) => (
                      <li key={i}>
                        {l.item_name} – {l.quantity} {l.unit}
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-[#182235]">
                      Did you receive all these items?
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmReceived(req.id)}
                      className="inline-flex items-center gap-2 text-xs font-extrabold text-[#116b4c] hover:underline cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Received
                    </button>
                    <p className="text-[11px] text-slate-400">
                      Records the actual quantity received and timestamp.
                    </p>
                  </div>
                </section>
              ))}

              {/* Quick Menu */}
              <div className="space-y-3">
                <h2 className="text-sm font-extrabold text-[#182235]">Quick Menu</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStaffTab('items')}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-left space-y-2 transition-colors cursor-pointer"
                  >
                    <Box className="h-5 w-5 text-slate-600" />
                    <div className="text-sm font-bold text-[#182235]">Available Items</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffTab('requests')}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-left space-y-2 transition-colors cursor-pointer"
                  >
                    <History className="h-5 w-5 text-slate-600" />
                    <div className="text-sm font-bold text-[#182235]">My History</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowStaffNotifs((v) => !v)}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-left space-y-2 transition-colors cursor-pointer"
                  >
                    <Bell className="h-5 w-5 text-slate-600" />
                    <div className="text-sm font-bold text-[#182235]">
                      Notifications {staffNotifications.length > 0 ? `(${staffNotifications.length})` : ''}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffTab('profile')}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-left space-y-2 transition-colors cursor-pointer"
                  >
                    <User className="h-5 w-5 text-slate-600" />
                    <div className="text-sm font-bold text-[#182235]">My Profile</div>
                  </button>
                </div>
              </div>

              {showStaffNotifs && (
                <section className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
                  <h3 className="text-xs font-bold text-slate-500 uppercase">Notifications</h3>
                  {staffNotifications.length === 0 ? (
                    <p className="text-xs text-slate-400">No notifications yet.</p>
                  ) : (
                    staffNotifications.slice(0, 8).map((n) => (
                      <div key={n.id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                        <div className="font-bold text-[#182235]">{n.title}</div>
                        <div className="text-slate-500">{n.message}</div>
                      </div>
                    ))
                  )}
                </section>
              )}
            </div>
          )}

          {/* 2. STATIONERY SELECTION SCREEN */}
          {staffTab === 'items' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#182235]">Request Stationery</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Staff portal
                </span>
              </div>

              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search stationery..."
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#116b4c]/25"
                />
              </div>

              {filteredStaffItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No stationery items available. Please contact Admin.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredStaffItems.map((item) => {
                    const qty = Number(quantities[item.id] || 0);
                    const usable = getUsableStationeryStock(item);
                    return (
                      <div
                        key={item.id}
                        className="py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                            <Box className="h-4 w-4 text-slate-600" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#182235] truncate">
                              {item.name}
                            </div>
                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                              <span>{item.unit}</span>
                              {usable <= 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold">
                                  Out of Stock
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            disabled={qty <= 0}
                            onClick={() =>
                              setQuantities((p) => ({
                                ...p,
                                [item.id]: String(Math.max(0, qty - 1)),
                              }))
                            }
                            className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-extrabold">{qty}</span>
                          <button
                            type="button"
                            disabled={qty >= usable}
                            onClick={() =>
                              setQuantities((p) => ({
                                ...p,
                                [item.id]: String(Math.min(item.stock, qty + 1)),
                              }))
                            }
                            className="h-8 w-8 rounded-full bg-slate-950 hover:bg-slate-800 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {totalSelectedQty > 0 && (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <input
                    type="text"
                    placeholder="Optional note (e.g., For Sales Desk)"
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleSubmitRequest();
                      setStaffTab('requests');
                    }}
                    className="w-full py-3 rounded-xl bg-[#116b4c] hover:bg-[#0e5a3f] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    Submit Stationery Request ({totalSelectedQty} units)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 3. MY REQUEST STATUS + 4. COLLECTION CONFIRMATION */}
          {staffTab === 'requests' && (
            <div className="space-y-5">
              {readyToCollect.map((req) => (
                <section
                  key={req.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#182235]">
                      Request #{req.request_no}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Ready to collect
                    </span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                    {req.items.map((l, i) => (
                      <li key={i}>
                        {l.item_name} – {l.quantity} {l.unit}
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-[#182235]">
                      Did you receive all these items?
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmReceived(req.id)}
                      className="inline-flex items-center gap-2 text-xs font-extrabold text-[#116b4c] hover:underline cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Received
                    </button>
                    <p className="text-[11px] text-slate-400">
                      Records the actual quantity received and timestamp.
                    </p>
                  </div>
                </section>
              ))}

              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                  <h2 className="text-base font-extrabold text-[#182235]">My request status</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Staff can track every request.</p>
                </div>
                {myRequests.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-500">
                    No requests submitted yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3">Request</th>
                          <th className="px-5 py-3">Date</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {myRequests.map((req) => (
                          <tr key={req.id}>
                            <td className="px-5 py-3.5 font-medium text-[#182235]">
                              {req.items.map((l) => `${l.item_name} – ${l.quantity} ${l.unit}`).join(', ')}
                            </td>
                            <td className="px-5 py-3.5 text-slate-500">
                              {new Date(req.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-5 py-3.5">
                              {req.received_at ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700">
                                  Collected
                                </span>
                              ) : (
                                renderStatusBadge(req.status)
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 4. STAFF DAMAGE REPORT */}
          {staffTab === 'damage' && (
            <div className="space-y-5">
              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#182235]">Report Damaged Stationery</h2>
                  <p className="text-xs text-slate-500">
                    Reported pieces move to <strong>Damage Pending</strong> and cannot be issued until Admin verifies them.
                  </p>
                </div>
                <form onSubmit={handleSubmitDamageReport} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Item *</label>
                    <select
                      required
                      value={damageForm.item_id}
                      onChange={(e) => setDamageForm((p) => ({ ...p, item_id: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Select item...</option>
                      {items.map((i) => {
                        const usable = getUsableStationeryStock(i);
                        return (
                          <option key={i.id} value={i.id} disabled={usable <= 0}>
                            {i.name} ({i.unit}){usable <= 0 ? ' — Out of Stock' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Damaged Qty *</label>
                      <NumericInput
                        type="number"
                        min={1}
                        required
                        value={damageForm.quantity}
                        onChange={(e) => setDamageForm((p) => ({ ...p, quantity: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Date *</label>
                      <input
                        type="date"
                        required
                        value={damageForm.reported_date}
                        onChange={(e) => setDamageForm((p) => ({ ...p, reported_date: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Note (Optional)</label>
                    <input
                      placeholder="Describe damage (e.g., water spilled, broken nib)..."
                      value={damageForm.note}
                      onChange={(e) => setDamageForm((p) => ({ ...p, note: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                      <Camera className="h-4 w-4" />
                      <span>{damageForm.photo_data_url ? 'Photo Attached ✓' : 'Attach Photo (Optional)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                      />
                    </label>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Submit Damage Report
                    </button>
                  </div>
                </form>
              </section>

              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-200">
                  <h3 className="text-sm font-extrabold">My Damage Reports</h3>
                </div>
                {damageReports.filter((d) => d.reported_by_id === activeUser.id).length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">No damage reports submitted yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {damageReports
                      .filter((d) => d.reported_by_id === activeUser.id)
                      .map((d) => (
                        <div key={d.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="font-bold text-[#182235]">
                              #{d.report_no} · {d.item_name} — {d.reported_qty} {d.unit}
                            </div>
                            <div className="text-slate-500">
                              Reported: {new Date(d.reported_date).toLocaleDateString()}
                              {d.verified_date ? ` · Verified: ${new Date(d.verified_date).toLocaleDateString()}` : ''}
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 capitalize">
                            {d.status === 'pending' ? 'Pending verification' : d.status}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 5. STAFF PROFILE */}
          {staffTab === 'profile' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-[#116b4c]/10 text-[#116b4c] flex items-center justify-center font-extrabold text-xl">
                  {activeUser.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#182235]">{activeUser.name}</h2>
                  <p className="text-xs text-slate-500">
                    {activeUser.role} · {activeUser.email || activeUser.username}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xl font-extrabold">{myRequests.length}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Total Requests</div>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-xl font-extrabold text-amber-700">{myPendingCount}</div>
                  <div className="text-[11px] text-amber-800 mt-0.5">Pending</div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xl font-extrabold text-emerald-700">
                    {myRequests.filter((r) => Boolean(r.received_at)).length}
                  </div>
                  <div className="text-[11px] text-emerald-800 mt-0.5">Collected</div>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* 5. STAFF BOTTOM NAVIGATION */}
        <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-lg px-4 py-2 flex items-center justify-around z-40">
          {([
            { id: 'home', label: 'Home', icon: Home },
            { id: 'items', label: 'Items', icon: Box },
            { id: 'requests', label: 'Requests', icon: ClipboardList },
            { id: 'damage', label: 'Damage', icon: ShieldAlert },
            { id: 'profile', label: 'Profile', icon: User },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = staffTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStaffTab(tab.id)}
                className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  active ? 'text-[#116b4c] bg-emerald-50' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#f3f6fc] text-[#182235]">
      {/* Left Sidebar — Matches Lead Pro CRM Enterprise Shell */}
      <aside className="w-64 shrink-0 bg-[#1e2235] text-slate-200 flex flex-col justify-between min-h-screen sticky top-0 h-screen border-r border-white/10">
        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 pb-4 border-b border-white/10">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
              <Package className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-base font-extrabold text-white tracking-tight truncate">
                {settings.storeTitle || 'Store Pro'}
              </div>
              <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                STATIONERY ENTERPRISE
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#363c57] text-white border border-white/15 shadow-sm'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-slate-200 border border-white/15">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Back to ERP Button */}
        <div className="p-4 border-t border-white/10">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-rose-600 text-white text-xs font-extrabold border border-white/15 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to ERP</span>
              <X className="h-3.5 w-3.5 opacity-80" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-6 lg:p-8 space-y-6 overflow-y-auto">
        {/* Top Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#182235]">
              {visibleNavItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Logged in as <strong>{activeUser.name}</strong> ({activeUser.role})
            </p>
          </div>
          {isAdmin && items.length === 0 && (
            <button
              type="button"
              onClick={handleLoadSamples}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1e2235] hover:bg-slate-800 text-white text-xs font-bold shadow-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Load Sample Stationery
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`px-4 py-3 rounded-xl text-sm font-semibold flex items-center justify-between ${
              feedback.kind === 'success'
                ? 'bg-[#e3f5e9] text-[#176b50] border border-[#176b50]/20'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 1. DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-2xl font-extrabold text-[#176b50]">{items.length}</div>
                <p className="text-xs font-semibold text-slate-500 mt-1">Stationery Types</p>
              </article>
              <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-2xl font-extrabold text-amber-600">{pendingCount}</div>
                <p className="text-xs font-semibold text-slate-500 mt-1">Pending Requests</p>
              </article>
              <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-2xl font-extrabold text-[#c07800]">{lowStockItems.length}</div>
                <p className="text-xs font-semibold text-slate-500 mt-1">Low Stock Items</p>
              </article>
              <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-2xl font-extrabold text-indigo-600">
                  ₹{totalPurchaseSpend.toLocaleString('en-IN')}
                </div>
                <p className="text-xs font-semibold text-slate-500 mt-1">Total Purchase Spend</p>
              </article>
            </section>

            {/* Staff quick request right from Dashboard */}
            {!isAdmin && (
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold">Quick Request Stationery</h2>
                    <p className="text-xs text-slate-500">Select quantities and submit to Admin</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className="text-xs font-bold text-indigo-600 hover:underline"
                  >
                    View My Requests ({myRequests.length})
                  </button>
                </div>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No stationery items available yet. Contact Admin.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {items.map((item) => (
                        <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-sm">{item.name}</span>
                            {item.stock <= item.minimum_stock && (
                              <span className="text-[10px] font-bold text-[#c07800] bg-amber-50 px-2 py-0.5 rounded-full">
                                Low
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            Available: <strong>{item.stock} {item.unit}</strong>
                          </div>
                          <NumericInput
                            type="number"
                            min={0}
                            max={item.stock}
                            placeholder="Quantity"
                            value={quantities[item.id] ?? ''}
                            onChange={(e) =>
                              setQuantities((p) => ({ ...p, [item.id]: e.target.value }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        placeholder="Optional note..."
                        value={requestNote}
                        onChange={(e) => setRequestNote(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleSubmitRequest}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#176b50] text-white text-sm font-bold"
                      >
                        <Send className="h-4 w-4" />
                        Submit Request
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Admin quick overview: Pending Requests + Low Stock */}
            {isAdmin && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">Pending Staff Requests</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('requests')}
                      className="text-xs font-bold text-indigo-600 hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {requests.filter((r) => r.status === 'pending').length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">No pending requests.</p>
                  ) : (
                    <div className="space-y-3">
                      {requests
                        .filter((r) => r.status === 'pending')
                        .slice(0, 5)
                        .map((req) => (
                          <div key={req.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">
                                Request #{req.request_no} · {req.staff_name}
                              </span>
                              {renderStatusBadge(req.status)}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {req.items.map((l, i) => (
                                <span key={i} className="text-[11px] bg-slate-100 px-2 py-0.5 rounded">
                                  {l.item_name}: <strong>{l.quantity} {l.unit}</strong>
                                </span>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleIssueRequest(req.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#176b50] text-white text-xs font-bold"
                              >
                                Approve & Issue
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectRequest(req.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#c0392b] text-white text-xs font-bold"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </section>

                <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">Low Stock Alerts</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('stock')}
                      className="text-xs font-bold text-indigo-600 hover:underline"
                    >
                      Manage Stock
                    </button>
                  </div>
                  {lowStockItems.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">All items are well stocked.</p>
                  ) : (
                    <div className="space-y-2">
                      {lowStockItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-200"
                        >
                          <div>
                            <div className="text-sm font-bold">{item.name}</div>
                            <div className="text-[11px] text-slate-500">
                              Min threshold: {item.minimum_stock} {item.unit}
                            </div>
                          </div>
                          <span className="text-xs font-extrabold text-[#c07800]">
                            {item.stock} {item.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* 2. STAFF MANAGEMENT */}
        {activeTab === 'staff' && isAdmin && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h2 className="text-base font-bold">Staff Stationery Usage Summary</h2>
              <p className="text-xs text-slate-500">
                Synced directly with ERP users ({erpState.users.length} accounts)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Staff Name</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Total Requests</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Issued Requests</th>
                    <th className="px-4 py-3">Total Units Issued</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffStats.map((row) => (
                    <tr key={row.user.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-[#182235]">{row.user.name}</td>
                      <td className="px-4 py-3">{row.user.role}</td>
                      <td className="px-4 py-3">{row.totalRequests}</td>
                      <td className="px-4 py-3 text-amber-600 font-bold">{row.pendingRequests}</td>
                      <td className="px-4 py-3 text-emerald-700 font-bold">{row.issuedRequests}</td>
                      <td className="px-4 py-3 font-bold">{row.totalIssuedQty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 3. ITEMS & CATEGORIES */}
        {activeTab === 'items' && isAdmin && (
          <div className="space-y-6">
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#182235]">
                    {editingItemId ? 'Edit Item' : 'Add Item'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Internal stationery master catalogue (Purchase Price only — not for sale)
                  </p>
                </div>
                {editingItemId && (
                  <button
                    type="button"
                    onClick={() => resetNewItemForm()}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleAddItem} className="space-y-5">
                {/* Top Row: Item Name *, Category, Unit */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Item Name *
                    </label>
                    <input
                      placeholder="Item Name *"
                      value={newItem.name}
                      onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-blue-600 mb-1">
                      Category
                    </label>
                    <select
                      value={categories.includes(newItem.category) ? newItem.category : (categories[0] || '')}
                      onChange={(e) => setNewItem((p) => ({ ...p, category: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-blue-500 text-sm bg-white font-medium"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Unit
                    </label>
                    <select
                      value={newItem.unit}
                      onChange={(e) =>
                        setNewItem((p) => ({ ...p, unit: e.target.value as StationeryUnit }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 text-blue-700 font-bold text-sm"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Item Code + Assign Code */}
                <div className="max-w-xs">
                  <div className="flex items-center rounded-xl border border-slate-300 px-3 py-1.5 bg-white">
                    <input
                      placeholder="Item Code"
                      value={newItem.item_code}
                      onChange={(e) => setNewItem((p) => ({ ...p, item_code: e.target.value }))}
                      className="flex-1 text-sm bg-transparent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const code = `STN-${String(items.length + 1).padStart(3, '0')}`;
                        setNewItem((p) => ({ ...p, item_code: code }));
                      }}
                      className="px-3 py-1 rounded-full bg-sky-100 hover:bg-sky-200 text-sky-700 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Assign Code
                    </button>
                  </div>
                </div>

                {/* Pricing / Stock Sub-tabs (Purchase Price Only — No Sale Price) */}
                <div className="border-b border-slate-200 flex gap-6">
                  <button
                    type="button"
                    onClick={() => setAddItemSubTab('pricing')}
                    className={`pb-2.5 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                      addItemSubTab === 'pricing'
                        ? 'border-rose-500 text-rose-600'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Pricing
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddItemSubTab('stock')}
                    className={`pb-2.5 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                      addItemSubTab === 'stock'
                        ? 'border-rose-500 text-rose-600'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Stock
                  </button>
                </div>

                {addItemSubTab === 'pricing' && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="text-sm font-bold text-[#182235]">Purchase Price</div>
                    <div className="max-w-xs">
                      <NumericInput
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Purchase Price (₹)"
                        value={newItem.purchase_price}
                        onChange={(e) =>
                          setNewItem((p) => ({ ...p, purchase_price: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>
                )}

                {addItemSubTab === 'stock' && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Opening Stock
                      </label>
                      <NumericInput
                        type="number"
                        min={0}
                        placeholder="Opening stock"
                        value={newItem.stock}
                        onChange={(e) => setNewItem((p) => ({ ...p, stock: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Minimum Stock Alert Level
                      </label>
                      <NumericInput
                        type="number"
                        min={0}
                        placeholder="Minimum stock"
                        value={newItem.minimum_stock}
                        onChange={(e) =>
                          setNewItem((p) => ({ ...p, minimum_stock: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={() => resetNewItemForm()}
                      className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#176b50] hover:opacity-90 text-white text-sm font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    {editingItemId ? 'Update Item' : 'Save Item'}
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h2 className="text-base font-bold">Categories</h2>
              <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md">
                <input
                  placeholder="New category name..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1e2235] text-white text-xs font-bold"
                >
                  Add Category
                </button>
              </form>
              <div className="flex flex-wrap gap-2 pt-1">
                {categories.map((cat) => {
                  const count = items.filter((i) => (i.category || 'Desk Supplies') === cat).length;
                  const isEditingThisCat = editingCat === cat;
                  if (isEditingThisCat) {
                    return (
                      <div
                        key={cat}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-indigo-300"
                      >
                        <input
                          value={editingCatVal}
                          onChange={(e) => setEditingCatVal(e.target.value)}
                          className="w-36 px-2 py-0.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = renameStationeryCategory(cat, editingCatVal);
                            if (!res.ok || !res.nextState) {
                              setFeedback({ kind: 'error', text: res.error || 'Could not rename category.' });
                              return;
                            }
                            onErpStateUpdated(res.nextState);
                            setEditingCat(null);
                            setFeedback({ kind: 'success', text: `Category renamed to "${editingCatVal.trim()}"` });
                          }}
                          className="px-2 py-0.5 rounded-lg bg-[#176b50] text-white text-[11px] font-bold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="px-2 py-0.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    );
                  }
                  return (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
                    >
                      <span>{cat} ({count})</span>
                      <button
                        type="button"
                        title="Rename category"
                        onClick={() => {
                          setEditingCat(cat);
                          setEditingCatVal(cat);
                        }}
                        className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          title="Delete category"
                          onClick={() => {
                            const res = deleteStationeryCategory(cat);
                            if (!res.ok || !res.nextState) {
                              setFeedback({ kind: 'error', text: res.error || 'Could not delete category.' });
                              return;
                            }
                            onErpStateUpdated(res.nextState);
                            setFeedback({ kind: 'success', text: `Deleted category "${cat}"` });
                          }}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </section>

            {/* All Stationery Items (Edit / Delete / Purchase) */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">Manage Stationery Items ({items.length})</h2>
                  <p className="text-xs text-slate-500">Edit item name, category, unit, minimum stock, or record a purchase</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('purchases')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#176b50] hover:opacity-90 text-white text-xs font-bold"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Purchase Management →
                </button>
              </div>
              {items.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">No items added yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isEditing = editingItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                          isEditing ? 'bg-emerald-50/70' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <strong className="text-sm text-[#182235]">{item.name}</strong>
                          {item.item_code && (
                            <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-mono text-[11px] border border-sky-200">
                              {item.item_code}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {item.category || 'Desk Supplies'}
                          </span>
                          <span className="text-slate-500">
                            Stock: <strong>{item.stock} {item.unit}</strong> · Min: {item.minimum_stock}
                            {item.purchase_price ? ` · Purchase: ₹${item.purchase_price.toLocaleString('en-IN')}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPurchaseForm((p) => ({
                                ...p,
                                item_id: item.id,
                                unit_cost: item.purchase_price ? String(item.purchase_price) : p.unit_cost,
                              }));
                              setActiveTab('purchases');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#176b50] font-bold border border-emerald-200"
                          >
                            <ShoppingCart className="h-3 w-3" /> + Purchase
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItemId(item.id);
                              setNewItem({
                                name: item.name,
                                item_code: item.item_code || '',
                                category: item.category || categories[0] || 'Desk Supplies',
                                unit: item.unit,
                                purchase_price: item.purchase_price ? String(item.purchase_price) : '',
                                stock: String(item.stock),
                                minimum_stock: String(item.minimum_stock),
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = deleteStationeryItem(item.id);
                              if (!res.ok || !res.nextState) {
                                setFeedback({ kind: 'error', text: res.error || 'Could not delete item.' });
                                return;
                              }
                              onErpStateUpdated(res.nextState);
                              setFeedback({ kind: 'success', text: `Deleted "${item.name}"` });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 4. STATIONERY REQUESTS */}
        {activeTab === 'requests' && (
          <div className="space-y-6">
            {!isAdmin && (
              <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h2 className="text-base font-bold">New Stationery Request</h2>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-500">No items available yet.</p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {items.map((item) => (
                        <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                          <div className="font-bold text-sm">{item.name}</div>
                          <div className="text-xs text-slate-500">
                            Available: <strong>{item.stock} {item.unit}</strong>
                          </div>
                          <NumericInput
                            type="number"
                            min={0}
                            max={item.stock}
                            placeholder="Quantity"
                            value={quantities[item.id] ?? ''}
                            onChange={(e) =>
                              setQuantities((p) => ({ ...p, [item.id]: e.target.value }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        placeholder="Optional note..."
                        value={requestNote}
                        onChange={(e) => setRequestNote(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleSubmitRequest}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#176b50] text-white text-sm font-bold"
                      >
                        <Send className="h-4 w-4" /> Submit Request
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'pending', 'issued', 'rejected'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRequestFilter(f)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border ${
                    requestFilter === f
                      ? 'bg-[#1e2235] text-white border-[#1e2235]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredRequests.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                No matching stationery requests.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => (
                  <article
                    key={req.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-bold text-sm">Request #{req.request_no}</h3>
                        {renderStatusBadge(req.status)}
                      </div>
                      <span className="text-xs text-slate-500">
                        {new Date(req.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Staff: <strong className="text-[#182235]">{req.staff_name}</strong>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {req.items.map((line, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs">
                          {line.item_name}: <strong>{line.quantity} {line.unit}</strong>
                        </span>
                      ))}
                    </div>
                    {req.note && <p className="text-xs text-slate-500">Note: {req.note}</p>}
                    {isAdmin && req.status === 'pending' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleIssueRequest(req.id)}
                          className="px-4 py-2 rounded-xl bg-[#176b50] text-white text-xs font-bold"
                        >
                          Approve & Issue
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectRequest(req.id)}
                          className="px-4 py-2 rounded-xl bg-[#c0392b] text-white text-xs font-bold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. PURCHASE MANAGEMENT */}
        {activeTab === 'purchases' && isAdmin && (
          <div className="space-y-6">
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">Record Stationery Purchase</h2>
                  <p className="text-[11px] text-slate-500">
                    Select from Master Catalogue (Items &amp; Categories). Only received purchases increase stock.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('items')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition-colors"
                >
                  <Box className="h-3.5 w-3.5" />
                  Master Catalogue
                </button>
              </div>

              <form onSubmit={handleRecordPurchase} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                <select
                  required
                  value={purchaseForm.item_id}
                  onChange={(e) => {
                    const chosen = items.find((i) => i.id === e.target.value);
                    setPurchaseForm((p) => ({
                      ...p,
                      item_id: e.target.value,
                      unit_cost: chosen?.purchase_price ? String(chosen.purchase_price) : p.unit_cost,
                    }));
                  }}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Select from Master Catalogue...</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.unit}) — Stock: {i.stock}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Invoice / Bill No. (Optional)"
                  value={purchaseForm.bill_no}
                  onChange={(e) => setPurchaseForm((p) => ({ ...p, bill_no: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <NumericInput
                  type="number"
                  min={1}
                  required
                  placeholder="Qty"
                  value={purchaseForm.quantity}
                  onChange={(e) => setPurchaseForm((p) => ({ ...p, quantity: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <NumericInput
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  placeholder="Unit Cost (₹)"
                  value={purchaseForm.unit_cost}
                  onChange={(e) => setPurchaseForm((p) => ({ ...p, unit_cost: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  placeholder="Supplier Name"
                  value={purchaseForm.supplier}
                  onChange={(e) => setPurchaseForm((p) => ({ ...p, supplier: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <div className="sm:col-span-6 flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => submitPurchase('draft')}
                    className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
                  >
                    Save as Draft (No Stock Change)
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#176b50] hover:opacity-90 text-white text-xs font-bold"
                  >
                    Receive &amp; Update Stock
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold">Purchase History ({purchases.length})</h2>
                <span className="text-xs font-bold text-indigo-600">
                  Received Spend: ₹{totalPurchaseSpend.toLocaleString('en-IN')}
                </span>
              </div>
              {purchases.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">No purchases recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                      <tr>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Invoice No.</th>
                        <th className="px-4 py-3">Item</th>
                        <th className="px-4 py-3">Supplier</th>
                        <th className="px-4 py-3">Qty</th>
                        <th className="px-4 py-3">Unit Cost</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchases.map((p) => {
                        const isDraft = p.status === 'draft';
                        const isEditing = editingPurchaseId === p.id;
                        if (isEditing) {
                          return (
                            <tr key={p.id} className="bg-slate-50">
                              <td className="px-4 py-3 text-slate-500">
                                {new Date(p.purchased_at).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  value={editingPurchaseForm.bill_no}
                                  onChange={(e) =>
                                    setEditingPurchaseForm((prev) => ({
                                      ...prev,
                                      bill_no: e.target.value,
                                    }))
                                  }
                                  placeholder="Invoice No."
                                  className="w-24 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={editingPurchaseForm.item_id}
                                  onChange={(e) =>
                                    setEditingPurchaseForm((prev) => ({
                                      ...prev,
                                      item_id: e.target.value,
                                    }))
                                  }
                                  className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                                >
                                  {items.map((i) => (
                                    <option key={i.id} value={i.id}>
                                      {i.name} ({i.unit})
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  value={editingPurchaseForm.supplier}
                                  onChange={(e) =>
                                    setEditingPurchaseForm((prev) => ({
                                      ...prev,
                                      supplier: e.target.value,
                                    }))
                                  }
                                  className="w-28 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <NumericInput
                                  type="number"
                                  min={1}
                                  value={editingPurchaseForm.quantity}
                                  onChange={(e) =>
                                    setEditingPurchaseForm((prev) => ({
                                      ...prev,
                                      quantity: e.target.value,
                                    }))
                                  }
                                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <NumericInput
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={editingPurchaseForm.unit_cost}
                                  onChange={(e) =>
                                    setEditingPurchaseForm((prev) => ({
                                      ...prev,
                                      unit_cost: e.target.value,
                                    }))
                                  }
                                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                                />
                              </td>
                              <td className="px-4 py-3 font-bold text-emerald-700">
                                ₹{(
                                  (Number(editingPurchaseForm.quantity) || 0) *
                                  (Number(editingPurchaseForm.unit_cost) || 0)
                                ).toLocaleString('en-IN')}
                              </td>
                              <td className="px-4 py-3">
                                {isDraft ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                    Draft
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                                    Received
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = updateStationeryPurchase(p.id, {
                                        item_id: editingPurchaseForm.item_id,
                                        quantity: Number(editingPurchaseForm.quantity),
                                        unit_cost: Number(editingPurchaseForm.unit_cost),
                                        supplier: editingPurchaseForm.supplier,
                                        bill_no: editingPurchaseForm.bill_no,
                                      });
                                      if (!res.ok || !res.nextState) {
                                        setFeedback({
                                          kind: 'error',
                                          text: res.error || 'Could not update purchase.',
                                        });
                                        return;
                                      }
                                      onErpStateUpdated(res.nextState);
                                      setEditingPurchaseId(null);
                                      setFeedback({
                                        kind: 'success',
                                        text: isDraft
                                          ? 'Draft purchase updated!'
                                          : 'Purchase updated and stock adjusted!',
                                      });
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-[#176b50] text-white text-xs font-bold"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPurchaseId(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        }
                        return (
                          <tr key={p.id}>
                            <td className="px-4 py-3 text-slate-500">
                              {new Date(p.purchased_at).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                              {p.bill_no || '-'}
                            </td>
                            <td className="px-4 py-3 font-bold">{p.item_name}</td>
                            <td className="px-4 py-3">{p.supplier}</td>
                            <td className="px-4 py-3">
                              {isDraft ? p.quantity : `+${p.quantity}`} {p.unit}
                            </td>
                            <td className="px-4 py-3">₹{p.unit_cost.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 font-bold text-emerald-700">
                              ₹{p.total_cost.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3">
                              {isDraft ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                  Draft
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                                  Received
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                {isDraft && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = receiveStationeryPurchase(p.id);
                                      if (!res.ok || !res.nextState) {
                                        setFeedback({
                                          kind: 'error',
                                          text: res.error || 'Could not receive purchase.',
                                        });
                                        return;
                                      }
                                      onErpStateUpdated(res.nextState);
                                      setFeedback({
                                        kind: 'success',
                                        text: 'Purchase marked Received and stock increased!',
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#176b50] text-white font-bold"
                                  >
                                    <CheckCircle2 className="h-3 w-3" /> Receive
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPurchaseId(p.id);
                                    setEditingPurchaseForm({
                                      item_id: p.item_id,
                                      quantity: String(p.quantity),
                                      unit_cost: String(p.unit_cost),
                                      supplier: p.supplier,
                                      bill_no: p.bill_no || '',
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                                >
                                  <Pencil className="h-3 w-3" /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = deleteStationeryPurchase(p.id);
                                    if (!res.ok || !res.nextState) {
                                      setFeedback({
                                        kind: 'error',
                                        text: res.error || 'Could not delete purchase.',
                                      });
                                      return;
                                    }
                                    onErpStateUpdated(res.nextState);
                                    setFeedback({
                                      kind: 'success',
                                      text: isDraft
                                        ? 'Draft purchase deleted!'
                                        : 'Purchase deleted and stock adjusted!',
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
                                >
                                  <Trash2 className="h-3 w-3" /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* 6. STOCK MANAGEMENT */}
        {activeTab === 'stock' && (
          <div className="space-y-4">
            {isAdmin && (
              <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#182235]">Save Stock Entry</h2>
                    <p className="text-[11px] text-slate-500">
                      Stock increases automatically · Same entry appears in Purchase Management history
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Automatically recorded in Purchase Management
                  </span>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = recordStationeryPurchase({
                      item_id: stockEntryForm.item_id,
                      quantity: Number(stockEntryForm.quantity),
                      unit_cost: Number(stockEntryForm.unit_cost) || 0,
                      supplier: stockEntryForm.supplier || 'Stock Entry',
                      bill_no: stockEntryForm.bill_no.trim() || `STK-${String(Date.now()).slice(-6)}`,
                      status: 'received',
                    });
                    if (!res.ok || !res.nextState) {
                      setFeedback({ kind: 'error', text: res.error || 'Could not save stock entry.' });
                      return;
                    }
                    onErpStateUpdated(res.nextState);
                    setStockEntryForm({ item_id: '', quantity: '', unit_cost: '', supplier: '', bill_no: '' });
                    setFeedback({
                      kind: 'success',
                      text: 'Stock entry saved! Stock increased & automatically recorded in Purchase History.',
                    });
                  }}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-2.5"
                >
                  <select
                    required
                    value={stockEntryForm.item_id}
                    onChange={(e) => {
                      const chosen = items.find((i) => i.id === e.target.value);
                      setStockEntryForm((p) => ({
                        ...p,
                        item_id: e.target.value,
                        unit_cost: chosen?.purchase_price ? String(chosen.purchase_price) : p.unit_cost,
                      }));
                    }}
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Select Item from Master Catalogue...</option>
                    {items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit}) — Stock: {i.stock}
                      </option>
                    ))}
                  </select>
                  <NumericInput
                    type="number"
                    min={1}
                    required
                    placeholder="Add Qty"
                    value={stockEntryForm.quantity}
                    onChange={(e) => setStockEntryForm((p) => ({ ...p, quantity: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <NumericInput
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Unit Cost (₹)"
                    value={stockEntryForm.unit_cost}
                    onChange={(e) => setStockEntryForm((p) => ({ ...p, unit_cost: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    placeholder="Invoice No. (Optional)"
                    value={stockEntryForm.bill_no}
                    onChange={(e) => setStockEntryForm((p) => ({ ...p, bill_no: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    placeholder="Supplier (Optional)"
                    value={stockEntryForm.supplier}
                    onChange={(e) => setStockEntryForm((p) => ({ ...p, supplier: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-6 w-full py-3 rounded-xl bg-[#116b4c] hover:bg-[#0e5a3f] text-white text-sm font-extrabold flex flex-col items-center justify-center transition-colors cursor-pointer"
                  >
                    <span>SAVE STOCK ENTRY</span>
                    <span className="text-[11px] font-normal text-emerald-100">
                      Stock increases automatically &amp; records in Purchase History
                    </span>
                  </button>
                </form>
              </section>
            )}

            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  placeholder="Search stationery stock..."
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <select
                value={stockCategoryFilter}
                onChange={(e) => setStockCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {filteredStockItems.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                No matching stationery items found.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredStockItems.map((item) => {
                  const isLow = item.stock <= item.minimum_stock;
                  const isEditing = editingStockId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3.5 rounded-2xl border border-slate-200 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <strong className="text-sm">{item.name}</strong>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {item.category || 'Desk Supplies'}
                        </span>
                        {isLow && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#c07800] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            <AlertTriangle className="h-3 w-3" /> LOW STOCK (Min {item.minimum_stock})
                          </span>
                        )}
                        {(item.damage_pending || 0) > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                            Damage Pending: {item.damage_pending} {item.unit} (Usable: {getUsableStationeryStock(item)})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {isAdmin && isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <NumericInput
                              type="number"
                              min={0}
                              value={editingStockVal}
                              onChange={(e) => setEditingStockVal(e.target.value)}
                              className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveStock(item.id)}
                              className="px-3 py-1 rounded-lg bg-[#176b50] text-white text-xs font-bold"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStockId(null)}
                              className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-sm font-bold text-slate-700">
                              {item.stock} {item.unit}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStockId(item.id);
                                  setEditingStockVal(String(item.stock));
                                }}
                                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                              >
                                Update Stock
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 6B. DAMAGE MANAGEMENT (5 REQUIRED SCREENS) */}
        {activeTab === 'damage' && isAdmin && (
          <div className="space-y-6">
            {/* 5 Screen Switcher */}
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'reports', label: `1. Damage Reports (${damageReports.length})` },
                { id: 'pending', label: `2. Pending Verification (${pendingDamageReports.length})` },
                { id: 'approved', label: `3. Approved Damage History (${approvedDamageReports.length})` },
                { id: 'rejected', label: `4. Rejected Reports (${rejectedDamageReports.length})` },
                { id: 'summary', label: '5. Damage Summary Report' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDamageSubTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    damageSubTab === tab.id
                      ? 'bg-[#1e2235] text-white border-[#1e2235]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* SCREEN 1: DAMAGE REPORTS */}
            {damageSubTab === 'reports' && (
              <div className="space-y-6">
                <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div>
                    <h2 className="text-base font-bold">Submit Damage Report</h2>
                    <p className="text-xs text-slate-500">
                      Reported pieces become <strong>Damage Pending</strong> immediately and cannot be issued to staff.
                    </p>
                  </div>
                  <form onSubmit={handleSubmitDamageReport} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                    <select
                      required
                      value={damageForm.item_id}
                      onChange={(e) => setDamageForm((p) => ({ ...p, item_id: e.target.value }))}
                      className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Select Item...</option>
                      {items.map((i) => {
                        const usable = getUsableStationeryStock(i);
                        return (
                          <option key={i.id} value={i.id} disabled={usable <= 0}>
                            {i.name} ({i.unit}){usable <= 0 ? ' — Out of Stock' : ''}
                          </option>
                        );
                      })}
                    </select>
                    <NumericInput
                      type="number"
                      min={1}
                      required
                      placeholder="Qty"
                      value={damageForm.quantity}
                      onChange={(e) => setDamageForm((p) => ({ ...p, quantity: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={damageForm.reported_date}
                      onChange={(e) => setDamageForm((p) => ({ ...p, reported_date: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      placeholder="Note (Optional)"
                      value={damageForm.note}
                      onChange={(e) => setDamageForm((p) => ({ ...p, note: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Report Damage
                    </button>
                  </form>
                </section>

                <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 border-b border-slate-200">
                    <h2 className="text-base font-bold">All Damage Reports ({damageReports.length})</h2>
                  </div>
                  {damageReports.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">No damage reports recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                          <tr>
                            <th className="px-4 py-3">Report #</th>
                            <th className="px-4 py-3">Item</th>
                            <th className="px-4 py-3">Reported By</th>
                            <th className="px-4 py-3">Reported Qty</th>
                            <th className="px-4 py-3">Reported Date</th>
                            <th className="px-4 py-3">Verified Date</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {damageReports.map((d) => (
                            <tr key={d.id}>
                              <td className="px-4 py-3 font-bold">#{d.report_no}</td>
                              <td className="px-4 py-3 font-bold">{d.item_name}</td>
                              <td className="px-4 py-3">{d.reported_by_name}</td>
                              <td className="px-4 py-3">{d.reported_qty} {d.unit}</td>
                              <td className="px-4 py-3 text-slate-500">{new Date(d.reported_date).toLocaleDateString()}</td>
                              <td className="px-4 py-3 text-slate-500">
                                {d.verified_date ? new Date(d.verified_date).toLocaleDateString() : '-'}
                              </td>
                              <td className="px-4 py-3 capitalize font-bold">{d.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* SCREEN 2: PENDING DAMAGE VERIFICATION */}
            {damageSubTab === 'pending' && (
              <div className="space-y-3">
                {pendingDamageReports.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                    No pending damage reports awaiting verification.
                  </div>
                ) : (
                  pendingDamageReports.map((d) => {
                    const confirmQty = verifyQtyMap[d.id] ?? String(d.reported_qty);
                    return (
                      <article
                        key={d.id}
                        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="font-extrabold text-sm">Report #{d.report_no} · {d.item_name}</span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                              Damage Pending: {d.reported_qty} {d.unit}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">
                            Reported: {new Date(d.reported_date).toLocaleDateString()} by {d.reported_by_name}
                          </span>
                        </div>

                        {d.note && <p className="text-xs text-slate-600">Note: {d.note}</p>}
                        {d.photo_data_url && (
                          <img
                            src={d.photo_data_url}
                            alt="Damage reference"
                            className="max-h-36 rounded-xl border border-slate-200"
                          />
                        )}

                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-2">
                            <label className="text-xs font-bold text-slate-600">
                              Confirmed Damaged Qty (0–{d.reported_qty}):
                            </label>
                            <NumericInput
                              type="number"
                              min={0}
                              max={d.reported_qty}
                              value={confirmQty}
                              onChange={(e) =>
                                setVerifyQtyMap((p) => ({ ...p, [d.id]: e.target.value }))
                              }
                              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = verifyStationeryDamageReport(d.id, {
                                decision: 'confirm_damaged',
                                confirmed_damaged_qty: Number(confirmQty),
                              });
                              if (!res.ok || !res.nextState) {
                                setFeedback({ kind: 'error', text: res.error || 'Verification failed.' });
                                return;
                              }
                              onErpStateUpdated(res.nextState);
                              setFeedback({
                                kind: 'success',
                                text: `Verified #${d.report_no}: ${Number(confirmQty)} deducted, ${d.reported_qty - Number(confirmQty)} returned to usable stock.`,
                              });
                            }}
                            className="px-3.5 py-2 rounded-xl bg-[#176b50] text-white text-xs font-bold cursor-pointer"
                          >
                            Confirm Damaged
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = verifyStationeryDamageReport(d.id, { decision: 'usable' });
                              if (!res.ok || !res.nextState) {
                                setFeedback({ kind: 'error', text: res.error || 'Verification failed.' });
                                return;
                              }
                              onErpStateUpdated(res.nextState);
                              setFeedback({
                                kind: 'success',
                                text: `All ${d.reported_qty} ${d.unit} marked Usable After Inspection and returned to stock!`,
                              });
                            }}
                            className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Usable After Inspection
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = verifyStationeryDamageReport(d.id, { decision: 'reject' });
                              if (!res.ok || !res.nextState) {
                                setFeedback({ kind: 'error', text: res.error || 'Rejection failed.' });
                                return;
                              }
                              onErpStateUpdated(res.nextState);
                              setFeedback({
                                kind: 'success',
                                text: `Damage Report #${d.report_no} rejected and stock released.`,
                              });
                            }}
                            className="px-3.5 py-2 rounded-xl bg-[#c0392b] text-white text-xs font-bold cursor-pointer"
                          >
                            Reject Damage Report
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            )}

            {/* SCREEN 3: APPROVED DAMAGE HISTORY */}
            {damageSubTab === 'approved' && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                  <h2 className="text-base font-bold">Approved &amp; Verified Damage History</h2>
                </div>
                {approvedDamageReports.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">No verified damage reports yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                        <tr>
                          <th className="px-4 py-3">Report #</th>
                          <th className="px-4 py-3">Item</th>
                          <th className="px-4 py-3">Reported</th>
                          <th className="px-4 py-3">Confirmed Damaged</th>
                          <th className="px-4 py-3">Returned Usable</th>
                          <th className="px-4 py-3">Reported Date</th>
                          <th className="px-4 py-3">Verified Date</th>
                          <th className="px-4 py-3">Time to Verify</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {approvedDamageReports.map((d) => (
                          <tr key={d.id}>
                            <td className="px-4 py-3 font-bold">#{d.report_no}</td>
                            <td className="px-4 py-3 font-bold">{d.item_name}</td>
                            <td className="px-4 py-3">{d.reported_qty} {d.unit}</td>
                            <td className="px-4 py-3 font-bold text-rose-700">-{d.confirmed_damaged_qty} {d.unit}</td>
                            <td className="px-4 py-3 font-bold text-emerald-700">+{d.usable_returned_qty} {d.unit}</td>
                            <td className="px-4 py-3 text-slate-500">{new Date(d.reported_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-slate-500">
                              {d.verified_date ? new Date(d.verified_date).toLocaleDateString() : '-'}
                            </td>
                            <td className="px-4 py-3 font-semibold text-indigo-600">
                              {formatVerificationDuration(d.reported_date, d.verified_date)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* SCREEN 4: REJECTED DAMAGE REPORTS */}
            {damageSubTab === 'rejected' && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                  <h2 className="text-base font-bold">Rejected Damage Reports</h2>
                </div>
                {rejectedDamageReports.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">No rejected damage reports.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                        <tr>
                          <th className="px-4 py-3">Report #</th>
                          <th className="px-4 py-3">Item</th>
                          <th className="px-4 py-3">Reported By</th>
                          <th className="px-4 py-3">Qty</th>
                          <th className="px-4 py-3">Reported Date</th>
                          <th className="px-4 py-3">Rejected Date</th>
                          <th className="px-4 py-3">Reviewer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rejectedDamageReports.map((d) => (
                          <tr key={d.id}>
                            <td className="px-4 py-3 font-bold">#{d.report_no}</td>
                            <td className="px-4 py-3 font-bold">{d.item_name}</td>
                            <td className="px-4 py-3">{d.reported_by_name}</td>
                            <td className="px-4 py-3">{d.reported_qty} {d.unit}</td>
                            <td className="px-4 py-3 text-slate-500">{new Date(d.reported_date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-slate-500">
                              {d.verified_date ? new Date(d.verified_date).toLocaleDateString() : '-'}
                            </td>
                            <td className="px-4 py-3">{d.verified_by_name || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* SCREEN 5: DAMAGE SUMMARY REPORT */}
            {damageSubTab === 'summary' && (
              <div className="space-y-6">
                <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="text-2xl font-extrabold text-[#182235]">
                      {damageReports.reduce((s, d) => s + d.reported_qty, 0)}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Total Reported Units</p>
                  </article>
                  <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="text-2xl font-extrabold text-amber-600">
                      {pendingDamageReports.reduce((s, d) => s + d.reported_qty, 0)}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Currently Damage Pending</p>
                  </article>
                  <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="text-2xl font-extrabold text-rose-700">
                      {approvedDamageReports.reduce((s, d) => s + d.confirmed_damaged_qty, 0)}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Confirmed Damaged (Deducted)</p>
                  </article>
                  <article className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="text-2xl font-extrabold text-emerald-700">
                      {approvedDamageReports.reduce((s, d) => s + d.usable_returned_qty, 0)}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1">Returned to Usable Stock</p>
                  </article>
                </section>
              </div>
            )}
          </div>
        )}

        {/* 7. REPORTS & ANALYTICS */}
        {activeTab === 'reports' && isAdmin && (
          <div className="space-y-5">
            {/* 2-Section Switcher Bar (matching Main Reports Pattern) */}
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStationeryReportSection('dashboard')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    stationeryReportSection === 'dashboard'
                      ? 'bg-[#0b2343] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  1. Report Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setStationeryReportSection('center')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    stationeryReportSection === 'center'
                      ? 'bg-[#0b2343] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  2. Report Center
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                  {stationeryDateRange.label}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                  Live Data
                </span>
              </div>
            </div>

            {stationeryReportSection === 'dashboard' && (
              <div className="space-y-6">
            {/* Overall Expenditure & Comparison Header */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#182235]">
                    Overall Expenditure &amp; Comparison
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Purchase expenditure vs Current stock value vs Staff consumption &amp; Damage loss
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                    <span className="text-xs font-bold text-slate-600">Staff View:</span>
                    <select
                      value={reportStaffFilter}
                      onChange={(e) => setReportStaffFilter(e.target.value)}
                      className="text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="ALL">All Staff ({(erpState.users || []).length})</option>
                      {(erpState.users || []).map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                    const headers = [
                      'Category',
                      'Items',
                      'Stock Units',
                      'Purchase Spend (INR)',
                      'Stock Value (INR)',
                      'Issued Consumption (INR)',
                      'Damage Loss (INR)',
                    ];
                    const rows = expenditureAnalytics.categoryComparison.map((c) => [
                      c.category,
                      c.itemCount,
                      c.stockUnits,
                      c.purchaseSpend.toFixed(2),
                      c.stockValue.toFixed(2),
                      c.issuedValue.toFixed(2),
                      c.damageValue.toFixed(2),
                    ]);
                    const csv = [
                      headers.join(','),
                      ...rows.map((r) =>
                        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
                      ),
                    ].join('\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `Stationery_Expenditure_Comparison_${new Date().toISOString().slice(0, 10)}.csv`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export Comparison CSV
                </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                  <div className="text-[11px] font-bold text-indigo-700">Total Purchase Expenditure</div>
                  <div className="text-xl font-black font-mono text-indigo-900 mt-1">
                    ₹{expenditureAnalytics.totalPurchaseExpenditure.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-indigo-700 mt-0.5">
                    {purchases.length} purchase entries
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[11px] font-bold text-emerald-700">Current Stock Value</div>
                  <div className="text-xl font-black font-mono text-emerald-900 mt-1">
                    ₹{expenditureAnalytics.totalStockValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    {items.reduce((s, i) => s + i.stock, 0)} units in store
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[11px] font-bold text-amber-700">Staff Issued Expenditure</div>
                  <div className="text-xl font-black font-mono text-amber-900 mt-1">
                    ₹{expenditureAnalytics.totalIssuedValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-amber-700 mt-0.5">
                    {expenditureAnalytics.issuedRequestsCount} issued requests
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-[11px] font-bold text-rose-700">Damage Loss Value</div>
                  <div className="text-xl font-black font-mono text-rose-900 mt-1">
                    ₹{expenditureAnalytics.totalDamageLossValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-rose-700 mt-0.5">
                    {expenditureAnalytics.damageReportsCount} verified damage reports
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Month-over-Month Expenditure Comparison */}
              <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h2 className="text-base font-bold">Monthly Expenditure Comparison</h2>
                {expenditureAnalytics.monthlyComparison.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No purchase expenditure recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(() => {
                      const maxSpend = Math.max(
                        1,
                        ...expenditureAnalytics.monthlyComparison.map((m) => m.spend)
                      );
                      return expenditureAnalytics.monthlyComparison.map((m) => {
                        const pct = Math.round((m.spend / maxSpend) * 100);
                        return (
                          <div
                            key={m.month}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="font-extrabold text-[#182235]">{m.month}</span>
                                <span className="text-slate-500 ml-2">({m.count} purchases)</span>
                              </div>
                              <div className="flex items-center gap-2 font-mono">
                                {m.deltaPct !== null && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      m.delta > 0
                                        ? 'bg-rose-100 text-rose-700'
                                        : m.delta < 0
                                          ? 'bg-emerald-100 text-emerald-700'
                                          : 'bg-slate-200 text-slate-600'
                                    }`}
                                  >
                                    {m.delta >= 0 ? '+' : ''}
                                    {m.deltaPct.toFixed(1)}% vs prev
                                  </span>
                                )}
                                <strong className="text-indigo-700">
                                  ₹{m.spend.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </strong>
                              </div>
                            </div>
                            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-indigo-600"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </section>

              {/* Staff-Wise Expenditure Comparison */}
              <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h2 className="text-base font-bold">Staff Consumption Expenditure Comparison</h2>
                {expenditureAnalytics.staffComparison.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No issued staff requests recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(() => {
                      const maxStaffVal = Math.max(
                        1,
                        ...expenditureAnalytics.staffComparison.map((s) => s.issuedValue)
                      );
                      return expenditureAnalytics.staffComparison.map((st) => {
                        const pct = Math.round((st.issuedValue / maxStaffVal) * 100);
                        const isSelected = reportStaffFilter === st.staffId;
                        return (
                          <div
                            key={st.staffId}
                            className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                              isSelected
                                ? 'bg-amber-50 border-amber-300'
                                : 'bg-slate-50 border-slate-100'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="font-extrabold text-[#182235]">{st.staffName}</span>
                                <span className="text-slate-500 ml-2">
                                  {st.issuedRequestsCount} reqs · {st.issuedUnits} units
                                </span>
                              </div>
                              <strong className="font-mono text-amber-700">
                                ₹{st.issuedValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </strong>
                            </div>
                            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </section>
            </div>

            {/* Category-Wise Expenditure & Stock Comparison */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h2 className="text-base font-bold">Category-Wise Expenditure &amp; Stock Comparison</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5 text-right">Items / Units</th>
                      <th className="px-3 py-2.5 text-right">Purchase Spend (₹)</th>
                      <th className="px-3 py-2.5 text-right">Stock Value (₹)</th>
                      <th className="px-3 py-2.5 text-right">Issued Value (₹)</th>
                      <th className="px-3 py-2.5 text-right">Damage Loss (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenditureAnalytics.categoryComparison.map((cat) => (
                      <tr key={cat.category} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-bold text-[#182235]">{cat.category}</td>
                        <td className="px-3 py-2.5 text-right text-slate-600">
                          {cat.itemCount} items · <strong>{cat.stockUnits}</strong> units
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-indigo-700">
                          ₹{cat.purchaseSpend.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                          ₹{cat.stockValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-amber-700">
                          ₹{cat.issuedValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-rose-700">
                          ₹{cat.damageValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Request & Issue Breakdown */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h2 className="text-base font-bold">Request &amp; Issue Breakdown</h2>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-xl font-extrabold text-amber-700">
                    {requests.filter((r) => r.status === 'pending' && (reportStaffFilter === 'ALL' || r.staff_id === reportStaffFilter)).length}
                  </div>
                  <div className="text-[11px] font-bold text-amber-800 mt-1">Pending</div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xl font-extrabold text-emerald-700">
                    {requests.filter((r) => r.status === 'issued' && (reportStaffFilter === 'ALL' || r.staff_id === reportStaffFilter)).length}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-800 mt-1">Issued</div>
                </div>
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-xl font-extrabold text-rose-700">
                    {requests.filter((r) => r.status === 'rejected' && (reportStaffFilter === 'ALL' || r.staff_id === reportStaffFilter)).length}
                  </div>
                  <div className="text-[11px] font-bold text-rose-800 mt-1">Rejected</div>
                </div>
              </div>
            </section>
              </div>
            )}

            {stationeryReportSection === 'center' && (() => {
              const reportDefs: Array<{
                id: 'purchases' | 'stock' | 'requests' | 'damage' | 'category';
                title: string;
                subtitle: string;
              }> = [
                {
                  id: 'purchases',
                  title: 'Purchase Expenditure Report',
                  subtitle: 'Stationery supplier bills, quantities & purchase spend',
                },
                {
                  id: 'stock',
                  title: 'Stock Valuation Report',
                  subtitle: 'Current store inventory, unit cost & low-stock alerts',
                },
                {
                  id: 'requests',
                  title: 'Staff Consumption Report',
                  subtitle: 'Staff stationery requests, issued items & consumption value',
                },
                {
                  id: 'damage',
                  title: 'Damage Loss Report',
                  subtitle: 'Verified damaged units, usable returns & loss value',
                },
                {
                  id: 'category',
                  title: 'Category Comparison Report',
                  subtitle: 'Category-wise spend, stock value & issued summary',
                },
              ];
              const activeDef =
                reportDefs.find((r) => r.id === stationeryReportId) || reportDefs[0];
              const q = stationeryReportSearch.trim().toLowerCase();
              const filteredRows = q
                ? stationeryReportRows.filter((r) =>
                    `${r.date} ${r.type} ${r.refCode} ${r.partyItem} ${r.status}`
                      .toLowerCase()
                      .includes(q)
                  )
                : stationeryReportRows;
              const totalAmt = filteredRows.reduce((s, r) => s + r.amount, 0);
              const avgAmt = filteredRows.length > 0 ? totalAmt / filteredRows.length : 0;

              const exportStationeryCsv = () => {
                const headers = ['Date', 'Type', 'Ref / Code', 'Item / Details', 'Amount (INR)', 'Status'];
                const csv = [
                  headers.join(','),
                  ...filteredRows.map((r) =>
                    [r.date, r.type, r.refCode, r.partyItem, r.amount.toFixed(2), r.status]
                      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
                      .join(',')
                  ),
                ].join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${activeDef.title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.setTimeout(() => URL.revokeObjectURL(url), 3000);
              };

              const printStationeryPdf = () => {
                const win = window.open('', '_blank', 'width=960,height=720');
                if (!win) return;
                const rowsHtml = filteredRows
                  .map(
                    (r) => `<tr>
                      <td>${r.date}</td>
                      <td>${r.type}</td>
                      <td><strong>${r.refCode}</strong></td>
                      <td>${r.partyItem}</td>
                      <td style="text-align:right;font-family:monospace;">₹${r.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td style="text-align:right;">${r.status}</td>
                    </tr>`
                  )
                  .join('');
                win.document.write(`<!doctype html><html><head><title>${activeDef.title}</title>
                  <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 24px; color: #0f172a; }
                    h1 { margin: 0; font-size: 18px; color: #1e3a5f; }
                    .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
                    th { background: #1e3a5f; color: #fff; padding: 8px; text-align: left; }
                    td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; }
                    tfoot td { font-weight: 800; background: #f8fafc; }
                  </style></head><body>
                  <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1e3a5f;padding-bottom:10px;">
                    <div><h1>${settings.storeTitle || 'Stationery Store'}</h1><div class="sub">${activeDef.subtitle}</div></div>
                    <div style="text-align:right;"><h1>${activeDef.title}</h1><div class="sub">Period: ${stationeryDateRange.label}</div></div>
                  </div>
                  <table>
                    <thead><tr><th>Date</th><th>Type</th><th>Ref / Code</th><th>Item / Details</th><th style="text-align:right;">Amount (₹)</th><th style="text-align:right;">Status</th></tr></thead>
                    <tbody>${rowsHtml}</tbody>
                    <tfoot><tr><td colspan="4">TOTAL (${filteredRows.length} records)</td><td style="text-align:right;">₹${totalAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td><td></td></tr></tfoot>
                  </table>
                  <script>window.onload=function(){window.print();}</script>
                </body></html>`);
                win.document.close();
              };

              return (
                <div className="space-y-4">
                  {/* Date Range Bar */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'today', label: 'Today' },
                          { id: 'week', label: 'This Week' },
                          { id: 'month', label: 'This Month' },
                          { id: 'year', label: 'This Year' },
                          { id: 'all', label: 'All Time' },
                          { id: 'custom', label: 'Custom' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setStationeryDatePreset(p.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                            stationeryDatePreset === p.id
                              ? 'bg-[#0b2343] text-white border-[#0b2343]'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                      {stationeryDatePreset === 'custom' && (
                        <div className="flex items-center gap-1.5 ml-1">
                          <input
                            type="date"
                            value={stationeryFromDate}
                            onChange={(e) => setStationeryFromDate(e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                          />
                          <span className="text-xs text-slate-400">to</span>
                          <input
                            type="date"
                            value={stationeryToDate}
                            onChange={(e) => setStationeryToDate(e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={printStationeryPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" /> PDF
                      </button>
                      <button
                        type="button"
                        onClick={exportStationeryCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel / CSV
                      </button>
                    </div>
                  </div>

                  {/* Two-Pane Report Library + Live Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 m-0">
                          Stationery Report Library
                        </h3>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {reportDefs.map((rep) => {
                          const isSel = stationeryReportId === rep.id;
                          return (
                            <button
                              key={rep.id}
                              type="button"
                              onClick={() => setStationeryReportId(rep.id)}
                              className={`w-full px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isSel ? 'bg-blue-50/80 border-l-4 border-l-[#0b2343]' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-slate-900 truncate">
                                  {rep.title}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {rep.subtitle}
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs p-5 space-y-5">
                      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1e3a5f] pb-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={nationalLogoUrl}
                            alt="National Steel Doors & Windows"
                            className="h-11 w-auto object-contain"
                          />
                          <div>
                            <div className="text-base font-black text-[#1e3a5f] tracking-wide uppercase">
                              {settings.storeTitle || 'Stationery Store'}
                            </div>
                            <div className="text-[11px] text-slate-500">{activeDef.subtitle}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-base font-black text-[#1e3a5f] tracking-wide uppercase">
                            {activeDef.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Period: {stationeryDateRange.label} &nbsp;|&nbsp; Generated:{' '}
                            {new Date().toLocaleDateString('en-GB')}
                          </div>
                        </div>
                      </div>

                      <div className="relative">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={stationeryReportSearch}
                          onChange={(e) => setStationeryReportSearch(e.target.value)}
                          placeholder={`Search ${activeDef.title} by Date, Ref / Code, Item, or Status...`}
                          className="w-full pl-8 pr-8 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1e3a5f]"
                        />
                        {stationeryReportSearch && (
                          <button
                            type="button"
                            onClick={() => setStationeryReportSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/70">
                        <div className="p-3 border-b lg:border-b-0 border-r border-slate-200">
                          <div className="text-sm font-black font-mono text-slate-900">
                            {filteredRows.length}
                          </div>
                          <div className="text-[11px] text-slate-500">Total Records</div>
                        </div>
                        <div className="p-3 border-b lg:border-b-0 lg:border-r border-slate-200">
                          <div className="text-sm font-black font-mono text-slate-900">
                            ₹{totalAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[11px] text-slate-500">Total Amount</div>
                        </div>
                        <div className="p-3 border-r border-slate-200">
                          <div className="text-sm font-black font-mono text-slate-900">
                            ₹{avgAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-[11px] text-slate-500">Average / Record</div>
                        </div>
                        <div className="p-3">
                          <div className="text-sm font-black text-slate-900 truncate">
                            {stationeryDateRange.label}
                          </div>
                          <div className="text-[11px] text-slate-500">Report Period</div>
                        </div>
                      </div>

                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead>
                            <tr className="bg-[#1e3a5f] text-white text-[11px]">
                              <th className="px-3 py-2.5">Date</th>
                              <th className="px-3 py-2.5">Type</th>
                              <th className="px-3 py-2.5">Ref / Code</th>
                              <th className="px-3 py-2.5">Item / Details</th>
                              <th className="px-3 py-2.5 text-right">Amount (₹)</th>
                              <th className="px-3 py-2.5 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredRows.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                                  No records found for this filter.
                                </td>
                              </tr>
                            ) : (
                              filteredRows.map((r) => (
                                <tr key={r.id} className="hover:bg-slate-50">
                                  <td className="px-3 py-2 font-mono text-slate-600">{r.date}</td>
                                  <td className="px-3 py-2 font-semibold text-slate-800">{r.type}</td>
                                  <td className="px-3 py-2 font-bold text-slate-900">{r.refCode}</td>
                                  <td className="px-3 py-2 text-slate-700">{r.partyItem}</td>
                                  <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
                                    ₹{r.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                  <td className="px-3 py-2 text-right font-mono text-slate-600">{r.status}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                          {filteredRows.length > 0 && (
                            <tfoot className="bg-slate-50 border-t border-slate-200 font-extrabold text-slate-900">
                              <tr>
                                <td colSpan={4} className="px-3 py-2">
                                  TOTAL ({filteredRows.length} records)
                                </td>
                                <td className="px-3 py-2 text-right font-mono">
                                  ₹{totalAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className="px-3 py-2 text-right">—</td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* 8. AUDIT HISTORY */}
        {activeTab === 'audit' && isAdmin && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h2 className="text-base font-bold">Stationery Store Audit Trail</h2>
            </div>
            {auditLogs.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">No audit history recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {auditLogs.map((entry) => (
                  <div key={entry.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-[#182235]">{entry.action}</span>
                      <span className="text-slate-500"> — {entry.details}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {entry.userName} · {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 9. SETTINGS */}
        {activeTab === 'settings' && isAdmin && (
          <div className="space-y-6 max-w-xl">
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold">Stationery Store Settings</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Store Brand Title</label>
                  <input
                    value={settings.storeTitle}
                    onChange={(e) => {
                      const res = updateStationerySettings({ storeTitle: e.target.value });
                      onErpStateUpdated(res.nextState);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Default Minimum Stock Alert Threshold
                  </label>
                  <NumericInput
                    type="number"
                    min={0}
                    value={settings.defaultMinStock}
                    onChange={(e) => {
                      const res = updateStationerySettings({ defaultMinStock: Number(e.target.value) || 0 });
                      onErpStateUpdated(res.nextState);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={settings.allowLowStockAlert}
                    onChange={(e) => {
                      const res = updateStationerySettings({ allowLowStockAlert: e.target.checked });
                      onErpStateUpdated(res.nextState);
                    }}
                  />
                  Show Low Stock Alerts on Dashboard &amp; Sidebar
                </label>
              </div>
            </section>

            {/* Danger Zone: Factory Reset Stationery Store */}
            <section className="bg-rose-50/70 p-6 rounded-2xl border border-rose-200 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-extrabold">Danger Zone — Factory Reset</h3>
              </div>
              <p className="text-xs text-rose-700 leading-relaxed">
                Permanently clears all Stationery Items, Stock balances, Purchase History (and synced STATIONARY expenses), Staff Requests, and Damage Reports, and restores default categories &amp; settings.
              </p>
              {!confirmFactoryReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmFactoryReset(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Factory Reset Stationery Store
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = factoryResetStationeryStore();
                      if (!res.ok || !res.nextState) {
                        setFeedback({ kind: 'error', text: res.error || 'Factory reset failed.' });
                        setConfirmFactoryReset(false);
                        return;
                      }
                      onErpStateUpdated(res.nextState);
                      setEditingItemId(null);
                      setEditingStockId(null);
                      setEditingPurchaseId(null);
                      setQuantities({});
                      setConfirmFactoryReset(false);
                      setFeedback({
                        kind: 'success',
                        text: 'Stationery Store factory reset completed. All data cleared.',
                      });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-extrabold cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Confirm Erase All Stationery Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmFactoryReset(false)}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

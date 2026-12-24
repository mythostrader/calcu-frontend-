import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ChevronDown,
  SlidersHorizontal,
  X,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Check,
  ImagePlus,
  Pencil,
  Trash2,
  MoreVertical,
} from 'lucide-react';
import {
  appendAuditLog,
  getActiveFirmSettings,
  saveErpState,
} from '../lib/erpStore';
import type {
  ErpBankAccount,
  ErpCashBankTx,
  ErpPurchaseExpense,
  ErpSaleSubEntry,
  ErpState,
} from '../lib/erpStore';
import type { SavedSaleOrderRecord } from '../types/priceMaster';
import { NumericInput } from './NumericInput';

interface CashBankModuleProps {
  erpState: ErpState;
  subTab: 'banks' | 'cash';
  onChangeSubTab: (tab: 'banks' | 'cash') => void;
  onChangeErpState: (next: ErpState) => void;
  firmSaleOrders: SavedSaleOrderRecord[];
  firmPurchases: ErpPurchaseExpense[];
  firmSaleEntries: ErpSaleSubEntry[];
  openAddBankTrigger?: number;
  openAdjustCashTrigger?: number;
  onToast: (msg: string) => void;
}

const fmtINR = (val: number) =>
  (Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const CashBankModule: React.FC<CashBankModuleProps> = ({
  erpState,
  subTab,
  onChangeSubTab,
  onChangeErpState,
  firmSaleOrders,
  firmPurchases,
  firmSaleEntries,
  openAddBankTrigger,
  openAdjustCashTrigger,
  onToast,
}) => {
  const settings = getActiveFirmSettings(erpState);
  const firmBanks = useMemo(
    () => erpState.bankAccounts.filter((b) => b.firmId === erpState.activeFirmId),
    [erpState.bankAccounts, erpState.activeFirmId]
  );
  const firmTxs = useMemo(
    () => (erpState.cashBankTxs || []).filter((t) => t.firmId === erpState.activeFirmId),
    [erpState.cashBankTxs, erpState.activeFirmId]
  );

  const [selectedBankId, setSelectedBankId] = useState<string>(() => firmBanks[0]?.id || '');
  const [bankSearch, setBankSearch] = useState('');
  const [txSearch, setTxSearch] = useState('');
  const [showDepositMenu, setShowDepositMenu] = useState(false);

  // Modals
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [showAdjustCashModal, setShowAdjustCashModal] = useState(false);
  const [transferModal, setTransferModal] = useState<
    null | 'cash_to_bank' | 'bank_to_cash' | 'bank_to_bank' | 'bank_adjust'
  >(null);

  // Sync external triggers from sidebar '+' buttons
  const [lastBankTrig, setLastBankTrig] = useState(openAddBankTrigger || 0);
  const [lastCashTrig, setLastCashTrig] = useState(openAdjustCashTrigger || 0);
  if ((openAddBankTrigger || 0) > lastBankTrig) {
    setLastBankTrig(openAddBankTrigger || 0);
    setShowAddBankModal(true);
  }
  if ((openAdjustCashTrigger || 0) > lastCashTrig) {
    setLastCashTrig(openAdjustCashTrigger || 0);
    setShowAdjustCashModal(true);
  }

  // Add Bank Form
  const [bankForm, setBankForm] = useState({
    name: '',
    openingBalance: '',
    asOfDate: new Date().toISOString().slice(0, 10),
    accountNo: '',
    ifsc: '',
    upiId: '',
    bankName: '',
    accountHolderName: '',
  });

  // Adjust Cash Form
  const [cashForm, setCashForm] = useState({
    mode: 'add_cash' as 'add_cash' | 'reduce_cash',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    description: '',
  });

  // Bank Deposit / Withdraw / Transfer Form
  const [transferForm, setTransferForm] = useState({
    fromBankId: '',
    toBankId: '',
    adjustDir: 'add' as 'add' | 'reduce',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    imageDataUrl: '',
  });
  const [openBankDropdown, setOpenBankDropdown] = useState<null | 'from' | 'to'>(null);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editingCashTxId, setEditingCashTxId] = useState<string | null>(null);
  const [editingBankId, setEditingBankId] = useState<string | null>(null);

  const openEditBank = (b: ErpBankAccount) => {
    setEditingBankId(b.id);
    setBankForm({
      name: b.name || '',
      openingBalance: b.openingBalance ? String(b.openingBalance) : '',
      asOfDate: b.asOfDate || new Date().toISOString().slice(0, 10),
      accountNo: b.accountNo || '',
      ifsc: b.ifsc || '',
      upiId: b.upiId || '',
      bankName: b.bankName || '',
      accountHolderName: b.accountHolderName || '',
    });
    setShowAddBankModal(true);
  };

  const handleDeleteBank = (b: ErpBankAccount) => {
    if (!window.confirm(`Delete bank account "${b.name}" (${b.accountNo})?`)) {
      return;
    }
    const remainingBanks = erpState.bankAccounts.filter((acc) => acc.id !== b.id);
    let next: ErpState = {
      ...erpState,
      bankAccounts: remainingBanks,
    };
    next = appendAuditLog(
      next,
      'Cash & Bank',
      'Deleted Bank Account',
      `${b.name} (${b.accountNo})`
    );
    saveErpState(next);
    onChangeErpState(next);
    if (selectedBankId === b.id) {
      const nextFirmBank = remainingBanks.find((acc) => acc.firmId === erpState.activeFirmId);
      setSelectedBankId(nextFirmBank?.id || '');
    }
    onToast(`Deleted bank account "${b.name}".`);
  };

  const openTransferModal = (
    mode: 'cash_to_bank' | 'bank_to_cash' | 'bank_to_bank' | 'bank_adjust'
  ) => {
    const primaryId = activeBank?.id || firmBanks[0]?.id || '';
    const otherId = firmBanks.find((b) => b.id !== primaryId)?.id || '';
    setEditingTxId(null);
    setTransferForm({
      fromBankId: mode === 'cash_to_bank' ? '' : primaryId,
      toBankId: mode === 'cash_to_bank' ? primaryId : mode === 'bank_to_bank' ? otherId : '',
      adjustDir: 'add',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      description: '',
      imageDataUrl: '',
    });
    setOpenBankDropdown(null);
    setShowDepositMenu(false);
    setTransferModal(mode);
  };

  const openEditTx = (txId: string) => {
    const tx = firmTxs.find((t) => t.id === txId);
    if (!tx) return;
    if (tx.type === 'add_cash' || tx.type === 'reduce_cash') {
      setEditingCashTxId(tx.id);
      setCashForm({
        mode: tx.type,
        amount: String(tx.amount),
        date: tx.date || new Date().toISOString().slice(0, 10),
        description: tx.description || '',
      });
      setShowAdjustCashModal(true);
      return;
    }
    const mode: 'cash_to_bank' | 'bank_to_cash' | 'bank_to_bank' | 'bank_adjust' =
      tx.type === 'cash_to_bank'
        ? 'cash_to_bank'
        : tx.type === 'bank_to_cash'
          ? 'bank_to_cash'
          : tx.type === 'bank_to_bank'
            ? 'bank_to_bank'
            : 'bank_adjust';
    setEditingTxId(tx.id);
    setTransferForm({
      fromBankId:
        tx.type === 'bank_adjust_add'
          ? tx.toAccountId || ''
          : tx.type === 'bank_adjust_reduce'
            ? tx.fromAccountId || ''
            : tx.fromAccountId === 'cash'
              ? ''
              : tx.fromAccountId || '',
      toBankId: tx.toAccountId === 'cash' ? '' : tx.toAccountId || '',
      adjustDir: tx.type === 'bank_adjust_reduce' ? 'reduce' : 'add',
      amount: String(tx.amount),
      date: tx.date || new Date().toISOString().slice(0, 10),
      description: tx.description || '',
      imageDataUrl: tx.imageDataUrl || '',
    });
    setOpenBankDropdown(null);
    setShowDepositMenu(false);
    setTransferModal(mode);
  };

  const handleDeleteTx = (txId: string) => {
    const tx = firmTxs.find((t) => t.id === txId);
    if (!tx) return;
    if (!window.confirm(`Delete this ${tx.type.replace(/_/g, ' ')} transaction of ₹${fmtINR(tx.amount)}?`)) {
      return;
    }
    let next: ErpState = {
      ...erpState,
      cashBankTxs: (erpState.cashBankTxs || []).filter((t) => t.id !== txId),
    };
    next = appendAuditLog(
      next,
      'Cash & Bank',
      `Deleted ${tx.type.replace(/_/g, ' ')}`,
      `₹${fmtINR(tx.amount)} — ${tx.description || ''}`
    );
    saveErpState(next);
    onChangeErpState(next);
    onToast('Transaction deleted.');
  };

  const activeBank =
    firmBanks.find((b) => b.id === selectedBankId) || firmBanks[0] || null;
  const defaultBank = firmBanks.find((b) => b.isDefault) || firmBanks[0] || null;

  // Compute live balance per bank account
  const bankBalances = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of firmBanks) {
      map[b.id] = Number(b.openingBalance) || 0;
    }

    // Non-cash Sale Order advances & Payment-In go to default bank
    if (defaultBank) {
      for (const o of firmSaleOrders) {
        if ((Number(o.advancePaid) || 0) > 0 && o.paymentType !== 'Cash') {
          map[defaultBank.id] += Number(o.advancePaid) || 0;
        }
      }
      for (const se of firmSaleEntries) {
        if (se.kind === 'payment_in' && se.paymentMode !== 'Cash') {
          map[defaultBank.id] += Number(se.amount) || 0;
        } else if (se.kind === 'payment_out' && se.paymentMode !== 'Cash') {
          map[defaultBank.id] -= Number(se.amount) || 0;
        }
      }
      for (const p of firmPurchases) {
        if ((Number(p.paidAmount) || 0) > 0 && p.paymentMode !== 'Cash') {
          map[defaultBank.id] -= Number(p.paidAmount) || 0;
        }
      }
    }

    // Explicit cash/bank transfers & adjustments
    for (const tx of firmTxs) {
      if (tx.type === 'cash_to_bank' && tx.toAccountId && map[tx.toAccountId] !== undefined) {
        map[tx.toAccountId] += tx.amount;
      } else if (tx.type === 'bank_to_cash' && tx.fromAccountId && map[tx.fromAccountId] !== undefined) {
        map[tx.fromAccountId] -= tx.amount;
      } else if (tx.type === 'bank_to_bank') {
        if (tx.fromAccountId && map[tx.fromAccountId] !== undefined) map[tx.fromAccountId] -= tx.amount;
        if (tx.toAccountId && map[tx.toAccountId] !== undefined) map[tx.toAccountId] += tx.amount;
      } else if (tx.type === 'bank_adjust_add' && tx.toAccountId && map[tx.toAccountId] !== undefined) {
        map[tx.toAccountId] += tx.amount;
      } else if (tx.type === 'bank_adjust_reduce' && tx.fromAccountId && map[tx.fromAccountId] !== undefined) {
        map[tx.fromAccountId] -= tx.amount;
      }
    }

    return map;
  }, [firmBanks, defaultBank, firmSaleOrders, firmSaleEntries, firmPurchases, firmTxs]);

  // Compute live Cash In Hand balance & ledger
  const cashLedger = useMemo(() => {
    const rows: Array<{
      id: string;
      type: string;
      name: string;
      date: string;
      amount: number;
      isCredit: boolean;
      editableTxId?: string;
      hasImage?: boolean;
    }> = [];

    const openingCash = Number(settings.accounting.cashOpeningBalance) || 0;
    if (openingCash !== 0) {
      rows.push({
        id: 'cash-opening',
        type: 'Opening Cash',
        name: 'Opening Cash Balance',
        date: new Date().toISOString().slice(0, 10),
        amount: openingCash,
        isCredit: openingCash >= 0,
      });
    }

    for (const o of firmSaleOrders) {
      const cashAmt = (Number(o.advancePaid) || 0) > 0 ? Number(o.advancePaid) : Number(o.grandTotal) || 0;
      if (cashAmt > 0) {
        rows.push({
          id: `cash-so-${o.id}`,
          type: 'Sale Order',
          name: `${o.client || 'Walk-in Client'}${o.orderNo ? ` (${o.orderNo})` : ''}`,
          date: o.orderDate || o.createdAt.slice(0, 10),
          amount: cashAmt,
          isCredit: true,
        });
      }
    }

    for (const se of firmSaleEntries) {
      if (se.kind === 'payment_in' && se.paymentMode === 'Cash') {
        rows.push({
          id: `cash-pi-${se.id}`,
          type: 'Payment-In',
          name: `${se.partyName}${se.refNo ? ` (${se.refNo})` : ''}`,
          date: se.date,
          amount: se.amount,
          isCredit: true,
        });
      } else if (se.kind === 'payment_out' && se.paymentMode === 'Cash') {
        rows.push({
          id: `cash-po-${se.id}`,
          type: 'Payment-Out',
          name: `${se.partyName}${se.refNo ? ` (${se.refNo})` : ''}`,
          date: se.date,
          amount: se.amount,
          isCredit: false,
        });
      }
    }

    for (const p of firmPurchases) {
      const paidAmt =
        p.sourceOrderId || p.paymentStatus === 'Pending'
          ? Number(p.paidAmount) || 0
          : (Number(p.paidAmount) || 0) > 0
          ? Number(p.paidAmount)
          : Number(p.totalAmount) || 0;
      if (paidAmt > 0 && p.paymentMode === 'Cash') {
        rows.push({
          id: `cash-pur-${p.id}`,
          type: p.type === 'purchase' ? 'Purchase' : 'Expense',
          name: `Cash (${p.partyName || p.category})`,
          date: p.date,
          amount: paidAmt,
          isCredit: false,
        });
      }
    }

    for (const tx of firmTxs) {
      if (tx.type === 'add_cash') {
        rows.push({
          id: tx.id,
          type: 'Cash Increase',
          name: tx.description || '',
          date: tx.date,
          amount: tx.amount,
          isCredit: true,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      } else if (tx.type === 'reduce_cash') {
        rows.push({
          id: tx.id,
          type: 'Cash Reduce',
          name: tx.description || '',
          date: tx.date,
          amount: tx.amount,
          isCredit: false,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      } else if (tx.type === 'bank_to_cash') {
        const bank = firmBanks.find((b) => b.id === tx.fromAccountId);
        rows.push({
          id: tx.id,
          type: 'Cash Withdraw',
          name: bank?.name || 'Bank',
          date: tx.date,
          amount: tx.amount,
          isCredit: true,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      } else if (tx.type === 'cash_to_bank') {
        const bank = firmBanks.find((b) => b.id === tx.toAccountId);
        rows.push({
          id: tx.id,
          type: 'Cash Deposit',
          name: bank?.name || 'Bank',
          date: tx.date,
          amount: tx.amount,
          isCredit: false,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      }
    }

    const totalCash = rows.reduce((sum, r) => sum + (r.isCredit ? r.amount : -r.amount), 0);
    return {
      totalCash,
      rows: rows.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    };
  }, [settings.accounting.cashOpeningBalance, firmSaleOrders, firmSaleEntries, firmPurchases, firmTxs, firmBanks]);

  // Selected Bank Transactions Ledger
  const selectedBankLedger = useMemo(() => {
    if (!activeBank) return [];
    const rows: Array<{
      id: string;
      type: string;
      name: string;
      date: string;
      amount: number;
      isCredit: boolean;
      editableTxId?: string;
      hasImage?: boolean;
    }> = [];

    if ((Number(activeBank.openingBalance) || 0) !== 0) {
      rows.push({
        id: `open-${activeBank.id}`,
        type: 'Opening Balance',
        name: 'Opening Balance',
        date: activeBank.asOfDate || new Date().toISOString().slice(0, 10),
        amount: Number(activeBank.openingBalance) || 0,
        isCredit: true,
      });
    }

    if (defaultBank && activeBank.id === defaultBank.id) {
      for (const o of firmSaleOrders) {
        if ((Number(o.advancePaid) || 0) > 0 && o.paymentType !== 'Cash') {
          rows.push({
            id: `bk-so-${o.id}`,
            type: `Sale Order (${o.paymentType})`,
            name: `${o.orderNo} — ${o.client}`,
            date: o.orderDate || o.createdAt.slice(0, 10),
            amount: Number(o.advancePaid) || 0,
            isCredit: true,
          });
        }
      }
      for (const se of firmSaleEntries) {
        if (se.kind === 'payment_in' && se.paymentMode !== 'Cash') {
          rows.push({
            id: `bk-pi-${se.id}`,
            type: `Payment-In (${se.paymentMode})`,
            name: `${se.refNo} — ${se.partyName}`,
            date: se.date,
            amount: se.amount,
            isCredit: true,
          });
        } else if (se.kind === 'payment_out' && se.paymentMode !== 'Cash') {
          rows.push({
            id: `bk-po-${se.id}`,
            type: `Payment-Out (${se.paymentMode})`,
            name: `${se.refNo} — ${se.partyName}`,
            date: se.date,
            amount: se.amount,
            isCredit: false,
          });
        }
      }
      for (const p of firmPurchases) {
        if ((Number(p.paidAmount) || 0) > 0 && p.paymentMode !== 'Cash') {
          rows.push({
            id: `bk-pur-${p.id}`,
            type: `${p.type === 'purchase' ? 'Purchase' : 'Expense'} (${p.paymentMode})`,
            name: `${p.billNo} — ${p.partyName}`,
            date: p.date,
            amount: Number(p.paidAmount) || 0,
            isCredit: false,
          });
        }
      }
    }

    for (const tx of firmTxs) {
      if (tx.type === 'cash_to_bank' && tx.toAccountId === activeBank.id) {
        rows.push({
          id: tx.id,
          type: 'Cash to Bank',
          name: tx.description || 'Cash Deposit',
          date: tx.date,
          amount: tx.amount,
          isCredit: true,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      } else if (tx.type === 'bank_to_cash' && tx.fromAccountId === activeBank.id) {
        rows.push({
          id: tx.id,
          type: 'Bank to Cash',
          name: tx.description || 'Cash Withdrawal',
          date: tx.date,
          amount: tx.amount,
          isCredit: false,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      } else if (tx.type === 'bank_to_bank') {
        if (tx.fromAccountId === activeBank.id) {
          const toBank = firmBanks.find((b) => b.id === tx.toAccountId);
          rows.push({
            id: `${tx.id}-out`,
            type: 'Bank to Bank',
            name: `To: ${toBank?.name || 'Other Bank'}`,
            date: tx.date,
            amount: tx.amount,
            isCredit: false,
            editableTxId: tx.id,
            hasImage: !!tx.imageDataUrl,
          });
        } else if (tx.toAccountId === activeBank.id) {
          const fromBank = firmBanks.find((b) => b.id === tx.fromAccountId);
          rows.push({
            id: `${tx.id}-in`,
            type: 'Bank to Bank',
            name: `From: ${fromBank?.name || 'Other Bank'}`,
            date: tx.date,
            amount: tx.amount,
            isCredit: true,
            editableTxId: tx.id,
            hasImage: !!tx.imageDataUrl,
          });
        }
      } else if (tx.type === 'bank_adjust_add' && tx.toAccountId === activeBank.id) {
        rows.push({
          id: tx.id,
          type: 'Bank Adjust (+)',
          name: tx.description || 'Balance Increase',
          date: tx.date,
          amount: tx.amount,
          isCredit: true,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      } else if (tx.type === 'bank_adjust_reduce' && tx.fromAccountId === activeBank.id) {
        rows.push({
          id: tx.id,
          type: 'Bank Adjust (-)',
          name: tx.description || 'Balance Reduction',
          date: tx.date,
          amount: tx.amount,
          isCredit: false,
          editableTxId: tx.id,
          hasImage: !!tx.imageDataUrl,
        });
      }
    }

    return rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [activeBank, defaultBank, firmSaleOrders, firmSaleEntries, firmPurchases, firmTxs, firmBanks]);

  // Handlers
  const handleAddBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankForm.name.trim() || !bankForm.accountNo.trim()) {
      onToast('Enter Account Display Name and Account Number.');
      return;
    }
    const existingBank = editingBankId
      ? erpState.bankAccounts.find((b) => b.id === editingBankId)
      : undefined;
    const savedBank: ErpBankAccount = {
      id: existingBank ? existingBank.id : `bank-${Date.now()}`,
      firmId: erpState.activeFirmId,
      name: bankForm.name.trim(),
      bankName: bankForm.bankName.trim(),
      accountHolderName: bankForm.accountHolderName.trim(),
      accountNo: bankForm.accountNo.trim(),
      ifsc: bankForm.ifsc.trim().toUpperCase(),
      upiId: bankForm.upiId.trim(),
      asOfDate: bankForm.asOfDate,
      openingBalance: Number(bankForm.openingBalance) || 0,
      isDefault: existingBank ? existingBank.isDefault : firmBanks.length === 0,
    };
    let next: ErpState = {
      ...erpState,
      bankAccounts: existingBank
        ? erpState.bankAccounts.map((b) => (b.id === existingBank.id ? savedBank : b))
        : [...erpState.bankAccounts, savedBank],
    };
    next = appendAuditLog(
      next,
      'Cash & Bank',
      existingBank ? 'Updated Bank Account' : 'Added Bank Account',
      `${savedBank.name} (Opening ₹${fmtINR(savedBank.openingBalance)})`
    );
    saveErpState(next);
    onChangeErpState(next);
    setSelectedBankId(savedBank.id);
    setShowAddBankModal(false);
    setEditingBankId(null);
    setBankForm({
      name: '',
      openingBalance: '',
      asOfDate: new Date().toISOString().slice(0, 10),
      accountNo: '',
      ifsc: '',
      upiId: '',
      bankName: '',
      accountHolderName: '',
    });
    onChangeSubTab('banks');
    onToast(
      existingBank
        ? `Updated bank account "${savedBank.name}"!`
        : `Added bank account "${savedBank.name}"!`
    );
  };

  const handleAdjustCashSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(cashForm.amount) || 0);
    if (amt <= 0) {
      onToast('Enter an amount greater than 0.');
      return;
    }
    const existing = editingCashTxId
      ? (erpState.cashBankTxs || []).find((t) => t.id === editingCashTxId)
      : undefined;
    const tx: ErpCashBankTx = {
      id: existing ? existing.id : `cb-${Date.now()}`,
      firmId: erpState.activeFirmId,
      type: cashForm.mode,
      fromAccountId: cashForm.mode === 'reduce_cash' ? 'cash' : undefined,
      toAccountId: cashForm.mode === 'add_cash' ? 'cash' : undefined,
      amount: amt,
      date: cashForm.date,
      description: cashForm.description.trim() || (cashForm.mode === 'add_cash' ? 'Add Cash' : 'Reduce Cash'),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
    let next: ErpState = {
      ...erpState,
      cashBankTxs: existing
        ? (erpState.cashBankTxs || []).map((t) => (t.id === existing.id ? tx : t))
        : [tx, ...(erpState.cashBankTxs || [])],
    };
    next = appendAuditLog(
      next,
      'Cash & Bank',
      existing
        ? `Updated ${cashForm.mode === 'add_cash' ? 'Added Cash' : 'Reduced Cash'}`
        : cashForm.mode === 'add_cash'
          ? 'Added Cash'
          : 'Reduced Cash',
      `₹${fmtINR(amt)} — ${tx.description}`
    );
    saveErpState(next);
    onChangeErpState(next);
    setShowAdjustCashModal(false);
    setEditingCashTxId(null);
    setCashForm({
      mode: 'add_cash',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      description: '',
    });
    onChangeSubTab('cash');
    onToast(
      existing
        ? `Cash transaction updated (₹${fmtINR(amt)})!`
        : `Cash updated (${cashForm.mode === 'add_cash' ? '+' : '-'}₹${fmtINR(amt)})!`
    );
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferModal || !activeBank) return;
    const amt = Math.max(0, Number(transferForm.amount) || 0);
    if (amt <= 0) {
      onToast('Enter a valid amount greater than 0.');
      return;
    }

    const fromBank = firmBanks.find((b) => b.id === transferForm.fromBankId) || activeBank;
    const toBank =
      firmBanks.find((b) => b.id === transferForm.toBankId) ||
      (transferModal === 'bank_to_bank'
        ? firmBanks.find((b) => b.id !== fromBank.id)
        : activeBank);

    let tx: ErpCashBankTx;
    let focusBankId = activeBank.id;

    if (transferModal === 'cash_to_bank') {
      const target = toBank || activeBank;
      focusBankId = target.id;
      tx = {
        id: `cb-${Date.now()}`,
        firmId: erpState.activeFirmId,
        type: 'cash_to_bank',
        fromAccountId: 'cash',
        toAccountId: target.id,
        amount: amt,
        date: transferForm.date,
        description: transferForm.description.trim() || `Cash deposited to ${target.name}`,
        imageDataUrl: transferForm.imageDataUrl || undefined,
        createdAt: new Date().toISOString(),
      };
    } else if (transferModal === 'bank_to_cash') {
      focusBankId = fromBank.id;
      tx = {
        id: `cb-${Date.now()}`,
        firmId: erpState.activeFirmId,
        type: 'bank_to_cash',
        fromAccountId: fromBank.id,
        toAccountId: 'cash',
        amount: amt,
        date: transferForm.date,
        description: transferForm.description.trim() || `Cash withdrawn from ${fromBank.name}`,
        imageDataUrl: transferForm.imageDataUrl || undefined,
        createdAt: new Date().toISOString(),
      };
    } else if (transferModal === 'bank_to_bank') {
      if (!toBank || toBank.id === fromBank.id) {
        onToast('Select two different bank accounts for Bank-to-Bank transfer.');
        return;
      }
      focusBankId = fromBank.id;
      tx = {
        id: `cb-${Date.now()}`,
        firmId: erpState.activeFirmId,
        type: 'bank_to_bank',
        fromAccountId: fromBank.id,
        toAccountId: toBank.id,
        amount: amt,
        date: transferForm.date,
        description:
          transferForm.description.trim() || `Transfer: ${fromBank.name} → ${toBank.name}`,
        imageDataUrl: transferForm.imageDataUrl || undefined,
        createdAt: new Date().toISOString(),
      };
    } else {
      focusBankId = fromBank.id;
      tx = {
        id: `cb-${Date.now()}`,
        firmId: erpState.activeFirmId,
        type: transferForm.adjustDir === 'add' ? 'bank_adjust_add' : 'bank_adjust_reduce',
        fromAccountId: transferForm.adjustDir === 'reduce' ? fromBank.id : undefined,
        toAccountId: transferForm.adjustDir === 'add' ? fromBank.id : undefined,
        amount: amt,
        date: transferForm.date,
        description: transferForm.description.trim() || `Bank Balance Adjustment (${fromBank.name})`,
        imageDataUrl: transferForm.imageDataUrl || undefined,
        createdAt: new Date().toISOString(),
      };
    }

    const existingTx = editingTxId
      ? (erpState.cashBankTxs || []).find((t) => t.id === editingTxId)
      : undefined;
    const finalTx: ErpCashBankTx = existingTx
      ? { ...tx, id: existingTx.id, createdAt: existingTx.createdAt }
      : tx;

    let next: ErpState = {
      ...erpState,
      cashBankTxs: existingTx
        ? (erpState.cashBankTxs || []).map((t) => (t.id === existingTx.id ? finalTx : t))
        : [finalTx, ...(erpState.cashBankTxs || [])],
    };
    next = appendAuditLog(
      next,
      'Cash & Bank',
      existingTx ? `Updated ${finalTx.type.replace(/_/g, ' ')}` : finalTx.type.replace(/_/g, ' '),
      `₹${fmtINR(amt)} — ${finalTx.description}`
    );
    saveErpState(next);
    onChangeErpState(next);
    setSelectedBankId(focusBankId);
    setTransferModal(null);
    setEditingTxId(null);
    setOpenBankDropdown(null);
    setTransferForm({
      fromBankId: '',
      toBankId: '',
      adjustDir: 'add',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      description: '',
      imageDataUrl: '',
    });
    onToast(existingTx ? `Transaction updated: ₹${fmtINR(amt)}` : `Transaction recorded: ₹${fmtINR(amt)}`);
  };

  const previewUpdatedCash =
    cashLedger.totalCash +
    (cashForm.mode === 'add_cash' ? Number(cashForm.amount) || 0 : -(Number(cashForm.amount) || 0));

  return (
    <div
      className="space-y-4"
      onClick={() => {
        if (openActionRowId) setOpenActionRowId(null);
      }}
    >
      {/* ==================== BANK ACCOUNTS VIEW (SCREENSHOT 3) ==================== */}
      {subTab === 'banks' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Top Bar */}
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-extrabold text-slate-900 m-0">Banks</h2>
              <button
                type="button"
                onClick={() => onChangeSubTab('cash')}
                className="text-xs font-bold text-slate-500 hover:text-blue-600 px-2.5 py-1 rounded-lg hover:bg-slate-100"
              >
                Switch to Cash In Hand (₹{fmtINR(cashLedger.totalCash)})
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingBankId(null);
                setBankForm({
                  name: '',
                  openingBalance: '',
                  asOfDate: new Date().toISOString().slice(0, 10),
                  accountNo: '',
                  ifsc: '',
                  upiId: '',
                  bankName: '',
                  accountHolderName: '',
                });
                setShowAddBankModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Add Bank
            </button>
          </div>

          {/* Split Master-Detail Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[440px]">
            {/* Left Bank List */}
            <div className="lg:col-span-4 border-r border-slate-200 flex flex-col">
              <div className="p-3 border-b border-slate-100">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bankSearch}
                    onChange={(e) => setBankSearch(e.target.value)}
                    placeholder="Search by Account / Amount"
                    className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 px-4 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <span>Account Name</span>
                <span className="text-right">Amount</span>
              </div>
              <div className="divide-y divide-slate-100 flex-1 overflow-y-auto">
                {firmBanks
                  .filter((b) => {
                    const q = bankSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      b.name.toLowerCase().includes(q) ||
                      String(bankBalances[b.id] || 0).includes(q)
                    );
                  })
                  .map((b) => {
                    const bal = bankBalances[b.id] || 0;
                    const isSel = activeBank?.id === b.id;
                    return (
                      <div
                        key={b.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedBankId(b.id)}
                        onDoubleClick={() => openEditBank(b)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedBankId(b.id);
                          }
                        }}
                        title="Double-click or click Edit to edit bank account"
                        className={`w-full px-4 py-3 text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                          isSel ? 'bg-[#dbeafe]/70 font-bold text-slate-900' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate font-bold">{b.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono truncate">{b.accountNo}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 relative">
                          <span
                            className={`font-mono font-bold ${
                              bal >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {fmtINR(bal)}
                          </span>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const key = `bank-${b.id}`;
                                setOpenActionRowId((cur) => (cur === key ? null : key));
                              }}
                              title="Bank actions"
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                            {openActionRowId === `bank-${b.id}` && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-40 text-left"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenActionRowId(null);
                                    openEditBank(b);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-blue-600" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenActionRowId(null);
                                    handleDeleteBank(b);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Right Selected Bank Detail & Transactions */}
            <div className="lg:col-span-8 flex flex-col">
              {activeBank ? (
                <>
                  <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                        <Landmark className="h-4 w-4 text-blue-600" />
                        <span>{activeBank.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        A/C: {activeBank.accountNo}
                        {activeBank.ifsc ? ` • IFSC: ${activeBank.ifsc}` : ''}
                        {activeBank.upiId ? ` • UPI: ${activeBank.upiId}` : ''}
                      </div>
                    </div>

                    {/* Deposit / Withdraw Dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowDepositMenu((v) => !v)}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-rose-400 text-rose-600 hover:bg-rose-50 text-xs font-bold"
                      >
                        <span>Deposit / Withdraw</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      {showDepositMenu && (
                        <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-40 text-xs">
                          <button
                            type="button"
                            onClick={() => openTransferModal('cash_to_bank')}
                            className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                          >
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" /> Cash to Bank (Deposit)
                          </button>
                          <button
                            type="button"
                            onClick={() => openTransferModal('bank_to_cash')}
                            className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" /> Bank to Cash (Withdraw)
                          </button>
                          <button
                            type="button"
                            onClick={() => openTransferModal('bank_to_bank')}
                            className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5 text-blue-600" /> Bank to Bank Transfer
                          </button>
                          <button
                            type="button"
                            onClick={() => openTransferModal('bank_adjust')}
                            className="w-full px-3.5 py-2 text-left hover:bg-blue-50 font-semibold text-slate-700 flex items-center gap-2"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5 text-amber-600" /> Adjust Bank Balance
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Transactions Search & Table */}
                  <div className="px-5 py-3 flex items-center justify-between border-b border-slate-100">
                    <span className="text-xs font-extrabold text-slate-800">Transactions</span>
                    <div className="relative w-56">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                        placeholder="Search transactions..."
                        className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                        <tr>
                          <th className="px-4 py-2.5">Type</th>
                          <th className="px-4 py-2.5">Name</th>
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5 text-right">Amount</th>
                          <th className="px-2 py-2.5 text-right w-12"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedBankLedger
                          .filter((r) => {
                            const q = txSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              r.type.toLowerCase().includes(q) ||
                              r.name.toLowerCase().includes(q) ||
                              r.date.includes(q)
                            );
                          })
                          .map((r) => (
                            <tr key={r.id} className="hover:bg-blue-50/40">
                              <td className="px-4 py-2.5 font-semibold text-slate-800">{r.type}</td>
                              <td className="px-4 py-2.5 text-slate-700">{r.name}</td>
                              <td className="px-4 py-2.5 font-mono text-slate-600">{r.date}</td>
                              <td
                                className={`px-4 py-2.5 text-right font-mono font-bold ${
                                  r.isCredit ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {r.isCredit ? '+' : '-'}₹{fmtINR(r.amount)}
                              </td>
                              <td className="px-2 py-2.5 text-right relative">
                                {r.editableTxId ? (
                                  <div className="inline-block relative">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenActionRowId((cur) => (cur === r.id ? null : r.id));
                                      }}
                                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                      title="Actions"
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </button>
                                    {openActionRowId === r.id && (
                                      <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-40 text-left"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenActionRowId(null);
                                            openEditTx(r.editableTxId!);
                                          }}
                                          className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2"
                                        >
                                          <Pencil className="h-3.5 w-3.5 text-blue-600" />
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenActionRowId(null);
                                            handleDeleteTx(r.editableTxId!);
                                          }}
                                          className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                          Delete
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : null}
                              </td>
                            </tr>
                          ))}
                        {selectedBankLedger.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                              No bank transactions yet. Use "Deposit / Withdraw" or record a UPI/Bank Sale Order.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="p-10 text-center text-xs text-slate-400">
                  No bank accounts found. Click "+ Add Bank" to add your first account.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CASH IN HAND VIEW (SCREENSHOT 2) ==================== */}
      {subTab === 'cash' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-base font-extrabold text-slate-900">Cash In Hand</span>
              <span className="text-slate-300">|</span>
              <span
                className={`text-lg font-black font-mono ${
                  cashLedger.totalCash >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                ₹ {fmtINR(cashLedger.totalCash)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeSubTab('banks')}
                className="px-3 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
              >
                View Bank Accounts ({firmBanks.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAdjustCashModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust Cash
              </button>
            </div>
          </div>

          <div className="px-5 py-3 flex items-center justify-between border-b border-slate-100">
            <span className="text-xs font-extrabold text-slate-800">Transactions</span>
            <div className="relative w-56">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search cash transactions..."
                className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <tr>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-2 py-2.5 text-right w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cashLedger.rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                      No cash transactions yet. Click "Adjust Cash" to add opening cash or create a Sale Order.
                    </td>
                  </tr>
                ) : (
                  cashLedger.rows
                    .filter((r) => {
                      const q = txSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        r.type.toLowerCase().includes(q) ||
                        r.name.toLowerCase().includes(q) ||
                        r.date.includes(q)
                      );
                    })
                    .map((r, idx) => (
                      <tr
                        key={r.id}
                        className={idx === 0 ? 'bg-[#dbeafe]/55 hover:bg-blue-50' : 'hover:bg-slate-50'}
                      >
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{r.type}</td>
                        <td className="px-4 py-2.5 text-slate-700">{r.name}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">{r.date}</td>
                        <td
                          className={`px-4 py-2.5 text-right font-mono font-bold ${
                            r.isCredit ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          ₹ {fmtINR(r.amount)}
                        </td>
                        <td className="px-2 py-2.5 text-right relative">
                          {r.editableTxId ? (
                            <div className="inline-block relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenActionRowId((cur) => (cur === r.id ? null : r.id));
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title="Actions"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                              {openActionRowId === r.id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-40 text-left"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionRowId(null);
                                      openEditTx(r.editableTxId!);
                                    }}
                                    className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2"
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-blue-600" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionRowId(null);
                                      handleDeleteTx(r.editableTxId!);
                                    }}
                                    className="w-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ADJUST CASH MODAL (SCREENSHOT 4) ==================== */}
      {showAdjustCashModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdjustCashSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">
                {editingCashTxId ? 'Edit Cash Adjustment' : 'Adjust Cash'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAdjustCashModal(false);
                  setEditingCashTxId(null);
                }}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-6 text-sm font-semibold text-slate-800">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="cashMode"
                  checked={cashForm.mode === 'add_cash'}
                  onChange={() => setCashForm({ ...cashForm, mode: 'add_cash' })}
                  className="accent-blue-600 h-4 w-4"
                />
                <span>Add Cash</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="cashMode"
                  checked={cashForm.mode === 'reduce_cash'}
                  onChange={() => setCashForm({ ...cashForm, mode: 'reduce_cash' })}
                  className="accent-rose-600 h-4 w-4"
                />
                <span>Reduce Cash</span>
              </label>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  Enter Amount <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-500">₹</span>
                  <NumericInput
                    type="number"
                    required
                    min="0.01"
                    step="any"
                    value={cashForm.amount}
                    onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                    placeholder="0"
                    className="w-full pl-7 pr-3 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 font-mono">
                  Updated Cash: <strong className="text-slate-900">₹ {fmtINR(previewUpdatedCash)}</strong>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Adjustment Date</label>
                <input
                  type="date"
                  value={cashForm.date}
                  onChange={(e) => setCashForm({ ...cashForm, date: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Description</label>
                <input
                  type="text"
                  value={cashForm.description}
                  onChange={(e) => setCashForm({ ...cashForm, description: e.target.value })}
                  placeholder="Enter Description"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAdjustCashModal(false);
                  setEditingCashTxId(null);
                }}
                className="px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADD BANK ACCOUNT MODAL (SCREENSHOT 5) ==================== */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddBankSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 m-0">
                {editingBankId ? 'Edit Bank Account' : 'Add Bank Account'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddBankModal(false);
                  setEditingBankId(null);
                }}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  Account Display Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={bankForm.name}
                  onChange={(e) => setBankForm({ ...bankForm, name: e.target.value })}
                  placeholder="Enter Account Display Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Opening Balance</label>
                <NumericInput
                  type="number"
                  step="any"
                  value={bankForm.openingBalance}
                  onChange={(e) => setBankForm({ ...bankForm, openingBalance: e.target.value })}
                  placeholder="Enter Opening Balance"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">As of Date</label>
                <input
                  type="date"
                  value={bankForm.asOfDate}
                  onChange={(e) => setBankForm({ ...bankForm, asOfDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  Account Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={bankForm.accountNo}
                  onChange={(e) => setBankForm({ ...bankForm, accountNo: e.target.value })}
                  placeholder="Enter Account Number"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">IFSC Code</label>
                <input
                  type="text"
                  value={bankForm.ifsc}
                  onChange={(e) => setBankForm({ ...bankForm, ifsc: e.target.value.toUpperCase() })}
                  placeholder="Enter IFSC"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">UPI ID for QR Code</label>
                <input
                  type="text"
                  value={bankForm.upiId}
                  onChange={(e) => setBankForm({ ...bankForm, upiId: e.target.value })}
                  placeholder="Enter UPI ID"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  placeholder="Enter Bank Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Account Holder Name</label>
                <input
                  type="text"
                  value={bankForm.accountHolderName}
                  onChange={(e) => setBankForm({ ...bankForm, accountHolderName: e.target.value })}
                  placeholder="Enter Account Holder Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowAddBankModal(false);
                  setEditingBankId(null);
                }}
                className="px-5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white text-xs font-extrabold shadow"
              >
                {editingBankId ? 'Update Bank Account' : 'Save Bank Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== DEPOSIT / WITHDRAW / TRANSFER MODAL ==================== */}
      {transferModal && activeBank && (() => {
        const selectedFromBank =
          firmBanks.find((b) => b.id === transferForm.fromBankId) || activeBank;
        const selectedToBank =
          firmBanks.find((b) => b.id === transferForm.toBankId) ||
          (transferModal === 'bank_to_bank'
            ? firmBanks.find((b) => b.id !== selectedFromBank.id)
            : activeBank);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setOpenBankDropdown(null)}
          >
            <form
              onSubmit={handleTransferSubmit}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-visible text-xs"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <h3 className="text-base font-extrabold text-slate-900 m-0">
                  {transferModal === 'cash_to_bank'
                    ? 'Cash To Bank Transfer'
                    : transferModal === 'bank_to_cash'
                      ? 'Bank To Cash Transfer'
                      : transferModal === 'bank_to_bank'
                        ? 'Bank To Bank Transfer'
                        : 'Adjust Bank Balance'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setOpenBankDropdown(null);
                    setTransferModal(null);
                    setEditingTxId(null);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 2-Column Vyapar-style Body */}
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                {/* LEFT COLUMN ROW 1: From */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {transferModal === 'bank_adjust' ? 'Bank Account:' : 'From:'}
                  </label>
                  {transferModal === 'cash_to_bank' ? (
                    <div className="w-full px-3.5 py-2.5 rounded-lg bg-[#cbd5e1]/80 text-slate-600 font-semibold text-sm select-none">
                      Cash
                    </div>
                  ) : (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenBankDropdown((cur) => (cur === 'from' ? null : 'from'))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-left flex items-center justify-between text-sm font-semibold text-slate-800 hover:border-blue-400 focus:outline-none focus:border-blue-500"
                      >
                        <span className="truncate">{selectedFromBank.name}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                            openBankDropdown === 'from' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {openBankDropdown === 'from' && (
                        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 max-h-56 overflow-y-auto">
                          {firmBanks.map((b) => {
                            const isSelected = b.id === selectedFromBank.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  const nextTo =
                                    transferModal === 'bank_to_bank' && transferForm.toBankId === b.id
                                      ? firmBanks.find((other) => other.id !== b.id)?.id || ''
                                      : transferForm.toBankId;
                                  setTransferForm({
                                    ...transferForm,
                                    fromBankId: b.id,
                                    toBankId: nextTo,
                                  });
                                  setOpenBankDropdown(null);
                                }}
                                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between text-sm transition-colors ${
                                  isSelected
                                    ? 'bg-blue-50 text-slate-900 font-bold'
                                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                                }`}
                              >
                                <div className="min-w-0 pr-2">
                                  <div className="truncate">{b.name}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    Bal: ₹{fmtINR(bankBalances[b.id] || 0)}
                                  </div>
                                </div>
                                {isSelected && <Check className="h-4 w-4 text-blue-600 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN ROW 1: To (or Adjustment Type) */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {transferModal === 'bank_adjust' ? 'Adjustment Type:' : 'To:'}
                  </label>
                  {transferModal === 'bank_to_cash' ? (
                    <div className="w-full px-3.5 py-2.5 rounded-lg bg-[#cbd5e1]/80 text-slate-600 font-semibold text-sm select-none">
                      Cash
                    </div>
                  ) : transferModal === 'bank_adjust' ? (
                    <div className="flex items-center gap-4 px-3 py-2.5 rounded-lg border border-slate-300 bg-slate-50 font-bold text-xs">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={transferForm.adjustDir === 'add'}
                          onChange={() => setTransferForm({ ...transferForm, adjustDir: 'add' })}
                          className="accent-emerald-600"
                        />
                        <span className="text-emerald-700">Increase (+)</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          checked={transferForm.adjustDir === 'reduce'}
                          onChange={() => setTransferForm({ ...transferForm, adjustDir: 'reduce' })}
                          className="accent-rose-600"
                        />
                        <span className="text-rose-700">Reduce (-)</span>
                      </label>
                    </div>
                  ) : (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenBankDropdown((cur) => (cur === 'to' ? null : 'to'))
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-left flex items-center justify-between text-sm font-semibold text-slate-800 hover:border-blue-400 focus:outline-none focus:border-blue-500"
                      >
                        <span className="truncate">
                          {selectedToBank ? selectedToBank.name : 'Select Bank Account'}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                            openBankDropdown === 'to' ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {openBankDropdown === 'to' && (
                        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 max-h-56 overflow-y-auto">
                          {firmBanks
                            .filter((b) =>
                              transferModal === 'bank_to_bank' ? b.id !== selectedFromBank.id : true
                            )
                            .map((b) => {
                              const isSelected = b.id === selectedToBank?.id;
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => {
                                    setTransferForm({ ...transferForm, toBankId: b.id });
                                    setOpenBankDropdown(null);
                                  }}
                                  className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between text-sm transition-colors ${
                                    isSelected
                                      ? 'bg-blue-50 text-slate-900 font-bold'
                                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                                  }`}
                                >
                                  <div className="min-w-0 pr-2">
                                    <div className="truncate">{b.name}</div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      Bal: ₹{fmtINR(bankBalances[b.id] || 0)}
                                    </div>
                                  </div>
                                  {isSelected && <Check className="h-4 w-4 text-blue-600 shrink-0" />}
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* LEFT COLUMN ROW 2: Amount */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <NumericInput
                    type="number"
                    required
                    min="0.01"
                    step="any"
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                    placeholder="Enter amount"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* RIGHT COLUMN ROW 2: Adjustment Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    Adjustment Date
                  </label>
                  <input
                    type="date"
                    value={transferForm.date}
                    onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* LEFT COLUMN ROW 3: Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={transferForm.description}
                    onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                    placeholder="Add description"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 resize-none focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* RIGHT COLUMN ROW 3: Image Upload */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    Image
                  </label>
                  {transferForm.imageDataUrl ? (
                    <div className="relative h-[86px] rounded-lg border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden p-1.5">
                      <img
                        src={transferForm.imageDataUrl}
                        alt="Receipt attachment"
                        className="max-h-full max-w-full object-contain rounded"
                      />
                      <button
                        type="button"
                        onClick={() => setTransferForm({ ...transferForm, imageDataUrl: '' })}
                        className="absolute top-1.5 right-1.5 bg-white/90 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-full p-1 shadow border border-slate-200"
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="h-[86px] rounded-lg border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 flex items-center justify-center gap-2 cursor-pointer transition-colors text-blue-600 font-bold text-sm">
                      <ImagePlus className="h-4 w-4" />
                      <span>Add Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setTransferForm((prev) => ({
                                ...prev,
                                imageDataUrl: reader.result as string,
                              }));
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex justify-end gap-3 px-6 pb-5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpenBankDropdown(null);
                    setTransferModal(null);
                    setEditingTxId(null);
                  }}
                  className="px-6 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-full bg-[#e11d48] hover:bg-rose-700 text-white font-extrabold text-sm shadow-sm transition-colors"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
};

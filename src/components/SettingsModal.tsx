import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Unlock,
  Save,
  KeyRound,
  History,
  RotateCcw,
  Search,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Calendar,
  Layers,
  Wrench,
  Package,
  Ruler,
  Sliders,
  Shield,
  HardDrive,
  Info,
  Clock,
  Sparkles,
  Download,
  Upload,
  FolderOpen,
  BookmarkCheck,
  Edit2,
  MessageSquare,
  Send,
} from 'lucide-react';
import { usePriceMaster } from '../context/PriceMasterContext';
import type { PriceMasterTab } from '../types/priceMaster';
import type { QuotationLineItem } from '../types/quotation';
import { AskAiMathAssistant } from './AskAiMathAssistant';
import { getLicenseStatus } from '../lib/license';
import {
  loadWhatsAppApiConfig,
  saveWhatsAppApiConfig,
  testWhatsAppApiConnection,
  isWhatsAppApiReady,
} from '../lib/whatsappApi';
import type { WhatsAppApiConfig } from '../lib/whatsappApi';
import { MASTER_RATE_METADATA } from '../data/defaultPrices';import { NumericInput } from './NumericInput';

import {
  W02_CATALOG,
  W02W_CATALOG,
  DOOR_FRAME_BASE_CATALOG,
} from '../data/pricing';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: PriceMasterTab;
  focusAskAiTrigger?: number;
  onAddItem?: (item: Omit<QuotationLineItem, 'id'>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'price_master',
  focusAskAiTrigger = 0,
  onAddItem,
}) => {
  const {
    rates,
    isLocked,
    history,
    dbInfo,
    unlock,
    lock,
    saveChanges,
    saveAndLock,
    changePin,
    resetToDefaults,
    clearHistory,
    updateRate,
    updatePipeRate,
    updateHingeRate,
    addHingeCategory,
    deleteHingeCategory,
    updateAccessoryRate,
    exportDatabaseBackup,
    importDatabaseBackup,
    revealDatabaseInFinder,
    savedCustomProducts,
    savedProductHistory,
    updateSavedProductPriceOrName,
    deleteSavedCustomProduct,
    clearSavedProductHistory,
    updateDoorFrameSectionRate,
    updateProductPrice,
    resetProductPrice,
    hasUnsavedChanges,
    discardChanges,
  } = usePriceMaster();

  const [activeTab, setActiveTab] = useState<PriceMasterTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  const [licenseStatus, setLicenseStatus] = useState(() => getLicenseStatus());
  const [waConfig, setWaConfig] = useState<WhatsAppApiConfig>(() => loadWhatsAppApiConfig());
  const [showWaToken, setShowWaToken] = useState(false);
  const [waTesting, setWaTesting] = useState(false);
  const [waStatusMsg, setWaStatusMsg] = useState<{ ok?: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setLicenseStatus(getLicenseStatus());
    const timer = window.setInterval(() => {
      setLicenseStatus(getLicenseStatus());
    }, 30 * 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, initialTab]);
  const [productCatalogType, setProductCatalogType] = useState<'w02w' | 'w02' | 'doors'>('w02w');

  // PIN Unlock Modal State
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccessMessage, setPinSuccessMessage] = useState('');

  // Change PIN Form State
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinChangeStatus, setPinChangeStatus] = useState<{ success?: boolean; message?: string }>({});

  // Reset to defaults confirmation state
  const [resetPinInput, setResetPinInput] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetStatus, setResetStatus] = useState<{ success?: boolean; message?: string }>({});

  // Add Hinge Category state
  const [newHingeName, setNewHingeName] = useState('');
  const [newHingeRate, setNewHingeRate] = useState<number>(25);
  const [showAddHinge, setShowAddHinge] = useState(false);

  // Success save toast
  const [showSaveToast, setShowSaveToast] = useState(false);

  // Saved Custom Products manager state
  const [savedProdSearch, setSavedProdSearch] = useState('');
  const [savedProdSubTab, setSavedProdSubTab] = useState<'products' | 'history'>('products');
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editingProdName, setEditingProdName] = useState('');
  const [editingProdPrice, setEditingProdPrice] = useState('');

  if (!isOpen) return null;

  const handleUnlockSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = unlock(pinInput);
    if (res.success) {
      setShowPinModal(false);
      setPinInput('');
      setPinError('');
      setPinSuccessMessage('Admin mode unlocked! All rates are now editable.');
      setTimeout(() => setPinSuccessMessage(''), 4000);
    } else {
      setPinError(res.message);
    }
  };

  const handleSaveChangesClick = () => {
    saveChanges('Admin');
    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3000);
  };

  const handleSaveAndLockClick = () => {
    saveAndLock('Admin');
    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3000);
  };

  const handleChangePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPinInput !== confirmPinInput) {
      setPinChangeStatus({ success: false, message: 'New PIN and Confirm PIN do not match.' });
      return;
    }
    const res = changePin(currentPinInput, newPinInput);
    setPinChangeStatus(res);
    if (res.success) {
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
    }
  };

  const handleResetDefaultsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = resetToDefaults(resetPinInput);
    setResetStatus(res);
    if (res.success) {
      setResetPinInput('');
      setShowResetConfirm(false);
    }
  };

  const handleAddHingeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHingeName.trim()) return;
    addHingeCategory(newHingeName.trim(), Number(newHingeRate) || 0);
    setNewHingeName('');
    setNewHingeRate(25);
    setShowAddHinge(false);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Default (Factory)';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative flex flex-col w-full max-w-6xl max-h-[94vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-fuchsia-600 shadow-md shadow-indigo-500/20 ring-1 ring-white/20">
              <Sliders className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-white m-0">
                  Fixed Price Master Settings
                </h2>
                <span className="inline-flex items-center rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-400 ring-1 ring-cyan-500/30">
                  ENTERPRISE
                </span>
                {isLocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-400 ring-1 ring-amber-500/30">
                    <Lock className="h-3 w-3" />
                    LOCKED (Normal Costing)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400 ring-1 ring-emerald-500/30">
                    <Unlock className="h-3 w-3" />
                    ADMIN EDIT MODE
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Permanent rates repository • All quotation and ST-A calculations synchronize automatically
              </p>
            </div>
          </div>

          {/* Action Buttons: Save, Save & Lock, Unlock */}
          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-950/60 px-2.5 py-1 rounded-lg border border-amber-800/60 animate-pulse">
                <AlertTriangle className="h-3.5 w-3.5" />
                Unsaved Changes
              </span>
            )}

            {isLocked ? (
              <button
                type="button"
                onClick={() => {
                  setPinError('');
                  setShowPinModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-md shadow-amber-900/30 transition-all active:scale-95"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span>UNLOCK TO EDIT</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSaveChangesClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-900/30 transition-all active:scale-95"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>SAVE CHANGES</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveAndLockClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-900/30 transition-all active:scale-95"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>SAVE & LOCK PRICES</span>
                </button>

                {hasUnsavedChanges && (
                  <button
                    type="button"
                    onClick={discardChanges}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-all"
                    title="Discard unsaved edits"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Discard</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1"
              title="Close Settings"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Global Toast / Feedback */}
        {showSaveToast && (
          <div className="bg-emerald-950/90 border-b border-emerald-800/80 px-4 py-2 flex items-center justify-between text-xs text-emerald-300 font-semibold animate-fadeIn">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              All prices saved successfully to permanent LocalStorage and audit history logged!
            </span>
            <span className="text-[10px] text-emerald-400 font-mono">Status: Permanent & Persistent</span>
          </div>
        )}
        {pinSuccessMessage && (
          <div className="bg-cyan-950/90 border-b border-cyan-800/80 px-4 py-2 flex items-center gap-2 text-xs text-cyan-300 font-semibold animate-fadeIn">
            <CheckCircle2 className="h-4 w-4 text-cyan-400" />
            {pinSuccessMessage}
          </div>
        )}

        {/* App License Expiry & Countdown Banner */}
        {(() => {
          const msLeft = Math.max(0, licenseStatus.msRemaining);
          const daysLeft = licenseStatus.isExpired ? 0 : licenseStatus.daysRemaining;
          const hoursLeft = Math.floor((msLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const tone = licenseStatus.isExpired
            ? 'bg-rose-950/80 border-rose-700/60 text-rose-200'
            : licenseStatus.isExpiringSoon
              ? 'bg-amber-950/70 border-amber-700/60 text-amber-100'
              : 'bg-emerald-950/60 border-emerald-800/60 text-emerald-100';
          const badgeTone = licenseStatus.isExpired
            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
            : licenseStatus.isExpiringSoon
              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
              : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300';
          return (
            <div className={`px-4 sm:px-6 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${tone}`}>
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span className="font-bold">App License Expiry:</span>
                <span className="font-mono font-semibold text-white">{licenseStatus.expiryDateStr}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono font-bold text-[11px] ${badgeTone}`}>
                  <Clock className="h-3 w-3" />
                  {licenseStatus.isExpired
                    ? 'EXPIRED (0 Days Left)'
                    : daysLeft === 0
                      ? `Expires Today (${hoursLeft}h Left)`
                      : `${daysLeft} ${daysLeft === 1 ? 'Day' : 'Days'} Left${hoursLeft > 0 ? ` (${hoursLeft}h)` : ''}`}
                </span>
              </div>
            </div>
          );
        })()}

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1 px-4 py-2 bg-slate-950/40 border-b border-slate-800/80 overflow-x-auto scrollbar-thin">
          <button
            type="button"
            onClick={() => setActiveTab('price_master')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'price_master'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Price Master</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved_custom_products')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'saved_custom_products'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <BookmarkCheck className="h-3.5 w-3.5 text-amber-400" />
            <span>Saved Products</span>
            {savedCustomProducts.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-950 text-amber-300 border border-amber-700/60 font-mono">
                {savedCustomProducts.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('product_rates')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'product_rates'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Product Rates</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('grill_x_values')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'grill_x_values'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>Grill & X Values</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('frame_box_rates')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'frame_box_rates'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Frame & Box Rates</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('accessories_rates')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'accessories_rates'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Accessories Rates</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pricing_history')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'pricing_history'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Pricing History</span>
            {history.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                {history.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ask_ai')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'ask_ai'
              ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>Ask AI (Gemini)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('whatsapp_api')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'whatsapp_api'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
            <span>WhatsApp API</span>
            {isWhatsAppApiReady(waConfig) && (
              <span className="h-2 w-2 rounded-full bg-emerald-400" title="WhatsApp Cloud API Active" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admin_security')}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'admin_security'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Admin Security</span>
          </button>
        </div>

        {/* Tab Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB 1: PRICE MASTER OVERVIEW */}
          {activeTab === 'price_master' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 via-indigo-950/30 to-slate-900 border border-cyan-800/40">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-cyan-400" />
                    Fixed Price Master Rates Overview
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Central pricing engine rates. Locked during normal operations to guarantee quotation consistency.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-slate-400">Master Sync:</span>
                  <span className="text-cyan-300 font-bold">{formatDate(rates.lastUpdated)}</span>
                </div>
              </div>

              {/* Permanent Price Database Status Bar */}
              <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-700/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shrink-0">
                    <HardDrive className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-emerald-300">
                        {dbInfo?.engine || 'Permanent Local Database'} — Active
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-bold text-emerald-200">
                        Permanent Lock (Never Auto-Resets)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                      {dbInfo?.dbPath || 'Saved permanently across restarts & app updates'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {dbInfo?.isElectron && (
                    <button
                      type="button"
                      onClick={() => void revealDatabaseInFinder()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-cyan-300 transition-colors"
                      title="Show database file in Finder"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>Show DB in Finder</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={exportDatabaseBackup}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-emerald-300 transition-colors"
                    title="Download a JSON backup copy of your Price Database"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Backup DB</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-indigo-300 cursor-pointer transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Restore DB</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const res = importDatabaseBackup(String(reader.result || ''));
                          if (res.success) {
                            setShowSaveToast(true);
                            setPinSuccessMessage(res.message);
                            setTimeout(() => {
                              setShowSaveToast(false);
                              setPinSuccessMessage('');
                            }, 3500);
                          } else {
                            alert(res.message);
                          }
                        };
                        reader.readAsText(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Master Rate Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {MASTER_RATE_METADATA.map((meta) => {
                  const currentVal = (rates as any)[meta.id];
                  const timestamp = rates.fieldTimestamps[meta.id] || rates.lastUpdated;

                  return (
                    <div
                      key={meta.id}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-slate-200">{meta.name}</span>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {meta.description}
                            </p>
                          </div>
                          {isLocked ? (
                            <span className="p-1 rounded bg-slate-900 text-amber-400 border border-slate-800" title="Locked by Price Master">
                              <Lock className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <span className="p-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800" title="Editable">
                              <Unlock className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400 font-medium">Fixed Price:</span>
                          <div className="flex items-center gap-1.5">
                            {isLocked ? (
                              <span className="px-3 py-1 rounded-lg bg-slate-900 font-mono font-bold text-cyan-300 text-sm border border-slate-800">
                                {currentVal} <span className="text-slate-400 text-xs font-normal">{meta.unit}</span>
                              </span>
                            ) : (
                              <div className="flex items-center gap-1">
                                <NumericInput
                                  type="number"
                                  step={meta.step || 1}
                                  min={meta.min !== undefined ? meta.min : 0}
                                  value={currentVal ?? 0}
                                  onChange={(e) => updateRate(meta.id as any, parseFloat(e.target.value) || 0)}
                                  className="w-24 px-2 py-1 rounded-lg bg-slate-900 border border-cyan-700/70 text-right font-mono font-bold text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500"
                                />
                                <span className="text-slate-400 text-xs">{meta.unit}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2 font-mono">
                          <span>Updated:</span>
                          <span>{formatDate(timestamp)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 1B: SAVED CUSTOM PRODUCTS (12-STEP TEMPLATES + FINAL PRICE + SEPARATE HISTORY) */}
          {activeTab === 'saved_custom_products' && (() => {
            const filtered = savedCustomProducts.filter((p) => {
              const q = savedProdSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                p.productName.toLowerCase().includes(q) ||
                p.frameSize.toLowerCase().includes(q) ||
                `${p.width}x${p.height}`.includes(q)
              );
            });

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-r from-amber-950/35 via-slate-900 to-indigo-950/30 border border-amber-700/40">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <BookmarkCheck className="h-4 w-4 text-amber-400" />
                      Saved Custom Products (12-Step Measurements & Final Price)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Permanently saved named products stored in your Mac Disk Database. Standard catalog rates are never modified.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSavedProdSubTab('products')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${savedProdSubTab === 'products'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                      Saved Products ({savedCustomProducts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedProdSubTab('history')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${savedProdSubTab === 'history'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                      Product Price History ({savedProductHistory.length})
                    </button>
                  </div>
                </div>

                {savedProdSubTab === 'products' ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={savedProdSearch}
                        onChange={(e) => setSavedProdSearch(e.target.value)}
                        placeholder="Search saved products by name, frame section (e.g. 4x2.5, 5x3), or size..."
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-500 pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                      />
                    </div>

                    {filtered.length === 0 ? (
                      <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-dashed border-slate-800 space-y-2">
                        <BookmarkCheck className="h-8 w-8 text-slate-600 mx-auto" />
                        <div className="text-sm font-bold text-slate-300">No Saved Custom Products Yet</div>
                        <p className="text-xs text-slate-500 max-w-md mx-auto">
                          In <strong className="text-cyan-300">ST-A Custom Mode</strong>, configure your 12 steps, type a <strong className="text-amber-300">Product Name</strong> inside the Final Calculated Price box, and click <strong className="text-amber-300">Save Product</strong>.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-900/90 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                              <th className="py-2.5 px-3">Product Name</th>
                              <th className="py-2.5 px-3">Section & Saved Size</th>
                              <th className="py-2.5 px-3 text-right">Saved Final Price</th>
                              <th className="py-2.5 px-3">Last Updated</th>
                              <th className="py-2.5 px-3 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {filtered.map((item) => {
                              const isEditingRow = editingProdId === item.id;
                              return (
                                <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                                  <td className="py-2.5 px-3">
                                    {isEditingRow ? (
                                      <input
                                        type="text"
                                        value={editingProdName}
                                        onChange={(e) => setEditingProdName(e.target.value)}
                                        className="w-full px-2 py-1 rounded bg-slate-900 border border-amber-500 text-xs text-white font-semibold focus:outline-none"
                                      />
                                    ) : (
                                      <div className="font-bold text-white">{item.productName}</div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-slate-300">
                                    <span className="text-cyan-300 font-bold">{item.frameSize}</span> • {item.width}×{item.height} cm
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono">
                                    {isEditingRow ? (
                                      <div className="flex items-center justify-end gap-1">
                                        <span className="text-emerald-400 font-bold">₹</span>
                                        <NumericInput
                                          type="number"
                                          step="any"
                                          min={1}
                                          value={editingProdPrice}
                                          onChange={(e) => setEditingProdPrice(e.target.value)}
                                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-emerald-500 text-right font-mono font-bold text-emerald-300 focus:outline-none"
                                        />
                                      </div>
                                    ) : (
                                      <span className="font-black text-emerald-400 text-sm">
                                        ₹{item.savedFinalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                                    {formatDate(item.updatedAt)}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <div className="flex items-center justify-center gap-1.5">
                                      {isEditingRow ? (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const parsedPrice = parseFloat(editingProdPrice);
                                              updateSavedProductPriceOrName(
                                                item.id,
                                                {
                                                  productName: editingProdName,
                                                  savedFinalPrice:
                                                    Number.isFinite(parsedPrice) && parsedPrice > 0
                                                      ? parsedPrice
                                                      : item.savedFinalPrice,
                                                },
                                                'Admin (Settings)'
                                              );
                                              setEditingProdId(null);
                                              setShowSaveToast(true);
                                              setTimeout(() => setShowSaveToast(false), 2500);
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
                                          >
                                            Update
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setEditingProdId(null)}
                                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
                                          >
                                            Cancel
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingProdId(item.id);
                                              setEditingProdName(item.productName);
                                              setEditingProdPrice(String(item.savedFinalPrice));
                                            }}
                                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300"
                                            title="Edit name or saved price"
                                          >
                                            <Edit2 className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (window.confirm(`Delete saved product "${item.productName}"?`)) {
                                                deleteSavedCustomProduct(item.id, 'Admin (Settings)');
                                              }
                                            }}
                                            className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/60"
                                            title="Delete saved product"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300">
                        Separate Saved Product Price History ({savedProductHistory.length} records)
                      </span>
                      {savedProductHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Clear product price history log? Saved products will NOT be deleted.')) {
                              clearSavedProductHistory();
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/60 text-xs font-semibold"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Clear History</span>
                        </button>
                      )}
                    </div>

                    {savedProductHistory.length === 0 ? (
                      <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-xs text-slate-500">
                        No saved product price changes recorded yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-900/90 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                              <th className="py-2.5 px-3">Date & Time</th>
                              <th className="py-2.5 px-3">Product Name</th>
                              <th className="py-2.5 px-3">Section & Size</th>
                              <th className="py-2.5 px-3">Action</th>
                              <th className="py-2.5 px-3 text-right">Previous Price</th>
                              <th className="py-2.5 px-3 text-right">New Price</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {savedProductHistory.map((entry) => (
                              <tr key={entry.id} className="hover:bg-slate-900/40">
                                <td className="py-2 px-3 font-mono text-[11px] text-slate-400">
                                  {formatDate(entry.updatedAt)}
                                </td>
                                <td className="py-2 px-3 font-bold text-white">{entry.productName}</td>
                                <td className="py-2 px-3 font-mono text-slate-300">
                                  {entry.frameSize} • {entry.dimensions}
                                </td>
                                <td className="py-2 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${entry.action === 'created'
                                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                                      : entry.action === 'updated'
                                        ? 'bg-amber-950 text-amber-300 border border-amber-700/60'
                                        : 'bg-rose-950 text-rose-300 border border-rose-700/60'
                                      }`}
                                  >
                                    {entry.action}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-right font-mono text-slate-400">
                                  {entry.previousPrice !== null
                                    ? `₹${entry.previousPrice.toLocaleString('en-IN')}`
                                    : '—'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">
                                  {entry.newPrice !== null
                                    ? `₹${entry.newPrice.toLocaleString('en-IN')}`
                                    : 'Deleted'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 2: PRODUCT RATES */}
          {activeTab === 'product_rates' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Package className="h-4 w-4 text-cyan-400" />
                    Standard Catalog Base Product Rates
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Wholesale standard pricing for W02W (With Panel), W02 (Without Panel) and Door Frames (D1/DS/MD).
                  </p>
                </div>

                {/* Catalog switcher */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setProductCatalogType('w02w')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${productCatalogType === 'w02w'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                  >
                    W02W (With Shutter)
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductCatalogType('w02')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${productCatalogType === 'w02'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                  >
                    W02 (Without Shutter)
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductCatalogType('doors')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${productCatalogType === 'doors'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                  >
                    Door Frames
                  </button>
                </div>
              </div>

              {/* Search input */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by code (e.g. W1, W2, D1, MD), section, or dimension..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-white text-xs"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Product Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/70">
                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-mono text-[11px] sticky top-0">
                        <th className="p-3">CODE</th>
                        <th className="p-3">PRODUCT / NAME</th>
                        <th className="p-3">DIMENSIONS</th>
                        {productCatalogType === 'doors' && <th className="p-3">SECTION</th>}
                        <th className="p-3 text-right">STANDARD PRICE</th>
                        <th className="p-3 text-right">FIXED MASTER PRICE</th>
                        <th className="p-3 text-center">STATUS</th>
                        <th className="p-3 text-right">LAST UPDATED</th>
                        {!isLocked && <th className="p-3 text-center">ACTION</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {productCatalogType === 'doors' ? (
                        DOOR_FRAME_BASE_CATALOG.filter((item) => {
                          const q = searchQuery.toLowerCase();
                          return (
                            item.code.toLowerCase().includes(q) ||
                            item.fullName.toLowerCase().includes(q) ||
                            item.section.toLowerCase().includes(q) ||
                            `${item.width}x${item.height}`.includes(q)
                          );
                        }).map((item) => {
                          const overrideKey = `doors_${item.code}_${item.width}x${item.height}_${item.section}_${item.withSill ? 'sill' : 'nosill'}`;
                          const isOverridden = rates.productPriceOverrides[overrideKey] !== undefined;
                          const effectivePrice = isOverridden
                            ? rates.productPriceOverrides[overrideKey]
                            : item.price;
                          const timestamp = rates.fieldTimestamps[`prod_${overrideKey}`] || rates.lastUpdated;

                          return (
                            <tr key={overrideKey} className="hover:bg-slate-900/50 transition-colors">
                              <td className="p-3 font-bold text-cyan-400">{item.code}</td>
                              <td className="p-3 font-sans text-slate-200">
                                {item.fullName}
                                {item.withSill && (
                                  <span className="ml-1.5 px-1.5 py-0.2 rounded text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-800">
                                    With Sill
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-slate-300">{item.width} × {item.height} cm</td>
                              <td className="p-3 text-purple-300">{item.section}</td>
                              <td className="p-3 text-right text-slate-500">₹{item.price.toLocaleString('en-IN')}</td>
                              <td className="p-3 text-right font-bold text-white">
                                {isLocked ? (
                                  <span className="text-cyan-300">₹{effectivePrice.toLocaleString('en-IN')}</span>
                                ) : (
                                  <NumericInput
                                    type="number"
                                    value={effectivePrice}
                                    onChange={(e) => updateProductPrice(overrideKey, parseFloat(e.target.value) || 0)}
                                    className="w-24 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white focus:outline-none"
                                  />
                                )}
                              </td>
                              <td className="p-3 text-center">
                                {isOverridden ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-600/40">
                                    Customized
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-400">
                                    Factory
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-right text-[11px] text-slate-400">{formatDate(timestamp)}</td>
                              {!isLocked && (
                                <td className="p-3 text-center">
                                  {isOverridden && (
                                    <button
                                      type="button"
                                      onClick={() => resetProductPrice(overrideKey)}
                                      className="text-slate-400 hover:text-rose-400 text-[11px] underline"
                                      title="Reset to factory catalog price"
                                    >
                                      Reset
                                    </button>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })
                      ) : (
                        (productCatalogType === 'w02w' ? W02W_CATALOG : W02_CATALOG)
                          .filter((item) => {
                            const q = searchQuery.toLowerCase();
                            return (
                              item.code.toLowerCase().includes(q) ||
                              item.fullName.toLowerCase().includes(q) ||
                              `${item.width}x${item.height}`.includes(q)
                            );
                          })
                          .map((item) => {
                            const overrideKey = `${productCatalogType}_${item.code}_${item.width}x${item.height}`;
                            const isOverridden = rates.productPriceOverrides[overrideKey] !== undefined;
                            const effectivePrice = isOverridden
                              ? rates.productPriceOverrides[overrideKey]
                              : item.price;
                            const timestamp = rates.fieldTimestamps[`prod_${overrideKey}`] || rates.lastUpdated;

                            return (
                              <tr key={overrideKey} className="hover:bg-slate-900/50 transition-colors">
                                <td className="p-3 font-bold text-cyan-400">{item.code}</td>
                                <td className="p-3 font-sans text-slate-200">{item.fullName}</td>
                                <td className="p-3 text-slate-300">{item.width} × {item.height} cm</td>
                                <td className="p-3 text-right text-slate-500">₹{item.price.toLocaleString('en-IN')}</td>
                                <td className="p-3 text-right font-bold text-white">
                                  {isLocked ? (
                                    <span className="text-cyan-300">₹{effectivePrice.toLocaleString('en-IN')}</span>
                                  ) : (
                                    <NumericInput
                                      type="number"
                                      value={effectivePrice}
                                      onChange={(e) => updateProductPrice(overrideKey, parseFloat(e.target.value) || 0)}
                                      className="w-24 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white focus:outline-none"
                                    />
                                  )}
                                </td>
                                <td className="p-3 text-center">
                                  {isOverridden ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-600/40">
                                      Customized
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-400">
                                      Factory
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 text-right text-[11px] text-slate-400">{formatDate(timestamp)}</td>
                                {!isLocked && (
                                  <td className="p-3 text-center">
                                    {isOverridden && (
                                      <button
                                        type="button"
                                        onClick={() => resetProductPrice(overrideKey)}
                                        className="text-slate-400 hover:text-rose-400 text-[11px] underline"
                                        title="Reset to factory catalog price"
                                      >
                                        Reset
                                      </button>
                                    )}
                                  </td>
                                )}
                              </tr>
                            );
                          })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GRILL & X VALUES */}
          {activeTab === 'grill_x_values' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-cyan-400" />
                  Grill, Shutter & X Value Master Rates
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Core running length extrusions and X Values calculated per standard 600 cm unit length.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Shutter Rate (Step 4) */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-fuchsia-300">Shutter Rate (Step 4 Shutter Profile)</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Step 4 Shutter profile X Value (Rate / 600 cm)</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-fuchsia-300">₹{rates.shutterRate || rates.fertechPoliRate} / 600 cm</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.shutterRate || rates.fertechPoliRate}
                          onChange={(e) => updateRate('shutterRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-fuchsia-700 text-right text-sm text-white focus:outline-none"
                        />
                        <span className="text-slate-400 text-xs">/ 600 cm</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Grill X Value */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-200">Grill X Value (ST-A Custom Mode)</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Step 3 Window Grill rate per 600 cm standard length</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-cyan-300">₹{rates.grillXValue} / 600 cm</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.grillXValue}
                          onChange={(e) => updateRate('grillXValue', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-right text-sm text-white"
                        />
                        <span className="text-slate-400 text-xs">/ 600 cm</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Default Grill Rate */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-200">Default Catalog Grill Rate</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Standard Rule 11 window catalog grill fallback rate</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-cyan-300">₹{rates.defaultGrillRate} / 600 cm</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.defaultGrillRate}
                          onChange={(e) => updateRate('defaultGrillRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-right text-sm text-white"
                        />
                        <span className="text-slate-400 text-xs">/ 600 cm</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* SS304 Square Tube + 12mm / 16mm / 20mm Rod + SS304 Round Tube Rates */}
                {([
                  { key: 'ss304Rate', title: 'SS304 Square Tube Rate', desc: 'Formula: (Width × Rungs) ÷ 600 × Rate' },
                  { key: 'rod12mmRate', title: '12mm Rod Rate', desc: 'Same formula: (Width × Rungs) ÷ 600 × Rate' },
                  { key: 'rod16mmRate', title: '16mm Rod Rate', desc: 'Same formula: (Width × Rungs) ÷ 600 × Rate' },
                  { key: 'rod20mmRate', title: '20mm Rod Rate', desc: 'Same formula: (Width × Rungs) ÷ 600 × Rate' },
                  { key: 'ss304RoundTubeRate', title: 'SS304 Round Tube Rate', desc: 'Same formula: (Width × Rungs) ÷ 600 × Rate' },
                ] as const).map((field) => {
                  const val = rates[field.key] ?? 150;
                  return (
                    <div key={field.key} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-slate-200">{field.title}</span>
                          <p className="text-[11px] text-slate-400 mt-0.5">{field.desc}</p>
                        </div>
                        {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                        <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                        {isLocked ? (
                          <span className="text-sm font-mono font-bold text-cyan-300">₹{val} / m</span>
                        ) : (
                          <div className="flex items-center gap-1.5 font-mono">
                            <span>₹</span>
                            <NumericInput
                              type="number"
                              value={val}
                              onChange={(e) => updateRate(field.key, parseFloat(e.target.value) || 0)}
                              className="w-24 px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-right text-sm text-white"
                            />
                            <span className="text-slate-400 text-xs">/ m</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Hole Calculation Rate */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-200">Hole Rate (Step 11 Hole Calculation)</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Formula: Holes × Rungs × Hole Rate</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-cyan-300">₹{rates.holeRate} / hole</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.holeRate}
                          onChange={(e) => updateRate('holeRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-right text-sm text-white"
                        />
                        <span className="text-slate-400 text-xs">/ hole</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Beeding Rate (Step 5) */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-teal-300">Beeding Rate (Step 5 Beeding Profile)</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Step 5 Beeding profile X Value (Rate / 600 cm)</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-teal-300">₹{rates.beedingRate} / 600 cm</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.beedingRate}
                          onChange={(e) => updateRate('beedingRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-teal-700 text-right text-sm text-white focus:outline-none"
                        />
                        <span className="text-slate-400 text-xs">/ 600 cm</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 12mm Beeding Rate (Step 7) */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-violet-300">12mm Beeding Rate (Step 7)</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Step 7 12mm Glass/Panel Beeding X Value (Rate / 600 cm)</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-violet-300">₹{rates.beeding12mmRate} / 600 cm</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.beeding12mmRate}
                          onChange={(e) => updateRate('beeding12mmRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-violet-700 text-right text-sm text-white focus:outline-none"
                        />
                        <span className="text-slate-400 text-xs">/ 600 cm</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FRAME & BOX RATES */}
          {activeTab === 'frame_box_rates' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="h-4 w-4 text-cyan-400" />
                  Frame Extrusion & Box Section Rates
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Calculates weight-based framing (KG Rate / C-Value) and running door frame section adjustment rates.
                </p>
              </div>

              {/* KG Rate & Box Piece Rate */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white">KG Rate (Frame + Box C-Value)</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Applied to Frame Weight + Box Weight (Step 1 & Step 2)</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-cyan-300">₹{rates.kgRate} / kg</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.kgRate}
                          onChange={(e) => updateRate('kgRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-right text-sm text-white"
                        />
                        <span className="text-slate-400 text-xs">/ kg</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white">Box Piece Rate</span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Standard box partition accessory unit rate</p>
                    </div>
                    {isLocked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-xs text-slate-400">Current Fixed Rate:</span>
                    {isLocked ? (
                      <span className="text-sm font-mono font-bold text-cyan-300">₹{rates.boxPieceRate} / box</span>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono">
                        <span>₹</span>
                        <NumericInput
                          type="number"
                          value={rates.boxPieceRate}
                          onChange={(e) => updateRate('boxPieceRate', parseFloat(e.target.value) || 0)}
                          className="w-24 px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-right text-sm text-white"
                        />
                        <span className="text-slate-400 text-xs">/ box</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Door Frame Section Running Rates */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Door Frame Section Rates (per 10 cm step)
                </h4>
                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/70">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                        <th className="p-3">SECTION</th>
                        <th className="p-3 text-right">WITHOUT SILL RATE (₹/10cm)</th>
                        <th className="p-3 text-right">WITH SILL RATE (₹/10cm)</th>
                        <th className="p-3 text-right">LAST UPDATED</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {Object.keys(rates.doorFrameSectionRates).map((sec) => {
                        const row = rates.doorFrameSectionRates[sec];
                        const timestamp = rates.fieldTimestamps[`dfs_${sec}`] || rates.lastUpdated;

                        return (
                          <tr key={sec} className="hover:bg-slate-900/50">
                            <td className="p-3 font-bold text-purple-300">{sec}</td>
                            <td className="p-3 text-right">
                              {isLocked ? (
                                <span className="text-white">₹{row.withoutSillRate}</span>
                              ) : (
                                <NumericInput
                                  type="number"
                                  value={row.withoutSillRate}
                                  onChange={(e) =>
                                    updateDoorFrameSectionRate(
                                      sec,
                                      parseFloat(e.target.value) || 0,
                                      row.withSillRate
                                    )
                                  }
                                  className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white"
                                />
                              )}
                            </td>
                            <td className="p-3 text-right">
                              {isLocked ? (
                                <span className="text-white">₹{row.withSillRate}</span>
                              ) : (
                                <NumericInput
                                  type="number"
                                  value={row.withSillRate}
                                  onChange={(e) =>
                                    updateDoorFrameSectionRate(
                                      sec,
                                      row.withoutSillRate,
                                      parseFloat(e.target.value) || 0
                                    )
                                  }
                                  className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white"
                                />
                              )}
                            </td>
                            <td className="p-3 text-right text-[11px] text-slate-400">{formatDate(timestamp)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ACCESSORIES RATES */}
          {activeTab === 'accessories_rates' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-cyan-400" />
                  Hardware & Accessories Rates Master
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Full control over standard catalog partitions, designs, GP Pipes, Beeding, Screws, Hinges, Hooks, and Stoppers.
                </p>
              </div>

              {/* Standard Accessories Catalog Rates */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Standard Window Accessories Catalog Rates
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { key: 'boxPartition', label: 'Box Partition', unit: '₹ / partition' },
                    { key: 'splitPartition', label: 'Split Partition', unit: '₹ / partition' },
                    { key: 'louverDesign', label: 'Louver Design', unit: '₹ / column' },
                    { key: 'checkDesign', label: 'Check Design', unit: '₹ / column' },
                    { key: 'simpleDesign', label: 'Simple Design', unit: '₹ / column' },
                  ].map((acc) => {
                    const val = (rates.accessories as any)[acc.key];
                    const timestamp = rates.fieldTimestamps[`acc_${acc.key}`] || rates.lastUpdated;

                    return (
                      <div key={acc.key} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-200">{acc.label}</span>
                          {isLocked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5 text-emerald-400" />}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                          <span className="text-[11px] text-slate-400">Fixed Rate:</span>
                          {isLocked ? (
                            <span className="font-mono text-cyan-300 font-bold text-xs">{val} {acc.unit}</span>
                          ) : (
                            <div className="flex items-center gap-1 font-mono">
                              <NumericInput
                                type="number"
                                value={val}
                                onChange={(e) => updateAccessoryRate(acc.key as any, parseFloat(e.target.value) || 0)}
                                className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white"
                              />
                              <span className="text-[10px] text-slate-400">{acc.unit}</span>
                            </div>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono text-right">{formatDate(timestamp)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* GP Pipe Rates (Step 8) */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                  <span>Step 8 GP Pipe Category Rates (₹ / meter)</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {Object.keys(rates.pipeRates).map((cat) => {
                    const rate = rates.pipeRates[cat];
                    const timestamp = rates.fieldTimestamps[`pipe_${cat}`] || rates.lastUpdated;

                    return (
                      <div key={cat} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-rose-300">{cat}</span>
                          {isLocked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5 text-emerald-400" />}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                          <span className="text-[11px] text-slate-400">Rate / m:</span>
                          {isLocked ? (
                            <span className="font-mono text-cyan-300 font-bold text-xs">₹{rate} / m</span>
                          ) : (
                            <div className="flex items-center gap-1 font-mono">
                              <NumericInput
                                type="number"
                                value={rate}
                                onChange={(e) => updatePipeRate(cat, parseFloat(e.target.value) || 0)}
                                className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white"
                              />
                              <span className="text-[10px] text-slate-400">₹/m</span>
                            </div>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono text-right">{formatDate(timestamp)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 10 Hinge Category Rates */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Step 10 Hinge Categories & Rates (₹ / piece)
                  </h4>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => setShowAddHinge(!showAddHinge)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800 hover:bg-cyan-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Hinge Category</span>
                    </button>
                  )}
                </div>

                {showAddHinge && !isLocked && (
                  <form onSubmit={handleAddHingeSubmit} className="p-3 rounded-xl bg-slate-950 border border-cyan-800/80 flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      placeholder="Category name (e.g. 4 inch Heavy Hinge)"
                      value={newHingeName}
                      onChange={(e) => setNewHingeName(e.target.value)}
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      required
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-slate-400">₹</span>
                      <NumericInput
                        type="number"
                        value={newHingeRate}
                        onChange={(e) => setNewHingeRate(parseFloat(e.target.value) || 0)}
                        className="w-24 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white"
                    >
                      Save Category
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddHinge(false)}
                      className="px-2 py-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rates.hingeRates.map((h) => {
                    const timestamp = rates.fieldTimestamps[`hinge_${h.id}`] || rates.lastUpdated;

                    return (
                      <div key={h.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-200">{h.category}</span>
                          <div className="flex items-center gap-1">
                            {!isLocked && rates.hingeRates.length > 1 && (
                              <button
                                type="button"
                                onClick={() => deleteHingeCategory(h.id)}
                                className="p-1 rounded text-slate-500 hover:text-rose-400"
                                title="Delete category"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                            {isLocked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5 text-emerald-400" />}
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                          <span className="text-[11px] text-slate-400">Rate / pc:</span>
                          {isLocked ? (
                            <span className="font-mono text-cyan-300 font-bold text-xs">₹{h.xValue} / pc</span>
                          ) : (
                            <div className="flex items-center gap-1 font-mono">
                              <NumericInput
                                type="number"
                                value={h.xValue}
                                onChange={(e) => updateHingeRate(h.id, parseFloat(e.target.value) || 0)}
                                className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-cyan-700 text-right text-xs text-white"
                              />
                              <span className="text-[10px] text-slate-400">₹/pc</span>
                            </div>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono text-right">{formatDate(timestamp)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: PRICING HISTORY */}
          {activeTab === 'pricing_history' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <History className="h-4 w-4 text-cyan-400" />
                    Master Price Update Audit History
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Immutable log of all rate revisions, recorded automatically whenever an Admin updates any price.
                  </p>
                </div>
                {history.length > 0 && !isLocked && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Clear all pricing history logs?')) {
                        clearHistory();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Audit History</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="p-12 text-center rounded-xl bg-slate-950/40 border border-slate-800/80 space-y-2">
                  <Clock className="h-8 w-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-300">No price updates recorded yet</p>
                  <p className="text-xs text-slate-500">
                    Whenever an Admin unlocks the Price Master and modifies rates, the audit entry with previous vs new price is preserved here.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/70">
                  <div className="overflow-x-auto max-h-[500px]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-mono text-[11px] sticky top-0">
                          <th className="p-3">DATE & TIME</th>
                          <th className="p-3">RATE / ITEM NAME</th>
                          <th className="p-3">CATEGORY</th>
                          <th className="p-3 text-right">PREVIOUS PRICE</th>
                          <th className="p-3 text-right">NEW PRICE</th>
                          <th className="p-3 text-right">CHANGE</th>
                          <th className="p-3 text-center">UPDATED BY</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {history.map((item) => {
                          const diff = item.newPrice - item.previousPrice;
                          const percent = item.previousPrice > 0 ? (diff / item.previousPrice) * 100 : 0;
                          const isIncrease = diff > 0;

                          return (
                            <tr key={item.id} className="hover:bg-slate-900/50">
                              <td className="p-3 text-slate-400 text-[11px] whitespace-nowrap">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="h-3 w-3 text-slate-500" />
                                  {formatDate(item.updatedAt)}
                                </span>
                              </td>
                              <td className="p-3 font-bold text-white font-sans">{item.rateName}</td>
                              <td className="p-3 text-slate-400 text-[11px] uppercase tracking-wider">{item.category}</td>
                              <td className="p-3 text-right text-slate-400">
                                ₹{item.previousPrice.toFixed(2)} <span className="text-[10px]">{item.unit}</span>
                              </td>
                              <td className="p-3 text-right font-bold text-cyan-300">
                                ₹{item.newPrice.toFixed(2)} <span className="text-[10px]">{item.unit}</span>
                              </td>
                              <td className="p-3 text-right">
                                <span
                                  className={`inline-flex items-center gap-1 font-bold ${isIncrease ? 'text-rose-400' : 'text-emerald-400'
                                    }`}
                                >
                                  {isIncrease ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                  {isIncrease ? '+' : ''}
                                  {diff.toFixed(2)} ({isIncrease ? '+' : ''}
                                  {percent.toFixed(1)}%)
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-950/80 text-indigo-300 border border-indigo-800">
                                  {item.updatedBy || 'Admin'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: WHATSAPP CLOUD API */}
          {activeTab === 'whatsapp_api' && (
            <div className="space-y-5 max-w-3xl">
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-700/50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-emerald-400" />
                    WhatsApp Business Cloud API (Auto PDF Delivery)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Automatically uploads & sends the Quotation PDF directly to the client&apos;s WhatsApp number when you click <strong className="text-emerald-300">SHARE WHATSAPP</strong>.
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                    isWhatsAppApiReady(waConfig)
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600/60'
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {isWhatsAppApiReady(waConfig) ? 'API ACTIVE' : 'NOT CONFIGURED'}
                </span>
              </div>

              <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-bold text-slate-200">
                      Enable Automatic WhatsApp PDF Sending
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      When enabled, clicking SHARE WHATSAPP sends the PDF directly via Meta Cloud API without manual attachment.
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={waConfig.enabled}
                      onChange={(e) =>
                        setWaConfig((prev) => ({ ...prev, enabled: e.target.checked }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Phone Number ID *
                    </label>
                    <input
                      type="text"
                      value={waConfig.phoneNumberId}
                      onChange={(e) =>
                        setWaConfig((prev) => ({ ...prev, phoneNumberId: e.target.value }))
                      }
                      placeholder="e.g. 104829371829401"
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-emerald-500 px-3 py-2 text-xs font-mono text-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Country Code
                      </label>
                      <input
                        type="text"
                        value={waConfig.defaultCountryCode}
                        onChange={(e) =>
                          setWaConfig((prev) => ({
                            ...prev,
                            defaultCountryCode: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                        placeholder="91"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-emerald-500 px-3 py-2 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Graph API Version
                      </label>
                      <input
                        type="text"
                        value={waConfig.apiVersion}
                        onChange={(e) =>
                          setWaConfig((prev) => ({ ...prev, apiVersion: e.target.value }))
                        }
                        placeholder="v21.0"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-emerald-500 px-3 py-2 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-300">
                      Permanent Access Token *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowWaToken((prev) => !prev)}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold"
                    >
                      {showWaToken ? 'Hide Token' : 'Show Token'}
                    </button>
                  </div>
                  <input
                    type={showWaToken ? 'text' : 'password'}
                    value={waConfig.accessToken}
                    onChange={(e) =>
                      setWaConfig((prev) => ({ ...prev, accessToken: e.target.value }))
                    }
                    placeholder="EAAG..."
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-emerald-500 px-3 py-2 text-xs font-mono text-white focus:outline-none"
                  />
                </div>

                {waStatusMsg && (
                  <div
                    className={`p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                      waStatusMsg.ok
                        ? 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300'
                        : 'bg-rose-950/70 border-rose-700/60 text-rose-300'
                    }`}
                  >
                    {waStatusMsg.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{waStatusMsg.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      saveWhatsAppApiConfig(waConfig);
                      setWaStatusMsg({
                        ok: true,
                        text: 'WhatsApp API settings saved! Click SHARE WHATSAPP in Quotation to send PDFs automatically.',
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition-all active:scale-95"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save WhatsApp API Settings</span>
                  </button>

                  <button
                    type="button"
                    disabled={waTesting}
                    onClick={async () => {
                      setWaTesting(true);
                      setWaStatusMsg(null);
                      const res = await testWhatsAppApiConnection(waConfig);
                      setWaTesting(false);
                      if (res.ok) {
                        saveWhatsAppApiConfig(waConfig);
                        setWaStatusMsg({
                          ok: true,
                          text: `Connected! Verified Business: ${res.verifiedName || 'WhatsApp Business'} (${res.displayPhone || waConfig.phoneNumberId})`,
                        });
                      } else {
                        setWaStatusMsg({
                          ok: false,
                          text: `Connection failed: ${res.error || 'Unknown error'}`,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-bold transition-all disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{waTesting ? 'Testing...' : 'Test Connection'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5 text-xs text-slate-300">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Quick Setup (Meta WhatsApp Business Cloud API)</span>
                </div>
                <ol className="list-decimal pl-5 space-y-1 text-[11px] text-slate-400">
                  <li>Open <span className="text-cyan-300 font-mono">developers.facebook.com</span> → select your App → <strong className="text-slate-200">WhatsApp → API Setup</strong>.</li>
                  <li>Copy your <strong className="text-slate-200">Phone Number ID</strong> and paste it above.</li>
                  <li>Create a <strong className="text-slate-200">System User Permanent Access Token</strong> with <span className="font-mono text-slate-300">whatsapp_business_messaging</span> permission and paste it above.</li>
                  <li>Turn on <strong className="text-emerald-300">Enable Automatic WhatsApp PDF Sending</strong>, click <strong className="text-slate-200">Test Connection</strong>, and click <strong className="text-slate-200">Save</strong>.</li>
                </ol>
              </div>
            </div>
          )}

          {/* TAB 7: ADMIN SECURITY */}
          {activeTab === 'admin_security' && (
            <div className="space-y-6 max-w-3xl">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Shield className="h-4 w-4 text-cyan-400" />
                  Admin Security & Authentication Controls
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Protect costing masters against unauthorized edits. Default PIN is <strong className="text-cyan-400">1234</strong>.
                </p>
              </div>

              {/* Status Card */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-300">Current Security State</div>
                  <div className="flex items-center gap-2 mt-1">
                    {isLocked ? (
                      <span className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
                        <Lock className="h-4 w-4" /> Locked (Read-Only Costing Mode)
                      </span>
                    ) : (
                      <span className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                        <Unlock className="h-4 w-4" /> Unlocked (Admin Edit Session Active)
                      </span>
                    )}
                  </div>
                </div>

                {isLocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPinError('');
                      setShowPinModal(true);
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow"
                  >
                    Unlock Now
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={lock}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  >
                    Lock Now
                  </button>
                )}
              </div>

              {/* Change Admin PIN Form */}
              <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
                  <KeyRound className="h-4 w-4 text-cyan-400" />
                  <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Change Admin PIN</span>
                </div>

                <form onSubmit={handleChangePinSubmit} className="space-y-3">
                  {pinChangeStatus.message && (
                    <div
                      className={`p-3 rounded-lg text-xs font-semibold ${pinChangeStatus.success
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                        : 'bg-rose-950/80 text-rose-300 border border-rose-800'
                        }`}
                    >
                      {pinChangeStatus.message}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">Current PIN</label>
                      <input
                        type="password"
                        placeholder="Current PIN (Default: 1234)"
                        value={currentPinInput}
                        onChange={(e) => setCurrentPinInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">New 4+ Digit PIN</label>
                      <input
                        type="password"
                        placeholder="New PIN"
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">Confirm New PIN</label>
                      <input
                        type="password"
                        placeholder="Confirm New PIN"
                        value={confirmPinInput}
                        onChange={(e) => setConfirmPinInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md active:scale-95 transition-all"
                    >
                      Update Admin PIN
                    </button>
                  </div>
                </form>
              </div>

              {/* Permanent Storage Health */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <HardDrive className="h-4 w-4 text-emerald-400" />
                    Permanent Storage Health
                  </span>
                  <span className="font-mono text-emerald-400 font-bold">100% PERSISTENT</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  All price modifications are saved directly to browser LocalStorage (Enterprise Key: <code className="text-cyan-300">nsw_fixed_price_master_v1</code>). Prices remain completely intact across browser restarts, page reloads, and quotation resets.
                </p>
              </div>

              {/* Reset to Factory Defaults */}
              <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-900/50 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                      Reset to Factory Default Prices
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Restores all master pricing, pipe rates, hinge rates, and catalog values to standard defaults.
                    </p>
                  </div>
                  {!showResetConfirm && (
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900 shrink-0"
                    >
                      Reset Defaults
                    </button>
                  )}
                </div>

                {/* Erase Everything (Zero Dummy Data) */}
                <div className="pt-3 border-t border-rose-900/50 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-red-300 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-red-400" />
                      Erase All App Data (Blank Slate — ₹0.00)
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Erases all Estimations, Sale Orders, Parties, Bank Accounts, Cash, Expenses, Custom Products &amp; Staff Users with zero dummy defaults so you set your own values.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        !window.confirm(
                          'Erase ALL app data (Estimations, Sale Orders, Parties, Banks, Expenses, Saved Products, Staff Logins) and start completely blank at ₹0.00?'
                        )
                      ) {
                        return;
                      }
                      try {
                        localStorage.clear();
                        sessionStorage.clear();
                      } catch {
                        // ignore
                      }
                      try {
                        if (typeof window !== 'undefined' && 'indexedDB' in window) {
                          const req = window.indexedDB.deleteDatabase('NationalSteelCalculatorDB');
                          req.onsuccess = () => window.location.reload();
                          req.onerror = () => window.location.reload();
                          req.onblocked = () => window.location.reload();
                          window.setTimeout(() => window.location.reload(), 600);
                          return;
                        }
                      } catch {
                        // ignore
                      }
                      window.location.reload();
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-red-600 hover:bg-red-500 text-white border border-red-400/40 shrink-0"
                  >
                    Erase Everything
                  </button>
                </div>

                {showResetConfirm && (
                  <form onSubmit={handleResetDefaultsSubmit} className="pt-3 border-t border-rose-900/60 space-y-3">
                    {resetStatus.message && (
                      <div
                        className={`p-2 rounded text-xs font-semibold ${resetStatus.success ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                      >
                        {resetStatus.message}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        placeholder="Enter Admin PIN to Confirm"
                        value={resetPinInput}
                        onChange={(e) => setResetPinInput(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-rose-700 text-xs text-white"
                        required
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white"
                      >
                        Confirm Factory Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowResetConfirm(false);
                          setResetPinInput('');
                        }}
                        className="px-2 py-1.5 text-xs text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* TAB: ASK AI — GEMINI MATH SOLVER & API KEY SETUP */}
          {activeTab === 'ask_ai' && (
            <div className="space-y-4">
              <AskAiMathAssistant
                focusTrigger={focusAskAiTrigger}
                onAddItem={onAddItem}
              />
            </div>
          )}
        </div>

        {/* Bottom Footer Info */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-slate-800 bg-slate-950/80 text-xs">
          <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px]">
            <Info className="h-3.5 w-3.5 text-cyan-400" />
            <span>Rule: Normal Quotation Resets will NEVER overwrite or reset Fixed Price Master rates.</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-400 text-[11px]">
              Active Master: <strong className="text-white font-mono">Rule 11 Enterprise Engine</strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all"
            >
              Close Dashboard
            </button>
          </div>
        </div>
      </div>

      {/* ADMIN PIN PROMPT MODAL */}
      {showPinModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Admin Authentication</h3>
                  <p className="text-[11px] text-slate-400">Enter Admin PIN to unlock Price Master</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              {pinError && (
                <div className="p-2.5 rounded-lg bg-rose-950/80 border border-rose-800 text-xs font-semibold text-rose-300">
                  {pinError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Admin Security PIN</label>
                <input
                  type="password"
                  autoFocus
                  placeholder="Enter 4-digit PIN (Default: 1234)"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-lg tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <p className="text-[10px] text-slate-500 text-center">
                  Factory default PIN: <code className="text-cyan-400">1234</code> (Configurable in Security tab)
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-xs font-bold text-white shadow"
                >
                  Unlock Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

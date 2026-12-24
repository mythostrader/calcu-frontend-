import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  Building2,
  Plus,
  Download,
  Upload,
  Lock,
  ExternalLink,
  RotateCcw,
  Info,
  AlertTriangle,
  X,
  Palette,
  Sun,
  Sunset,
  Moon,
  Clock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getDailyTimeGreeting,
  getSalutation,
  getTodayLoginStats,
  getVoiceWishEnabled,
  getAvailableEnglishVoices,
  loadGenderPrefs,
  loadPreferredVoiceNames,
  savePreferredVoiceName,
  saveUserGenderPref,
  setVoiceWishEnabled,
  speakDailyGreeting,
  type GenderOption,
} from '../lib/greetingUtils';
import {
  DEFAULT_FREELANCER_PERMISSIONS,
  loadFreelancerStore,
  saveFreelancerStore,
  type FreelancerAccount,
  type FreelancerStoreState,
} from '../lib/freelancerStore';
import {
  DEFAULT_ROLE_PERMISSIONS,
  appendAuditLog,
  createBackupSnapshot,
  createDefaultErpSettings,
  downloadJsonBackupFile,
  getActiveFirm,
  getActiveFirmSettings,
  getActiveUser,
  loadBackupSnapshots,
  resetErpTransactionsKeepSettings,
  saveErpState,
} from '../lib/erpStore';
import type {
  ErpBankAccount,
  ErpFirm,
  ErpRolePermissions,
  ErpSettings,
  ErpState,
  ErpUser,
  ErpUserRole,
} from '../lib/erpStore';
import { usePriceMaster } from '../context/PriceMasterContext';
import { ShortcutSettingsPanel } from './ShortcutSettingsPanel';
import { EstimationThemeModal } from './EstimationThemeModal';
import {
  loadEstimationThemePreferences,
  saveEstimationThemePreferences,
} from '../lib/estimationThemes';
import type { EstimationThemePreferences } from '../lib/estimationThemes';
import { NumericInput } from './NumericInput';

interface ErpSettingsDashboardProps {
  erpState: ErpState;
  initialSection?: string;
  onChangeErpState: (next: ErpState) => void;
  onBackToDashboard: () => void;
  onOpenPriceMasterModal: () => void;
  onOpenStPlModal: () => void;
  onOpenQuotationTab: () => void;
  onAfterFullReset?: () => void;
  onLockLogout?: () => void;
}

interface SidebarGroup {
  group: string;
  items: Array<{ id: string; label: string }>;
}

const SETTINGS_NAV: SidebarGroup[] = [
  {
    group: 'GENERAL',
    items: [
      { id: 'application', label: 'Application Settings' },
      { id: 'company_profile', label: 'Company Profile' },
      { id: 'multi_firm', label: 'Multi Firm' },
      { id: 'backup_history', label: 'Backup & History' },
      { id: 'shortcuts', label: 'Shortcut Keys' },
    ],
  },
  {
    group: 'TRANSACTION',
    items: [
      { id: 'est_config', label: 'Estimation Configuration' },
      { id: 'quote_config', label: 'Quotation Configuration' },
      { id: 'invoice_config', label: 'Invoice Configuration' },
      { id: 'numbering', label: 'Numbering System' },
    ],
  },
  {
    group: 'PRINT',
    items: [
      { id: 'print_settings', label: 'Estimation Print Settings' },
      { id: 'sale_order_print_settings', label: 'Sale Order Print Settings' },
      { id: 'pdf_custom', label: 'PDF Customization' },
      { id: 'est_templates', label: 'Estimation Templates' },
    ],
  },
  {
    group: 'TAXES & GST',
    items: [
      { id: 'gst_config', label: 'GST Configuration' },
      { id: 'tax_settings', label: 'Tax Settings' },
    ],
  },
  {
    group: 'PARTY',
    items: [
      { id: 'customer_mgmt', label: 'Customer Management' },
      { id: 'supplier_mgmt', label: 'Supplier Management' },
    ],
  },
  {
    group: 'ITEM',
    items: [
      { id: 'product_mgmt', label: 'Product Management' },
      { id: 'product_categories', label: 'Product Categories' },
      { id: 'pricing_config', label: 'Pricing Configuration' },
    ],
  },
  {
    group: 'ACCOUNTING',
    items: [
      { id: 'payment_settings', label: 'Payment Settings' },
      { id: 'account_config', label: 'Account Configuration' },
    ],
  },
  {
    group: 'SECURITY',
    items: [
      { id: 'user_management', label: 'User Management' },
      { id: 'freelancer_users', label: 'Freelancer Users' },
      { id: 'staff_permissions', label: 'Staff Permissions' },
      { id: 'login_history', label: 'Login History' },
      { id: 'audit_trail', label: 'Audit Trail' },
    ],
  },
];

export const ErpSettingsDashboard: React.FC<ErpSettingsDashboardProps> = ({
  erpState,
  initialSection = 'application',
  onChangeErpState,
  onBackToDashboard,
  onOpenPriceMasterModal,
  onOpenStPlModal,
  onOpenQuotationTab,
  onAfterFullReset,
  onLockLogout,
}) => {
  const {
    savedEstimations,
    savedSaleOrders,
    savedCustomProducts,
    clearAllTransactionsFromDb,
  } = usePriceMaster();

  const [activeNav, setActiveNav] = useState<string>(initialSection || 'application');
  const [draftSettings, setDraftSettings] = useState<ErpSettings>(() => getActiveFirmSettings(erpState));
  const [firmProfileDraft, setFirmProfileDraft] = useState<ErpFirm>(() => getActiveFirm(erpState));
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Multi-firm add form
  const [newFirmName, setNewFirmName] = useState('');
  const [newFirmPhone, setNewFirmPhone] = useState('');
  const [newFirmGstin, setNewFirmGstin] = useState('');
  const [newFirmPrefix, setNewFirmPrefix] = useState('NMF');

  // Category add
  const [newCategory, setNewCategory] = useState('');

  // Bank add
  const [newBankName, setNewBankName] = useState('');
  const [newBankAcc, setNewBankAcc] = useState('');

  // Freelancer Users (Isolated from Staff)
  const [freelancerStore, setFreelancerStore] = useState<FreelancerStoreState>(() =>
    loadFreelancerStore()
  );
  const [newFlName, setNewFlName] = useState('');
  const [newFlUsername, setNewFlUsername] = useState('');
  const [newFlPassword, setNewFlPassword] = useState('');
  const [newFlPhone, setNewFlPhone] = useState('');
  const [newFlLocation, setNewFlLocation] = useState('');
  const [newFlRole, setNewFlRole] = useState<'Freelancer' | 'Senior Freelancer' | 'Partner'>('Freelancer');
  const [newBankIfsc, setNewBankIfsc] = useState('');
  const [newBankBal, setNewBankBal] = useState('0');

  // User add & edit
  const [newUserName, setNewUserName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPin, setNewUserPin] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserRole, setNewUserRole] = useState<ErpUserRole>('Sales');
  const [newUserGender, setNewUserGender] = useState<'male' | 'female'>('male');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserDraft, setEditUserDraft] = useState({
    name: '',
    username: '',
    pin: '',
    email: '',
    role: 'Sales' as ErpUserRole,
    gender: 'male' as 'male' | 'female',
    active: true,
  });

  // Audit search
  const [auditQuery, setAuditQuery] = useState('');
  const [snapshots, setSnapshots] = useState(() => loadBackupSnapshots());
  const [showFullResetConfirm, setShowFullResetConfirm] = useState(false);
  const [showFactoryResetConfirm, setShowFactoryResetConfirm] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => getVoiceWishEnabled());
  const [genderPrefs, setGenderPrefs] = useState<Record<string, GenderOption>>(() =>
    loadGenderPrefs()
  );
  const [preferredVoices, setPreferredVoices] = useState<Record<GenderOption, string>>(() =>
    loadPreferredVoiceNames()
  );
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>(() =>
    getAvailableEnglishVoices()
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => setAvailableVoices(getAvailableEnglishVoices());
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
  }, []);

  useEffect(() => {
    if (activeNav !== 'user_management') return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [activeNav]);

  const handleConfirmFactoryReset = () => {
    if (activeUser.role !== 'Admin') {
      showToast('Permission denied: Only Admin can perform a Factory Reset.');
      setShowFactoryResetConfirm(false);
      return;
    }
    try {
      clearAllTransactionsFromDb();
    } catch {
      // ignore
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
  };
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [themePrefs, setThemePrefs] = useState<EstimationThemePreferences>(() =>
    loadEstimationThemePreferences()
  );

  const handleUpdateThemePrefs = (next: EstimationThemePreferences) => {
    setThemePrefs(next);
    saveEstimationThemePreferences(next);
    showToast('Theme preferences saved!');
  };

  const handleConfirmFullReset = () => {
    if (!activeUser.permissions.canDeleteRecords) {
      showToast(`Permission denied: ${activeUser.role} role cannot perform Full Reset.`);
      setShowFullResetConfirm(false);
      return;
    }
    clearAllTransactionsFromDb();
    const next = resetErpTransactionsKeepSettings(erpState);
    onChangeErpState(next);
    onAfterFullReset?.();
    setShowFullResetConfirm(false);
    showToast('Full Reset complete! All dashboard totals, quotes, orders & parties reset to ₹0.00.');
  };

  const activeFirm = getActiveFirm(erpState);
  const activeUser = getActiveUser(erpState);
  const adminUser = erpState.users.find((u) => u.role === 'Admin') || erpState.users[0];
  const canEditSettings = activeUser.permissions.canManageSettings;

  const greetingInfo = getDailyTimeGreeting(now);
  const activeUserGender: GenderOption =
    activeUser.gender || genderPrefs[activeUser.id] || 'male';
  const activeSalutation = getSalutation(activeUserGender);
  const activeTodayStats = getTodayLoginStats(erpState.loginHistory, activeUser.id, now);
  const GreetingIcon =
    greetingInfo.period === 'morning'
      ? Sun
      : greetingInfo.period === 'afternoon'
      ? Sunset
      : Moon;

  const handleSetUserGender = (userId: string, gender: GenderOption) => {
    saveUserGenderPref(userId, gender);
    setGenderPrefs((prev) => ({ ...prev, [userId]: gender }));
    const next: ErpState = {
      ...erpState,
      users: erpState.users.map((u) => (u.id === userId ? { ...u, gender } : u)),
    };
    saveErpState(next);
    onChangeErpState(next);
    if (voiceEnabled && userId === activeUser.id) {
      speakDailyGreeting(greetingInfo.greeting, gender, activeUser.name);
    }
  };

  const handleToggleVoiceWish = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    setVoiceWishEnabled(next);
    if (next) {
      speakDailyGreeting(greetingInfo.greeting, activeUserGender, activeUser.name, activeFirm.name);
    }
  };

  const handleSelectSpeakerVoice = (voiceName: string) => {
    savePreferredVoiceName(activeUserGender, voiceName);
    setPreferredVoices((prev) => ({ ...prev, [activeUserGender]: voiceName }));
    if (voiceEnabled) {
      speakDailyGreeting(greetingInfo.greeting, activeUserGender, activeUser.name, activeFirm.name);
    }
  };

  const handleQuickSwitchToAdmin = () => {
    if (!adminUser) return;
    let next: ErpState = {
      ...erpState,
      activeUserId: adminUser.id,
      loginHistory: [
        {
          id: `login-${Date.now()}`,
          userId: adminUser.id,
          userName: adminUser.name,
          role: adminUser.role,
          timestamp: new Date().toISOString(),
          device: navigator.platform || 'Desktop',
          status: 'Switched' as const,
        },
        ...erpState.loginHistory,
      ].slice(0, 50),
    };
    next = appendAuditLog(next, 'Security', 'Switched to Admin', `Unlocked settings as ${adminUser.name}`);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Switched to ${adminUser.name} (Admin) — Save Settings unlocked!`);
  };

  useEffect(() => {
    setDraftSettings(getActiveFirmSettings(erpState));
    setFirmProfileDraft(getActiveFirm(erpState));
    setDirty(false);
  }, [erpState.activeFirmId]);

  useEffect(() => {
    if (initialSection) setActiveNav(initialSection);
  }, [initialSection]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const updateSettingsSection = <K extends keyof ErpSettings>(
    key: K,
    patch: Partial<ErpSettings[K]>
  ) => {
    setDraftSettings((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
    setDirty(true);
  };

  const handleSaveSettings = () => {
    if (!canEditSettings) {
      showToast('Permission denied: Admin access required to modify settings.');
      return;
    }
    let next: ErpState = {
      ...erpState,
      firms: erpState.firms.map((f) => (f.id === firmProfileDraft.id ? firmProfileDraft : f)),
      settingsByFirm: {
        ...erpState.settingsByFirm,
        [erpState.activeFirmId]: draftSettings,
      },
    };
    next = appendAuditLog(
      next,
      'ERP Settings',
      'Saved Settings',
      `Updated "${activeNav}" configuration for ${firmProfileDraft.name}`
    );
    saveErpState(next);
    onChangeErpState(next);
    setDirty(false);
    showToast('Settings saved permanently to database!');
  };

  const handleResetSection = () => {
    setDraftSettings(createDefaultErpSettings());
    setDirty(true);
    showToast('Defaults loaded — click Save Settings to apply.');
  };

  // Multi-Firm Actions
  const handleAddFirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser.permissions.canManageFirms) {
      showToast(`Permission denied: Only Admin can add firms.`);
      return;
    }
    if (!newFirmName.trim()) return;
    const id = `firm-${Date.now()}`;
    const newFirm: ErpFirm = {
      id,
      name: newFirmName.trim(),
      tagline: 'Steel Doors & Windows Fabrication Division',
      gstin: newFirmGstin.trim().toUpperCase(),
      phone: newFirmPhone.trim(),
      email: '',
      address: '',
      state: 'Kerala',
      bankName: '',
      accountNo: '',
      ifsc: '',
      upiId: '',
      estimationPrefix: newFirmPrefix.trim() || 'NMF',
      saleOrderPrefix: 'SO-',
      invoicePrefix: 'INV-',
      isDefault: false,
      createdAt: new Date().toISOString(),
    };
    let next: ErpState = {
      ...erpState,
      firms: [...erpState.firms, newFirm],
      settingsByFirm: {
        ...erpState.settingsByFirm,
        [id]: createDefaultErpSettings(),
      },
    };
    next = appendAuditLog(next, 'Multi Firm', 'Added Firm', `Created firm "${newFirm.name}"`);
    saveErpState(next);
    onChangeErpState(next);
    setNewFirmName('');
    setNewFirmPhone('');
    setNewFirmGstin('');
    showToast(`Added new firm: ${newFirm.name}`);
  };

  const handleSwitchFirm = (firmId: string) => {
    const f = erpState.firms.find((x) => x.id === firmId);
    if (!f) return;
    let next: ErpState = { ...erpState, activeFirmId: firmId };
    next = appendAuditLog(next, 'Multi Firm', 'Switched Firm', `Switched to ${f.name}`);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Active firm: ${f.name}`);
  };

  const handleSetDefaultFirm = (firmId: string) => {
    if (!activeUser.permissions.canManageFirms) {
      showToast('Only Admin can change the default firm.');
      return;
    }
    const f = erpState.firms.find((x) => x.id === firmId);
    let next: ErpState = {
      ...erpState,
      firms: erpState.firms.map((x) => ({ ...x, isDefault: x.id === firmId })),
    };
    next = appendAuditLog(next, 'Multi Firm', 'Default Firm Changed', `Set ${f?.name || firmId} as default`);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`${f?.name} is now the default firm.`);
  };

  // Bank Account Actions
  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankName.trim()) return;
    const bank: ErpBankAccount = {
      id: `bank-${Date.now()}`,
      firmId: erpState.activeFirmId,
      name: newBankName.trim(),
      accountNo: newBankAcc.trim() || 'XXXX-XXXX',
      ifsc: newBankIfsc.trim().toUpperCase(),
      openingBalance: Number(newBankBal) || 0,
      isDefault: false,
    };
    let next: ErpState = { ...erpState, bankAccounts: [...erpState.bankAccounts, bank] };
    next = appendAuditLog(next, 'Accounting', 'Added Bank Account', `${bank.name} (${bank.accountNo})`);
    saveErpState(next);
    onChangeErpState(next);
    setNewBankName('');
    setNewBankAcc('');
    setNewBankIfsc('');
    setNewBankBal('0');
    showToast(`Added bank account: ${bank.name}`);
  };

  // Login Security Config Toggle
  const handleToggleLoginConfig = (
    key: 'requireLoginOnStartup' | 'requirePinOnSwitch',
    val: boolean
  ) => {
    if (activeUser.role !== 'Admin') {
      showToast('Only Admin can change Login Security settings.');
      return;
    }
    let next: ErpState = {
      ...erpState,
      loginConfig: {
        requireLoginOnStartup: erpState.loginConfig?.requireLoginOnStartup ?? true,
        requirePinOnSwitch: erpState.loginConfig?.requirePinOnSwitch ?? true,
        [key]: val,
      },
    };
    next = appendAuditLog(
      next,
      'Security',
      'Updated Login Setup',
      `${key} set to ${val ? 'ON' : 'OFF'}`
    );
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Login setting updated!`);
  };

  // Staff User Actions
  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeUser.role !== 'Admin') {
      showToast('Only Admin can add new Admin or Staff users.');
      return;
    }
    if (!newUserName.trim()) return;
    const derivedUsername =
      newUserUsername.trim().toLowerCase().replace(/\s+/g, '') ||
      newUserName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
    const user: ErpUser = {
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      username: derivedUsername || 'user',
      pin: newUserPin.trim(),
      email: newUserEmail.trim() || `${derivedUsername || 'user'}@nsdw.in`,
      phone: newUserPhone.trim(),
      role: newUserRole,
      gender: newUserGender,
      active: true,
      permissions: { ...DEFAULT_ROLE_PERMISSIONS[newUserRole] },
      lastLogin: new Date().toISOString(),
    };
    let next: ErpState = { ...erpState, users: [...erpState.users, user] };
    next = appendAuditLog(
      next,
      'Security',
      'Added Login Account',
      `${user.name} (@${user.username}, ${user.role})`
    );
    saveErpState(next);
    onChangeErpState(next);
    setNewUserName('');
    setNewUserUsername('');
    setNewUserPin('');
    setNewUserEmail('');
    setNewUserPhone('');
    showToast(`Created ${user.role} login: ${user.name} (@${user.username})`);
  };

  const handleStartEditUser = (u: ErpUser) => {
    setEditingUserId(u.id);
    setEditUserDraft({
      name: u.name,
      username: u.username || '',
      pin: u.pin || '',
      email: u.email || '',
      role: u.role,
      gender: u.gender || 'male',
      active: u.active,
    });
  };

  const handleSaveEditUser = (userId: string) => {
    if (activeUser.role !== 'Admin') {
      showToast('Only Admin can edit user credentials.');
      return;
    }
    const target = erpState.users.find((u) => u.id === userId);
    if (!target) return;
    const otherActiveAdmins = erpState.users.filter(
      (u) => u.id !== userId && u.role === 'Admin' && u.active
    );
    if (
      target.role === 'Admin' &&
      (editUserDraft.role !== 'Admin' || !editUserDraft.active) &&
      otherActiveAdmins.length === 0
    ) {
      showToast('At least one active Admin account must remain.');
      return;
    }
    let next: ErpState = {
      ...erpState,
      users: erpState.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              name: editUserDraft.name.trim() || u.name,
              username:
                editUserDraft.username.trim().toLowerCase().replace(/\s+/g, '') || u.username,
              pin: editUserDraft.pin.trim(),
              email: editUserDraft.email.trim(),
              role: editUserDraft.role,
              gender: editUserDraft.gender,
              active: editUserDraft.active,
              permissions:
                editUserDraft.role !== u.role
                  ? { ...DEFAULT_ROLE_PERMISSIONS[editUserDraft.role] }
                  : u.permissions,
            }
          : u
      ),
    };
    next = appendAuditLog(
      next,
      'Security',
      'Updated User Login',
      `Updated credentials / role for ${editUserDraft.name || target.name} (${editUserDraft.role})`
    );
    saveErpState(next);
    onChangeErpState(next);
    setEditingUserId(null);
    showToast('User login details & PIN updated!');
  };

  const handleDeleteUser = (userId: string) => {
    if (activeUser.role !== 'Admin') {
      showToast('Only Admin can delete user accounts.');
      return;
    }
    const target = erpState.users.find((u) => u.id === userId);
    if (!target) return;
    if (target.id === erpState.activeUserId) {
      showToast('You cannot delete the currently signed-in account.');
      return;
    }
    const remainingAdmins = erpState.users.filter(
      (u) => u.id !== userId && u.role === 'Admin' && u.active
    );
    if (target.role === 'Admin' && remainingAdmins.length === 0) {
      showToast('At least one active Admin account must remain.');
      return;
    }
    let next: ErpState = {
      ...erpState,
      users: erpState.users.filter((u) => u.id !== userId),
    };
    next = appendAuditLog(next, 'Security', 'Deleted User', `Removed ${target.name} (${target.role})`);
    saveErpState(next);
    onChangeErpState(next);
    showToast(`Deleted user: ${target.name}`);
  };

  const handleTogglePermission = (userId: string, perm: keyof ErpRolePermissions) => {
    if (activeUser.role !== 'Admin') {
      showToast('Only Admin can modify staff permissions.');
      return;
    }
    let next: ErpState = {
      ...erpState,
      users: erpState.users.map((u) =>
        u.id === userId ? { ...u, permissions: { ...u.permissions, [perm]: !u.permissions[perm] } } : u
      ),
    };
    next = appendAuditLog(next, 'Security', 'Updated Permission', `Toggled ${perm} for user ${userId}`);
    saveErpState(next);
    onChangeErpState(next);
    showToast('Permission updated!');
  };

  const handleManualBackup = () => {
    const { nextState } = createBackupSnapshot(erpState, 'Settings Manual Backup', {
      estimations: savedEstimations.length,
      saleOrders: savedSaleOrders.length,
      customProducts: savedCustomProducts.length,
    });
    onChangeErpState(nextState);
    setSnapshots(loadBackupSnapshots());
    downloadJsonBackupFile(nextState, { savedEstimations, savedSaleOrders, savedCustomProducts });
    showToast('Backup saved & JSON file downloaded!');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed.erpState) {
          showToast('Invalid backup file.');
          return;
        }
        const restored = appendAuditLog(
          parsed.erpState,
          'Backup & History',
          'Restored File',
          `Imported ${file.name}`
        );
        saveErpState(restored);
        onChangeErpState(restored);
        showToast(`Restored backup from ${file.name}!`);
      } catch {
        showToast('Could not parse backup file.');
      }
    };
    reader.readAsText(file);
  };

  const ToggleRow: React.FC<{
    label: string;
    desc: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }> = ({ label, desc, checked, onChange }) => (
    <label className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-0 cursor-pointer">
      <div>
        <div className="text-xs font-bold text-slate-900">{label}</div>
        <div className="text-[11px] text-slate-500">{desc}</div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-blue-600 rounded cursor-pointer shrink-0"
      />
    </label>
  );

  if (!canEditSettings) {
    return (
      <div className="min-h-screen w-full bg-[#f4f6fa] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-7 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 m-0">Admin Access Required</h2>
            <p className="text-xs text-slate-500 mt-1.5 mb-0">
              You are signed in as <strong>{activeUser.name} ({activeUser.role})</strong>. Company
              settings, staff management, backups, and permissions are restricted to Admin accounts.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              ← Back to Dashboard
            </button>
            {onLockLogout && (
              <button
                type="button"
                onClick={onLockLogout}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm"
              >
                Sign In as Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#f3f6fc] text-[#182235]">
      {/* ==================== DARK NAVY SETTINGS SIDEBAR (STORE PRO THEME) ==================== */}
      <aside className="w-64 shrink-0 bg-[#1e2235] text-slate-200 flex flex-col border-r border-white/10 select-none">
        <div className="px-4 py-3.5 border-b border-white/10 bg-[#1e2235] flex items-center justify-between">
          <div>
            <div className="text-sm font-extrabold text-white">ERP Settings</div>
            <div className="text-[10px] text-sky-300 truncate max-w-[155px]">{activeFirm.name}</div>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {SETTINGS_NAV.map((grp) => (
            <div key={grp.group}>
              <div className="px-2.5 mb-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                {grp.group}
              </div>
              <div className="space-y-0.5">
                {grp.items.map((item) => {
                  const isActive = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveNav(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-[#363c57] text-white border border-white/15 shadow-sm'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* ==================== WHITE SETTINGS WORKSPACE ==================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar with Save Settings */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            <h1 className="text-base font-extrabold text-slate-900 m-0">
              {SETTINGS_NAV.flatMap((g) => g.items).find((i) => i.id === activeNav)?.label || 'Settings'}
            </h1>
            <p className="text-[11px] text-slate-500 m-0">
              Firm: <strong>{activeFirm.name}</strong> • Signed in as{' '}
              <strong>
                {activeUser.name} ({activeUser.role})
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!canEditSettings && (
              <button
                type="button"
                onClick={handleQuickSwitchToAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold transition-colors"
                title="Switch back to Owner / Admin role"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{activeUser.role} Mode • Switch to Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetSection}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-bold shadow-sm transition-colors ${
                dirty ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{dirty ? 'Save Settings *' : 'Save Settings'}</span>
            </button>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        <main className="flex-1 p-6 overflow-y-auto max-w-4xl w-full space-y-5">
          {/* ---------- GENERAL: APPLICATION SETTINGS ---------- */}
          {activeNav === 'application' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Currency Symbol</label>
                  <input
                    type="text"
                    value={draftSettings.general.currencySymbol}
                    onChange={(e) => updateSettingsSection('general', { currencySymbol: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date Format</label>
                  <select
                    value={draftSettings.general.dateFormat}
                    onChange={(e) =>
                      updateSettingsSection('general', {
                        dateFormat: e.target.value as ErpSettings['general']['dateFormat'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Decimal Places</label>
                  <select
                    value={draftSettings.general.decimalPlaces}
                    onChange={(e) =>
                      updateSettingsSection('general', { decimalPlaces: Number(e.target.value) as 0 | 2 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value={2}>2 Decimals (₹1,250.00)</option>
                    <option value={0}>0 Decimals (₹1,250)</option>
                  </select>
                </div>
              </div>
              <ToggleRow
                label="Auto-Save Estimation & Sale Order Drafts"
                desc="Continuously preserve work in progress across page reloads."
                checked={draftSettings.general.autoSaveDrafts}
                onChange={(v) => updateSettingsSection('general', { autoSaveDrafts: v })}
              />
              <ToggleRow
                label="Enable Automatic Scheduled Backup"
                desc="Automatically create local restore snapshots on schedule."
                checked={draftSettings.general.autoBackupEnabled}
                onChange={(v) => updateSettingsSection('general', { autoBackupEnabled: v })}
              />
            </div>
          )}

          {/* ---------- GENERAL: COMPANY PROFILE ---------- */}
          {activeNav === 'company_profile' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Company / Firm Name</label>
                <input
                  type="text"
                  value={firmProfileDraft.name}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, name: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Tagline / Material Spec</label>
                <input
                  type="text"
                  value={firmProfileDraft.tagline}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, tagline: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={firmProfileDraft.phone}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, phone: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={firmProfileDraft.email}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, email: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">GSTIN</label>
                <input
                  type="text"
                  value={firmProfileDraft.gstin}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, gstin: e.target.value.toUpperCase() });
                    setDirty(true);
                  }}
                  placeholder="32AAAAA0000A1Z5"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">State</label>
                <input
                  type="text"
                  value={firmProfileDraft.state}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, state: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Factory / Showroom Address</label>
                <textarea
                  rows={2}
                  value={firmProfileDraft.address}
                  onChange={(e) => {
                    setFirmProfileDraft({ ...firmProfileDraft, address: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>
          )}

          {/* ---------- GENERAL: MULTI FIRM ---------- */}
          {activeNav === 'multi_firm' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900 m-0 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-blue-600" /> Registered Firms ({erpState.firms.length})
                </h2>
                <div className="space-y-2">
                  {erpState.firms.map((f) => {
                    const isCurrent = f.id === erpState.activeFirmId;
                    return (
                      <div
                        key={f.id}
                        className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                          isCurrent ? 'bg-blue-50/70 border-blue-300' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                            {f.name}
                            {isCurrent && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600 text-white">
                                Active
                              </span>
                            )}
                            {f.isDefault && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                Default
                              </span>
                            )}
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Prefix: {f.estimationPrefix} • {f.phone || 'No phone'} • GSTIN: {f.gstin || '—'}
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => handleSwitchFirm(f.id)}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                            >
                              Switch Firm
                            </button>
                          )}
                          {!f.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultFirm(f.id)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                            >
                              Set Default
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleAddFirm}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
              >
                <h3 className="text-sm font-extrabold text-slate-900 m-0">Add New Firm (Isolated Data)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newFirmName}
                    onChange={(e) => setNewFirmName(e.target.value)}
                    placeholder="New Firm Name *"
                    className="px-3 py-2 rounded-lg border border-slate-300"
                  />
                  <input
                    type="text"
                    value={newFirmPhone}
                    onChange={(e) => setNewFirmPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="px-3 py-2 rounded-lg border border-slate-300"
                  />
                  <input
                    type="text"
                    value={newFirmGstin}
                    onChange={(e) => setNewFirmGstin(e.target.value)}
                    placeholder="GSTIN (Optional)"
                    className="px-3 py-2 rounded-lg border border-slate-300 font-mono"
                  />
                  <input
                    type="text"
                    value={newFirmPrefix}
                    onChange={(e) => setNewFirmPrefix(e.target.value)}
                    placeholder="Estimation Prefix (e.g. NMF)"
                    className="px-3 py-2 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  <Plus className="h-4 w-4" /> Create Firm
                </button>
              </form>
            </div>
          )}

          {/* ---------- GENERAL: SHORTCUT KEYS ---------- */}
          {activeNav === 'shortcuts' && (
            <ShortcutSettingsPanel variant="light" onToast={showToast} />
          )}

          {/* ---------- GENERAL: BACKUP & HISTORY ---------- */}
          {activeNav === 'backup_history' && (
            <div className="space-y-4">
              <div className="bg-rose-50 rounded-xl border border-rose-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-rose-900 m-0">
                    Full Reset Business Data (Start Fresh at ₹0.00)
                  </h3>
                  <p className="text-xs text-rose-800 mt-1 mb-0">
                    Clears all saved Estimations, Sale Orders, Purchases, Parties & Cash balances to ₹0.00.
                    Your ST-A / ST-PL pricing rates, Saved Custom Products, Company Logo, and Print Settings stay safe.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFullResetConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Full Reset Data
                </button>
              </div>

              <div className="bg-red-950/95 rounded-xl border border-red-800 p-5 flex flex-wrap items-center justify-between gap-4 text-white">
                <div>
                  <h3 className="text-sm font-extrabold text-red-100 m-0 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-400" />
                    Factory Reset (Erase Everything & Restore Defaults)
                  </h3>
                  <p className="text-xs text-red-200/90 mt-1 mb-0">
                    Completely wipes ALL data — Estimations, Sale Orders, Parties, Bank Accounts, Staff Logins,
                    Saved Custom Products, Settings, Themes & Backups — and restarts the app from factory defaults (Admin PIN: 1234).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFactoryResetConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold shadow shrink-0 border border-red-400/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Factory Reset
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <ToggleRow
                label="Automatic Backup"
                desc="Create periodic recovery snapshots inside browser/Mac storage."
                checked={draftSettings.general.autoBackupEnabled}
                onChange={(v) => updateSettingsSection('general', { autoBackupEnabled: v })}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleManualBackup}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <Download className="h-4 w-4" /> Manual Backup (Download JSON)
                </button>
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer">
                  <Upload className="h-4 w-4" /> Restore Backup JSON
                  <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
                </label>
              </div>
              <div className="text-xs font-bold text-slate-700 pt-2">
                Saved Snapshots ({snapshots.length})
              </div>
              <div className="space-y-2">
                {snapshots.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {s.label} — {s.firmName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(s.createdAt).toLocaleString()} • By {s.createdBy}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const restored = appendAuditLog(
                          s.erpState,
                          'Backup & History',
                          'Restored Snapshot',
                          s.label
                        );
                        saveErpState(restored);
                        onChangeErpState(restored);
                        showToast(`Restored ${s.label}`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            </div>
            </div>
          )}

          {/* ---------- TRANSACTION SECTIONS ---------- */}
          {(activeNav === 'est_config' ||
            activeNav === 'quote_config' ||
            activeNav === 'invoice_config' ||
            activeNav === 'numbering') && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
              {activeNav === 'est_config' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Default Protected Estimation Template
                      </label>
                      <select
                        value={draftSettings.transaction.defaultEstimationTemplate}
                        onChange={(e) =>
                          updateSettingsSection('transaction', {
                            defaultEstimationTemplate: e.target.value as 'nmf01' | 'nmf02',
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="nmf01">NMF01 – Classic Protected Template</option>
                        <option value="nmf02">NMF02 – Executive Protected Template</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Default Terms Preset</label>
                      <select
                        value={draftSettings.transaction.defaultTermsPreset}
                        onChange={(e) =>
                          updateSettingsSection('transaction', {
                            defaultTermsPreset: e.target.value as
                              | 'T01 - Terms & Conditions'
                              | 'T02 - Terms & Conditions',
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="T01 - Terms & Conditions">T01 - Terms & Conditions</option>
                        <option value="T02 - Terms & Conditions">T02 - Terms & Conditions</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Quote Validity (Days)</label>
                      <NumericInput
                        type="number"
                        value={draftSettings.transaction.defaultQuoteValidityDays}
                        onChange={(e) =>
                          updateSettingsSection('transaction', {
                            defaultQuoteValidityDays: Number(e.target.value) || 7,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                  </div>
                  <ToggleRow
                    label="Auto Round Off Grand Total"
                    desc="Round off estimation grand totals to nearest rupee."
                    checked={draftSettings.transaction.autoRoundOff}
                    onChange={(v) => updateSettingsSection('transaction', { autoRoundOff: v })}
                  />
                </>
              )}

              {activeNav === 'quote_config' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Quotation Format Code</label>
                      <input
                        type="text"
                        value={draftSettings.transaction.quotationFormatCode}
                        onChange={(e) =>
                          updateSettingsSection('transaction', { quotationFormatCode: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Workflow System Code</label>
                      <input
                        type="text"
                        value={draftSettings.transaction.workflowCode}
                        onChange={(e) =>
                          updateSettingsSection('transaction', { workflowCode: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                  </div>
                  <ToggleRow
                    label="Enable Linked Discount (% & ₹)"
                    desc="Allow bidirectional percentage and rupee discount on quotations."
                    checked={draftSettings.transaction.enableItemDiscount}
                    onChange={(v) => updateSettingsSection('transaction', { enableItemDiscount: v })}
                  />
                </>
              )}

              {activeNav === 'invoice_config' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Default Invoice Due Days</label>
                    <NumericInput
                      type="number"
                      value={draftSettings.transaction.invoiceDueDays}
                      onChange={(e) =>
                        updateSettingsSection('transaction', {
                          invoiceDueDays: Number(e.target.value) || 15,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                </div>
              )}

              {activeNav === 'numbering' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Estimation Prefix</label>
                    <input
                      type="text"
                      value={draftSettings.transaction.estimationPrefix}
                      onChange={(e) =>
                        updateSettingsSection('transaction', { estimationPrefix: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start No.</label>
                    <NumericInput
                      type="number"
                      value={draftSettings.transaction.estimationStartNo}
                      onChange={(e) =>
                        updateSettingsSection('transaction', {
                          estimationStartNo: Number(e.target.value) || 1,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Sale Order Prefix</label>
                    <input
                      type="text"
                      value={draftSettings.transaction.saleOrderPrefix}
                      onChange={(e) =>
                        updateSettingsSection('transaction', { saleOrderPrefix: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Purchase Prefix</label>
                    <input
                      type="text"
                      value={draftSettings.transaction.purchasePrefix}
                      onChange={(e) =>
                        updateSettingsSection('transaction', { purchasePrefix: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------- PRINT SECTIONS (SEPARATE ESTIMATION & SALE ORDER PRINT SETTINGS) ---------- */}
          {(activeNav === 'pdf_custom' ||
            activeNav === 'est_templates' ||
            activeNav === 'print_settings' ||
            activeNav === 'sale_order_print_settings') && (() => {
            const isSaleOrderPrint = activeNav === 'sale_order_print_settings';
            const printKey: 'print' | 'saleOrderPrint' = isSaleOrderPrint ? 'saleOrderPrint' : 'print';
            const curPrint = draftSettings[printKey];

            return (
            <div className="space-y-5 text-xs">
              {activeNav === 'est_templates' ? (
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="font-extrabold text-blue-900">
                      Protected Business Templates: NMF01 & NMF02
                    </div>
                    <p className="text-blue-800 mt-1 mb-0">
                      Original NMF01 and NMF02 designs are protected and permanently available alongside 20+
                      modern themes & the Custom Theme Editor.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowThemeModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-extrabold shadow-sm"
                    >
                      <Palette className="h-4 w-4" /> THEME (22+ Gallery & Custom Editor)
                    </button>
                    <button
                      type="button"
                      onClick={onOpenQuotationTab}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open Quotation Tab
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Separate Document Switcher Bar */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setActiveNav('print_settings')}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-extrabold transition-all ${
                          !isSaleOrderPrint
                            ? 'bg-[#1685ed] text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Estimation Print Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveNav('sale_order_print_settings')}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-extrabold transition-all ${
                          isSaleOrderPrint
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Sale Order Print Settings
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowThemeModal(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-extrabold shadow-xs"
                      >
                        <Palette className="h-3.5 w-3.5" /> THEME
                      </button>
                      {isSaleOrderPrint ? (
                        <button
                          type="button"
                          onClick={() => {
                            updateSettingsSection('saleOrderPrint', { ...draftSettings.print });
                            showToast('Copied Estimation Print Settings to Sale Order — click Save Settings.');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold"
                        >
                          Copy from Estimation Print
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            updateSettingsSection('print', { ...draftSettings.saleOrderPrint });
                            showToast('Copied Sale Order Print Settings to Estimation — click Save Settings.');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold"
                        >
                          Copy from Sale Order Print
                        </button>
                      )}
                    </div>
                  </div>

                  {/* EXACT PRINT COMPANY INFO / HEADER PANEL */}
                  <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5 shadow-xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <h2 className="text-base font-extrabold text-slate-900 m-0">
                        {isSaleOrderPrint
                          ? 'Sale Order — Print Company Info / Header'
                          : 'Estimation — Print Company Info / Header'}
                      </h2>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                          isSaleOrderPrint
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {isSaleOrderPrint ? 'Sale Order Only' : 'Estimation Only'}
                      </span>
                    </div>

                    {/* Make Regular Printer Default */}
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={curPrint.makeRegularPrinterDefault}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { makeRegularPrinterDefault: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer"
                      />
                      <span className="text-sm font-medium text-slate-800">
                        Make Regular Printer Default
                      </span>
                      <span title="Use standard A4/A5 regular printer as default output">
                        <Info className="h-4 w-4 text-slate-400" />
                      </span>
                    </label>

                    {/* Print repeat header in all pages */}
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={curPrint.repeatHeaderAllPages}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { repeatHeaderAllPages: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer"
                      />
                      <span className="text-sm font-medium text-slate-800">
                        Print repeat header in all pages
                      </span>
                      <span title="Repeat table/company header automatically on multi-page PDFs">
                        <Info className="h-4 w-4 text-slate-400" />
                      </span>
                    </label>

                    {/* Company Name */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={curPrint.showCompanyName}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { showCompanyName: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer shrink-0"
                      />
                      <div className="relative flex-1 max-w-md">
                        <span className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] font-semibold text-slate-500">
                          Company Name
                        </span>
                        <input
                          type="text"
                          value={curPrint.companyName}
                          onChange={(e) =>
                            updateSettingsSection(printKey, { companyName: e.target.value })
                          }
                          placeholder="Company Name"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <span title="Displayed prominently in the PDF & Print header">
                        <Info className="h-4 w-4 text-slate-400 shrink-0" />
                      </span>
                    </div>

                    {/* Company Logo */}
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="checkbox"
                        checked={curPrint.showCompanyLogo}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { showCompanyLogo: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer shrink-0"
                      />
                      <span className="text-sm font-medium text-slate-800">Company Logo</span>
                      <label className="text-sm font-semibold text-[#1685ed] hover:underline cursor-pointer">
                        (Change)
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              updateSettingsSection(printKey, {
                                companyLogoDataUrl: String(reader.result || ''),
                                showCompanyLogo: true,
                              });
                              showToast(`Loaded logo: ${file.name} — click Save Settings to persist.`);
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      <span title="Upload PNG/JPG logo to display in the PDF header">
                        <Info className="h-4 w-4 text-slate-400 shrink-0" />
                      </span>
                      {curPrint.companyLogoDataUrl && (
                        <div className="flex items-center gap-2 ml-2">
                          <img
                            src={curPrint.companyLogoDataUrl}
                            alt="Company Logo"
                            className="h-9 max-w-[120px] object-contain rounded border border-slate-200 bg-slate-50 p-1"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSettingsSection(printKey, {
                                companyLogoDataUrl: '',
                                showCompanyLogo: false,
                              })
                            }
                            className="text-[11px] font-bold text-rose-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Address */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={curPrint.showAddress}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { showAddress: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer shrink-0"
                      />
                      <div className="relative flex-1">
                        <span className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] font-semibold text-slate-500">
                          Address
                        </span>
                        <input
                          type="text"
                          value={curPrint.address}
                          onChange={(e) =>
                            updateSettingsSection(printKey, { address: e.target.value })
                          }
                          placeholder="Company Address"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <span title="Printed below company name">
                        <Info className="h-4 w-4 text-slate-400 shrink-0" />
                      </span>
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={curPrint.showEmail}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { showEmail: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer shrink-0"
                      />
                      <div className="relative flex-1">
                        <span className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] font-semibold text-slate-500">
                          Email
                        </span>
                        <input
                          type="email"
                          value={curPrint.email}
                          onChange={(e) =>
                            updateSettingsSection(printKey, { email: e.target.value })
                          }
                          placeholder="Email"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <span title="Company email displayed in header when checked">
                        <Info className="h-4 w-4 text-slate-400 shrink-0" />
                      </span>
                    </div>

                    {/* Phone Number */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={curPrint.showPhoneNumber}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { showPhoneNumber: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer shrink-0"
                      />
                      <div className="relative flex-1">
                        <span className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] font-semibold text-slate-500">
                          Phone Number
                        </span>
                        <input
                          type="text"
                          value={curPrint.phoneNumber}
                          onChange={(e) =>
                            updateSettingsSection(printKey, { phoneNumber: e.target.value })
                          }
                          placeholder="Phone Number"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <span title="Company phone number displayed in PDF header">
                        <Info className="h-4 w-4 text-slate-400 shrink-0" />
                      </span>
                    </div>

                    {/* TIN on Sale */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={curPrint.showTinOnSale}
                        onChange={(e) =>
                          updateSettingsSection(printKey, { showTinOnSale: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#1685ed] rounded cursor-pointer shrink-0"
                      />
                      <div className="relative flex-1">
                        <span className="absolute -top-2 left-2.5 bg-white px-1 text-[11px] font-semibold text-slate-500">
                          TIN on Sale
                        </span>
                        <input
                          type="text"
                          value={curPrint.tinOnSale}
                          onChange={(e) =>
                            updateSettingsSection(printKey, { tinOnSale: e.target.value })
                          }
                          placeholder="TIN on Sale"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <span title="TIN / GSTIN number printed when checked">
                        <Info className="h-4 w-4 text-slate-400 shrink-0" />
                      </span>
                    </div>
                  </div>

                  {/* Page & Layout Controls */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Paper Size</label>
                        <select
                          value={curPrint.paperSize}
                          onChange={(e) =>
                            updateSettingsSection(printKey, {
                              paperSize: e.target.value as 'A4' | 'A5' | 'Letter',
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="A4">A4 Standard</option>
                          <option value="A5">A5 Half Sheet</option>
                          <option value="Letter">US Letter</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Orientation</label>
                        <select
                          value={curPrint.orientation}
                          onChange={(e) =>
                            updateSettingsSection(printKey, {
                              orientation: e.target.value as 'portrait' | 'landscape',
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="portrait">A4 Portrait</option>
                          <option value="landscape">A4 Landscape</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Page Margin (mm)</label>
                        <NumericInput
                          type="number"
                          min={4}
                          max={20}
                          value={curPrint.marginMm}
                          onChange={(e) =>
                            updateSettingsSection(printKey, { marginMm: Number(e.target.value) || 7 })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                        />
                      </div>
                    </div>
                    <ToggleRow
                      label="Compact Horizontal Terms & Conditions"
                      desc="Display terms horizontally across maximum width to minimize PDF page count."
                      checked={curPrint.compactHorizontalTerms}
                      onChange={(v) => updateSettingsSection(printKey, { compactHorizontalTerms: v })}
                    />
                    <ToggleRow
                      label="Show Authorized Signatory & Customer Signature Footer"
                      desc="Include dual signature blocks at the bottom of exported PDFs."
                      checked={curPrint.showSignatureFooter}
                      onChange={(v) => updateSettingsSection(printKey, { showSignatureFooter: v })}
                    />
                    <ToggleRow
                      label="Color Print Mode"
                      desc="Preserve exact PDF theme header & Grand Total colors."
                      checked={curPrint.colorPrint}
                      onChange={(v) => updateSettingsSection(printKey, { colorPrint: v })}
                    />
                  </div>
                </>
              )}
            </div>
            );
          })()}

          {/* ---------- TAXES & GST ---------- */}
          {(activeNav === 'gst_config' || activeNav === 'tax_settings') && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
              <ToggleRow
                label="Enable GST Billing"
                desc="Activate GST rate, HSN code (7308), and CGST/SGST tax breakup."
                checked={draftSettings.taxes.enableGst}
                onChange={(v) => updateSettingsSection('taxes', { enableGst: v })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Default GST Rate (%)</label>
                  <select
                    value={draftSettings.taxes.defaultGstRate}
                    onChange={(e) =>
                      updateSettingsSection('taxes', { defaultGstRate: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value={0}>0% (Exempt)</option>
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18% (Steel Doors & Windows)</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Default HSN Code</label>
                  <input
                    type="text"
                    value={draftSettings.taxes.defaultHsnCode}
                    onChange={(e) =>
                      updateSettingsSection('taxes', { defaultHsnCode: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tax Mode</label>
                  <select
                    value={draftSettings.taxes.taxMode}
                    onChange={(e) =>
                      updateSettingsSection('taxes', {
                        taxMode: e.target.value as 'exclusive' | 'inclusive',
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="exclusive">Exclusive (Add GST on top)</option>
                    <option value="inclusive">Inclusive (Included in rate)</option>
                  </select>
                </div>
              </div>
              <ToggleRow
                label="Split Intra-State Tax as CGST + SGST"
                desc="Display 9% CGST + 9% SGST for Kerala / intra-state sales."
                checked={draftSettings.taxes.enableCgstSgstSplit}
                onChange={(v) => updateSettingsSection('taxes', { enableCgstSgstSplit: v })}
              />
            </div>
          )}

          {/* ---------- PARTY MANAGEMENT ---------- */}
          {(activeNav === 'customer_mgmt' || activeNav === 'supplier_mgmt') && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
              <ToggleRow
                label="Auto-Save New Clients to Party Directory"
                desc="Automatically add new Estimation & Sale Order clients to your Parties ledger."
                checked={draftSettings.party.autoSaveNewClientsToPartyList}
                onChange={(v) => updateSettingsSection('party', { autoSaveNewClientsToPartyList: v })}
              />
              <ToggleRow
                label="Enable Credit Limit Alerts"
                desc="Highlight parties exceeding their configured credit limit."
                checked={draftSettings.party.enableCreditLimitWarning}
                onChange={(v) => updateSettingsSection('party', { enableCreditLimitWarning: v })}
              />
              <div>
                <label className="block font-bold text-slate-700 mb-1">Default Credit Limit (₹)</label>
                <NumericInput
                  type="number"
                  value={draftSettings.party.defaultCreditLimit}
                  onChange={(e) =>
                    updateSettingsSection('party', { defaultCreditLimit: Number(e.target.value) || 0 })
                  }
                  className="w-56 px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>
          )}

          {/* ---------- ITEM & PRICING ---------- */}
          {(activeNav === 'product_mgmt' ||
            activeNav === 'product_categories' ||
            activeNav === 'pricing_config') && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
              {activeNav === 'pricing_config' ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <div className="font-extrabold">
                      National Steel Doors & Windows — Protected Pricing Systems
                    </div>
                    <p className="mt-1 mb-0">
                      ST-A 13-Step Custom Engine, ST-PL Price List, W1–W10, KW, FW, and Door Series formulas
                      are preserved intact. Use the Admin Price Master below to adjust live rates.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onOpenPriceMasterModal}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                    >
                      Open ST-A Fixed Price Master
                    </button>
                    <button
                      type="button"
                      onClick={onOpenStPlModal}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold"
                    >
                      Open ST-PL Price List
                    </button>
                  </div>
                </div>
              ) : activeNav === 'product_categories' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {draftSettings.item.categories.map((cat) => (
                      <span
                        key={cat}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 font-bold"
                      >
                        {cat}
                        <button
                          type="button"
                          onClick={() =>
                            updateSettingsSection('item', {
                              categories: draftSettings.item.categories.filter((c) => c !== cat),
                            })
                          }
                          className="text-blue-500 hover:text-rose-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="Add new product category..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newCategory.trim()) return;
                        updateSettingsSection('item', {
                          categories: [...draftSettings.item.categories, newCategory.trim()],
                        });
                        setNewCategory('');
                      }}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Default Billing Unit</label>
                    <select
                      value={draftSettings.item.defaultUnit}
                      onChange={(e) =>
                        updateSettingsSection('item', {
                          defaultUnit: e.target.value as 'NOS' | 'PCS' | 'SQFT' | 'SET',
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="NOS">NOS</option>
                      <option value="PCS">PCS</option>
                      <option value="SQFT">SQFT</option>
                      <option value="SET">SET</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Default Window Height (cm)
                    </label>
                    <NumericInput
                      type="number"
                      value={draftSettings.item.defaultWindowHeightCm}
                      onChange={(e) =>
                        updateSettingsSection('item', {
                          defaultWindowHeightCm: Number(e.target.value) || 140,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------- ACCOUNTING ---------- */}
          {(activeNav === 'payment_settings' || activeNav === 'account_config') && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Default Payment Mode</label>
                    <select
                      value={draftSettings.accounting.defaultPaymentMode}
                      onChange={(e) =>
                        updateSettingsSection('accounting', { defaultPaymentMode: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      {draftSettings.accounting.enabledPaymentModes.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cash Opening Balance (₹)</label>
                    <NumericInput
                      type="number"
                      value={draftSettings.accounting.cashOpeningBalance}
                      onChange={(e) =>
                        updateSettingsSection('accounting', {
                          cashOpeningBalance: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                </div>
              </div>

              {activeNav === 'account_config' && (
                <form
                  onSubmit={handleAddBank}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
                >
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">Add Bank Account</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newBankName}
                      onChange={(e) => setNewBankName(e.target.value)}
                      placeholder="Bank Name *"
                      className="px-3 py-2 rounded-lg border border-slate-300"
                    />
                    <input
                      type="text"
                      value={newBankAcc}
                      onChange={(e) => setNewBankAcc(e.target.value)}
                      placeholder="Account Number"
                      className="px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                    <input
                      type="text"
                      value={newBankIfsc}
                      onChange={(e) => setNewBankIfsc(e.target.value)}
                      placeholder="IFSC Code"
                      className="px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                    <NumericInput
                      type="number"
                      value={newBankBal}
                      onChange={(e) => setNewBankBal(e.target.value)}
                      placeholder="Opening Balance (₹)"
                      className="px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold"
                  >
                    + Add Bank Account
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ---------- SECURITY: USER MANAGEMENT & LOGIN SETUP ---------- */}
          {activeNav === 'user_management' && (
            <div className="space-y-4">
              {/* Login Security Controls */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 m-0">
                      Login Security Setup (Admin & Users)
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5 mb-0">
                      Control startup login screen, PIN protection when switching users, and manage Admin & Staff accounts.
                    </p>
                  </div>
                  {onLockLogout && (
                    <button
                      type="button"
                      onClick={onLockLogout}
                      className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
                    >
                      Lock / Sign Out Now
                    </button>
                  )}
                </div>

                <ToggleRow
                  label="Require Login Screen on App Startup"
                  desc="Show Admin / User login screen before opening the dashboard or calculator."
                  checked={erpState.loginConfig?.requireLoginOnStartup ?? true}
                  onChange={(v) => handleToggleLoginConfig('requireLoginOnStartup', v)}
                />
                <ToggleRow
                  label="Require Password / PIN When Switching Users"
                  desc="Prompt for the account's PIN when switching from the top-right user menu."
                  checked={erpState.loginConfig?.requirePinOnSwitch ?? true}
                  onChange={(v) => handleToggleLoginConfig('requirePinOnSwitch', v)}
                />
              </div>

              {/* Daily Time-Based Greeting, Gender & Login Tracker */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-sky-50 border border-blue-200/80 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-white border border-blue-200/80 shadow-xs flex items-center justify-center shrink-0">
                      <GreetingIcon
                        className={`h-5 w-5 ${
                          greetingInfo.period === 'morning'
                            ? 'text-amber-500'
                            : greetingInfo.period === 'afternoon'
                            ? 'text-orange-500'
                            : 'text-indigo-600'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 leading-tight">
                        {greetingInfo.greeting}, {activeSalutation}!
                      </div>
                      <div className="text-[11px] font-semibold text-blue-700">
                        {greetingInfo.sessionLabel} • {greetingInfo.timeRange}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakDailyGreeting(
                          greetingInfo.greeting,
                          activeUserGender,
                          activeUser.name,
                          activeFirm.name
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold transition-colors"
                    >
                      🔊 Test Voice
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleVoiceWish}
                      title={voiceEnabled ? 'Voice Wish On (Click to Mute)' : 'Voice Wish Off (Click to Enable)'}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                        voiceEnabled
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                      <span>{voiceEnabled ? 'Voice On' : 'Voice Off'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-200/60">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5">
                      <button
                        type="button"
                        onClick={() => handleSetUserGender(activeUser.id, 'male')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          activeUserGender === 'male'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        👨 Male
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetUserGender(activeUser.id, 'female')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          activeUserGender === 'female'
                            ? 'bg-pink-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        👩 Female
                      </button>
                    </div>

                    <select
                      value={preferredVoices[activeUserGender] || ''}
                      onChange={(e) => handleSelectSpeakerVoice(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 max-w-[230px]"
                      title={`Select ${activeUserGender === 'female' ? 'Female' : 'Male'} Speaker Voice`}
                    >
                      <option value="">
                        Auto Best {activeUserGender === 'female' ? 'Female' : 'Male'} Speaker
                      </option>
                      {availableVoices.map((v) => (
                        <option key={`${v.name}-${v.lang}`} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    <span className="font-mono">
                      {now.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} •{' '}
                      {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 bg-white/85 rounded-xl px-3 py-2 border border-blue-100">
                  <span>
                    Daily Tracker ({activeUser.name}):{' '}
                    <strong className="text-slate-900">
                      {activeTodayStats.firstLoginTime
                        ? `First login ${activeTodayStats.firstLoginTime}`
                        : 'Not logged in today'}
                    </strong>
                  </span>
                  <span className="font-mono text-blue-700 font-bold">
                    {activeTodayStats.countToday} login{activeTodayStats.countToday === 1 ? '' : 's'} today
                  </span>
                </div>
              </div>

              {/* Admin & Staff Accounts List */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
                <h2 className="text-sm font-extrabold text-slate-900 m-0">
                  Admin & Staff Login Accounts ({erpState.users.length})
                </h2>
                {erpState.users.map((u) => {
                  const isEditing = editingUserId === u.id;
                  return (
                    <div
                      key={u.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span>{u.name}</span>
                            <span className="text-[10px] font-mono text-slate-500">
                              @{u.username || 'user'}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                u.role === 'Admin'
                                  ? 'bg-blue-100 text-blue-700'
                                  : u.role === 'Owner'
                                    ? 'bg-indigo-100 text-indigo-700'
                                    : u.role === 'Manager'
                                      ? 'bg-violet-100 text-violet-700'
                                      : u.role === 'Sales'
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {u.role}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                                (u.pin || '').trim()
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {(u.pin || '').trim() ? 'PIN Set' : 'No PIN'}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                (u.gender || genderPrefs[u.id] || 'male') === 'female'
                                  ? 'bg-pink-100 text-pink-700'
                                  : 'bg-sky-100 text-sky-700'
                              }`}
                            >
                              {(u.gender || genderPrefs[u.id] || 'male') === 'female'
                                ? '👩 Female (Madam)'
                                : '👨 Male (Sir)'}
                            </span>
                            {!u.active && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">
                                Disabled
                              </span>
                            )}
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span>{u.email}</span>
                            <span className="font-mono text-[10px] text-slate-600">
                              Est: <strong>{savedEstimations.filter((e) => e.owner_id === u.id).length}</strong>
                            </span>
                            <span className="font-mono text-[10px] text-blue-700">
                              Orders: <strong>{savedSaleOrders.filter((o) => o.owner_id === u.id).length}</strong> (₹
                              {savedSaleOrders
                                .filter((o) => o.owner_id === u.id)
                                .reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0)
                                .toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                              )
                            </span>
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {u.id === erpState.activeUserId && (
                            <span className="text-[11px] font-bold text-emerald-700 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200">
                              Current Session
                            </span>
                          )}
                          {activeUser.role === 'Admin' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  isEditing ? setEditingUserId(null) : handleStartEditUser(u)
                                }
                                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold"
                              >
                                {isEditing ? 'Close' : 'Edit / PIN'}
                              </button>
                              {u.id !== erpState.activeUserId && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
                                >
                                  Delete
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {isEditing && (
                        <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Display Name
                            </label>
                            <input
                              type="text"
                              value={editUserDraft.name}
                              onChange={(e) =>
                                setEditUserDraft({ ...editUserDraft, name: e.target.value })
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                            />
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Username
                            </label>
                            <input
                              type="text"
                              value={editUserDraft.username}
                              onChange={(e) =>
                                setEditUserDraft({ ...editUserDraft, username: e.target.value })
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                            />
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Password / PIN (blank = no PIN)
                            </label>
                            <input
                              type="text"
                              value={editUserDraft.pin}
                              onChange={(e) =>
                                setEditUserDraft({ ...editUserDraft, pin: e.target.value })
                              }
                              placeholder="e.g. 1234"
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                            />
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Role
                            </label>
                            <select
                              value={editUserDraft.role}
                              onChange={(e) =>
                                setEditUserDraft({
                                  ...editUserDraft,
                                  role: e.target.value as ErpUserRole,
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                            >
                              <option value="Admin">Admin</option>
                              <option value="Owner">Owner</option>
                              <option value="Manager">Manager</option>
                              <option value="Sales">Sales</option>
                              <option value="Accountant">Accountant</option>
                            </select>
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Gender (Greeting)
                            </label>
                            <select
                              value={editUserDraft.gender}
                              onChange={(e) =>
                                setEditUserDraft({
                                  ...editUserDraft,
                                  gender: e.target.value as 'male' | 'female',
                                })
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                            >
                              <option value="male">Male (Sir)</option>
                              <option value="female">Female (Madam)</option>
                            </select>
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Email
                            </label>
                            <input
                              type="email"
                              value={editUserDraft.email}
                              onChange={(e) =>
                                setEditUserDraft({ ...editUserDraft, email: e.target.value })
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                            />
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                          <div className="flex items-end justify-between gap-2">
                            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer pb-1.5">
                              <input
                                type="checkbox"
                                checked={editUserDraft.active}
                                onChange={(e) =>
                                  setEditUserDraft({ ...editUserDraft, active: e.target.checked })
                                }
                                className="h-4 w-4 accent-blue-600"
                              />
                              <span>Account Active</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSaveEditUser(u.id)}
                              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                            >
                              Save Changes
                            </button>
                            <span className="font-mono text-[10px] text-indigo-700">
                              Today:{' '}
                              <strong>
                                {(() => {
                                  const stats = getTodayLoginStats(erpState.loginHistory, u.id, now);
                                  return stats.firstLoginTime
                                    ? `1st ${stats.firstLoginTime} (${stats.countToday}x)`
                                    : 'No login';
                                })()}
                              </strong>
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add New Admin / Staff User Form */}
              <form
                onSubmit={handleAddUser}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
              >
                <h3 className="text-sm font-extrabold text-slate-900 m-0">
                  Add New Admin or Staff User Login
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="e.g. Rahul Sales"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value)}
                      placeholder="e.g. rahul"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Password / PIN *
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserPin}
                      onChange={(e) => setNewUserPin(e.target.value)}
                      placeholder="e.g. 4567"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Role
                    </label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as ErpUserRole)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Admin">Admin (Full Access)</option>
                      <option value="Owner">Owner (Staff View & Reports)</option>
                      <option value="Manager">Manager</option>
                      <option value="Sales">Sales Executive</option>
                      <option value="Accountant">Accountant</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Gender (Greeting)
                    </label>
                    <select
                      value={newUserGender}
                      onChange={(e) => setNewUserGender(e.target.value as 'male' | 'female')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="male">Male (Sir)</option>
                      <option value="female">Female (Madam)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="user@company.in"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      type="text"
                      value={newUserPhone}
                      onChange={(e) => setNewUserPhone(e.target.value)}
                      placeholder="+91 98765 00000"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  + Create Login Account
                </button>
              </form>
            </div>
          )}

          {/* ---------- SECURITY: FREELANCER USERS (ISOLATED FROM STAFF) ---------- */}
          {activeNav === 'freelancer_users' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 m-0">
                      Freelancer User Management (Isolated System)
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5 mb-0">
                      Create and manage independent Freelancer Portal logins. Freelancer accounts and records never appear in Staff details.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                    {freelancerStore.accounts.length} Freelancer(s)
                  </span>
                </div>

                {freelancerStore.accounts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No freelancer accounts created yet. Use the form below to create one.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {freelancerStore.accounts.map((fl) => (
                      <div
                        key={fl.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900">{fl.name}</span>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                              {fl.roleLabel || 'Freelancer'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                fl.active
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {fl.active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            Username: <strong className="text-slate-800">{fl.username}</strong> · Password:{' '}
                            <strong className="text-slate-800">{fl.password}</strong>
                            {fl.phone ? ` · ${fl.phone}` : ''}
                            {fl.location ? ` · ${fl.location}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const next: FreelancerStoreState = {
                                ...freelancerStore,
                                accounts: freelancerStore.accounts.map((a) =>
                                  a.id === fl.id ? { ...a, active: !a.active } : a
                                ),
                              };
                              saveFreelancerStore(next);
                              setFreelancerStore(next);
                              showToast(
                                `${fl.name} ${fl.active ? 'deactivated' : 'activated'}.`
                              );
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-bold text-slate-700"
                          >
                            {fl.active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!window.confirm(`Delete freelancer "${fl.name}"?`)) return;
                              const next: FreelancerStoreState = {
                                ...freelancerStore,
                                accounts: freelancerStore.accounts.filter((a) => a.id !== fl.id),
                              };
                              saveFreelancerStore(next);
                              setFreelancerStore(next);
                              showToast(`Deleted freelancer ${fl.name}.`);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 font-bold text-rose-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add New Freelancer User Form (Same pattern as Staff User Creation) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newFlName.trim() || !newFlUsername.trim() || !newFlPassword.trim()) {
                    showToast('Enter Full Name, Username, and Password.');
                    return;
                  }
                  const dup = freelancerStore.accounts.find(
                    (a) => a.username.trim().toLowerCase() === newFlUsername.trim().toLowerCase()
                  );
                  if (dup) {
                    showToast('Freelancer username already exists.');
                    return;
                  }
                  const nextAcc: FreelancerAccount = {
                    id: `fl-${Date.now()}`,
                    name: newFlName.trim(),
                    username: newFlUsername.trim(),
                    password: newFlPassword,
                    phone: newFlPhone.trim(),
                    location: newFlLocation.trim(),
                    roleLabel: newFlRole,
                    permissions: { ...DEFAULT_FREELANCER_PERMISSIONS },
                    active: true,
                    createdAt: new Date().toISOString(),
                  };
                  const next: FreelancerStoreState = {
                    ...freelancerStore,
                    accounts: [nextAcc, ...freelancerStore.accounts],
                  };
                  saveFreelancerStore(next);
                  setFreelancerStore(next);
                  setNewFlName('');
                  setNewFlUsername('');
                  setNewFlPassword('');
                  setNewFlPhone('');
                  setNewFlLocation('');
                  setNewFlRole('Freelancer');
                  showToast(`Created Freelancer Login "${nextAcc.username}"!`);
                }}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
              >
                <h3 className="text-sm font-extrabold text-slate-900 m-0">
                  Add New Freelancer User Login
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newFlName}
                      onChange={(e) => setNewFlName(e.target.value)}
                      placeholder="e.g. Rajesh Freelancer"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={newFlUsername}
                      onChange={(e) => setNewFlUsername(e.target.value)}
                      placeholder="e.g. rajesh_fl"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Password / PIN *
                    </label>
                    <input
                      type="text"
                      required
                      value={newFlPassword}
                      onChange={(e) => setNewFlPassword(e.target.value)}
                      placeholder="e.g. 1234"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Role / Tier
                    </label>
                    <select
                      value={newFlRole}
                      onChange={(e) =>
                        setNewFlRole(
                          e.target.value as 'Freelancer' | 'Senior Freelancer' | 'Partner'
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Freelancer">Freelancer</option>
                      <option value="Senior Freelancer">Senior Freelancer</option>
                      <option value="Partner">Partner</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={newFlPhone}
                      onChange={(e) => setNewFlPhone(e.target.value)}
                      placeholder="+91 98765 00000"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={newFlLocation}
                      onChange={(e) => setNewFlLocation(e.target.value)}
                      placeholder="e.g. Kochi"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  + Create Freelancer Login Account
                </button>
              </form>

              {/* Admin-Suggested Users for Freelancer Verification & Billing */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">
                    Admin-Suggested Users (Freelancer Verification &amp; Billing)
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 mb-0">
                    Select which company users (in addition to Admin) can verify Freelancer estimations and issue official Sale Order Bills &amp; Tax Invoices.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {erpState.users
                    .filter((u) => u.role !== 'Admin')
                    .map((u) => {
                      const checked = (freelancerStore.authorizedVerifierUserIds || []).includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                            checked
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const cur = freelancerStore.authorizedVerifierUserIds || [];
                              const nextIds = e.target.checked
                                ? [...cur, u.id]
                                : cur.filter((id) => id !== u.id);
                              const next: FreelancerStoreState = {
                                ...freelancerStore,
                                authorizedVerifierUserIds: nextIds,
                              };
                              saveFreelancerStore(next);
                              setFreelancerStore(next);
                              showToast(
                                `${u.name} ${e.target.checked ? 'authorized' : 'removed'} for Freelancer verification & billing.`
                              );
                            }}
                            className="accent-emerald-600"
                          />
                          <span>
                            {u.name} <span className="text-[10px] opacity-75">({u.role})</span>
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* ---------- SECURITY: STAFF PERMISSIONS ---------- */}
          {activeNav === 'staff_permissions' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="px-4 py-3">User / Role</th>
                    <th className="px-3 py-3 text-center">Edit Prices</th>
                    <th className="px-3 py-3 text-center">Delete</th>
                    <th className="px-3 py-3 text-center">Manage Firms</th>
                    <th className="px-3 py-3 text-center">Backup</th>
                    <th className="px-3 py-3 text-center">Create Orders</th>
                    <th className="px-3 py-3 text-center">Settings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {erpState.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {u.name} <span className="text-[10px] text-slate-500">({u.role})</span>
                      </td>
                      {(
                        [
                          'canEditPrices',
                          'canDeleteRecords',
                          'canManageFirms',
                          'canExportBackup',
                          'canCreateOrders',
                          'canManageSettings',
                        ] as Array<keyof ErpRolePermissions>
                      ).map((perm) => (
                        <td key={perm} className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={u.permissions[perm]}
                            onChange={() => handleTogglePermission(u.id, perm)}
                            className="h-4 w-4 accent-blue-600 cursor-pointer"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ---------- SECURITY: LOGIN HISTORY ---------- */}
          {activeNav === 'login_history' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5">Device</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {erpState.loginHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-600">
                        {new Date(h.timestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{h.userName}</td>
                      <td className="px-4 py-2.5">{h.role}</td>
                      <td className="px-4 py-2.5 text-slate-500">{h.device}</td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          {h.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ---------- SECURITY: AUDIT TRAIL ---------- */}
          {activeNav === 'audit_trail' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-3 border-b border-slate-100 bg-slate-50">
                <input
                  type="text"
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  placeholder="Filter audit trail by user, module, or action..."
                  className="w-full max-w-sm px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Module</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {erpState.auditTrail
                    .filter((a) => {
                      const q = auditQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        a.user.toLowerCase().includes(q) ||
                        a.module.toLowerCase().includes(q) ||
                        a.action.toLowerCase().includes(q) ||
                        a.details.toLowerCase().includes(q)
                      );
                    })
                    .map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-mono text-slate-500">
                          {new Date(a.timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 font-bold text-slate-900">
                          {a.user} ({a.role})
                        </td>
                        <td className="px-4 py-2.5">{a.module}</td>
                        <td className="px-4 py-2.5 font-semibold text-blue-700">{a.action}</td>
                        <td className="px-4 py-2.5 text-slate-600">{a.details}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Full Reset Confirmation Modal */}
      {showFullResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 m-0">Confirm Full Data Reset</h3>
                  <p className="text-[11px] text-slate-500 m-0">Start fresh with ₹0.00 across all dashboard cards</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFullResetConfirm(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
                <div className="font-extrabold mb-1">Will be wiped to ₹0.00:</div>
                <ul className="list-disc pl-4 m-0 space-y-0.5 text-[11px]">
                  <li>All Saved Estimations ({savedEstimations.length}) & Sale Orders ({savedSaleOrders.length})</li>
                  <li>All Proforma Invoices, Payment-In, Credit Notes & Purchases</li>
                  <li>All Parties & Cash / Bank Opening Balances</li>
                </ul>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <div className="font-extrabold mb-1">Will be KEPT SAFE:</div>
                <ul className="list-disc pl-4 m-0 space-y-0.5 text-[11px]">
                  <li>ST-A / ST-PL Pricing Rates & Saved Custom Products</li>
                  <li>Company Profile, Logo & Print Company Info / Header</li>
                  <li>22+ PDF Themes, Terms Presets & WhatsApp API Config</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowFullResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFullReset}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow"
              >
                Yes, Reset All Data to ₹0.00
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Factory Reset Confirmation Modal */}
      {showFactoryResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowFactoryResetConfirm(false)}
        >
          <div
            className="bg-white rounded-2xl border border-red-200 shadow-2xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 m-0">
                    Confirm Complete Factory Reset?
                  </h3>
                  <p className="text-xs text-slate-500 m-0">
                    This erases all local & IndexedDB records permanently.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFactoryResetConfirm(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-1">
              <div className="font-extrabold">Everything will be permanently erased:</div>
              <ul className="list-disc pl-5 m-0 space-y-0.5">
                <li>All Estimations, Sale Orders, Parties & Expenses</li>
                <li>All Bank Accounts, Cash Balances & Staff Logins</li>
                <li>All Saved Custom Products, Settings & Backups</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowFactoryResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFactoryReset}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow"
              >
                Yes, Factory Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}

      <EstimationThemeModal
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        prefs={themePrefs}
        onChangePrefs={handleUpdateThemePrefs}
      />
    </div>
  );
};

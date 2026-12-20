import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  UserCheck,
  X,
  KeyRound,
  Users,
  Sun,
  Sunset,
  Moon,
  Clock,
  Briefcase,
} from 'lucide-react';
import {
  authenticateErpUser,
  getActiveFirm,
} from '../lib/erpStore';
import type { ErpState, ErpUser, ErpUserRole } from '../lib/erpStore';
import nationalLogoUrl from '../assets/national-logo.png';
import {
  getDailyTimeGreeting,
  getSalutation,
  getVoiceWishEnabled,
  loadGenderPrefs,
  speakDailyGreeting,
  type GenderOption,
} from '../lib/greetingUtils';

interface ErpLoginScreenProps {
  erpState: ErpState;
  mode: 'fullscreen' | 'modal';
  initialUserId?: string;
  onAuthenticated: (nextState: ErpState, user: ErpUser) => void;
  onCancel?: () => void;
  onOpenFreelancerPortal?: () => void;
}

const ROLE_BADGE_CLASS: Record<ErpUserRole, string> = {
  Admin: 'bg-blue-100 text-blue-700 border-blue-200',
  Manager: 'bg-violet-100 text-violet-700 border-violet-200',
  Sales: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  Accountant: 'bg-amber-100 text-amber-800 border-amber-200',
};

export const ErpLoginScreen: React.FC<ErpLoginScreenProps> = ({
  erpState,
  mode,
  initialUserId,
  onAuthenticated,
  onCancel,
  onOpenFreelancerPortal,
}) => {
  const activeFirm = getActiveFirm(erpState);
  const activeUsers = useMemo(
    () => erpState.users.filter((u) => u.active),
    [erpState.users]
  );

  const [selectedUserId, setSelectedUserId] = useState<string>(
    () => initialUserId || erpState.activeUserId || activeUsers[0]?.id || ''
  );
  const [usernameInput, setUsernameInput] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialUserId) {
      setSelectedUserId(initialUserId);
      setPin('');
      setError(null);
    }
  }, [initialUserId]);

  const selectedUser =
    mode === 'modal'
      ? activeUsers.find((u) => u.id === selectedUserId) || activeUsers[0] || null
      : null;
  const requiresPin = mode === 'modal' ? Boolean((selectedUser?.pin || '').trim()) : true;

  const genderPrefs = loadGenderPrefs();
  const selectedGender: GenderOption =
    (selectedUser && (selectedUser.gender || genderPrefs[selectedUser.id])) || 'male';
  const greetingInfo = getDailyTimeGreeting(now);
  const salutation = getSalutation(selectedGender);

  const GreetingIcon =
    greetingInfo.period === 'morning'
      ? Sun
      : greetingInfo.period === 'afternoon'
      ? Sunset
      : Moon;

  const formattedDate = now.toLocaleDateString([], {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let targetUser: ErpUser | null = selectedUser;
    if (mode === 'fullscreen') {
      const cleanU = usernameInput.trim().replace(/^@/, '').toLowerCase();
      if (!cleanU) {
        setError('Enter your username.');
        return;
      }
      targetUser =
        activeUsers.find(
          (u) =>
            (u.username || '').trim().replace(/^@/, '').toLowerCase() === cleanU ||
            u.name.trim().toLowerCase() === cleanU
        ) || null;
      if (!targetUser) {
        setError('Invalid username or inactive account.');
        return;
      }
    }

    if (!targetUser) return;
    const res = authenticateErpUser(
      erpState,
      targetUser.id,
      pin,
      mode === 'modal' ? 'switch' : 'login'
    );
    if (!res.ok) {
      setError(res.error || 'Login failed.');
      return;
    }
    if (getVoiceWishEnabled()) {
      const userGender = targetUser.gender || genderPrefs[targetUser.id] || 'male';
      speakDailyGreeting(
        greetingInfo.greeting,
        userGender,
        targetUser.name,
        activeFirm.name
      );
    }
    setPin('');
    setUsernameInput('');
    onAuthenticated(res.nextState, targetUser);
  };

  if (mode === 'modal' && selectedUser) {
    return (
      <div
        className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={onCancel}
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-xs"
        >
          <div className="px-5 py-4 bg-[#182135] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-blue-600 text-white font-extrabold text-sm flex items-center justify-center">
                {selectedUser.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-extrabold leading-tight">Switch to {selectedUser.name}</div>
                <div className="text-[11px] text-slate-300">
                  @{selectedUser.username || 'user'} • {selectedUser.role}
                </div>
              </div>
            </div>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="p-1 text-slate-300 hover:text-white rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            {/* Compact Time-Based Greeting */}
            <div className="px-3 py-2 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-900 font-extrabold text-xs">
                <GreetingIcon className="h-4 w-4 text-amber-500 shrink-0" />
                <span>
                  {greetingInfo.greeting}, {salutation}!
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold text-blue-700">
                {formattedTime}
              </span>
            </div>

            {requiresPin ? (
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Enter Password / PIN for {selectedUser.name}
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPin ? 'text' : 'password'}
                    autoFocus
                    required
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      setError(null);
                    }}
                    placeholder="Enter PIN or Password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
                No PIN is set for this account. Click <strong>Sign In</strong> to continue.
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-xs">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold shadow-sm"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#0f172a] via-[#182135] to-[#1e293b] flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200/20 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Branding & Account Selector */}
        <div className="md:col-span-6 bg-[#141c2e] text-white p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-lg shrink-0">
                <img
                  src={nationalLogoUrl}
                  alt="National Steel Doors & Windows"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold tracking-tight truncate">
                  {activeFirm.name}
                </div>
                <div className="text-[11px] text-slate-400">ERP &amp; Quotation Suite Login</div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs text-slate-300 leading-relaxed">
              <div className="font-extrabold text-white flex items-center gap-2">
                <Lock className="h-4 w-4 text-blue-400" />
                Individual Credentials Required
              </div>
              <p className="m-0 text-[11px] text-slate-400">
                Every Admin, Owner, and Staff member must enter their own individual <strong className="text-slate-200">Username</strong> and <strong className="text-slate-200">Password / PIN</strong> to sign in.
              </p>
            </div>

            {mode === 'fullscreen' && onOpenFreelancerPortal && (
              <button
                type="button"
                onClick={onOpenFreelancerPortal}
                className="w-full py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-400/40 text-blue-300 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span>Freelancer Portal Login (Separate System)</span>
              </button>
            )}
          </div>

          <div className="mt-5 pt-3 border-t border-white/10 text-[10px] text-slate-400 flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            <span>Manage Admin &amp; Staff logins in ERP Settings → User Management.</span>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <form onSubmit={handleSubmit} className="md:col-span-6 p-7 flex flex-col justify-between bg-white">
          <div className="space-y-4">
            {/* Compact Time-Based Greeting */}
            <div className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GreetingIcon
                  className={`h-4 w-4 shrink-0 ${
                    greetingInfo.period === 'morning'
                      ? 'text-amber-500'
                      : greetingInfo.period === 'afternoon'
                      ? 'text-orange-500'
                      : 'text-indigo-600'
                  }`}
                />
                <span className="text-xs font-extrabold text-slate-900">
                  {greetingInfo.greeting}, {salutation}!
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-mono font-semibold text-slate-600">
                <Clock className="h-3 w-3 text-blue-600 shrink-0" />
                <span>
                  {formattedDate} • {formattedTime}
                </span>
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                <Lock className="h-3 w-3" /> Secure Access
              </span>
              <h1 className="text-xl font-extrabold text-slate-900 mt-2 mb-1">
                Sign in to continue
              </h1>
              <p className="text-xs text-slate-500 m-0">
                Enter your individual Username and Password / PIN.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Username *
              </label>
              <div className="relative">
                <Users className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  required
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter your username"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password / PIN
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter your password or PIN"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  title={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              <span>Sign In</span>
            </button>
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            Enter your individual Username &amp; Password / PIN to sign in.
          </div>
        </form>
      </div>
    </div>
  );
};

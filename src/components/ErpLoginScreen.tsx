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
} from 'lucide-react';
import {
  authenticateErpUser,
  getActiveFirm,
} from '../lib/erpStore';
import type { ErpState, ErpUser, ErpUserRole } from '../lib/erpStore';

interface ErpLoginScreenProps {
  erpState: ErpState;
  mode: 'fullscreen' | 'modal';
  initialUserId?: string;
  onAuthenticated: (nextState: ErpState, user: ErpUser) => void;
  onCancel?: () => void;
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
}) => {
  const activeFirm = getActiveFirm(erpState);
  const activeUsers = useMemo(
    () => erpState.users.filter((u) => u.active),
    [erpState.users]
  );

  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'staff'>('all');
  const [selectedUserId, setSelectedUserId] = useState<string>(
    () => initialUserId || erpState.activeUserId || activeUsers[0]?.id || ''
  );
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialUserId) {
      setSelectedUserId(initialUserId);
      setPin('');
      setError(null);
    }
  }, [initialUserId]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'admin') return activeUsers.filter((u) => u.role === 'Admin');
    if (roleFilter === 'staff') return activeUsers.filter((u) => u.role !== 'Admin');
    return activeUsers;
  }, [activeUsers, roleFilter]);

  const selectedUser =
    activeUsers.find((u) => u.id === selectedUserId) || activeUsers[0] || null;
  const requiresPin = Boolean((selectedUser?.pin || '').trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setError(null);
    const res = authenticateErpUser(
      erpState,
      selectedUser.id,
      pin,
      mode === 'modal' ? 'switch' : 'login'
    );
    if (!res.ok) {
      setError(res.error || 'Login failed.');
      return;
    }
    setPin('');
    onAuthenticated(res.nextState, selectedUser);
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
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold tracking-tight truncate">
                  {activeFirm.name}
                </div>
                <div className="text-[11px] text-slate-400">ERP & Quotation Suite Login</div>
              </div>
            </div>

            {/* Filter Pills: All / Admin / Users */}
            <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
              {(
                [
                  { id: 'all', label: `All (${activeUsers.length})` },
                  {
                    id: 'admin',
                    label: `Admin (${activeUsers.filter((u) => u.role === 'Admin').length})`,
                  },
                  {
                    id: 'staff',
                    label: `Users (${activeUsers.filter((u) => u.role !== 'Admin').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    roleFilter === tab.id
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Selectable Account Cards */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredUsers.map((u) => {
                const isSel = selectedUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(u.id);
                      setPin('');
                      setError(null);
                    }}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all ${
                      isSel
                        ? 'bg-blue-600/20 border-blue-400 shadow-md'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-full font-extrabold text-xs flex items-center justify-center shrink-0 ${
                          isSel ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {u.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{u.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          @{u.username || 'user'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                        ROLE_BADGE_CLASS[u.role]
                      }`}
                    >
                      {u.role}
                    </span>
                  </button>
                );
              })}
              {filteredUsers.length === 0 && (
                <div className="text-xs text-slate-400 py-6 text-center">
                  No active accounts in this role.
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-white/10 text-[10px] text-slate-400 flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            <span>Add or edit Admin & Staff logins in ERP Settings → User Management.</span>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <form onSubmit={handleSubmit} className="md:col-span-6 p-7 flex flex-col justify-between bg-white">
          <div className="space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                <Lock className="h-3 w-3" /> Secure Access
              </span>
              <h1 className="text-xl font-extrabold text-slate-900 mt-2.5 mb-1">
                Sign in to continue
              </h1>
              <p className="text-xs text-slate-500 m-0">
                Select an Admin or Staff account on the left and enter your PIN / Password.
              </p>
            </div>

            {selectedUser && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-blue-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {selectedUser.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-slate-900 truncate">
                      {selectedUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Username: <span className="font-mono font-semibold">@{selectedUser.username || 'user'}</span>
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                    ROLE_BADGE_CLASS[selectedUser.role]
                  }`}
                >
                  {selectedUser.role}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password / PIN {requiresPin ? '*' : '(Not Required)'}
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPin ? 'text' : 'password'}
                  autoFocus
                  required={requiresPin}
                  disabled={!selectedUser}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setError(null);
                  }}
                  placeholder={requiresPin ? 'Enter your PIN or Password' : 'No PIN set — click Sign In'}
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
              disabled={!selectedUser}
              className="w-full py-3 rounded-xl bg-[#2563eb] hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-colors"
            >
              <UserCheck className="h-4 w-4" />
              <span>Sign In as {selectedUser?.name || 'User'}</span>
            </button>
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            Default Admin PIN: <span className="font-mono font-bold text-slate-600">1234</span> • Add staff accounts in ERP Settings → User Management
          </div>
        </form>
      </div>
    </div>
  );
};

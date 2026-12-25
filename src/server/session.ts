import {
  DEFAULT_ROLE_PERMISSIONS,
  loadErpState,
  saveErpState,
  setAuthSessionUserId,
  type ErpUser,
} from '../lib/erpStore';
import type { ServerUser } from './api';

/**
 * Signs a server user in to the app's screens with the role the server gave.
 * Every local PIN is replaced with a random one, so the old default PINs cannot be used
 * to switch to another account.
 */
export function openSession(user: Pick<ServerUser, 'username' | 'name' | 'role' | 'email'>): string {
  const state = loadErpState();
  const users: ErpUser[] = state.users.map((u) => ({ ...u, pin: crypto.randomUUID() }));
  const login = user.username.toLowerCase();
  // An existing local account with the same username or email keeps its id, and so its records.
  let local: ErpUser | undefined = users.find(
    (u) => u.username?.toLowerCase() === login || (user.email && u.email?.toLowerCase() === user.email),
  );
  if (!local) {
    local = {
      id: `server-${login}`, name: user.name, username: login, pin: crypto.randomUUID(),
      email: user.email ?? '', phone: '', role: user.role, active: true, lastLogin: new Date().toISOString(),
      permissions: { ...DEFAULT_ROLE_PERMISSIONS[user.role] },
    };
    users.push(local);
  }
  Object.assign(local, {
    name: user.name,
    role: user.role,
    active: true,
    permissions: { ...DEFAULT_ROLE_PERMISSIONS[user.role] },
  });
  saveErpState({ ...state, users, activeUserId: local.id });
  setAuthSessionUserId(local.id);
  return local.id;
}

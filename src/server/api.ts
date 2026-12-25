// Calls to the backend. The address can be overridden with VITE_API_URL.
const BASE =
  (import.meta.env as Record<string, string | undefined>).VITE_API_URL ||
  'https://calcu-api-919033961013.asia-south1.run.app';
const KEY = 'calcu_session_token';

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (token: string | null) =>
  token ? localStorage.setItem(KEY, token) : localStorage.removeItem(KEY);

export interface ServerUser {
  id: string;
  username: string;
  name: string;
  role: 'Admin' | 'Owner' | 'Manager' | 'Sales' | 'Accountant';
  email: string | null;
  mustChangePassword: boolean;
  subscriptionUntil: number | null;
  locked: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new ApiError('Cannot reach the server. Check your internet.', 0);
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  return data as T;
}

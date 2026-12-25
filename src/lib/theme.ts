// One light/dark setting for the whole app, remembered on this device.
import { useSyncExternalStore } from 'react';
import '../dark.css';

export type Theme = 'light' | 'dark';
const KEY = 'NSDW_APP_THEME_V1';
const listeners = new Set<() => void>();

const read = (): Theme => {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

let theme = read();
document.documentElement.setAttribute('data-theme', theme);

export function toggleTheme() {
  theme = theme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // ignore: the choice just isn't remembered
  }
  listeners.forEach((notify) => notify());
}

export function useTheme() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => theme,
  );
}

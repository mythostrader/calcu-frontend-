// Access is controlled per user by the server (see server/AuthGate.tsx). There is no app-wide expiry.
export interface LicenseStatus {
  expiryDateStr: string;
  daysRemaining: number;
  msRemaining: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  alertTitle: string;
  alertMessage: string;
}

export function getLicenseStatus(): LicenseStatus {
  return {
    expiryDateStr: 'No expiry',
    daysRemaining: 0,
    msRemaining: Number.MAX_SAFE_INTEGER,
    isExpired: false,
    isExpiringSoon: false,
    alertTitle: 'License Active',
    alertMessage: 'Access is managed by your administrator.',
  };
}

export async function triggerDesktopOrBrowserNotification(title: string, body: string): Promise<boolean> {
  try {
    const win = window as unknown as {
      appNotifications?: { notify: (t: string, b: string) => Promise<{ ok: boolean }> };
    };
    if (win.appNotifications?.notify) {
      const res = await win.appNotifications.notify(title, body);
      if (res?.ok) return true;
    }

    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
        return true;
      }
      if (Notification.permission === 'default') {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          new Notification(title, { body });
          return true;
        }
      }
    }
  } catch {
    // Ignore notification errors cleanly
  }
  return false;
}

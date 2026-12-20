// APP LICENSE CONFIGURATION
// Extended by 30 additional days from Dec 17, 2026 (valid through end of Jan 16, 2027)
export const LICENSE_EXPIRY = '2027-01-16';
export const LICENSE_EXPIRY_DISPLAY = 'Jan 16, 2027';
export const LICENSE_WARNING_DAYS = 3;

export interface LicenseStatus {
  expiryDateStr: string;
  daysRemaining: number;
  msRemaining: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  alertTitle: string;
  alertMessage: string;
}

function parseExpiryDate(expiryStr: string): Date {
  // If date-only (YYYY-MM-DD), treat as end of that day; if date+time, use exact local time
  if (expiryStr.includes('T')) {
    return new Date(expiryStr);
  }
  return new Date(`${expiryStr}T23:59:59.999`);
}

export function getLicenseStatus(now = new Date()): LicenseStatus {
  const expiryDate = parseExpiryDate(LICENSE_EXPIRY);
  const msRemaining = expiryDate.getTime() - now.getTime();
  const isExpired = msRemaining <= 0;

  const daysRemaining = isExpired
    ? -1
    : Math.floor(msRemaining / (1000 * 60 * 60 * 24));
  const isExpiringSoon = !isExpired && msRemaining <= LICENSE_WARNING_DAYS * 24 * 60 * 60 * 1000;

  let alertTitle = 'License Active';
  let alertMessage = `License valid until ${LICENSE_EXPIRY_DISPLAY}.`;

  if (isExpired) {
    alertTitle = 'APPLICATION LOCKED — License Expired';
    alertMessage = `Your license expired at ${LICENSE_EXPIRY_DISPLAY}. Please contact your administrator.`;
  } else if (msRemaining <= 60 * 60 * 1000) {
    const minsLeft = Math.max(1, Math.ceil(msRemaining / (1000 * 60)));
    alertTitle = `License Expiring in ${minsLeft} min`;
    alertMessage = `Urgent: Application will fully disable at ${LICENSE_EXPIRY_DISPLAY}. Please contact your administrator.`;
  } else if (daysRemaining === 0) {
    alertTitle = 'License Expiry Alert — Expires Today';
    alertMessage = `Urgent: Your application license expires on ${LICENSE_EXPIRY_DISPLAY}. Please contact your administrator.`;
  } else if (daysRemaining === 1) {
    alertTitle = 'License Expiry Alert — Expires Tomorrow';
    alertMessage = `Reminder: Your application license expires on ${LICENSE_EXPIRY_DISPLAY}. Please contact your administrator.`;
  } else if (isExpiringSoon) {
    alertTitle = `License Expiry Alert — ${daysRemaining} Days Left`;
    alertMessage = `Reminder: Your application license expires on ${LICENSE_EXPIRY_DISPLAY}. Please contact your administrator.`;
  }

  return {
    expiryDateStr: LICENSE_EXPIRY_DISPLAY,
    daysRemaining,
    msRemaining,
    isExpired,
    isExpiringSoon,
    alertTitle,
    alertMessage,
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

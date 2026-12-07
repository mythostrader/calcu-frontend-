import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { getLicenseStatus, triggerDesktopOrBrowserNotification } from './lib/license'

function lockApplication() {
  document.body.innerHTML = `
    <div style="text-align:center; padding:80px 20px; font-family: system-ui, -apple-system, sans-serif; color: #f8fafc; background: #020617; min-height: 100vh;">
      <h1 style="font-size: 2rem; font-weight: 800; margin-bottom: 12px;">APPLICATION LOCKED</h1>
      <h3 style="font-size: 1.25rem; font-weight: 600; margin-bottom: 8px; color: #f87171;">Your license has expired.</h3>
      <p style="color: #94a3b8;">Please contact your administrator.</p>
    </div>
  `;
}

// Check license status
function checkAppLicense(): boolean {
  const status = getLicenseStatus();
  if (status.isExpired) {
    void triggerDesktopOrBrowserNotification(status.alertTitle, status.alertMessage);
    lockApplication();
    return false;
  }
  return true;
}

// Run on application startup and re-check on focus / every minute
if (checkAppLicense()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  window.addEventListener('focus', () => {
    checkAppLicense();
  });
  window.setInterval(() => {
    checkAppLicense();
  }, 1000);
}

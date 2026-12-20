const { app, BrowserWindow, shell, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

let mainWindow;

/**
 * Renders the active .print-only-container inside a dedicated pure-white hidden BrowserWindow
 * so Electron's dark mainWindow backgroundColor (#020617) NEVER bleeds into PDF page margins.
 */
async function renderCleanPdfBuffer(sourceWindow) {
  const payload = await sourceWindow.webContents.executeJavaScript(`(() => {
    const sheetEl =
      document.getElementById('nmf01-print-sheet-root') ||
      document.querySelector('.print-only-container');
    if (!sheetEl) return null;

    const styleTags = Array.from(document.querySelectorAll('style'))
      .map((el) => el.outerHTML)
      .join('\\n');

    const linkTags = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map((el) => (el.href ? '<link rel="stylesheet" href="' + el.href + '" />' : ''))
      .join('\\n');

    const themed = sheetEl.querySelector('.nmf-pdf-themed');
    const pageBg = (themed && themed.style && themed.style.backgroundColor) || '#ffffff';

    return {
      sheetHtml: sheetEl.innerHTML,
      styleTags,
      linkTags,
      pageBg,
    };
  })()`);

  if (!payload || !payload.sheetHtml) {
    // Fallback if no print container exists
    return sourceWindow.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });
  }

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpHtmlPath = path.join(os.tmpdir(), `nsdw-electron-pdf-${stamp}.html`);
  const rawBg = (payload.pageBg || '#ffffff').trim().toLowerCase();
  const bg = rawBg === '#fff' || rawBg === '#ffffff' || rawBg === 'white' ? '#fefefe' : payload.pageBg;

  const standaloneHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="color-scheme" content="light only" />
  ${payload.linkTags}
  ${payload.styleTags}
  <style>
    @page {
      margin: 0;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      min-height: 100vh !important;
      color-scheme: light only !important;
      background: ${bg} !important;
      background-color: ${bg} !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .pdf-opaque-page-bg {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      background-color: ${bg} !important;
      z-index: -1;
      pointer-events: none;
    }
    .print-only-container {
      display: block !important;
      position: relative !important;
      z-index: 1 !important;
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 7mm !important;
      box-sizing: border-box !important;
      background: ${bg} !important;
    }
    thead { display: table-header-group !important; }
    tr { break-inside: avoid !important; page-break-inside: avoid !important; }
  </style>
</head>
<body>
  <div class="print-only-container">${payload.sheetHtml}</div>
</body>
</html>`;

  fs.writeFileSync(tmpHtmlPath, standaloneHtml, 'utf8');

  const pdfWin = new BrowserWindow({
    show: false,
    width: 1123,
    height: 1123,
    backgroundColor: '#ffffff',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  try {
    await pdfWin.loadFile(tmpHtmlPath);
    // Allow webfonts and stylesheet layout to finish painting
    await new Promise((resolve) => setTimeout(resolve, 150));
    return await pdfWin.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });
  } finally {
    try {
      if (!pdfWin.isDestroyed()) pdfWin.destroy();
    } catch {
      // ignore
    }
    try {
      if (fs.existsSync(tmpHtmlPath)) fs.unlinkSync(tmpHtmlPath);
    } catch {
      // ignore
    }
  }
}

// Permanent Mac Application Support Database Location
// Persists across app restarts, updates, and DMG reinstalls!
function getDatabasePaths() {
  const baseDir = path.join(app.getPath('appData'), 'NationalSteelCalculator');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return {
    baseDir,
    dbPath: path.join(baseDir, 'price-master.db.json'),
    backupPath: path.join(baseDir, 'price-master.db.backup.json'),
    tmpPath: path.join(baseDir, 'price-master.db.tmp.json'),
  };
}

function readJsonFileSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.error('[PriceMasterDB] Failed to read file:', filePath, err);
    return null;
  }
}

function registerDatabaseIpcHandlers() {
  ipcMain.handle('price-db:load', () => {
    const { dbPath, backupPath } = getDatabasePaths();
    const primary = readJsonFileSafe(dbPath);
    if (primary) {
      return { ok: true, data: primary, source: 'primary', dbPath };
    }
    const backup = readJsonFileSafe(backupPath);
    if (backup) {
      // Auto-heal primary file from backup
      try {
        fs.writeFileSync(dbPath, JSON.stringify(backup, null, 2), 'utf8');
      } catch (e) {
        console.error('[PriceMasterDB] Failed to heal primary from backup:', e);
      }
      return { ok: true, data: backup, source: 'backup', dbPath };
    }
    return { ok: true, data: null, source: 'empty', dbPath };
  });

  ipcMain.handle('price-db:save', (_event, payload) => {
    const { dbPath, backupPath, tmpPath } = getDatabasePaths();
    try {
      const record = {
        schemaVersion: 1,
        savedAt: new Date().toISOString(),
        ...payload,
      };
      const serialized = JSON.stringify(record, null, 2);

      // Keep rolling backup of previous valid database before overwriting
      if (fs.existsSync(dbPath)) {
        try {
          fs.copyFileSync(dbPath, backupPath);
        } catch (backupErr) {
          console.warn('[PriceMasterDB] Backup copy warning:', backupErr);
        }
      }

      // Atomic write via temp file + rename to prevent corruption
      fs.writeFileSync(tmpPath, serialized, 'utf8');
      fs.renameSync(tmpPath, dbPath);

      const stat = fs.statSync(dbPath);
      return {
        ok: true,
        dbPath,
        savedAt: record.savedAt,
        sizeBytes: stat.size,
      };
    } catch (err) {
      console.error('[PriceMasterDB] Atomic save failed:', err);
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        dbPath,
      };
    }
  });

  ipcMain.handle('price-db:info', () => {
    const { baseDir, dbPath, backupPath } = getDatabasePaths();
    const exists = fs.existsSync(dbPath);
    const hasBackup = fs.existsSync(backupPath);
    let sizeBytes = 0;
    let savedAt = null;

    if (exists) {
      try {
        const stat = fs.statSync(dbPath);
        sizeBytes = stat.size;
        const parsed = readJsonFileSafe(dbPath);
        savedAt = parsed?.savedAt || stat.mtime.toISOString();
      } catch {
        // ignore
      }
    }

    return {
      engine: 'Mac Permanent Disk Database',
      baseDir,
      dbPath,
      backupPath,
      exists,
      hasBackup,
      sizeBytes,
      savedAt,
    };
  });

  ipcMain.handle('price-db:reveal', () => {
    const { baseDir, dbPath } = getDatabasePaths();
    if (fs.existsSync(dbPath)) {
      shell.showItemInFolder(dbPath);
    } else {
      shell.openPath(baseDir);
    }
    return { ok: true };
  });

  ipcMain.handle('app:notify', (_event, payload) => {
    try {
      const title = String(payload?.title || 'Calculator Notification');
      const body = String(payload?.body || '');
      if (Notification.isSupported()) {
        const notif = new Notification({ title, body });
        notif.show();
        return { ok: true };
      }
      return { ok: false, reason: 'unsupported' };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle('app:export-quotation-pdf', async (_event, payload) => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) {
        return { ok: false, error: 'Main window not available' };
      }
      const rawName = String(payload?.fileName || 'Quotation')
        .replace(/[^a-zA-Z0-9._ -]+/g, '_')
        .trim()
        .replace(/\s+/g, '_');
      const finalFileName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
      const downloadsDir = app.getPath('downloads');
      const pdfPath = path.join(downloadsDir, finalFileName);

      const pdfBuffer = await renderCleanPdfBuffer(mainWindow);
      fs.writeFileSync(pdfPath, pdfBuffer);
      shell.showItemInFolder(pdfPath);
      return { ok: true, pdfPath, fileName: finalFileName };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle('app:whatsapp-test', async (_event, payload) => {
    try {
      const phoneNumberId = String(payload?.phoneNumberId || '').trim();
      const accessToken = String(payload?.accessToken || '').trim();
      const apiVersion = String(payload?.apiVersion || 'v21.0').trim();
      const url = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}?fields=display_phone_number,verified_name`;
      const res = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data?.error?.message || `HTTP ${res.status}` };
      }
      return {
        ok: true,
        displayPhone: data.display_phone_number,
        verifiedName: data.verified_name,
      };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle('app:whatsapp-send-pdf', async (_event, payload) => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) {
        return { ok: false, error: 'Main window not available' };
      }
      const phoneNumberId = String(payload?.phoneNumberId || '').trim();
      const accessToken = String(payload?.accessToken || '').trim();
      const apiVersion = String(payload?.apiVersion || 'v21.0').trim();
      const toPhone = String(payload?.toPhone || '').replace(/\D/g, '');
      const rawName = String(payload?.fileName || 'Quotation')
        .replace(/[^a-zA-Z0-9._ -]+/g, '_')
        .trim()
        .replace(/\s+/g, '_');
      const finalFileName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
      const caption = String(payload?.caption || '');

      const pdfBuffer = await renderCleanPdfBuffer(mainWindow);

      const form = new FormData();
      form.append('messaging_product', 'whatsapp');
      form.append('type', 'application/pdf');
      form.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), finalFileName);

      const uploadRes = await fetch(
        `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}/media`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: form,
        }
      );
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData?.id) {
        return {
          ok: false,
          error: uploadData?.error?.message || `Media upload failed (HTTP ${uploadRes.status})`,
        };
      }

      const msgRes = await fetch(
        `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: toPhone,
            type: 'document',
            document: {
              id: uploadData.id,
              filename: finalFileName,
              caption,
            },
          }),
        }
      );
      const msgData = await msgRes.json();
      if (!msgRes.ok) {
        return {
          ok: false,
          error: msgData?.error?.message || `Message send failed (HTTP ${msgRes.status})`,
        };
      }

      return { ok: true, messageId: msgData?.messages?.[0]?.id };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'National Steel Doors & Windows Calculator',
    backgroundColor: '#020617',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Open external links (WhatsApp share, Google AI Studio, etc.) in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  const isDev = !app.isPackaged && process.env.NODE_ENV === 'development';
  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

app.on('ready', () => {
  registerDatabaseIpcHandlers();
  createWindow();
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', function () {
  if (mainWindow === null) {
    createWindow();
  }
});

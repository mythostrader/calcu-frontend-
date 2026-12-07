const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('priceMasterDB', {
  isElectronDB: true,
  load: () => ipcRenderer.invoke('price-db:load'),
  save: (payload) => ipcRenderer.invoke('price-db:save', payload),
  getInfo: () => ipcRenderer.invoke('price-db:info'),
  revealInFinder: () => ipcRenderer.invoke('price-db:reveal'),
});

contextBridge.exposeInMainWorld('appNotifications', {
  notify: (title, body) => ipcRenderer.invoke('app:notify', { title, body }),
});

contextBridge.exposeInMainWorld('appPdf', {
  exportQuotationPdf: (fileName) => ipcRenderer.invoke('app:export-quotation-pdf', { fileName }),
});

contextBridge.exposeInMainWorld('appWhatsApp', {
  testConnection: (payload) => ipcRenderer.invoke('app:whatsapp-test', payload),
  sendPdf: (payload) => ipcRenderer.invoke('app:whatsapp-send-pdf', payload),
});

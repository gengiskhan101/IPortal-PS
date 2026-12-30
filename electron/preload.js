const { contextBridge, ipcRenderer } = require('electron');

// No Windows as janelas de gerenciador vivem dentro da janela principal
// (abas <webview> minimizáveis), por isso não há openPortal nativo aqui.
contextBridge.exposeInMainWorld('IPortalNative', {
  platform: 'electron',
  saveFile: (name, content) => ipcRenderer.invoke('save-file', name, content),
  pickFile: cb => ipcRenderer.invoke('pick-file').then(text => cb(text)).catch(() => cb(null)),
  // Busca de PS5 na rede: progresso via evento, resultado no callback.
  searchPs5: (onProgress, cb) => {
    const listener = (e, p) => { try { onProgress(p); } catch (err) {} };
    ipcRenderer.on('search-progress', listener);
    return ipcRenderer.invoke('search-ps5')
      .then(raw => cb(raw))
      .catch(() => cb({ error: 'search failed' }))
      .finally(() => ipcRenderer.removeListener('search-progress', listener));
  },
  cancelSearch: () => ipcRenderer.send('cancel-search')
});

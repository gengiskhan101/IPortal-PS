const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { searchPs5, cancelSearch } = require('./search.js');

app.setName('IPortal PS');
let mainWin = null;

function createMain() {
  mainWin = new BrowserWindow({
    width: 980, height: 760, minWidth: 420, minHeight: 560,
    title: 'IPortal PS',
    icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#0a1122',
    autoHideMenuBar: true,
    // Mostrar só quando pronta (maximizada + foco): abrir maximizando
    // antes da pintura às vezes deixava a janela sem foco de teclado
    // e clicar nos campos nome/IP não liberava digitar.
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });
  mainWin.once('ready-to-show', () => {
    mainWin.maximize();
    mainWin.show();
    mainWin.focus();
    mainWin.webContents.focus();
  });
  mainWin.webContents.once('did-finish-load', () => {
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.focus();
      mainWin.webContents.focus();
    }
  });
  mainWin.loadFile(path.join(__dirname, 'www', 'index.html'));
}

// Busca de PS5 na rede (nativa): progresso por evento, cancelável.
let currentSearchToken = null;
ipcMain.handle('search-ps5', async (e) => {
  if (currentSearchToken) cancelSearch(currentSearchToken);
  const token = { cancelled: false };
  currentSearchToken = token;
  try {
    return await searchPs5({}, token, p => {
      if (!e.sender.isDestroyed()) e.sender.send('search-progress', p);
    });
  } catch (err) {
    return { error: String(err && err.message || err) };
  } finally {
    if (currentSearchToken === token) currentSearchToken = null;
  }
});
ipcMain.on('cancel-search', () => {
  if (currentSearchToken) cancelSearch(currentSearchToken);
});
ipcMain.handle('save-file', async (e, name, content) => {
  const r = await dialog.showSaveDialog(mainWin, { defaultPath: name });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, content, 'utf8');
  return true;
});
ipcMain.handle('pick-file', async () => {
  const r = await dialog.showOpenDialog(mainWin, {
    properties: ['openFile'],
    filters: [{ name: 'Backup', extensions: ['json', 'txt'] }, { name: '*', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePaths.length) return null;
  return fs.readFileSync(r.filePaths[0], 'utf8');
});

// Atualizar no PC = F5 ou Ctrl+R, mesmo com o foco dentro do gerenciador
// (webview). Sem botão fixo e sem arrasto com o mouse, escolha do usuário:
// no celular o atualizar é puxar para baixo; zoom é pinça.
app.on('web-contents-created', (e, contents) => {
  contents.on('before-input-event', (ev, input) => {
    if (input.type !== 'keyDown') return;
    const isReload = input.key === 'F5' ||
      ((input.control || input.meta) && input.key.toLowerCase() === 'r');
    if (!isReload) return;
    ev.preventDefault();
    if (contents.getType() === 'webview') contents.reload();
    // na janela principal quem trata é o renderer (recarrega a aba ativa,
    // nunca o app inteiro)
  });
});
app.whenReady().then(createMain);
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createMain(); });

// Gera prints da versão PC (janela larga) para o GitHub, com IP genérico.
// Uso: xvfb-run electron --no-sandbox tests/make-pc-screenshots.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(process.env.HOME, 'workspace/iportal-ps-github/docs/screenshots');
const SHOTS = [
  ['07-pc-tela-inicial.png', 'grade', 1280, 800],
  ['08-pc-busca-ps5-na-rede.png', 'search', 1280, 800],
  ['09-pc-lista-pre-cadastrada.png', 'preset', 1280, 800],
  // Regenera também os prints de celular afetados (Download Manager,
  // busca 9021+8084 e lixeira flat):
  ['01-tela-inicial.png', 'grade', 412, 915],
  ['02-busca-ps5-na-rede.png', 'search', 412, 915],
  ['06-lista-pre-cadastrada.png', 'preset', 412, 915]
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const wait = ms => new Promise(r => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

app.whenReady().then(async () => {
  await new Promise(r => server.listen(8766, '127.0.0.1', r));
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: 1280, height: 800, show: false, useContentSize: true,
    webPreferences: { webviewTag: true }
  });
  for (const [file, screen, w, h] of SHOTS) {
    win.setContentSize(w, h);
    const url = 'http://127.0.0.1:8766/tests/preview-harness.html?screen=' +
      screen + '&theme=night&r=' + Date.now();
    try { await win.loadURL(url); } catch (e) { await wait(600); await win.loadURL(url); }
    await wait(2600);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, file), img.toPNG());
    console.log(file, img.getSize().width + 'x' + img.getSize().height);
  }
  win.destroy();
  server.close();
  app.quit();
});

// Gera os prints de preview (85+, menu/dropdown/trilho) com o Electron do projeto.
// Uso: xvfb-run electron --no-sandbox tests/make-previews.js
// (servidor local em 127.0.0.1:8765 servindo a raiz do app)
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'screenshots');
const SHOTS = [
  ['85-menu-portal-sem-capturar-duplicar-celular.png', 'portal-menu', 412, 915],
  ['86-configuracoes-dropdown-idioma-fechado-celular.png', 'languages', 412, 915],
  ['87-dropdown-idioma-aberto-12-idiomas-celular.png', 'languages-open', 412, 915],
  ['88-tela-inicial-sem-barra-lateral-celular.png', 'grade', 412, 915],
  ['89-barra-reativada-item-fechado-recente-celular.png', 'railx-after', 412, 915],
  ['90-barra-item-aberto-x-celular.png', 'railx-open', 412, 915],
  ['91-barra-item-recente-x-celular.png', 'railx-recent', 412, 915],
  ['92-barra-depois-do-x-sem-item-celular.png', 'railx-after', 412, 915],
  ['93-icones-fundo-igualado-detalhe.png', 'icons', 412, 915],
  ['94-galeria-fundo-igualado-celular.png', 'addpayload', 412, 915],
  ['95-grade-tiles-cor-anterior-celular.png', 'grade', 412, 915],
  ['96-icones-tiles-cor-anterior-detalhe.png', 'icons', 412, 915]
];
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 412, height: 915, show: false, useContentSize: true,
    webPreferences: { webviewTag: true }
  });
  for (const [file, screen, w, h, theme] of SHOTS.filter(s => !ONLY.length || ONLY.includes(s[0].slice(0, 2)))) {
    win.setContentSize(w, h);
    const url = 'http://127.0.0.1:8765/tests/preview-harness.html?screen=' +
      screen + '&theme=' + (theme || 'night') + '&r=' + Date.now();
    try { await win.loadURL(url); } catch (e) { console.log(file, 'load retry', e.message); await wait(600); await win.loadURL(url); }
    await wait(screen.startsWith('railx') ? 3400 : 2200); // layout do trilho assenta; X some em 4,5s
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, file), img.toPNG());
    console.log(file, img.getSize().width + 'x' + img.getSize().height);
  }
  win.destroy();
  app.quit();
});

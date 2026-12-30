// Testes da lógica pura + backup + i18n. Rodar: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Logic = require('../www/logic.js');

test('agrupamento: descoberta + PM = confirmado, um item por IP', () => {
  const r = Logic.groupSearchResults({
    discovery: [{ ip: '192.168.1.100', name: 'PS5 da Sala', standby: false }],
    openPorts: [
      { ip: '192.168.1.100', port: 8084 }, { ip: '192.168.1.100', port: 9021 }
    ],
    payloadManager: ['192.168.1.100']
  });
  assert.equal(r.length, 1);
  assert.equal(r[0].name, 'PS5 da Sala');
  assert.equal(r[0].confidence, 'confirmed');
  assert.deepEqual(r[0].ports, [9021, 8084]); // 9021 primeiro
  assert.equal(r[0].services[0].name, 'ELF Loader');
  assert.equal(r[0].services[1].name, 'Payload Manager');
});

test('busca: só testa 9021 e 8084, nessa ordem; outras portas não contam', () => {
  assert.deepEqual(Logic.SEARCH_PORTS, [9021, 8084]);
  assert.equal(Logic.SERVICE_NAMES[9021], 'ELF Loader');
  assert.equal(Logic.SERVICE_NAMES[8084], 'Payload Manager');
  // Falso positivo real: aparelhos comuns com 7070/8130/etc. abertas
  // não podem aparecer como PS5.
  const r = Logic.groupSearchResults({
    discovery: [],
    openPorts: [7070, 10101, 8130, 9999, 8844, 9100].map(port =>
      ({ ip: '192.168.1.100', port })),
    payloadManager: []
  });
  assert.equal(r.length, 0);
});

test('agrupamento: dois consoles confirmados = dois resultados separados', () => {
  const r = Logic.groupSearchResults({
    discovery: [
      { ip: '192.168.1.50', name: 'PS5 da Sala', standby: false },
      { ip: '192.168.1.60', name: 'PS5 do Quarto', standby: false }
    ],
    openPorts: [
      { ip: '192.168.1.50', port: 9021 }, { ip: '192.168.1.50', port: 8084 },
      { ip: '192.168.1.60', port: 9021 }, { ip: '192.168.1.60', port: 8084 }
    ],
    payloadManager: ['192.168.1.50', '192.168.1.60']
  });
  assert.equal(r.length, 2);
  assert.deepEqual(r.map(c => c.ip).sort(), ['192.168.1.50', '192.168.1.60']);
  assert.ok(r.every(c => c.confidence === 'confirmed'));
  assert.deepEqual(r.map(c => c.name).sort(), ['PS5 da Sala', 'PS5 do Quarto']);
});

test('agrupamento: só uma das portas não entra na lista', () => {
  const base = { discovery: [], payloadManager: [] };
  assert.equal(Logic.groupSearchResults({ ...base,
    openPorts: [{ ip: '192.168.1.60', port: 9021 }] }).length, 0);
  assert.equal(Logic.groupSearchResults({ ...base,
    openPorts: [{ ip: '192.168.1.60', port: 9021 },
                { ip: '192.168.1.60', port: 8084 }] }).length, 0);
  assert.equal(Logic.groupSearchResults({
    discovery: [], openPorts: [{ ip: '192.168.1.60', port: 8084 }],
    payloadManager: ['192.168.1.60'] }).length, 0);
  assert.equal(Logic.groupSearchResults({
    discovery: [{ ip: '192.168.1.60', name: 'PS5', standby: false }],
    openPorts: [], payloadManager: [] }).length, 0);
});

test('agrupamento: 9021 + assinatura PM confirma mesmo sem descoberta', () => {
  const r = Logic.groupSearchResults({
    discovery: [],
    openPorts: [{ ip: '192.168.1.100', port: 9021 },
                { ip: '192.168.1.100', port: 8084 }],
    payloadManager: ['192.168.1.100']
  });
  assert.equal(r.length, 1);
  assert.equal(r[0].confidence, 'confirmed');
  assert.equal(r[0].name, ''); // nunca "Payload Manager" como nome do aparelho
});

test('parse da descoberta: nome, standby e lixo rejeitado', () => {
  const ok = Logic.parseDiscoveryResponse(
    'HTTP/1.1 200 Ok\nhost-name:PS5 da Sala\nhost-type:PS5\n' +
    'device-discovery-protocol-version:00030010\nsystem-version:13600001\n',
    '192.168.1.100');
  assert.equal(ok.name, 'PS5 da Sala');
  assert.equal(ok.standby, false);
  const standby = Logic.parseDiscoveryResponse(
    'HTTP/1.1 620 Server Standby\nhost-name:PS5\n', '192.168.1.102');
  assert.equal(standby.standby, true);
  assert.equal(Logic.parseDiscoveryResponse('hello world', '192.168.1.1'), null);
});

test('sub-rede: só privada, /24, sem o próprio IP', () => {
  assert.equal(Logic.subnetHosts('192.168.1.100').length, 253);
  assert.ok(!Logic.subnetHosts('192.168.1.100').includes('192.168.1.100'));
  assert.deepEqual(Logic.subnetHosts('8.8.8.8'), []);
  assert.equal(Logic.broadcastOf('10.0.0.5'), '10.0.0.255');
});

test('reescrita de IP preserva porta/caminho e ignora outros hosts', () => {
  assert.equal(Logic.rewritePortalAddress('192.168.1.100:8084', '192.168.1.100', '192.168.1.55'),
    '192.168.1.55:8084');
  assert.equal(Logic.rewritePortalAddress('http://192.168.1.100:7070/files?x=1', '192.168.1.100', '192.168.1.55'),
    'http://192.168.1.55:7070/files?x=1');
  assert.equal(Logic.rewritePortalAddress('7070', '192.168.1.100', '192.168.1.55'), '7070');
  assert.equal(Logic.rewritePortalAddress('192.168.1.99:8084', '192.168.1.100', '192.168.1.55'),
    '192.168.1.99:8084');
  const portals = [{ address: '192.168.1.100:8084' }, { address: '8844' }];
  assert.equal(Logic.rewriteConsolePortals(portals, '192.168.1.100', '192.168.1.55'), 1);
  assert.equal(portals[0].address, '192.168.1.55:8084');
});

const PRESETS = [
  { name: 'Payload Manager', port: 8084, icon: 'gridpayload', color: '#f59e0b' },
  { name: 'CheatRunner', port: 9999, icon: 'gamepad', color: '#ec4899' }
];
const OLD = {
  'Payload Manager': { icon: 'zap', color: '#f59e0b' },
  'CheatRunner': { icon: 'shield', color: '#ec4899' }
};
test('migração de ícone: padrão antigo migra, escolha do usuário fica', () => {
  assert.equal(Logic.migratedPresetIcon(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'zap', color: '#f59e0b' },
    PRESETS, OLD), 'gridpayload');
  assert.equal(Logic.migratedPresetIcon(
    { name: 'Payload Manager', address: '8084', icon: 'zap', color: '#f59e0b' },
    PRESETS, OLD), 'gridpayload');
  // usuário trocou o ícone
  assert.equal(Logic.migratedPresetIcon(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'rocket', color: '#f59e0b' },
    PRESETS, OLD), null);
  // usuário trocou a cor
  assert.equal(Logic.migratedPresetIcon(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'zap', color: '#0070d1' },
    PRESETS, OLD), null);
  // capturedIcon antigo é ignorado: vale o ícone escolhido/padrão
  assert.equal(Logic.migratedPresetIcon(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'zap', color: '#f59e0b', capturedIcon: 'data:image/png;base64,x' },
    PRESETS, OLD), 'gridpayload');
  // nome igual, porta diferente: não é o pré-cadastrado
  assert.equal(Logic.migratedPresetIcon(
    { name: 'Payload Manager', address: '192.168.1.100:1234', icon: 'zap', color: '#f59e0b' },
    PRESETS, OLD), null);
});

test('migração de cor: padrão antigo migra, cor manual fica, sem clarear tile', () => {
  // presets reais: cor do tile voltou ao padrão anterior (#f59e0b etc.)
  assert.equal(Logic.migratedPresetColor(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'gridpayload', color: '#f59e0b' },
    PRESETS, OLD), null);
  assert.equal(Logic.migratedPresetColor(
    { name: 'Payload Manager', address: '8084', icon: 'zap', color: '#f59e0b' },
    PRESETS, OLD), null);
  // cor escolhida manualmente: preservada
  assert.equal(Logic.migratedPresetColor(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'gridpayload', color: '#0070d1' },
    PRESETS, OLD), null);
  // nome igual, porta diferente: não é o pré-cadastrado
  assert.equal(Logic.migratedPresetColor(
    { name: 'Payload Manager', address: '192.168.1.100:1234', icon: 'zap', color: '#f59e0b' },
    PRESETS, OLD), null);
  // função genérica: padrão bem antigo (ícone+cor) adota a cor do preset
  const presets = [{ name: 'Payload Manager', port: 8084, icon: 'gridpayload', color: '#123456' }];
  assert.equal(Logic.migratedPresetColor(
    { name: 'Payload Manager', address: '8084', icon: 'zap', color: '#f59e0b' },
    presets, OLD), '#123456');
  // ícone novo + cor anterior NÃO migra (migração clareadora removida)
  assert.equal(Logic.migratedPresetColor(
    { name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'gridpayload', color: '#f59e0b' },
    presets, OLD), null);
});

test('i18n: 12 idiomas na ordem, paridade total de chaves', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'i18n.js'), 'utf8');
  const { LANGS, I18N } = eval(src + ';({LANGS,I18N})');
  assert.deepEqual(LANGS.map(l => l.name), [
    'Português (Brasil)', 'English', '简体中文', 'Français', 'Deutsch',
    'Italiano', '日本語', 'Magyar', 'Polski', 'Русский', 'Español', 'Українська'
  ]);
  const keys = Object.keys(I18N['pt-BR']);
  assert.ok(!keys.includes('exportText'), 'copiar como texto removido');
  for (const dead of ['duplicate', 'captureIcon', 'captureTitle', 'tryCapture'])
    assert.ok(!keys.includes(dead), dead + ' removido');
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(I18N[l.code]), keys, l.code);
    for (const k of keys)
      assert.ok(String(I18N[l.code][k]).trim().length > 0, l.code + '.' + k);
  }
});

// Backup: exercita backupData/applyBackup do app.js num DOM mínimo.
function loadApp(stateSeed) {
  const store = { 'iportal-ps': JSON.stringify(stateSeed) };
  const el = () => ({
    innerHTML: '', textContent: '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    querySelector: () => el(), querySelectorAll: () => [],
    addEventListener() {}, appendChild() {}
  });
  const sandbox = {
    console, URL, URLSearchParams, Date, JSON, Math, Set, Map, Promise,
    navigator: { language: 'pt-BR' },
    location: { search: '' },
    localStorage: {
      getItem: k => store[k] || null,
      setItem: (k, v) => { store[k] = v; }
    },
    document: {
      body: el(), documentElement: el(),
      getElementById: () => el(),
      querySelectorAll: () => [],
      createElement: () => el(),
      addEventListener() {}
    },
    window: { addEventListener() {} },
    IPortalLogic: Logic,
    setTimeout, clearTimeout
  };
  sandbox.window.IPortalNative = undefined;
  const i18n = fs.readFileSync(path.join(__dirname, '..', 'www', 'i18n.js'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'www', 'app.js'), 'utf8');
  const vm = require('vm');
  vm.createContext(sandbox);
  vm.runInContext(i18n + '\n' + app +
    '\n;({backupData,applyBackup,getState:()=>state,visiblePresets})', sandbox);
  return vm.runInContext('({backupData,applyBackup,getState:()=>state,visiblePresets})', sandbox);
}

test('backup round-trip: hiddenPresets vai e volta; backup antigo não apaga a lista', () => {
  const seed = {
    consoles: [{ id: 'c1', name: 'PS5', ip: '192.168.1.100', portals: [
      { id: 'p1', name: 'Payload Manager', address: '192.168.1.100:8084', icon: 'zap', color: '#f59e0b', fav: false, note: '', capturedIcon: null, lastOpened: 0 }
    ] }],
    active: 'c1', theme: 'night', lang: 'pt-BR', railPos: 'side',
    railEnabled: true, hiddenPresets: ['cheatrunner', 'ps5-cleanup']
  };
  const app1 = loadApp(seed);
  // migração aplicada na carga
  assert.equal(app1.getState().consoles[0].portals[0].icon, 'gridpayload');
  const exported = app1.backupData();
  assert.deepEqual(JSON.parse(exported).hiddenPresets, ['cheatrunner', 'ps5-cleanup']);

  const app2 = loadApp({ ...seed, hiddenPresets: [] });
  assert.equal(app2.applyBackup(JSON.parse(exported), 'replace'), true);
  assert.deepEqual(app2.getState().hiddenPresets, ['cheatrunner', 'ps5-cleanup']);
  assert.equal(app2.visiblePresets().length, 5);
  // ordem da pré-cadastrada: Download Manager logo após o ShadowMountPlus
  assert.deepEqual(app2.visiblePresets().map(p => p.name),
    ['Payload Manager', 'Prospero Manager', 'ShadowMountPlus',
     'PS5 Download Manager', 'PKG Manager']);

  // backup antigo (sem hiddenPresets): mantém a personalização atual
  const old = JSON.parse(exported);
  delete old.hiddenPresets;
  assert.equal(app2.applyBackup(old, 'replace'), true);
  assert.deepEqual(app2.getState().hiddenPresets, ['cheatrunner', 'ps5-cleanup']);

  // ids inválidos são filtrados; restaurar = lista vazia
  const bad = JSON.parse(exported);
  bad.hiddenPresets = ['cheatrunner', 'nao-existe'];
  app2.applyBackup(bad, 'replace');
  assert.deepEqual(app2.getState().hiddenPresets, ['cheatrunner']);
});

test('trilho: desativado por padrão, migração única preserva reativação', () => {
  // quem já tinha o app (sem marcador): desativa uma vez
  const old = { railEnabled: true };
  assert.equal(Logic.migrateRailDefaultOff(old), true);
  assert.equal(old.railEnabled, false);
  assert.equal(old.railDefaultOffMigrated, true);
  // pessoa reativou nas Configurações: não desliga de novo
  old.railEnabled = true;
  assert.equal(Logic.migrateRailDefaultOff(old), false);
  assert.equal(old.railEnabled, true);
  // marcador sem valor válido: continua desativado
  const weird = { railDefaultOffMigrated: true };
  Logic.migrateRailDefaultOff(weird);
  assert.equal(weird.railEnabled, false);
});

test('fechar pela aba: mantém o ícone na barra, só apaga a luz verde', () => {
  const portals = [
    { id: 'p0', name: 'Payload Manager', icon: 'zap', color: '#f59e0b', lastOpened: 2000 },
    { id: 'p1', name: 'Prospero Manager', icon: 'zap', color: '#0070d1', lastOpened: 1000 }
  ];
  const consoles = [{ id: 'c1', name: 'PS5', ip: '192.168.1.100', portals }];
  const open = [
    { id: 'c1:p0', pid: 'p0', cid: 'c1', name: 'Payload Manager', icon: 'zap', color: '#f59e0b' },
    { id: 'c1:p1', pid: 'p1', cid: 'c1', name: 'Prospero Manager', icon: 'zap', color: '#0070d1' }
  ];
  let items = Logic.buildRailItems(consoles, open);
  assert.equal(items.find(i => i.id === 'c1:p0').kind, 'open'); // luz verde

  // X da ABA: fecha só a janela; lastOpened fica e o item vira recente
  const closed = Logic.closeOpenWindow(open, 'c1:p0', 'c1:p0');
  assert.equal(closed.closed, true);
  assert.equal(closed.activeWindowId, 'c1:p1');
  assert.equal(portals[0].lastOpened, 2000, 'fechar pela aba não limpa lastOpened');
  items = Logic.buildRailItems(consoles, closed.windows);
  const item = items.find(i => i.id === 'c1:p0');
  assert.ok(item, 'ícone continua na barra após fechar pela aba');
  assert.equal(item.kind, 'recent'); // sem luz verde
  assert.equal(portals.length, 2); // portal continua em "Meus portais"

  // Fechar pela aba de novo (já fechada): nada muda, item segue na barra
  const again = Logic.closeOpenWindow(closed.windows, 'c1:p0', closed.activeWindowId);
  assert.equal(again.closed, false);
  assert.equal(portals[0].lastOpened, 2000);
  items = Logic.buildRailItems(consoles, again.windows);
  assert.equal(items.find(i => i.id === 'c1:p0').kind, 'recent');

  // Reabrir: volta a aberto (luz verde) e atualiza o lastOpened
  portals[0].lastOpened = 3000;
  const reopened = [...again.windows,
    { id: 'c1:p0', pid: 'p0', cid: 'c1', name: 'Payload Manager', icon: 'zap', color: '#f59e0b' }];
  items = Logic.buildRailItems(consoles, reopened);
  assert.equal(items.find(i => i.id === 'c1:p0').kind, 'open');

  // E o X da BARRA nesse mesmo item aberto fecha a aba E apaga da barra
  const removed = Logic.removeFromRail(consoles, reopened, 'c1:p0', 'c1:p1');
  assert.equal(removed.closed, true);
  assert.equal(removed.cleared, true);
  assert.equal(portals[0].lastOpened, 0);
  items = Logic.buildRailItems(consoles, removed.windows);
  assert.ok(!items.some(i => i.id === 'c1:p0'), 'X da barra apaga o ícone');
  assert.equal(portals.length, 2);
});

test('trilho: X fecha a aba e limpa o ícone da barra, sem apagar o portal', () => {
  // 12 recentes; o mais antigo está aberto (fora dos 10 mais novos)
  const portals = Array.from({ length: 12 }, (_, i) => ({
    id: 'p' + i, name: 'Portal ' + i, icon: 'zap', color: '#0070d1',
    capturedIcon: 'data:image/png;base64,velho', lastOpened: 1000 + i
  }));
  const consoles = [{ id: 'c1', name: 'PS5', ip: '192.168.1.100', portals }];
  const open = [{ id: 'c1:p0', pid: 'p0', cid: 'c1', name: 'Portal 0', icon: 'zap', color: '#0070d1' }];
  let items = Logic.buildRailItems(consoles, open);
  assert.equal(items.length, 12); // sem corte nos 10 mais novos
  assert.equal(items[0].kind, 'open');
  assert.ok(!('capturedIcon' in items[0]), 'capturedIcon antigo ignorado');

  // X em item ABERTO: fecha a aba E limpa o ícone dos recentes
  const closed = Logic.removeFromRail(consoles, open, 'c1:p0', 'c1:p0');
  assert.equal(closed.closed, true);
  assert.equal(closed.cleared, true);
  assert.deepEqual(closed.windows, []);
  assert.equal(closed.activeWindowId, null);
  assert.equal(portals[0].lastOpened, 0);
  items = Logic.buildRailItems(consoles, closed.windows);
  assert.ok(!items.some(i => i.id === 'c1:p0'), 'item aberto some da barra após o X');
  assert.equal(portals.length, 12); // portal continua em "Meus portais"
  assert.ok(portals.some(p => p.id === 'p0'));

  // X em item só RECENTE (aba já fechada): só limpa da barra
  assert.ok(items.some(i => i.id === 'c1:p1' && i.kind === 'recent'));
  const cleared = Logic.removeFromRail(consoles, closed.windows, 'c1:p1', null);
  assert.equal(cleared.closed, false); // não havia aba para fechar
  assert.equal(cleared.cleared, true);
  assert.equal(portals[1].lastOpened, 0);
  items = Logic.buildRailItems(consoles, cleared.windows);
  assert.ok(!items.some(i => i.id === 'c1:p1'), 'recente some da barra após o X');
  assert.equal(portals.length, 12);

  // Reabrir o portal recoloca o ícone na barra (openPortal grava lastOpened)
  portals[0].lastOpened = 9999;
  items = Logic.buildRailItems(consoles, []);
  assert.ok(items.some(i => i.id === 'c1:p0' && i.kind === 'recent'));
});

test('backup/migração do trilho: antigo desativa, novo preserva a escolha', () => {
  // instalação nova nasce desativada, com marcador
  const fresh = loadApp(null);
  assert.equal(fresh.getState().railEnabled, false);
  assert.equal(fresh.getState().railDefaultOffMigrated, true);

  // quem já tinha (railEnabled true, sem marcador) recebe desativado
  const seed = {
    consoles: [{ id: 'c1', name: 'PS5', ip: '192.168.1.100', portals: [] }],
    active: 'c1', theme: 'night', lang: 'pt-BR', railPos: 'top',
    railEnabled: true, hiddenPresets: []
  };
  const migrated = loadApp(seed);
  assert.equal(migrated.getState().railEnabled, false);
  assert.equal(migrated.getState().railDefaultOffMigrated, true);
  assert.equal(migrated.getState().railPos, 'top'); // posição lembrada

  // reativou depois da migração: continua ativado na próxima abertura
  const reactivated = loadApp({ ...seed, railDefaultOffMigrated: true });
  assert.equal(reactivated.getState().railEnabled, true);

  // backup novo leva marcador+escolha; backup antigo não reativa
  const exported = JSON.parse(reactivated.backupData());
  assert.equal(exported.railDefaultOffMigrated, true);
  assert.equal(exported.railEnabled, true);
  const target = loadApp(seed);
  assert.equal(target.applyBackup(exported, 'replace'), true);
  assert.equal(target.getState().railEnabled, true);
  const oldBackup = { ...exported, railEnabled: true };
  delete oldBackup.railDefaultOffMigrated;
  // já reativou depois da migração: backup antigo não desliga de novo
  assert.equal(target.applyBackup(oldBackup, 'replace'), true);
  assert.equal(target.getState().railEnabled, true);
  assert.equal(target.getState().railDefaultOffMigrated, true);
  // ainda não reativou: backup antigo também não reativa a barra
  const stillOff = loadApp(seed);
  assert.equal(stillOff.applyBackup(oldBackup, 'replace'), true);
  assert.equal(stillOff.getState().railEnabled, false);
});

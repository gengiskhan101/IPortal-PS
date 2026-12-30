// IPortal PS — lógica pura compartilhada (renderer + testes Node).
// Sem DOM, sem rede: agrupamento/pontuação da busca de PS5,
// reescrita de IP nos portais, migração de ícones, padrão do trilho
// e composição/fechamento dos itens do trilho de recentes.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.IPortalLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Busca limitada a 9021 (elfldr) e 8084 (Payload Manager), nessa
  // ordem: outras portas (7070 etc.) geravam falso positivo em
  // aparelhos comuns da rede. Pré-cadastrados seguem todos no app;
  // só o teste da busca é restrito a essas duas.
  const SEARCH_PORTS = [9021, 8084];
  const SERVICE_NAMES = {
    9021: 'ELF Loader', 8084: 'Payload Manager'
  };

  function parseIPv4(ip) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || '').trim());
    if (!m) return null;
    const parts = m.slice(1).map(Number);
    if (parts.some(p => p > 255)) return null;
    return parts;
  }
  function isPrivateIPv4(ip) {
    const p = parseIPv4(ip);
    if (!p) return false;
    if (p[0] === 10) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 169 && p[1] === 254) return true; // link-local
    return false;
  }
  // Hosts da sub-rede /24 do IP dado (sem rede/broadcast, sem o próprio).
  function subnetHosts(ip) {
    const p = parseIPv4(ip);
    if (!p || !isPrivateIPv4(ip)) return [];
    const hosts = [];
    for (let i = 1; i <= 254; i++) {
      if (i === p[3]) continue;
      hosts.push(p[0] + '.' + p[1] + '.' + p[2] + '.' + i);
    }
    return hosts;
  }
  function broadcastOf(ip) {
    const p = parseIPv4(ip);
    return p ? p[0] + '.' + p[1] + '.' + p[2] + '.255' : null;
  }

  // Parse da resposta de descoberta (cabeçalhos HTTP-like do PS5).
  function parseDiscoveryResponse(text, fromIp) {
    const headers = {};
    String(text || '').split(/\r?\n/).forEach(line => {
      const i = line.indexOf(':');
      if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    });
    const first = String(text || '').split(/\r?\n/)[0] || '';
    const standby = /620|standby/i.test(first);
    const name = headers['host-name'] || '';
    const proto = headers['device-discovery-protocol-version'] || '';
    if (!name && !proto && !/200|620/.test(first)) return null;
    return {
      ip: fromIp, name, standby,
      state: standby ? 'standby' : 'ready',
      hostType: headers['host-type'] || '',
      systemVersion: headers['system-version'] || '',
      runningApp: headers['running-app-name'] || ''
    };
  }

  // Agrupa achados brutos da camada nativa por IP e pontua.
  // raw: {discovery:[{ip,name,standby,...}], openPorts:[{ip,port}],
  //       payloadManager:[ip,...]}
  // Só entra na lista o IP que responder nas DUAS portas juntas:
  // 9021 (elfldr) aberta E 8084 com assinatura do Payload Manager
  // confirmada. IP só com uma das portas não é listado. A descoberta
  // UDP só fornece o nome do console, não substitui a confirmação.
  // Com mais de um PS5 na rede, cada IP confirmado vira um resultado.
  // Nunca listar serviço como se fosse aparelho.
  function groupSearchResults(raw) {
    raw = raw || {};
    const byIp = new Map();
    const get = ip => {
      if (!byIp.has(ip)) byIp.set(ip, {
        ip, name: '', standby: false, discovery: false,
        payloadManager: false, ports: [], services: [], score: 0,
        confidence: 'probable'
      });
      return byIp.get(ip);
    };
    (raw.discovery || []).forEach(d => {
      if (!d || !parseIPv4(d.ip)) return;
      const c = get(d.ip);
      c.discovery = true;
      if (d.name) c.name = d.name;
      c.standby = !!d.standby;
      if (d.runningApp) c.runningApp = d.runningApp;
    });
    (raw.openPorts || []).forEach(o => {
      if (!o || !parseIPv4(o.ip) || !SEARCH_PORTS.includes(Number(o.port))) return;
      const c = get(o.ip);
      const port = Number(o.port);
      if (!c.ports.includes(port)) c.ports.push(port);
    });
    (raw.payloadManager || []).forEach(ip => {
      if (!parseIPv4(ip)) return;
      const c = get(ip);
      c.payloadManager = true;
      if (!c.ports.includes(8084)) c.ports.push(8084);
    });
    const out = [];
    byIp.forEach(c => {
      c.ports.sort((a, b) => SEARCH_PORTS.indexOf(a) - SEARCH_PORTS.indexOf(b));
      c.services = c.ports.map(p => ({ port: p, name: SERVICE_NAMES[p] || String(p) }));
      let score = 0;
      if (c.discovery) score += 60;
      if (c.payloadManager) score += 50;
      if (c.ports.includes(9021)) score += 25;
      if (c.ports.includes(8084) && !c.payloadManager) score += 15;
      c.score = score;
      c.confidence = 'confirmed';
      if (c.payloadManager && c.ports.includes(9021)) out.push(c);
    });
    out.sort((a, b) => b.score - a.score || a.ip.localeCompare(b.ip, undefined, { numeric: true }));
    return out;
  }

  // Reescreve o IP antigo pelo novo num endereço de portal,
  // preservando porta/caminho. Só mexe se o host for exatamente o
  // IP antigo; endereço "só porta" e hosts diferentes ficam intactos.
  function rewritePortalAddress(address, oldIp, newIp) {
    const addr = String(address || '').trim();
    if (!addr || !oldIp || !newIp || oldIp === newIp) return address;
    if (/^\d{1,5}$/.test(addr)) return address; // só porta: segue o IP da aba
    const m = /^([a-z][a-z0-9+.-]*:\/\/)?([^\/:?#]+)(.*)$/i.exec(addr);
    if (!m) return address;
    if (m[2] !== oldIp) return address;
    return (m[1] || '') + newIp + (m[3] || '');
  }
  function rewriteConsolePortals(portals, oldIp, newIp) {
    let changed = 0;
    (portals || []).forEach(p => {
      const next = rewritePortalAddress(p.address, oldIp, newIp);
      if (next !== p.address) { p.address = next; changed++; }
    });
    return changed;
  }

  // Porta de um endereço de portal (para casar com o pré-cadastrado).
  function addressPort(address) {
    const addr = String(address || '').trim();
    if (/^\d{1,5}$/.test(addr)) return Number(addr);
    const m = /:(\d{1,5})(?:[\/?#]|$)/.exec(addr.replace(/^[a-z][a-z0-9+.-]*:\/\//i, ''));
    return m ? Number(m[1]) : null;
  }

  // Migração de ícone: só migra portal que casa nome+porta com o
  // pré-cadastrado E ainda está com ícone+cor padrão antigos.
  // capturedIcon antigo é ignorado (campo preservado nos dados).
  function migratedPresetIcon(portal, presets, oldDefaults) {
    if (!portal) return null;
    const port = addressPort(portal.address);
    const preset = (presets || []).find(pr => pr.name === portal.name && pr.port === port);
    if (!preset) return null;
    const old = (oldDefaults || {})[preset.name];
    if (!old) return null;
    if (portal.icon === old.icon && portal.color === old.color && preset.icon !== old.icon)
      return preset.icon;
    return null;
  }

  // Migração de cor dos pré-cadastrados: só migra quem ainda está
  // exatamente no padrão antigo (ícone+cor antigos). Cor escolhida
  // manualmente (qualquer outra) é preservada.
  function migratedPresetColor(portal, presets, oldDefaults) {
    if (!portal) return null;
    const port = addressPort(portal.address);
    const preset = (presets || []).find(pr => pr.name === portal.name && pr.port === port);
    if (!preset || portal.color === preset.color) return null;
    const old = (oldDefaults || {})[preset.name];
    if (old && portal.icon === old.icon && portal.color === old.color)
      return preset.color;
    return null;
  }

  // Trilho de recentes desativado por padrão. Quem já tinha o app
  // recebe desativado uma única vez nesta atualização; o marcador
  // impede desligar de novo depois que a pessoa reativar.
  function migrateRailDefaultOff(state) {
    if (!state || typeof state !== 'object') return false;
    if (state.railDefaultOffMigrated === true) {
      if (typeof state.railEnabled !== 'boolean') state.railEnabled = false;
      return false;
    }
    state.railEnabled = false;
    state.railDefaultOffMigrated = true;
    return true;
  }

  // Itens do trilho: janelas abertas primeiro, depois TODOS os
  // recentes (sem corte nos 10 mais novos), mesmo os abertos há
  // muito tempo — até o X limpar o item da barra.
  function buildRailItems(consoles, openWindows) {
    const items = [];
    const seen = new Set();
    (openWindows || []).forEach(w => {
      if (!w || seen.has(w.id)) return;
      seen.add(w.id);
      items.push({
        kind: 'open', id: w.id, pid: w.pid, cid: w.cid,
        name: w.name, icon: w.icon, color: w.color
      });
    });
    const recents = [];
    (consoles || []).forEach(c => (c.portals || []).forEach(p => {
      if (p.lastOpened) recents.push({ p, c });
    }));
    recents.sort((a, b) => b.p.lastOpened - a.p.lastOpened ||
      String(a.p.name).localeCompare(String(b.p.name)));
    recents.forEach(r => {
      const id = r.c.id + ':' + r.p.id;
      if (seen.has(id)) return;
      seen.add(id);
      items.push({
        kind: 'recent', id, pid: r.p.id, cid: r.c.id,
        name: r.p.name, icon: r.p.icon, color: r.p.color
      });
    });
    return items;
  }

  // Fechar pela ABA: fecha a janela aberta (se houver) e só isso.
  // Não toca nos portais nem no lastOpened — o ícone continua na
  // barra como recente (kind 'recent', sem a luz verde de aberto).
  function closeOpenWindow(openWindows, id, activeWindowId) {
    const before = openWindows || [];
    const windows = before.filter(w => w.id !== id);
    return {
      windows,
      closed: windows.length !== before.length,
      activeWindowId: activeWindowId === id
        ? (windows.length ? windows[windows.length - 1].id : null)
        : activeWindowId
    };
  }

  // Fechar pelo X da BARRA: fecha a janela/aba se estiver aberta E limpa o ícone
  // dos recentes (lastOpened = 0), esteja a aba aberta ou já fechada.
  // O portal continua cadastrado em "Meus portais"; abrir de novo
  // volta a colocá-lo na barra (openPortal grava lastOpened).
  function removeFromRail(consoles, openWindows, id, activeWindowId) {
    const closed = closeOpenWindow(openWindows, id, activeWindowId);
    let cleared = false;
    (consoles || []).forEach(c => (c.portals || []).forEach(p => {
      if (c.id + ':' + p.id === id && p.lastOpened) {
        p.lastOpened = 0;
        cleared = true;
      }
    }));
    return {
      windows: closed.windows,
      closed: closed.closed,
      cleared,
      activeWindowId: closed.activeWindowId
    };
  }

  return {
    SEARCH_PORTS, SERVICE_NAMES, parseIPv4, isPrivateIPv4, subnetHosts,
    broadcastOf, parseDiscoveryResponse, groupSearchResults,
    rewritePortalAddress, rewriteConsolePortals, addressPort,
    migratedPresetIcon, migratedPresetColor, migrateRailDefaultOff, buildRailItems,
    closeOpenWindow, removeFromRail
  };
});

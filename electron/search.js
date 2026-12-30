// IPortal PS — busca nativa de PS5 na rede local (Electron/Node).
// Camadas: descoberta UDP 9302 (SRCH) + teste TCP só das portas
// 9021 (elfldr) e 8084 (Payload Manager), nessa ordem (Logic.SEARCH_PORTS),
// + confirmação HTTP da assinatura do Payload Manager.
// Na 9021 só conecta e fecha — nunca envia dados (é o ELF Loader).
// Só varre sub-redes privadas /24 das interfaces locais.
'use strict';
const dgram = require('dgram');
const net = require('net');
const http = require('http');
const os = require('os');
const Logic = require('./www/logic.js');

const DISCOVERY_PORT = 9302;
const SRCH_PACKET = Buffer.from(
  'SRCH * HTTP/1.1\ndevice-discovery-protocol-version:00030010\n', 'utf8');

function localInterfaces() {
  const out = [];
  const ifs = os.networkInterfaces();
  Object.keys(ifs).forEach(name => {
    (ifs[name] || []).forEach(a => {
      if (a.family !== 'IPv4' || a.internal) return;
      if (!Logic.isPrivateIPv4(a.address)) return;
      out.push({ name, address: a.address, netmask: a.netmask });
    });
  });
  // uma entrada por sub-rede /24
  const seen = new Set();
  return out.filter(i => {
    const key = i.address.split('.').slice(0, 3).join('.');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function discover(interfaces, opts, token, found) {
  return new Promise(resolve => {
    if (!interfaces.length) return resolve();
    let done = false;
    const sockets = [];
    const finish = () => {
      if (done) return;
      done = true;
      sockets.forEach(s => { try { s.close(); } catch (e) {} });
      resolve();
    };
    token._closeUdp = finish;
    let pending = interfaces.length;
    const dgramImpl = opts._dgram || dgram; // injetável só para testes
    interfaces.forEach(iface => {
      const sock = dgramImpl.createSocket({ type: 'udp4', reuseAddr: true });
      sockets.push(sock);
      sock.on('error', () => { if (--pending <= 0) finish(); });
      sock.on('message', (msg, rinfo) => {
        const parsed = Logic.parseDiscoveryResponse(msg.toString('utf8'), rinfo.address);
        if (parsed && !found.some(d => d.ip === parsed.ip)) found.push(parsed);
      });
      sock.bind(0, iface.address, () => {
        try { sock.setBroadcast(true); } catch (e) {}
        const targets = opts.discoveryTargets ||
          [Logic.broadcastOf(iface.address), '255.255.255.255'];
        let rounds = 0;
        const send = () => {
          if (done || token.cancelled) return;
          targets.forEach(t => {
            try { sock.send(SRCH_PACKET, opts.discoveryPort || DISCOVERY_PORT, t); }
            catch (e) {}
          });
          if (++rounds < 3) setTimeout(send, 350);
        };
        send();
        if (--pending <= 0) setTimeout(finish, opts.discoveryMs || 1400);
      });
    });
    setTimeout(finish, (opts.discoveryMs || 1400) + 600);
  });
}

function tcpProbe(ip, port, timeoutMs, token) {
  return new Promise(resolve => {
    if (token.cancelled) return resolve(false);
    const sock = new net.Socket();
    token._sockets.add(sock);
    let settled = false;
    const done = ok => {
      if (settled) return;
      settled = true;
      token._sockets.delete(sock);
      try { sock.destroy(); } catch (e) {}
      resolve(ok);
    };
    sock.setTimeout(timeoutMs);
    sock.once('connect', () => done(true)); // conecta e fecha, sem enviar nada
    sock.once('timeout', () => done(false));
    sock.once('error', () => done(false));
    try { sock.connect(port, ip); } catch (e) { done(false); }
  });
}

function payloadManagerSignature(ip, port, timeoutMs) {
  return new Promise(resolve => {
    const req = http.get({
      host: ip, port, path: '/', timeout: timeoutMs,
      headers: { 'User-Agent': 'IPortalPS' }
    }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', c => { if (body.length < 65536) body += c; });
      res.on('end', () => resolve(/payload[\s_-]*manager/i.test(body)));
    });
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });
}

// opts (testes): interfaces, hosts, ports, discoveryPort,
// discoveryTargets, discoveryMs, tcpTimeoutMs, concurrency.
// token: {cancelled:boolean} — cancel() fecha sockets em andamento.
async function searchPs5(opts, token, onProgress) {
  opts = opts || {};
  token = token || {};
  token._sockets = new Set();
  const progress = (phase, pct) => { if (onProgress) onProgress({ phase, pct }); };
  const interfaces = opts.interfaces || localInterfaces();
  const ports = opts.ports || Logic.SEARCH_PORTS;
  const discovery = [];
  progress('discovery', 2);
  await discover(interfaces, opts, token, discovery);
  if (token.cancelled) return { cancelled: true, discovery, openPorts: [], payloadManager: [] };

  let hosts = opts.hosts;
  if (!hosts) {
    const set = new Set();
    interfaces.forEach(i => Logic.subnetHosts(i.address).forEach(h => set.add(h)));
    discovery.forEach(d => set.add(d.ip));
    hosts = Array.from(set);
  }
  const jobs = [];
  hosts.forEach(ip => ports.forEach(port => jobs.push({ ip, port })));
  const openPorts = [];
  const concurrency = opts.concurrency || 96;
  const timeoutMs = opts.tcpTimeoutMs || 320;
  let idx = 0, finished = 0;
  progress('ports', 8);
  async function worker() {
    while (idx < jobs.length && !token.cancelled) {
      const job = jobs[idx++];
      const open = await tcpProbe(job.ip, job.port, timeoutMs, token);
      if (open) openPorts.push(job);
      finished++;
      if (finished % 40 === 0 || finished === jobs.length)
        progress('ports', 8 + Math.round(82 * finished / Math.max(1, jobs.length)));
    }
  }
  await Promise.all(Array.from(
    { length: Math.min(concurrency, Math.max(1, jobs.length)) }, worker));
  if (token.cancelled) return { cancelled: true, discovery, openPorts, payloadManager: [] };

  progress('confirm', 93);
  const pmPort = opts.pmPort || (ports.includes(8084) ? 8084 : null);
  const pmIps = pmPort
    ? Array.from(new Set(openPorts.filter(o => o.port === pmPort).map(o => o.ip)))
    : [];
  const payloadManager = [];
  await Promise.all(pmIps.map(async ip => {
    if (await payloadManagerSignature(ip, pmPort, opts.httpTimeoutMs || 1600))
      payloadManager.push(ip);
  }));
  progress('done', 100);
  return {
    cancelled: false, discovery, openPorts, payloadManager,
    interfaces: interfaces.map(i => i.address), scannedHosts: hosts.length
  };
}

function cancelSearch(token) {
  if (!token) return;
  token.cancelled = true;
  if (token._closeUdp) token._closeUdp();
  if (token._sockets) token._sockets.forEach(s => { try { s.destroy(); } catch (e) {} });
}

module.exports = { searchPs5, cancelSearch, localInterfaces, SRCH_PACKET };

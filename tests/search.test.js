// Busca nativa do Electron: TCP/HTTP contra servidores locais reais;
// UDP de descoberta com socket falso injetado (o sandbox bloqueia
// envio UDP com EPERM — o pacote/alvos/parse são exercitados mesmo assim).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('events');
const net = require('net');
const http = require('http');
const { searchPs5, cancelSearch } = require('../electron/search.js');
const Logic = require('../www/logic.js');

function listen(server) {
  return new Promise(res => server.listen(0, '127.0.0.1', () => res(server.address().port)));
}
// Socket UDP falso: captura o SRCH e responde como um PS5.
function fakeDgram(respond) {
  const sent = [];
  return {
    sent,
    createSocket() {
      const sock = new EventEmitter();
      sock.bind = (port, addr, cb) => setImmediate(cb);
      sock.setBroadcast = () => {};
      sock.close = () => {};
      sock.send = (buf, port, addr) => {
        sent.push({ text: buf.toString(), port, addr });
        if (respond) setImmediate(() => sock.emit('message',
          Buffer.from('HTTP/1.1 200 Ok\nhost-name:PS5 de Teste\nhost-type:PS5\n' +
            'device-discovery-protocol-version:00030010\nsystem-version:13600001\n'),
          { address: '192.168.1.100', port: 9302 }));
      };
      return sock;
    }
  };
}

test('busca nativa: descoberta + portas + assinatura, agrupado', async () => {
  const pm = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><title>PS5 Payload Manager</title><body>payloads</body></html>');
  });
  const pmPort = await listen(pm);
  let received9021 = 0;
  const elf = net.createServer(sock => {
    sock.on('data', d => { received9021 += d.length; });
  });
  const elfPort = await listen(elf);
  const closed = net.createServer();
  const closedPort = await listen(closed);
  await new Promise(res => closed.close(res));

  const fake = fakeDgram(true);
  const phases = [];
  try {
    const raw = await searchPs5({
      interfaces: [{ name: 'fake', address: '192.168.1.50' }],
      hosts: ['127.0.0.1'],
      ports: [pmPort, elfPort, closedPort],
      pmPort,
      discoveryMs: 500,
      tcpTimeoutMs: 400,
      _dgram: fake
    }, { cancelled: false }, p => phases.push(p.phase));

    assert.equal(raw.cancelled, false);
    assert.ok(fake.sent.length >= 2, 'SRCH enviado mais de uma vez');
    assert.match(fake.sent[0].text,
      /^SRCH \* HTTP\/1\.1\ndevice-discovery-protocol-version:00030010/);
    assert.equal(fake.sent[0].port, 9302);
    assert.ok(fake.sent.some(s => s.addr === '192.168.1.255'));
    assert.equal(raw.discovery.length, 1);
    assert.equal(raw.discovery[0].name, 'PS5 de Teste');
    assert.deepEqual(raw.openPorts.map(o => o.port).sort(), [elfPort, pmPort].sort());
    assert.deepEqual(raw.payloadManager, ['127.0.0.1']);
    assert.equal(received9021, 0, 'nada pode ser enviado para a 9021');
    assert.ok(phases.includes('discovery') && phases.includes('ports') && phases.includes('confirm'));

    const grouped = Logic.groupSearchResults({
      discovery: raw.discovery,
      openPorts: raw.openPorts.map(o => ({ ip: o.ip, port: o.port === pmPort ? 8084 : 9021 })),
      payloadManager: raw.payloadManager
    });
    assert.equal(grouped.length, 1); // só 127.0.0.1 tem 9021+8084 juntas; descoberta sozinha não lista
    assert.equal(grouped[0].confidence, 'confirmed');
  } finally {
    pm.close(); elf.close();
  }
});

test('busca nativa: cancelar durante a descoberta interrompe', async () => {
  const token = { cancelled: false };
  const promise = searchPs5({
    interfaces: [{ name: 'fake', address: '192.168.1.50' }],
    hosts: Logic.subnetHosts('192.168.1.50'),
    ports: Logic.SEARCH_PORTS,
    discoveryMs: 8000,
    tcpTimeoutMs: 300,
    _dgram: fakeDgram(false)
  }, token, () => {});
  setTimeout(() => cancelSearch(token), 150);
  const raw = await promise;
  assert.equal(raw.cancelled, true);
});

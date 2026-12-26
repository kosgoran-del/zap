// Messaging between the TV and the phones over a public MQTT broker (WebSocket).
var BROKERI = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
var QS = {};
location.search.slice(1).split('&').forEach(function (p) {
  var a = p.split('='); if (a[0]) QS[a[0]] = decodeURIComponent(a[1] || '');
});
if (QS.broker) BROKERI = [QS.broker];
function spoji(prvi, sub, naPoruku, naStanje) {
  var i = prvi % BROKERI.length, c, gotovo = false, probe = 0;
  function probaj() {
    var spojen = false;
    c = mqtt.connect(BROKERI[i], { reconnectPeriod: 2000, connectTimeout: 6000, clientId: 'zap' + Math.random().toString(16).slice(2, 10) });
    var t = setTimeout(function () {
      if (spojen || prvi >= 0 && naStanje.fiksni) return;
      c.end(true); probe++; i = (i + 1) % BROKERI.length; probaj();
    }, 7000);
    c.on('connect', function () { spojen = true; gotovo = true; clearTimeout(t); c.subscribe(sub, function () { naStanje(true, i); }); });
    c.on('close', function () { if (gotovo) naStanje(false, i); });
    c.on('error', function () {});
    c.on('message', function (topic, m) { var o; try { o = JSON.parse(m.toString()); } catch (e) { return; } naPoruku(o); });
  }
  probaj();
  return { salji: function (topic, o) { if (c && c.connected) c.publish(topic, JSON.stringify(o)); } };
}

// Direct phone-to-TV link (PeerJS). MQTT above stays as the fallback.
function peerOpcije() {
  if (!QS.peer) return undefined;
  var a = QS.peer.split(':');
  return { host: a[0], port: +a[1], path: '/', secure: false };
}
function izravnoTV(kod, naPoruku) {
  var veze = [];
  if (window.Peer) {
    try {
      var p = new Peer('zapkviz-' + kod, peerOpcije());
      p.on('connection', function (c) {
        veze.push(c);
        c.on('data', naPoruku);
        c.on('close', function () { var i = veze.indexOf(c); if (i >= 0) veze.splice(i, 1); });
      });
      p.on('disconnected', function () { setTimeout(function () { if (!p.destroyed) p.reconnect(); }, 3000); });
      p.on('error', function () {});
    } catch (e) {}
  }
  return { veze: veze, salji: function (o) { veze.forEach(function (c) { if (c.open) c.send(o); }); } };
}
function izravnoMob(kod, naPoruku) {
  var p = null, c = null;
  function spojiSe() {
    if (!window.Peer || (c && c.open)) return;
    try {
      if (p) p.destroy();
      p = new Peer(peerOpcije());
      p.on('open', function () {
        c = p.connect('zapkviz-' + kod, { serialization: 'json', reliable: true });
        c.on('data', naPoruku);
      });
      p.on('error', function () {});
    } catch (e) {}
  }
  spojiSe();
  setInterval(function () { if (!document.hidden) spojiSe(); }, 8000);
  return { otvorena: function () { return !!(c && c.open); }, salji: function (o) { if (c && c.open) c.send(o); } };
}

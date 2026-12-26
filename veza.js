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

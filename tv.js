var BOJE = ['crvena', 'plava', 'zelena', 'ljubicasta'];
var HEX = ['#e8253c', '#2b78ee', '#1fc24a', '#9a35e0'];
var TEME = ['Hrvatska', 'Sport', 'Glazba', 'Trivia', 'Film', 'Megakviz'];
var RUNDE = [
  { ime: 'Skupljanje bodova', opis: 'Svi odgovaraju. Svaki točan odgovor nosi 250 bodova.', n: 6 },
  { ime: 'Najbrži prst', opis: 'Brži točan odgovor nosi više: 400, 300, 200, 100.', n: 4 }
];
var T_PITANJE = +QS.t || 15000;
var S = document.getElementById('S'), ui = document.getElementById('ui'), lik = document.getElementById('likovi');
var kod = '', n = 0, igraci = [], faza = 'naslov', sel = 0, runda = 0, br = 0, pitanja = [], P = null;
var veza = null, broker = 0, spojen = false, pauza = false, ceka = [];
var abc = 'ABCDEFGHJKLMNPRSTUVZ';
for (var k = 0; k < 5; k++) kod += abc[Math.random() * abc.length | 0];

function fit() { var s = Math.min(innerWidth / 1280, innerHeight / 720); S.style.transform = 'scale(' + s + ')'; }
addEventListener('resize', fit); fit();

/* ---------- sound ---------- */
var AC = null;
function zvuk(f, d, type, kasni, v) {
  if (!AC) return;
  var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (kasni || 0);
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(v || .08, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
}
var fanfara = function () { [523, 659, 784, 1046].forEach(function (f, i) { zvuk(f, .3, 'square', i * .11); }); };

/* ---------- timers that respect pause ---------- */
function za(ms, fn) { ceka.push({ ms: ms, fn: fn }); }
var prije = Date.now();
setInterval(function () {
  var sad = Date.now(), dt = sad - prije; prije = sad;
  if (pauza) return;
  ceka.slice().forEach(function (c) {
    c.ms -= dt;
    if (c.ms <= 0) { var i = ceka.indexOf(c); if (i >= 0) { ceka.splice(i, 1); c.fn(); } }
  });
  if (faza === 'pitanje' && P.otvoreno) {
    P.ostalo -= dt;
    var b = document.querySelector('.bar b'); if (b) b.style.width = Math.max(0, P.ostalo / T_PITANJE * 100) + '%';
    if (P.ostalo <= 0 || svi()) otkrij();
  }
}, 50);

/* ---------- characters ---------- */
var ANIM = { ceka: [0, 23, true], stisce: [24, 40], slavi: [41, 64], tuga: [65, 89] };
function crtajLikove() {
  lik.innerHTML = '';
  lik.className = faza === 'prijava' || faza === 'najava' || (faza === 'kraj' && igraci.length < 3) ? 'lik-veliki' : '';
  var vidljivi = faza !== 'naslov' && faza !== 'tema';
  if (!vidljivi) return;
  var w = 1280 / Math.max(1, igraci.length);
  igraci.forEach(function (p, i) {
    var e = document.createElement('div'); e.className = 'p';
    e.style.left = (w * i + w / 2 - 140) + 'px';
    e.innerHTML = '<div class="s" style="background-image:url(a/' + BOJE[p.boja] + '.webp)"></div><div class="d"></div><div class="n" style="border-color:' + HEX[p.boja] + '"></div>';
    lik.appendChild(e); p.el = e; bodovi(p); oznaka(p, p.tekst, p.klasa);
  });
}
function bodovi(p) { if (p.el) { var e = p.el.querySelector('.n'); e.textContent = p.ime; var b = document.createElement('em'); b.textContent = p.bod; e.appendChild(b); } }
function oznaka(p, t, c) { p.tekst = t || ''; p.klasa = c || ''; if (p.el) p.el.querySelector('.d').innerHTML = t ? '<span class="' + p.klasa + '">' + t + '</span>' : ''; }
function anim(p, a) { p.anim = a; p.f = 0; }
setInterval(function () {
  if (pauza) return;
  igraci.forEach(function (p) {
    if (!p.el) return;
    var a = ANIM[p.anim], len = a[1] - a[0] + 1, k = p.f++;
    if (p.anim === 'ceka') k = (k + p.boja * 7) % len;
    else if (k >= len) {
      if (p.anim === 'stisce') { anim(p, 'ceka'); k = 0; a = ANIM.ceka; } else k = len - 1;
    }
    var fr = a[0] + k;
    p.el.firstChild.style.backgroundPosition = (-(fr % 10) * 280) + 'px ' + (-(fr / 10 | 0) * 315) + 'px';
  });
}, 1000 / 12);

/* ---------- screens ---------- */
function ekran(f, html, dim) {
  faza = f; S.className = dim ? 'dim' : ''; ui.innerHTML = html; crtajLikove(); objavi();
}
function naslov() {
  ekran('naslov', '<div class="c logo" style="top:170px;font-size:230px">ZAP!</div><div class="c" style="top:430px;font-size:40px">obiteljski kviz</div><div class="c" style="top:540px"><span class="pill sel">Pritisni OK</span></div>');
}
function tema() {
  var h = '<div class="c" style="top:90px;font-size:56px">Koji kviz igramo?</div>';
  TEME.forEach(function (t, i) {
    h += '<div class="tile' + (i === sel ? ' sel' : '') + '" data-i="' + i + '" style="left:' + (90 + (i % 3) * 380) + 'px;top:' + (240 + (i / 3 | 0) * 170) + 'px">' + t + '</div>';
  });
  ekran('tema', h, true);
}
function adresa() {
  var baza = QS.baza || location.href.split('?')[0].replace(/index\.html$/, '');
  return baza + 'm.html?s=' + kod + '&b=' + broker + (QS.broker ? '&broker=' + encodeURIComponent(QS.broker) : '');
}
function prijava() {
  var h = '<div class="c" style="top:34px;font-size:48px">' + TEME[n] + ': skeniraj i uđi u igru</div>';
  h += '<div id="qr"></div><div style="position:absolute;left:430px;top:130px;width:740px;font-size:30px;line-height:42px">1. Otvori kameru na mobitelu i skeniraj kôd<br>2. Upiši nadimak i odaberi boju<br>3. Kad su svi unutra, na daljinskom pritisni <span style="color:#ffe628">OK</span><div style="margin-top:22px"><span class="pill" id="stanje"></span></div></div>';
  ekran('prijava', h, true);
  var q = qrcode(0, 'M'); q.addData(adresa()); q.make();
  document.getElementById('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  stanjePrijave();
}
function stanjePrijave() {
  var e = document.getElementById('stanje'); if (!e) return;
  e.textContent = !spojen ? 'Spajam se na internet…' : igraci.length ? 'Igrača: ' + igraci.length + ' od 4 · OK za početak' : 'Čekam prvog igrača · šifra ' + kod;
}
function pocni() {
  var baza = [];
  TEME.slice(0, 5).forEach(function (t, i) { if (n === 5 || n === i) PITANJA[t].forEach(function (q) { baza.push(q); }); });
  var videno = [];
  try { videno = JSON.parse(localStorage.getItem('zapVideno') || '[]'); } catch (e) {}
  function mijesaj(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var novo = mijesaj(baza.filter(function (q) { return videno.indexOf(q[0]) < 0; }));
  if (novo.length < 10) {
    videno = videno.filter(function (v) { return !baza.some(function (q) { return q[0] === v; }); });
    novo = novo.concat(mijesaj(baza.filter(function (q) { return novo.indexOf(q) < 0; })));
  }
  pitanja = novo.slice(0, 10).map(function (q) {
    var o = mijesaj(q.slice(1)); videno.push(q[0]);
    return { q: q[0], o: o, t: o.indexOf(q[1]) };
  });
  try { localStorage.setItem('zapVideno', JSON.stringify(videno)); } catch (e) {}
  igraci.forEach(function (p) { p.bod = 0; });
  runda = 0; br = 0; P = null; najava();
}
function najava() {
  var r = RUNDE[runda];
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  ekran('najava', '<div class="c" style="top:100px;font-size:34px;color:#35e0ff">' + (runda + 1) + '. runda</div><div class="c logo" style="top:160px;font-size:86px">' + r.ime + '</div><div class="c" style="top:290px;font-size:34px">' + r.opis + '</div>', true);
  fanfara(); br = 0; za(4500, pitanje);
}
function pitanje() {
  var prvo = 0; for (var i = 0; i < runda; i++) prvo += RUNDE[i].n;
  var x = pitanja[prvo + br];
  P = { broj: prvo + br + 1, x: x, otvoreno: false, ostalo: T_PITANJE, odg: {}, red: [] };
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  var h = '<div style="position:absolute;top:10px;left:110px;font-size:24px;color:#35e0ff">' + RUNDE[runda].ime + ' · ' + (br + 1) + '/' + RUNDE[runda].n + '</div><div style="position:absolute;top:10px;right:110px;font-size:24px;color:#35e0ff">' + TEME[n] + '</div><div class="q" id="pq"></div>';
  x.o.forEach(function (o, i) {
    h += '<div class="o a' + i + ' off" id="o' + i + '" style="left:' + (105 + (i % 2) * 545) + 'px;top:' + (204 + (i / 2 | 0) * 94) + 'px"><i>' + 'ABCD'[i] + '</i><span></span></div>';
  });
  h += '<div class="bar"><b></b></div>';
  ekran('pitanje', h);
  document.getElementById('pq').textContent = x.q;
  x.o.forEach(function (o, i) { document.querySelector('#o' + i + ' span').textContent = o; });
  za(2200, function () {
    P.otvoreno = true;
    x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.remove('off'); });
    zvuk(880, .15, 'triangle'); objavi();
  });
}
function svi() {
  var a = igraci.filter(function (p) { return p.ziv > Date.now() - 12000; });
  return a.length > 0 && a.every(function (p) { return P.odg[p.id]; });
}
function otkrij() {
  if (!P.otvoreno) return;
  P.otvoreno = false; faza = 'tocno';
  var x = P.x, tocni = igraci.filter(function (p) { return P.odg[p.id] && P.odg[p.id].c === x.t; });
  tocni.sort(function (a, b) { return P.odg[a.id].ms - P.odg[b.id].ms; });
  igraci.forEach(function (p) {
    var o = P.odg[p.id], i = tocni.indexOf(p), d = i < 0 ? 0 : runda === 0 ? 250 : [400, 300, 200, 100][i] || 100;
    p.bod += d; bodovi(p);
    if (i >= 0) { oznaka(p, '+' + d); anim(p, 'slavi'); }
    else { oznaka(p, o ? 'ABCD'[o.c] + ' ✗' : 'bez odgovora', 'x'); anim(p, 'tuga'); }
  });
  x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.add(i === x.t ? 'ok' : 'off'); });
  if (tocni.length) fanfara(); else { zvuk(180, .5, 'sawtooth'); zvuk(130, .6, 'sawtooth', .18); }
  objavi();
  za(5000, dalje);
}
function dalje() {
  br++;
  if (br < RUNDE[runda].n) return pitanje();
  if (runda < RUNDE.length - 1) return poredak();
  kraj();
}
function ljestvica() { return igraci.slice().sort(function (a, b) { return b.bod - a.bod; }); }
function redovi(top) {
  var h = '';
  ljestvica().forEach(function (p, i) {
    h += '<div class="red" style="top:' + (top + i * 72) + 'px;border-color:' + HEX[p.boja] + '">' + (i + 1) + '. <span data-ime="' + i + '"></span><b>' + p.bod + '</b></div>';
  });
  return h;
}
function imena() { ljestvica().forEach(function (p, i) { var e = ui.querySelector('[data-ime="' + i + '"]'); if (e) e.textContent = p.ime; }); }
function poredak() {
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  ekran('poredak', '<div class="c" style="top:40px;font-size:56px">Poredak</div>' + redovi(130), true); imena();
  za(6000, function () { runda++; najava(); });
}
function kraj() {
  var l = ljestvica(), prvi = l.filter(function (p) { return p.bod === l[0].bod; });
  igraci.forEach(function (p) { var w = prvi.indexOf(p) >= 0; oznaka(p, w ? 'POBJEDA!' : '', 'g'); anim(p, w ? 'slavi' : 'tuga'); });
  ekran('kraj', '<div class="c logo" style="top:36px;font-size:74px" id="pob"></div>' + redovi(132) + '', true); imena();
  document.getElementById('pob').textContent = prvi.map(function (p) { return p.ime; }).join(' i ');
  ui.insertAdjacentHTML('beforeend', '<div style="position:absolute;right:24px;top:20px;font-size:22px;text-align:right">OK: igraj ponovno<br>Natrag: drugi kviz</div>');
  fanfara(); za(600, fanfara);
}

/* ---------- messages ---------- */
function objavi() {
  if (!veza) return;
  veza.salji('zapkviz/' + kod + '/tv', {
    f: faza, q: P ? P.broj : 0, open: !!(P && P.otvoreno), pauza: pauza, t: P && faza === 'tocno' ? P.x.t : -1,
    igraci: igraci.map(function (p) { return { id: p.id, ime: p.ime, boja: p.boja, bod: p.bod, odg: P && P.odg[p.id] ? P.odg[p.id].c : -1 }; })
  });
}
function poruka(m) {
  if (!m || typeof m.id !== 'string') return;
  var p = igraci.filter(function (x) { return x.id === m.id; })[0];
  if (m.vrsta === 'ulaz') {
    if (!p) {
      if (igraci.length >= 4) return;
      var boja = m.boja % 4 || 0;
      while (igraci.some(function (x) { return x.boja === boja; })) boja = (boja + 1) % 4;
      p = { id: m.id, ime: String(m.ime || 'Igrač').slice(0, 10), boja: boja, bod: 0, anim: 'ceka', f: 0 };
      igraci.push(p); zvuk(660, .12); zvuk(990, .18, 'square', .1);
      crtajLikove(); stanjePrijave();
    }
    p.ziv = Date.now(); objavi(); return;
  }
  if (!p) return;
  p.ziv = Date.now();
  if (m.vrsta === 'tipkalo' && (faza === 'prijava' || faza === 'kraj')) { anim(p, 'stisce'); zvuk(300 + p.boja * 110, .25); }
  if (m.vrsta === 'odg' && faza === 'pitanje' && P.otvoreno && !pauza && m.q === P.broj && !P.odg[p.id] && m.c >= 0 && m.c < 4) {
    P.odg[p.id] = { c: m.c | 0, ms: +m.ms || 1e9 };
    anim(p, 'stisce'); oznaka(p, 'odgovorio', 'g'); zvuk(300 + p.boja * 110, .2); objavi();
  }
}
var stanje = function (ok, i) { spojen = ok; broker = i; if (faza === 'prijava') prijava(); };
veza = spoji(0, 'zapkviz/' + kod + '/p', poruka, stanje);
setInterval(objavi, 1500);

/* ---------- remote control ---------- */
function ok() {
  // some TV browsers turn Back into page navigation instead of a key press
  if (!history.state) history.pushState(1, '');
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.resume) AC.resume();
  if (faza === 'naslov') {
    var el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fs) { try { var r = fs.call(el); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
    fanfara(); tema();
  } else if (faza === 'tema') { n = sel; prijava(); }
  else if (faza === 'prijava') { if (igraci.length) pocni(); }
  else if (faza === 'kraj') pocni();
}
function natrag() {
  if (faza === 'tema') naslov();
  else if (faza === 'prijava' || faza === 'kraj') { igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); }); tema(); }
  else if (faza !== 'naslov') {
    pauza = !pauza;
    var e = document.getElementById('pauza');
    if (pauza) S.insertAdjacentHTML('beforeend', '<div id="pauza" style="left:0;top:0;width:1280px;height:720px;z-index:5;background:rgba(10,4,40,.92);text-align:center;padding-top:230px"><div style="font-size:80px">Pauza</div><div style="font-size:32px;line-height:54px">Natrag: nastavi igru<br>OK: izađi na odabir kviza</div></div>');
    else if (e) S.removeChild(e);
    objavi();
  }
}
addEventListener('keydown', function (e) {
  var k = e.keyCode;
  if (k === 8 || k === 27 || k === 461 || k === 10009) { e.preventDefault(); natrag(); return; }
  if (k === 13 || k === 32) {
    e.preventDefault(); if (e.repeat) return;
    if (pauza) { pauza = false; S.removeChild(document.getElementById('pauza')); ceka = []; P = null; tema(); return; }
    ok(); return;
  }
  if (faza === 'tema' && k >= 37 && k <= 40) {
    e.preventDefault();
    sel = (sel + (k === 37 ? 5 : k === 39 ? 1 : 3)) % 6; zvuk(520, .06); tema();
  }
});
addEventListener('click', function (e) {
  var t = e.target.getAttribute && e.target.getAttribute('data-i');
  if (faza === 'tema') { if (t === null) return; sel = +t; }
  ok();
});
addEventListener('popstate', function () { if (faza !== 'naslov') { history.pushState(1, ''); natrag(); } });
naslov();

var BOJE = ['crvena', 'plava', 'zelena', 'ljubicasta'];
var HEX = ['#e8253c', '#2b78ee', '#1fc24a', '#9a35e0'];
var TEME = ['Hrvatska', 'Sport', 'Glazba', 'Trivia', 'Film', 'Megakviz'];
var RUNDE = [
  { ime: 'Skupljanje bodova', opis: 'Svi odgovaraju. Svaki točan odgovor nosi 250 bodova.', n: 6 },
  { ime: 'Najbrži prst', opis: 'Brži točan odgovor nosi više: 400, 300, 200, 100.', n: 6 }
];
var DULJINE = [{ ime: 'Puna emisija', n: 6 }, { ime: 'Brza partija', n: 4 }], duljina = 0;
var post = { vrijeme: 15, zvuk: true, auto: true, glazba: true };
try { var sp = JSON.parse(localStorage.getItem('zapPost') || '{}'); for (var kp in sp) post[kp] = sp[kp]; } catch (e) {}
function spremi() { try { localStorage.setItem('zapPost', JSON.stringify(post)); } catch (e) {} }
var T_PITANJE = +QS.t || post.vrijeme * 1000;
var meni = null, fok = '', strelice = false, mis = 0, zadnjaTipka = 'nijedna', zadnjaAkcija = 0;
var cekaju = [], izbaceni = [], sesija = Math.random().toString(36).slice(2, 8), rbr = 0, izravna = null;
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
  if (!AC || !post.zvuk) return;
  var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (kasni || 0);
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(v || .08, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
}
var fanfara = function () { [523, 659, 784, 1046].forEach(function (f, i) { zvuk(f, .3, 'square', i * .11); }); };

/* ---------- background music ---------- */
var glazba = new Audio('a/glazba.mp3'); glazba.loop = true;
function svira() {
  glazba.volume = faza === 'pitanje' || faza === 'tocno' ? .15 : .35;
  // browsers allow sound only after the first OK
  if (post.glazba && AC) { if (glazba.paused) { var r = glazba.play(); if (r && r.catch) r.catch(function () {}); } }
  else if (!glazba.paused) glazba.pause();
}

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

/* ---------- focus: every screen has items reachable by arrows, OK, pointer or auto-cycling ---------- */
function gumb(a, tekst, stil, klasa) { return '<div class="f gumb ' + (klasa || '') + '" data-a="' + a + '" style="' + stil + '">' + tekst + '</div>'; }
function stavke() { var o = document.getElementById('meni') || ui; return [].slice.call(o.querySelectorAll('.f')); }
function oznaci(e) {
  stavke().forEach(function (x) { x.classList.remove('sel'); });
  if (e) { e.classList.add('sel'); fok = e.getAttribute('data-a'); }
}
function fokus(zeljeni) {
  var l = stavke(), nadji = function (a) { return l.filter(function (x) { return x.getAttribute('data-a') === a; })[0]; };
  oznaci(nadji(zeljeni) || nadji(fok) || l[0]);
}
function odabrana() { return stavke().filter(function (x) { return x.classList.contains('sel'); })[0]; }
function pomak(k) {
  var l = stavke(), s = odabrana();
  if (!l.length) return;
  if (!s) return oznaci(l[0]);
  var sredina = function (e) { var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  var od = sredina(s), najbolji = null, min = 1e9;
  l.forEach(function (e) {
    if (e === s) return;
    var p = sredina(e), dx = p.x - od.x, dy = p.y - od.y;
    var naprijed = k === 37 ? -dx : k === 39 ? dx : k === 38 ? -dy : dy;
    var bocno = k === 37 || k === 39 ? Math.abs(dy) : Math.abs(dx);
    var cijena = naprijed + bocno * 2;
    if (naprijed > 8 && cijena < min) { min = cijena; najbolji = e; }
  });
  if (!najbolji) najbolji = l[(l.indexOf(s) + (k === 37 || k === 38 ? l.length - 1 : 1)) % l.length];
  oznaci(najbolji); zvuk(520, .06);
}
// for TV browsers that never deliver arrow keys: the highlight moves by itself
setInterval(function () {
  if (!post.auto || strelice || Date.now() - mis < 4000) return;
  var l = stavke(); if (l.length < 2) return;
  oznaci(l[(l.indexOf(odabrana()) + 1) % l.length]);
}, +QS.auto || 2000);

/* ---------- screens ---------- */
function ekran(f, html, dim) {
  if (f !== faza) fok = '';
  faza = f; S.className = dim ? 'dim' : ''; ui.innerHTML = html; crtajLikove(); fokus(); svira(); objavi();
}
function naslov() {
  ekran('naslov', '<div class="c logo" style="top:150px;font-size:230px">ZAP!</div><div class="c" style="top:408px;font-size:40px">obiteljski kviz</div>' +
    gumb('igraj', 'Igraj', 'left:390px;top:500px;width:240px') + gumb('postavke', 'Postavke', 'left:650px;top:500px;width:240px') +
    '<div class="c" id="daljinski" style="top:636px;font-size:24px;color:#fff;text-shadow:0 2px 6px #000,0 0 4px #000"></div>');
  stanjeDaljinskog();
}
function stanjeDaljinskog() {
  var e = document.getElementById('daljinski'); if (!e) return;
  e.textContent = strelice ? 'Strelice na daljinskom rade.' : 'Pritisni strelicu na daljinskom ili pričekaj da se oznaka sama pomakne, pa OK.';
}
function tema() {
  var h = '<div class="c" style="top:90px;font-size:56px">Koji kviz igramo?</div>';
  TEME.forEach(function (t, i) {
    h += '<div class="f tile" data-a="tema' + i + '" style="left:' + (90 + (i % 3) * 380) + 'px;top:' + (220 + (i / 3 | 0) * 170) + 'px">' + t + '</div>';
  });
  h += gumb('natrag', 'Natrag', 'left:390px;top:590px;width:240px') + gumb('postavke', 'Postavke', 'left:650px;top:590px;width:240px');
  ekran('tema', h, true); fokus('tema' + n);
}
function odabirDuljine() {
  var h = '<div class="c" style="top:110px;font-size:56px">Koliko dugo igramo?</div>';
  DULJINE.forEach(function (d, i) {
    h += '<div class="f tile" data-a="duljina' + i + '" style="left:' + (260 + i * 420) + 'px;top:270px">' + d.ime + '</div><div style="position:absolute;left:' + (260 + i * 420) + 'px;width:340px;top:420px;text-align:center;font-size:28px">po ' + d.n + ' pitanja u rundi</div>';
  });
  h += gumb('natrag', 'Natrag', 'left:520px;top:540px;width:240px');
  ekran('duljina', h, true); fokus('duljina' + duljina);
}
function adresa() {
  var baza = QS.baza || location.href.split('?')[0].replace(/index\.html$/, '');
  return baza + 'm.html?s=' + kod + '&b=' + broker + (QS.broker ? '&broker=' + encodeURIComponent(QS.broker) : '') + (QS.peer ? '&peer=' + encodeURIComponent(QS.peer) : '');
}
function prijava() {
  if (faza !== 'prijava') izbaceni = [];
  var h = '<div class="c" style="top:34px;font-size:48px">' + TEME[n] + ': skeniraj i uđi u igru</div>';
  h += '<div id="qr"></div><div style="position:absolute;left:430px;top:130px;width:740px;font-size:30px;line-height:42px">1. Otvori kameru na mobitelu i skeniraj kôd<br>2. Upiši nadimak i odaberi boju<br>3. Kad su svi unutra, odaberi <span style="color:#ffe628">Počni</span> i pritisni OK<div style="margin-top:22px"><span class="pill" id="stanje"></span></div></div>';
  h += gumb('pocni', 'Počni', 'left:430px;top:352px;width:240px') + gumb('postavke', 'Postavke', 'left:690px;top:352px;width:220px') + gumb('natrag', 'Natrag', 'left:930px;top:352px;width:220px');
  ekran('prijava', h, true);
  var q = qrcode(0, 'M'); q.addData(adresa()); q.make();
  document.getElementById('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  stanjePrijave();
}
function stanjePrijave() {
  var e = document.getElementById('stanje'); if (!e) return;
  var g = ui.querySelector('[data-a="pocni"]'), prazno = !igraci.length;
  if (g.classList.contains('f') === prazno) {
    g.classList.toggle('f', !prazno); g.classList.toggle('nema', prazno);
    if (prazno) g.classList.remove('sel');
    fokus(prazno ? 'postavke' : 'pocni');
  } else if (prazno) g.classList.add('nema');
  e.textContent = !spojen ? 'Spajam se na internet…' : igraci.length ? 'Igrača: ' + igraci.length + ' od 4' : 'Čekam prvog igrača · šifra ' + kod;
}
function pocni() {
  var baza = [];
  TEME.slice(0, 5).forEach(function (t, i) { if (n === 5 || n === i) PITANJA[t].forEach(function (q) { baza.push(q); }); });
  var videno = [];
  try { videno = JSON.parse(localStorage.getItem('zapVideno') || '[]'); } catch (e) {}
  function mijesaj(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var novo = mijesaj(baza.filter(function (q) { return videno.indexOf(q[0]) < 0; }));
  var treba = DULJINE[duljina].n * RUNDE.length;
  RUNDE.forEach(function (r) { r.n = DULJINE[duljina].n; });
  if (novo.length < treba) {
    videno = videno.filter(function (v) { return !baza.some(function (q) { return q[0] === v; }); });
    novo = novo.concat(mijesaj(baza.filter(function (q) { return novo.indexOf(q) < 0; })));
  }
  pitanja = novo.slice(0, treba).map(function (q) {
    var o = mijesaj(q.slice(1)); videno.push(q[0]);
    return { q: q[0], o: o, t: o.indexOf(q[1]) };
  });
  try { localStorage.setItem('zapVideno', JSON.stringify(videno)); } catch (e) {}
  igraci.forEach(function (p) { p.bod = 0; });
  primi();
  runda = 0; br = 0; P = null; najava();
}
var IZBORNIK = '<div class="f gumb mali" data-a="izbornik" style="left:540px;top:6px;width:200px">Izbornik</div>';
function primi() {
  cekaju.splice(0).forEach(function (p) { if (igraci.length < 4) igraci.push(p); });
}
function najava() {
  var r = RUNDE[runda];
  primi();
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  ekran('najava', '<div class="c" style="top:100px;font-size:34px;color:#35e0ff">' + (runda + 1) + '. runda</div><div class="c logo" style="top:160px;font-size:86px">' + r.ime + '</div><div class="c" style="top:290px;font-size:34px">' + r.opis + '</div>' + IZBORNIK, true);
  fanfara(); br = 0; za(4500, pitanje);
}
function pitanje() {
  var prvo = 0; for (var i = 0; i < runda; i++) prvo += RUNDE[i].n;
  var x = pitanja[prvo + br];
  T_PITANJE = +QS.t || post.vrijeme * 1000;
  P = { broj: prvo + br + 1, x: x, otvoreno: false, ostalo: T_PITANJE, odg: {}, red: [] };
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  var h = '<div style="position:absolute;top:10px;left:110px;font-size:24px;color:#35e0ff">' + RUNDE[runda].ime + ' · ' + (br + 1) + '/' + RUNDE[runda].n + '</div><div style="position:absolute;top:10px;right:110px;font-size:24px;color:#35e0ff">' + TEME[n] + '</div><div class="q" id="pq"></div>';
  x.o.forEach(function (o, i) {
    h += '<div class="o a' + i + ' off" id="o' + i + '" style="left:' + (105 + (i % 2) * 545) + 'px;top:' + (204 + (i / 2 | 0) * 94) + 'px"><i>' + 'ABCD'[i] + '</i><span></span></div>';
  });
  h += '<div class="bar"><b></b></div>' + IZBORNIK;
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
  ekran('poredak', '<div class="c" style="top:40px;font-size:56px">Poredak</div>' + redovi(130) + IZBORNIK, true); imena();
  za(6000, novaRunda);
}
function novaRunda() { runda++; najava(); }
function preskoci() {
  if (faza === 'najava') { ceka = []; pitanje(); }
  else if (faza === 'pitanje' || faza === 'tocno') { ceka = []; P.otvoreno = false; dalje(); }
  else if (faza === 'poredak') { ceka = []; novaRunda(); }
}
function kraj() {
  var l = ljestvica(), prvi = l.filter(function (p) { return p.bod === l[0].bod; });
  igraci.forEach(function (p) { var w = prvi.indexOf(p) >= 0; oznaka(p, w ? 'POBJEDA!' : '', 'g'); anim(p, w ? 'slavi' : 'tuga'); });
  ekran('kraj', '<div class="c logo" style="top:36px;font-size:74px" id="pob"></div>' + redovi(132) + '', true); imena();
  document.getElementById('pob').textContent = prvi.map(function (p) { return p.ime; }).join(' i ');
  primi();
  ui.insertAdjacentHTML('beforeend', gumb('ponovno', 'Igraj ponovno', 'left:20px;top:150px;width:310px') + gumb('drugi', 'Drugi kviz', 'left:20px;top:250px;width:310px') + gumb('postavke', 'Postavke', 'left:950px;top:150px;width:310px'));
  fokus('ponovno'); crtajLikove();
  fanfara(); za(600, fanfara);
}

/* ---------- messages ---------- */
function objavi() {
  if (!veza) return;
  var stanjeIgre = {
    e: sesija, s: ++rbr, cekaju: cekaju.map(function (p) { return p.id; }), izbaceni: izbaceni,
    f: faza, q: P ? P.broj : 0, open: !!(P && P.otvoreno), pauza: pauza, t: P && faza === 'tocno' ? P.x.t : -1,
    igraci: igraci.map(function (p) { return { id: p.id, ime: p.ime, boja: p.boja, bod: p.bod, odg: P && P.odg[p.id] ? P.odg[p.id].c : -1 }; })
  };
  veza.salji('zapkviz/' + kod + '/tv', stanjeIgre);
  if (izravna) izravna.salji(stanjeIgre);
}
function poruka(m) {
  if (!m || typeof m.id !== 'string') return;
  var p = igraci.filter(function (x) { return x.id === m.id; })[0];
  if (izbaceni.indexOf(m.id) >= 0) return;
  if (!p) p = cekaju.filter(function (x) { return x.id === m.id; })[0];
  if (m.vrsta === 'ulaz') {
    if (!p) {
      var svih = igraci.concat(cekaju);
      if (svih.length >= 4) return;
      var boja = m.boja % 4 || 0;
      while (svih.some(function (x) { return x.boja === boja; })) boja = (boja + 1) % 4;
      p = { id: m.id, ime: String(m.ime || 'Igrač').slice(0, 10), boja: boja, bod: 0, anim: 'ceka', f: 0 };
      // late players join between rounds
      if (faza === 'pitanje' || faza === 'tocno') cekaju.push(p);
      else { igraci.push(p); crtajLikove(); stanjePrijave(); }
      zvuk(660, .12); zvuk(990, .18, 'square', .1);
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
izravna = izravnoTV(kod, poruka);
setInterval(objavi, 1500);

/* ---------- menus ---------- */
function uIgri() { return faza === 'najava' || faza === 'pitanje' || faza === 'tocno' || faza === 'poredak'; }
function izbornik(vrsta) {
  var staro = document.getElementById('meni'), prije = meni;
  if (staro) S.removeChild(staro);
  meni = vrsta; pauza = !!vrsta && uIgri();
  if (!vrsta) { fok = ''; fokus(uIgri() ? 'izbornik' : ''); objavi(); return; }
  var st = [], naslovM = '';
  if (vrsta === 'pauza') {
    naslovM = 'Pauza';
    st = [['nastavi', 'Nastavi'], ['preskoci', faza === 'pitanje' ? 'Preskoči pitanje' : 'Preskoči'], ['postavke', 'Postavke'], ['drugi', 'Izađi na odabir kviza']];
  } else if (vrsta === 'postavke') {
    naslovM = 'Postavke';
    st = [['vrijeme', 'Vrijeme za odgovor: ' + post.vrijeme + ' s'], ['zvuk', 'Zvučni efekti: ' + (post.zvuk ? 'uključeni' : 'isključeni')], ['glazba', 'Glazba: ' + (post.glazba ? 'uključena' : 'isključena')],
      ['auto', 'Samostalno kruženje: ' + (post.auto ? 'uključeno' : 'isključeno')], ['izbaci', 'Izbaci igrača'], ['zatvori', 'Natrag']];
  } else {
    naslovM = 'Koga izbacujemo?';
    st = igraci.concat(cekaju).map(function (p, i) { return ['van' + i, '']; }).concat([['zatvori', 'Natrag']]);
  }
  var h = '<div id="meni"><div style="font-size:60px;margin-bottom:18px">' + naslovM + '</div>';
  st.forEach(function (s) { h += '<div class="f red-m" data-a="' + s[0] + '">' + s[1] + '</div>'; });
  if (vrsta === 'postavke') h += '<div style="font-size:22px;color:#35e0ff;margin-top:8px">Zadnja tipka s daljinskog: <span id="tipka"></span></div>';
  S.insertAdjacentHTML('beforeend', h + '</div>');
  igraci.concat(cekaju).forEach(function (p, i) { var e = document.querySelector('#meni [data-a="van' + i + '"]'); if (e) e.textContent = p.ime; });
  if (vrsta === 'postavke') document.getElementById('tipka').textContent = zadnjaTipka;
  if (prije !== vrsta) fok = '';
  fokus(); objavi();
}
function izbaci(i) {
  var p = igraci.concat(cekaju)[i]; if (!p) return;
  izbaceni.push(p.id);
  [igraci, cekaju].forEach(function (l) { var k = l.indexOf(p); if (k >= 0) l.splice(k, 1); });
  if (P) delete P.odg[p.id];
  crtajLikove(); stanjePrijave();
  if (!igraci.length && !cekaju.length && uIgri()) return izadji();
  izbornik('izbaci');
}
function izadji() { izbornik(null); ceka = []; P = null; primi(); igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); }); tema(); }
function natragIzPostavki() { if (uIgri()) izbornik('pauza'); else { izbornik(null); if (faza === 'naslov') stanjeDaljinskog(); } }

/* ---------- remote control ---------- */
function radnja(a) {
  if (a === 'igraj') { fanfara(); tema(); }
  else if (a.indexOf('tema') === 0) { n = +a.slice(4); odabirDuljine(); }
  else if (a.indexOf('duljina') === 0) { duljina = +a.slice(7); prijava(); }
  else if (a === 'pocni') { if (igraci.length) pocni(); }
  else if (a === 'ponovno') pocni();
  else if (a === 'drugi') izadji();
  else if (a === 'izbornik') izbornik('pauza');
  else if (a === 'nastavi') izbornik(null);
  else if (a === 'preskoci') { izbornik(null); preskoci(); }
  else if (a === 'postavke') izbornik('postavke');
  else if (a === 'vrijeme') { var v = [10, 15, 20, 30]; post.vrijeme = v[(v.indexOf(post.vrijeme) + 1) % 4]; spremi(); izbornik('postavke'); }
  else if (a === 'zvuk') { post.zvuk = !post.zvuk; spremi(); izbornik('postavke'); }
  else if (a === 'glazba') { post.glazba = !post.glazba; spremi(); svira(); izbornik('postavke'); }
  else if (a === 'auto') { post.auto = !post.auto; spremi(); izbornik('postavke'); }
  else if (a === 'izbaci') izbornik('izbaci');
  else if (a.indexOf('van') === 0) izbaci(+a.slice(3));
  else if (a === 'zatvori') { if (meni === 'izbaci') izbornik('postavke'); else natragIzPostavki(); }
  else if (a === 'natrag') natrag();
}
function aktiviraj(e) {
  // some TVs send both a key press and a click for one OK
  if (Date.now() - zadnjaAkcija < 350) return;
  zadnjaAkcija = Date.now();
  // some TV browsers turn Back into page navigation instead of a key press
  if (!history.state) history.pushState(1, '');
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (er) {} }
  if (AC && AC.resume) AC.resume();
  svira();
  if (faza === 'naslov' && !meni) {
    var el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fs) { try { var r = fs.call(el); if (r && r.catch) r.catch(function () {}); } catch (er) {} }
  }
  if (!e) return;
  oznaci(e); radnja(e.getAttribute('data-a'));
}
function natrag() {
  if (meni === 'izbaci') izbornik('postavke');
  else if (meni === 'postavke') natragIzPostavki();
  else if (meni === 'pauza') izbornik(null);
  else if (uIgri()) izbornik('pauza');
  else if (faza === 'tema') naslov();
  else if (faza === 'duljina') tema();
  else if (faza === 'prijava') odabirDuljine();
  else if (faza === 'kraj') izadji();
}
addEventListener('keydown', function (e) {
  var k = e.keyCode;
  zadnjaTipka = (e.key || '?') + ' (' + k + ')';
  var t = document.getElementById('tipka'); if (t) t.textContent = zadnjaTipka;
  if (k === 8 || k === 27 || k === 461 || k === 10009) { e.preventDefault(); natrag(); return; }
  if (k === 13 || k === 32) { e.preventDefault(); if (!e.repeat) aktiviraj(odabrana()); return; }
  if (k >= 37 && k <= 40) { e.preventDefault(); strelice = true; stanjeDaljinskog(); pomak(k); }
});
function stavka(cilj) { return cilj && cilj.closest ? cilj.closest('.f') : null; }
addEventListener('mousemove', function (e) {
  mis = Date.now();
  var s = stavka(e.target); if (s) oznaci(s);
});
// with a TV pointer: a recently moved pointer picks what it points at, otherwise OK takes the highlighted item
addEventListener('click', function (e) {
  var s = stavka(e.target);
  aktiviraj(s && Date.now() - mis < 4000 ? s : odabrana());
});
addEventListener('popstate', function () { if (faza !== 'naslov' || meni) { history.pushState(1, ''); natrag(); } });
naslov();

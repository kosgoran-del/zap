// The five newer rounds. tv.js calls into NOVE[tip()] where a round behaves differently.
var NOVE = {};
var redIdx = 0, redPopis = [];

function pozicija(i) { return { lijevo: 230 + (i % 2) * 468, gore: 204 + (i / 2 | 0) * 94 }; }
function napis(naslovT, pod, boja) {
  var e = document.getElementById('bacac');
  if (!e) { e = document.createElement('div'); e.id = 'bacac'; e.className = 'bez'; e.innerHTML = '<b></b><span></span>'; ui.appendChild(e); }
  e.style.borderColor = boja; e.querySelector('b').textContent = naslovT; e.querySelector('span').textContent = pod;
}
function bezNapisa() { var e = document.getElementById('bacac'); if (e) e.parentNode.removeChild(e); }
function bod(p, d) { p.bod = Math.max(0, p.bod + d); bodovi(p); }
function ostali(p) { return zivi().filter(function (q) { return q !== p; }); }
function otvoriSve() {
  P.otvoreno = true;
  P.x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.remove('off'); });
  zvuk(880, .15, 'triangle'); objavi();
}
function pokaziTocan() {
  var bar = document.querySelector('.bar'), x = P.x;
  if (bar && x.obj) { bar.className = 'obj'; bar.textContent = x.obj; }
  P.x.o.forEach(function (o, i) { var e = document.getElementById('o' + i); e.style.display = ''; e.classList.remove('off'); e.classList.add(i === x.t ? 'ok' : 'off'); });
}
function zavrsi(tocni, rijec, stoji) {
  if (tocni.length) { fanfara(); navijaj(); } else { zvuk(180, .5, 'sawtooth'); zvuk(130, .6, 'sawtooth', .18); }
  glumi(tocni.length ? 'slavi' : 'zadirkuje', 4000); objavi();
  var p0 = P;
  za(700, function () { reci(rijec, function () { za(stoji || 2800, function () { if (P === p0) dalje(); }); }); });
}
// one player picks another on the phone; if nobody picks in time, the default is taken
function biranje(tko, mete, naslovT, zadano, gotovo) {
  faza = 'biraj'; P.otvoreno = false; P.bira = tko.id; P.mete = mete.map(function (p) { return p.id; });
  var p0 = P;
  P.odabrano = function (m) {
    if (P !== p0 || faza !== 'biraj' || P.mete.indexOf(m) < 0) return;
    P.odabrano = null; faza = 'pitanje'; bezNapisa(); gotovo(nadji(m) || zadano);
  };
  napis(naslovT, 'Biraj na mobitelu: ' + mete.map(function (p) { return p.ime; }).join(', '), HEX[tko.boja]);
  oznaka(tko, 'bira!', 'g'); anim(tko, 'slavi'); zvuk(660, .15, 'triangle'); objavi();
  za(15000, function () { if (P === p0 && P.odabrano) P.odabrano(zadano.id); });
}
function porukaBira(p, m) {
  if (m.vrsta !== 'bira') return false;
  if (faza === 'biraj' && !pauza && p.id === P.bira && P.odabrano) P.odabrano(m.m);
  return true;
}

/* ---------- 1. point stealer ---------- */
NOVE.krada = {
  poruka: porukaBira,
  otkrij: function () {
    P.otvoreno = false; faza = 'tocno';
    var x = P.x, tocni = igraci.filter(function (p) { return P.odg[p.id] && P.odg[p.id].c === x.t; });
    tocni.sort(function (a, b) { return P.odg[a.id].ms - P.odg[b.id].ms; });
    igraci.forEach(function (p) {
      var i = tocni.indexOf(p);
      oznaka(p, i === 0 ? 'najbrži!' : i > 0 ? 'točno' : P.odg[p.id] ? 'netočno' : 'bez odgovora', i === 0 ? 'g' : i > 0 ? '' : 'x');
      anim(p, i >= 0 ? 'slavi' : 'tuga');
    });
    pokaziTocan();
    var lopov = tocni[0];
    if (!lopov) return zavrsi([], 'Nitko točno. Bodovi ostaju gdje jesu.');
    var mete = ostali(lopov).filter(function (p) { return p.bod > 0; }).sort(function (a, b) { return b.bod - a.bod; });
    if (!mete.length) { bod(lopov, 100); oznaka(lopov, '+100'); return zavrsi(tocni, 'Nema se što ukrasti. Evo sto bodova iz studija.'); }
    fanfara(); objavi();
    var p0 = P;
    za(1600, function () {
      if (P !== p0) return;
      biranje(lopov, mete, lopov.ime + ' krade!', mete[0], function (z) {
        faza = 'tocno';
        var d = Math.min(300, z.bod);
        bod(z, -d); bod(lopov, d); oznaka(z, '−' + d, 'x'); oznaka(lopov, '+' + d); anim(z, 'tuga'); anim(lopov, 'slavi');
        zavrsi([lopov], jedan([lopov.ime + ' uzima ' + d + ' bodova. ' + z.ime + ', pazi na džepove!', z.ime + ', netko ti je upravo ispraznio novčanik.']));
      });
    });
  },
  stanje: function (s) { if (faza === 'biraj') { s.bira = P.bira; s.mete = P.mete; } }
};

/* ---------- 2. catch the answer ---------- */
var SNAP_MS = 2200, SNAP_KORAKA = 12;
function snapPokazi() {
  P.x.o.forEach(function (o, i) { document.getElementById('o' + i).style.display = i === P.korak % 4 ? '' : 'none'; });
  zvuk(620, .06); objavi();
}
NOVE.snap = {
  crtaj: function () {
    P.x.o.forEach(function (o, i) { var e = document.getElementById('o' + i); e.style.left = '464px'; e.style.top = '250px'; e.style.display = 'none'; });
    var b = document.querySelector('.bar'); b.style.display = 'none';
  },
  otvori: function () {
    P.otvoreno = true; P.korak = 0; P.tk = SNAP_MS;
    P.x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.remove('off'); });
    snapPokazi();
  },
  tik: function (dt) {
    P.tk -= dt;
    if (svi()) return otkrij();
    if (P.tk > 0) return;
    if (++P.korak >= SNAP_KORAKA) return otkrij();
    P.tk = SNAP_MS; snapPokazi();
  },
  poruka: function (p, m) {
    if (m.vrsta !== 'snap') return m.vrsta === 'odg';
    var k = m.k | 0;
    if (faza !== 'pitanje' || !P.otvoreno || pauza || m.q !== P.broj || P.odg[p.id] || k > P.korak || k < P.korak - 1 || k < 0) return true;
    var ok = k % 4 === P.x.t, d = ok ? 300 : -200;
    P.odg[p.id] = { c: k % 4, ms: 0 }; bod(p, d); oznaka(p, ok ? '+300' : '−200', ok ? '' : 'x'); anim(p, ok ? 'slavi' : 'tuga'); zujalica(p);
    if (ok) zvuk(990, .2, 'triangle'); else zvuk(180, .3, 'sawtooth');
    objavi(); return true;
  },
  otkrij: function () {
    P.otvoreno = false; faza = 'tocno';
    var tocni = igraci.filter(function (p) { return P.odg[p.id] && P.odg[p.id].c === P.x.t; });
    igraci.forEach(function (p) { if (!P.odg[p.id]) oznaka(p, 'nije stisnuo', 'x'); });
    P.x.o.forEach(function (o, i) { var e = document.getElementById('o' + i), m = pozicija(i); e.style.left = m.lijevo + 'px'; e.style.top = m.gore + 'px'; });
    var b = document.querySelector('.bar'); if (b) b.style.display = '';
    pokaziTocan(); zavrsi(tocni, komentar(tocni));
  },
  stanje: function (s) { s.korak = P.korak || 0; }
};

/* ---------- 3. ask a friend ---------- */
NOVE.prijatelj = {
  // the friend is picked before the answers are shown
  prije: function (otvori) {
    var tko = igraci[br % igraci.length], mete = ostali(tko);
    if (!mete.length) return otvori();
    var p0 = P;
    P.tko = tko.id;
    biranje(tko, mete, tko.ime + ' pita prijatelja', jedan(mete), function (f) {
      P.prijatelj = f.id; oznaka(tko, 'pita', 'g'); oznaka(f, 'odgovara!', 'g');
      napis(f.ime + ' odgovara!', 'Točno: oboje +200. Netočno: oboje −200.', HEX[f.boja]); objavi();
      za(1600, function () { if (P !== p0) return; bezNapisa(); otvori(); });
    });
  },
  otvori: function () { otvoriSve(); },
  poruka: function (p, m) {
    if (porukaBira(p, m)) return true;
    return m.vrsta === 'odg' && p.id !== P.prijatelj;
  },
  otkrij: function () {
    P.otvoreno = false; faza = 'tocno';
    var a = nadji(P.tko), f = nadji(P.prijatelj), o = f && P.odg[f.id], ok = !!o && o.c === P.x.t, d = ok ? 200 : -200;
    var par = [a, f].filter(function (p) { return p; });
    par.forEach(function (p) { bod(p, d); oznaka(p, ok ? '+200' : '−200', ok ? '' : 'x'); anim(p, ok ? 'slavi' : 'tuga'); });
    pokaziTocan();
    zavrsi(ok ? par : [], !a || !f ? 'Idemo dalje.' : ok ? jedan(['To su pravi prijatelji!', f.ime + ' spašava stvar.']) : jedan([a.ime + ', biraj bolje prijatelje!', 'I tako pucaju prijateljstva.']));
  },
  stanje: function (s) { s.prijatelj = P.prijatelj || ''; if (faza === 'biraj') { s.bira = P.bira; s.mete = P.mete; } }
};

/* ---------- 4. look before you leap ---------- */
var VRIJEDI = [500, 400, 300, 200];
// mixes the letters inside each word; digits stay, a mixed-up year would read as another year
function zbrkaj(t, rubovi) {
  return t.replace(/[^\s\d.,:;!?"„”'’()\-]+/g, function (r) {
    var s = r.split(''), od = rubovi ? 1 : 0, sred = s.slice(od, s.length - od);
    if (sred.length < 2) return r;
    var m = mijesaj(sred.slice()); if (m.join('') === sred.join('')) m.push(m.shift());
    return s.slice(0, od).join('') + m.join('') + s.slice(s.length - od).join('');
  });
}
function mutan(i, tekst, px) {
  var e = document.querySelector('#o' + i + ' span');
  e.textContent = tekst; e.style.filter = px ? 'blur(' + px + 'px)' : '';
}
NOVE.razmisli = {
  prije: function (otvori) {
    var p0 = P;
    document.querySelector('.bar').className = 'obj';
    za(900, function () { if (P === p0) otvori(); });
  },
  otvori: function () {
    P.otvoreno = true; P.dio = 0; P.td = 0;
    // one scramble per level, so the letters hold still between two steps
    P.mutno = P.x.o.map(function (t) { return [zbrkaj(t, 0), zbrkaj(t, 0), zbrkaj(t, 1), t]; });
    P.x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.remove('off'); });
  },
  tik: function (dt) {
    P.td -= dt;
    if (svi()) return otkrij();
    if (P.td > 0) return;
    if (P.dio >= 4) return otkrij();
    P.dio++; P.td = P.dio < 4 ? 3500 : 5000;
    P.mutno.forEach(function (m, i) { mutan(i, m[P.dio - 1], [7, 4, 1.5, 0][P.dio - 1]); });
    var bar = document.querySelector('.obj'); if (bar) bar.textContent = 'Sada vrijedi ' + VRIJEDI[P.dio - 1] + ' bodova';
    zvuk(520 + P.dio * 90, .1, 'triangle'); objavi();
  },
  poruka: function (p, m) {
    if (m.vrsta !== 'odg') return false;
    if (faza === 'pitanje' && P.otvoreno && !pauza && m.q === P.broj && !P.odg[p.id] && P.dio > 0 && m.c >= 0 && m.c < 4) {
      P.odg[p.id] = { c: m.c | 0, ms: 0, v: VRIJEDI[P.dio - 1] };
      anim(p, 'stisce'); oznaka(p, 'za ' + VRIJEDI[P.dio - 1], 'g'); zujalica(p); objavi();
    }
    return true;
  },
  otkrij: function () {
    P.otvoreno = false; faza = 'tocno';
    var tocni = [];
    igraci.forEach(function (p) {
      var o = P.odg[p.id];
      if (!o) return oznaka(p, 'bez odgovora', 'x');
      var ok = o.c === P.x.t; if (ok) tocni.push(p);
      bod(p, ok ? o.v : -o.v); oznaka(p, (ok ? '+' : '−') + o.v, ok ? '' : 'x'); anim(p, ok ? 'slavi' : 'tuga');
    });
    P.x.o.forEach(function (o, i) { mutan(i, o, 0); });
    pokaziTocan(); zavrsi(tocni, komentar(tocni));
  },
  stanje: function (s) { s.dio = P.dio || 0; }
};

/* ---------- 5. right order ---------- */
function iduciRed() {
  if (!redPopis.length || redIdx >= redPopis.length) {
    // the chosen theme first, then the rest
    var moji = mijesaj(REDOSLIJED.filter(function (r) { return r[0] === n; }));
    redPopis = moji.concat(mijesaj(REDOSLIJED.filter(function (r) { return r[0] !== n; }))); redIdx = 0;
  }
  var r = redPopis[redIdx++], tocno = r.slice(2), o = mijesaj(tocno.slice());
  if (o.join() === tocno.join()) o.push(o.shift());
  return { q: r[1], o: o, t: -1, obj: '', red: tocno.map(function (t) { return o.indexOf(t); }) };
}
function istiRed(r) { return !!r && r.join() === P.x.red.join(); }
NOVE.redoslijed = {
  otvori: function () { P.ostalo = T_PITANJE = T_PITANJE * 2; otvoriSve(); },
  poruka: function (p, m) {
    if (m.vrsta !== 'red') return m.vrsta === 'odg';
    var r = Array.isArray(m.r) ? m.r.map(Number) : [];
    if (faza !== 'pitanje' || !P.otvoreno || pauza || m.q !== P.broj || P.odg[p.id] || r.slice().sort().join() !== '0,1,2,3') return true;
    P.odg[p.id] = { c: 0, ms: +m.ms || 1e9, r: r };
    anim(p, 'stisce'); oznaka(p, 'poslagano', 'g'); zujalica(p); objavi(); return true;
  },
  otkrij: function () {
    P.otvoreno = false; faza = 'tocno';
    var tocni = igraci.filter(function (p) { return P.odg[p.id] && istiRed(P.odg[p.id].r); });
    tocni.sort(function (a, b) { return P.odg[a.id].ms - P.odg[b.id].ms; });
    igraci.forEach(function (p) {
      var i = tocni.indexOf(p), d = i < 0 ? 0 : [400, 300, 200, 100][i] || 100;
      bod(p, d); oznaka(p, i >= 0 ? '+' + d : P.odg[p.id] ? 'krivi red' : 'bez odgovora', i >= 0 ? '' : 'x'); anim(p, i >= 0 ? 'slavi' : 'tuga');
    });
    // the options move into the correct order
    P.x.red.forEach(function (o, mjestoO) {
      var e = document.getElementById('o' + o), m = pozicija(mjestoO);
      e.style.left = m.lijevo + 'px'; e.style.top = m.gore + 'px'; e.querySelector('i').textContent = mjestoO + 1;
    });
    var b = document.querySelector('.bar');
    if (b) {
      b.className = 'obj'; b.style.display = '';
      b.textContent = 'Točan redoslijed: ' + P.x.red.map(function (o, i) { return (i + 1) + '. ' + P.x.o[o]; }).join('  →  ');
    }
    zavrsi(tocni, komentar(tocni), 6000);
  }
};

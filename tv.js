var BOJE = ['crvena', 'plava', 'zelena', 'ljubicasta', 'narancasta', 'tirkizna', 'roza', 'zuta'], MAX = BOJE.length;
var HEX = ['#e8253c', '#2b78ee', '#1fc24a', '#9a35e0', '#ff8a00', '#12c4c4', '#ff4fb0', '#e8c200'];
var TEME = ['Hrvatska', 'Sport', 'Glazba', 'Trivia', 'Film', 'Megakviz', 'Obitelj'];
var OBITELJ_MIN = 8, SAT_MS = 60000, sat = 0;
var RUNDE = [
  { kljuc: 'skupljanje', ime: 'Skupljanje bodova', opis: 'Svi odgovaraju. Svaki točan odgovor nosi 250 bodova.', n: 10 },
  { kljuc: 'bomba', tip: 'bomba', ime: 'Vruća bomba', opis: 'Točan odgovor predaje bombu dalje. Kod koga pukne, gubi 300 bodova.', n: 15 },
  { kljuc: 'prst', ime: 'Najbrži prst', opis: 'Brži točan odgovor nosi više: 400, 300, 200, 100.', n: 10 },
  { kljuc: 'pita', tip: 'pita', ime: 'Kremšnita u lice', opis: 'Najbrži točan baca, promašaj nosi minus 200. Tri pite i ispadaš, zadnji dobiva 500!', n: 30 },
  { kljuc: 'krada', tip: 'krada', nova: true, ime: 'Krađa bodova', opis: 'Najbrži točan bira kome će ukrasti 300 bodova.', n: 10, vise: true },
  { kljuc: 'snap', tip: 'snap', nova: true, ime: 'Uhvati odgovor', opis: 'Odgovori prolaze jedan po jedan. Stisni na točnom: +300. Promašaj: −200.', n: 10 },
  { kljuc: 'prijatelj', tip: 'prijatelj', nova: true, ime: 'Pitaj prijatelja', opis: 'Biraš tko odgovara umjesto tebe. Oboje dobivate ili gubite 200.', n: 10, vise: true },
  { kljuc: 'razmisli', tip: 'razmisli', nova: true, ime: 'Razmisli prije odgovora', opis: 'Što ranije odgovoriš, to više dobivaš. Ili gubiš.', n: 10 },
  { kljuc: 'redoslijed', tip: 'redoslijed', nova: true, ime: 'Ispravan redoslijed', opis: 'Na mobitelu stisni sva četiri odgovora pravim redom.', n: 10 },
  { kljuc: 'finale', ime: 'Zadnje odbrojavanje', opis: 'Bodovi postaju sekunde. Tko prvi ispadne gubi 500 bodova, drugi 400 i tako redom.', n: 40, finale: true },
  { kljuc: 'sat', tip: 'sat', ime: 'Zaustavi sat', opis: 'Imaš 60 sekundi. Točan odgovor vraća 3 sekunde, pogrešan uzima 5.', n: 999 }
];
var DULJINE = [{ ime: 'Klasična', opis: '5 rundi' }, { ime: 'Brza partija', opis: '3 runde' }, { ime: 'Zaustavi sat', opis: 'Igra za jednog' }, { ime: 'Nove runde', opis: '5 novih i finale' }, { ime: 'Po izboru', opis: 'Sami birate runde' }], duljina = 0;
var PITA_MAX = 3, FINALE_MAX = 60, bacene = 0;
var idx = 0, rbrRunde = 0, bombe = 0, drzi = '', fitilj = 0, tik = 0, baza = [];
function tip() { return RUNDE[runda].tip || ''; }
function nadji(id) { return igraci.filter(function (p) { return p.id === id; })[0]; }
function zivi() { return igraci.filter(function (p) { return !p.ispao; }); }
function igra(j) {
  var r = RUNDE[j];
  if (duljina === 2 || r.tip === 'sat') return duljina === 2 && r.tip === 'sat';
  if (duljina === 0 && r.nova) return false;
  if (duljina === 1 && (r.tip || r.nova)) return false;
  if (duljina === 3 && !(r.nova || r.finale)) return false;
  if (duljina === 4 && post.izbor.indexOf(r.kljuc) < 0) return false;
  // pie fight and hot potato are made for two to four players
  if (r.kljuc === 'pita' || r.kljuc === 'bomba') return igraci.length > 1 && igraci.length < 5;
  return !(r.finale || r.vise) || igraci.length > 1;
}
function iducaRunda() { for (var j = runda + 1; j < RUNDE.length; j++) if (igra(j)) return j; return -1; }
var post = { vrijeme: 15, zvuk: true, auto: true, glazba: true, glas: true, titlovi: true, izbor: ['skupljanje', 'krada', 'snap', 'finale'] };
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
// one buzzer voice per contestant
function klizi(f1, f2, d, type, kasni, v) {
  if (!AC || !post.zvuk) return;
  var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (kasni || 0);
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v || .1, t); g.gain.exponentialRampToValueAtTime(.001, t + d + .02);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .05);
}
var ZUJALICE = [
  function () { zvuk(540, .35, 'square', 0, .07); zvuk(800, .35, 'square', 0, .05); },
  function () { klizi(150, 146, .5, 'sawtooth', 0, .12); klizi(112, 110, .5, 'sawtooth', 0, .1); },
  function () { klizi(392, 392, .12, 'sawtooth'); klizi(523, 523, .3, 'sawtooth', .13); },
  function () { zvuk(1568, .7, 'sine', 0, .14); zvuk(3136, .3, 'sine', 0, .05); },
  function () { zvuk(220, .5, 'triangle', 0, .2); zvuk(663, .4, 'sine', 0, .08); },
  function () { klizi(1600, 200, .3, 'square', 0, .07); },
  function () { klizi(600, 1900, .18, 'sine', 0, .16); klizi(1900, 1300, .15, 'sine', .19, .12); },
  function () { [784, 988, 1175].forEach(function (f, i) { zvuk(f, .2, 'triangle', i * .08, .14); }); }
];
function zujalica(p) { ZUJALICE[p.boja % 8](); }
var fanfara = function () { [523, 659, 784, 1046].forEach(function (f, i) { zvuk(f, .3, 'square', i * .11); }); };

/* ---------- music, effects and the host's voice, all mixed through Web Audio ---------- */
// TV browsers may let only one <audio> element play, so every file goes through one AudioContext
var BUF = {}, traka = '', podloga = null, sat30 = null, napeto = false, govorBr = 0, govor = null, slogovi = [];
function ucitaj(ime, cb) {
  if (!AC) return;
  var b = BUF[ime];
  if (b && b.d) { if (cb) cb(b.d); return; }
  if (!b) {
    b = BUF[ime] = { red: [] };
    var x = new XMLHttpRequest(), greska = function () { delete BUF[ime]; };
    x.open('GET', 'a/' + ime + '.mp3'); x.responseType = 'arraybuffer';
    x.onload = function () { AC.decodeAudioData(x.response, function (d) { b.d = d; b.red.splice(0).forEach(function (f) { f(d); }); }, greska); };
    x.onerror = greska; x.send();
  }
  if (cb) b.red.push(cb);
}
// od() gives the start position when the file is actually ready
function pusti(ime, glasno, petlja, od) {
  var h = { ime: ime, src: null, g: AC.createGain(), gotov: false };
  h.g.gain.value = glasno; h.g.connect(AC.destination);
  h.stani = function () { h.gotov = true; if (h.src) { try { h.src.stop(); } catch (e) {} h.src = null; } };
  ucitaj(ime, function (d) {
    if (h.gotov) return;
    var s = AC.createBufferSource(); s.buffer = d; s.loop = !!petlja; s.connect(h.g);
    s.start(0, od ? Math.max(0, Math.min(d.duration - .05, od())) : 0); h.src = s;
  });
  return h;
}
function ucinak(ime, glasno) { if (post.zvuk && AC) pusti(ime, glasno || .7); }
var PJESME = { krada: 'pita', snap: 'prst', prijatelj: 'glazba', razmisli: 'napetost', redoslijed: 'glazba', skupljanje: 'glazba', bomba: 'bomba', prst: 'prst', pita: 'pita', finale: 'napetost', sat: 'prst' };
function svira() {
  if (!AC) return;
  var u = uRundi();
  var t = u ? PJESME[RUNDE[runda].kljuc] : faza === 'poredak' ? 'poredak' : faza === 'kraj' ? 'pobjeda' : 'izbornik';
  if (!post.glazba) t = '';
  if (t !== traka) {
    if (podloga) podloga.stani();
    traka = t; podloga = t ? pusti(t, 0, true) : null;
  }
  if (podloga) podloga.g.gain.value = napeto ? 0 : govor ? .12 : u ? .4 : .35;
}
// while a timed question is open the countdown replaces the music; the big number turns red for the last five
function odbrojavaj(ms) {
  var e = document.getElementById('odbroj'), bar = document.querySelector('.bar'), sk = document.getElementById('sek');
  var tu = ms > 0, hitno = tu && ms <= 5000, sam = tu && tip() === 'sat';
  if (bar) bar.classList.toggle('hitno', hitno);
  if (sk) sk.classList.toggle('hitno', hitno);
  if (!tu || sam) { if (e) e.parentNode.removeChild(e); }
  else {
    var broj = String(Math.ceil(ms / 1000)), klasa = hitno ? 'hitno' : '';
    if (!e || e.textContent !== broj) {
      if (e) e.parentNode.removeChild(e);
      ui.insertAdjacentHTML('beforeend', '<div id="odbroj" class="' + klasa + '">' + broj + '</div>');
    }
  }
  var cuje = tu && (!sam || hitno) && AC && (post.zvuk || post.glazba);
  if (cuje && !napeto) {
    napeto = true; svira();
    var pocetak = Date.now();
    sat30 = pusti('odbrojavanje', .8, false, function () { return 30 - (ms - (Date.now() - pocetak)) / 1000; });
  } else if (!cuje && napeto) { napeto = false; if (sat30) sat30.stani(); sat30 = null; svira(); }
}

function titl(t) {
  var e = document.getElementById('titl');
  var vidi = t && post.titlovi && (uIgri() || faza === 'kraj');
  e.textContent = t || ''; e.style.display = vidi ? 'inline-block' : 'none';
}
// a real Croatian voice if this device has one
var SS = window.speechSynthesis;
function hrGlas() {
  if (!SS || QS.zapski) return null;
  var l = SS.getVoices().filter(function (v) { return /^hr/i.test(v.lang); });
  return l.filter(function (v) { return /natural|online/i.test(v.name); })[0] || l[0] || null;
}
if (SS) SS.getVoices();
// otherwise Zap talks in his own robot language: one blip per syllable, shaped like the vowel
var SAMOGLASNICI = { a: [800, 1250], e: [520, 1850], i: [320, 2300], o: [520, 920], u: [340, 720] };
function zapski(tekst) {
  var t = AC.currentTime + .05, pocetak = t, n = 0, s = tekst.toLowerCase();
  var osnova = /\?\s*$/.test(s) ? 250 : 230;
  for (var i = 0; i < s.length && n < 26; i++) {
    var c = s[i], f = SAMOGLASNICI[c];
    if (c === ' ') t += .045;
    else if ('.!?,:'.indexOf(c) >= 0) t += .17;
    else if ('sšzžcčć'.indexOf(c) >= 0) { slog(3200, 4200, t, .045, .05, 'square'); t += .035; }
    else if (f) {
      var ton = osnova * (1 + .28 * Math.sin(n * 2.3 + s.length)) * (s.indexOf('?') >= 0 && s.length - i < 8 ? 1.3 : 1);
      slog(f[0], f[1], t, .1, .22, 'sawtooth', ton); t += .105; n++;
    }
  }
  return (t - pocetak) * 1000;
}
function slog(f1, f2, t, d, v, oblik, ton) {
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = oblik; o.frequency.setValueAtTime(ton || f1, t); o.frequency.linearRampToValueAtTime((ton || f2) * 1.12, t + d);
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + d);
  if (ton) [f1, f2].forEach(function (f) { var b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6; o.connect(b); b.connect(g); });
  else o.connect(g);
  g.connect(AC.destination); o.start(t); o.stop(t + d + .02); slogovi.push(o);
}
function usuti() {
  slogovi.splice(0).forEach(function (o) { try { o.stop(); } catch (e) {} });
  if (SS) SS.cancel();
}
// says one line; done() runs when it ends, unless another line or a skip replaced it
function reci(tekst, poslije, naglas) {
  tekst = tekst || '';
  var br = ++govorBr, gotovo = false, izgovor = naglas || tekst;
  govor = { do: null };
  var kraj = function () {
    if (gotovo || br !== govorBr) return;
    gotovo = true; govor = null; titl(''); svira();
    if (poslije) poslije();
  };
  usuti(); titl(tekst); svira();
  var citanje = 900 + tekst.length * 45;
  if (!post.glas || !AC || !izgovor) return za(tekst ? citanje : 700, kraj);
  var v = hrGlas();
  if (v) {
    var u = new SpeechSynthesisUtterance(izgovor);
    u.voice = v; u.lang = v.lang; u.rate = 1.08; u.pitch = 1.2;
    // a voice that fails to start must not hold the game
    u.onend = function () { za(250, kraj); }; u.onerror = u.onend; SS.speak(u);
    za(2500 + izgovor.length * 100, kraj);
  } else if (tekst) za(Math.max(zapski(tekst) + 300, citanje), kraj);
  else { zapski('a e?'); za(800, kraj); }
}
function zap(k, poslije) { reci(RECI[k], poslije); }
function utihni() { govorBr++; govor = null; usuti(); titl(''); }

/* ---------- Zap on screen ---------- */
var MJESTA = { naslov: [895, 228, 1.1], tema: [4, 0, .54], prijava: [1072, 0, .46], izbor: [1096, 6, .32], duljina: [1072, 0, .46], najava: [8, 105, .88],
  pitanje: [0, 44, .79], tocno: [0, 44, .79], gadjanje: [0, 44, .79], poredak: [6, 72, .77], kraj: [950, 78, .88] };
var poza = '', pozaDo = 0, zapF = 0;
function glumi(p, ms) {
  poza = p; pozaDo = Date.now() + ms;
  var pokreti = p === 'slavi' ? ['skok', 'okret'] : ['trese', 'naginje'];
  pokret(pokreti[Math.random() * 2 | 0]);
}
var pokretT = 0;
function pokret(k) {
  var e = document.querySelector('#zap i'); if (!e) return;
  e.className = ''; void e.offsetWidth; e.className = k;
  clearTimeout(pokretT); pokretT = setTimeout(function () { e.className = ''; }, 2600);
}
function navijaj(ms) {
  var p = document.getElementById('publika'); p.className = 'navija';
  clearTimeout(p.t); p.t = setTimeout(function () { p.className = ''; }, ms || 2600);
}
function smjestiZapa() {
  var m = MJESTA[faza] || MJESTA.naslov, z = document.getElementById('zap');
  if (igraci.length > 4 && (faza === 'poredak' || faza === 'kraj')) m = [faza === 'kraj' ? 876 : 2, 0, .39];
  z.style.transition = z.style.transform ? '' : 'none';
  z.style.transform = 'translate(' + m[0] + 'px,' + m[1] + 'px) scale(' + m[2] + ')';
}
setInterval(function () {
  if (pauza) return;
  zapF++;
  var f = zapF % 40 === 0 ? 1 : 0, sad = Date.now() < pozaDo;
  if (sad && poza === 'slavi') f = zapF % 6 < 3 ? 5 : 6;
  else if (govor) f = [2, 3, 4, 3, 2, 0][(zapF * 7 >> 1) % 6];
  else if (sad && poza === 'zadirkuje') f = 7;
  var z = document.getElementById('zap');
  z.firstChild.style.backgroundPosition = (-(f % 4) * 300) + 'px ' + (-(f / 4 | 0) * 360) + 'px';
  z.style.marginTop = Math.round(Math.sin(zapF / 7) * 6) + 'px';
}, 100);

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
  if (faza === 'pitanje' && P.otvoreno && NOVE[tip()] && NOVE[tip()].tik) {
    NOVE[tip()].tik(dt);
  } else if (faza === 'pitanje' && P.otvoreno && tip() === 'sat') {
    sat = Math.max(0, sat - dt); crtajSat();
    if (sat <= 0 && !P.odg[igraci[0].id]) ucinak('gong', .8);
    if (sat <= 0 || P.odg[igraci[0].id]) otkrij();
  } else if (faza === 'pitanje' && P.otvoreno && tip() === 'bomba') {
    // hidden fuse: it only burns while a question is open, and ticks faster near the end
    fitilj -= dt; tik -= dt;
    if (podloga && podloga.src) podloga.src.playbackRate.value = fitilj < 6000 ? 1.35 : fitilj < 15000 ? 1.16 : 1;
    if (tik <= 0) { tik = fitilj < 6000 ? 250 : fitilj < 15000 ? 500 : 1000; zvuk(1200, .03, 'square', 0, .05); }
    if (fitilj <= 0) prasak(); else if (P.odg[drzi]) otkrijBombu();
  } else if (faza === 'pitanje' && P.otvoreno) {
    P.ostalo -= dt;
    var b = document.querySelector('.bar b'); if (b) b.style.width = Math.max(0, P.ostalo / T_PITANJE * 100) + '%';
    if (RUNDE[runda].finale) {
      // a player's clock runs until the answer is in
      igraci.forEach(function (p) { if (!p.ispao && !P.odg[p.id]) { p.h = Math.max(0, p.h - dt / 1000); energija(p); } });
      if (izbaciPotonule()) { zvuk(90, .7, 'sawtooth', 0, .2); objavi(); }
      if (zivi().length <= 1) P.ostalo = 0;
    }
    if (P.ostalo <= 0 && !svi()) ucinak('gong', .8);
    if (P.ostalo <= 0 || svi()) otkrij();
  }
  odbrojavaj(faza === 'pitanje' && P.otvoreno ? (tip() === 'sat' ? sat : tip() === 'bomba' || tip() === 'snap' || tip() === 'razmisli' ? 0 : P.ostalo) : 0);
}, 50);

/* ---------- characters ---------- */
// sprite sheet: 5 x 2 frames. 0 waits, 1 blinks, 2 tilts the head, 3-4 presses, 5-6 cheers, 7-8 sad
function niz() { var a = []; for (var i = 0; i < arguments.length; i += 2) for (var j = 0; j < arguments[i + 1]; j++) a.push(arguments[i]); return a; }
var ANIM = { ceka: niz(0, 22, 1, 2, 0, 16, 2, 18, 1, 2, 2, 6, 0, 12), stisce: niz(3, 3, 4, 10, 3, 3),
  slavi: niz(5, 2, 6, 5, 5, 3, 6, 5, 5, 3, 6, 6), tuga: niz(7, 14, 8, 10) };
function crtajLikove() {
  lik.innerHTML = '';
  lik.className = faza === 'prijava' || faza === 'najava' || (faza === 'kraj' && igraci.length < 3) ? 'lik-veliki' : '';
  var vidljivi = faza !== 'naslov' && faza !== 'tema' && faza !== 'duljina' && faza !== 'izbor';
  if (!vidljivi) return;
  var w = 1280 / Math.max(1, igraci.length), mj = Math.min(lik.className ? 1.32 : 1.18, w / 215);
  if (igraci.length > 4) lik.className = 'mnogo';
  igraci.forEach(function (p, i) {
    var e = document.createElement('div'); e.className = 'p';
    e.style.left = (w * i + w / 2 - 140) + 'px'; e.style.transform = 'scale(' + mj + ')';
    e.innerHTML = '<div class="k"><div class="s" style="background-image:url(a/' + BOJE[p.boja] + '.webp?v=6)"></div></div><div class="d"></div><div class="n" style="border-color:' + HEX[p.boja] + '"></div>';
    lik.appendChild(e); p.el = e; bodovi(p); energija(p); oznaka(p, p.tekst, p.klasa);
  });
  if (uRundi()) znacke();
}
function bodovi(p) { if (p.el) { var e = p.el.querySelector('.n'); e.textContent = p.ime; var b = document.createElement('em'); b.textContent = p.bod; e.appendChild(b); } }
function uFinalu() { return RUNDE[runda].finale && (faza === 'najava' || faza === 'pitanje' || faza === 'tocno'); }
function uRundi() { return faza === 'pitanje' || faza === 'tocno' || faza === 'gadjanje' || faza === 'biraj'; }
function energija(p) {
  if (!p.el) return;
  var f = uFinalu(), s = p.el.querySelector('.s'), n = p.el.querySelector('.n');
  s.style.transform = f ? 'translateY(' + Math.round((1 - p.h / FINALE_MAX) * 210) + 'px)' : '';
  s.style.opacity = f && p.ispao ? 0 : 1;
  var b = n.querySelector('u');
  if (f && !b) { b = document.createElement('u'); n.appendChild(b); }
  if (b) b.style.width = (f ? p.h / FINALE_MAX * 100 : 0) + '%';
  var v = p.el.querySelector('.vr');
  if (f && !p.ispao) {
    if (!v) { v = document.createElement('div'); p.el.appendChild(v); }
    v.className = 'vr' + (p.h <= 10 ? ' malo' : ''); v.textContent = Math.ceil(p.h) + ' s';
  } else if (v) v.parentNode.removeChild(v);
  p.el.classList.toggle('vani', !f && tip() === 'pita' && uRundi() && !!p.ispao);
}
function oznaka(p, t, c) { p.tekst = t || ''; p.klasa = c || ''; if (p.el) p.el.querySelector('.d').innerHTML = t ? '<span class="' + p.klasa + '">' + t + '</span>' : ''; }
function anim(p, a) { p.anim = a; p.f = 0; }
setInterval(function () {
  if (pauza) return;
  igraci.forEach(function (p) {
    if (!p.el) return;
    var a = ANIM[p.anim], len = a.length, k = p.f++;
    if (p.anim === 'ceka') k = (k + p.boja * 11) % len;
    else if (k >= len) {
      if (p.anim === 'stisce') { anim(p, 'ceka'); k = 0; a = ANIM.ceka; } else k = len - 1;
    }
    var fr = a[k];
    p.el.firstChild.firstChild.style.backgroundPosition = (-(fr % 5) * 280) + 'px ' + (-(fr / 5 | 0) * 315) + 'px';
  });
}, 1000 / 12);

/* ---------- focus: every screen has items reachable by arrows, OK, pointer or auto-cycling ---------- */
function gumb(a, tekst, stil, klasa) { return '<div class="f gumb ' + (klasa || '') + '" data-a="' + a + '" style="' + stil + '">' + tekst + '</div>'; }
function stavke() { var o = document.getElementById('meni') || ui; return [].slice.call(o.querySelectorAll('.f')).concat(document.getElementById('zaslon')); }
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
  // the corner button is left out, so OK never leaves full screen by accident
  var l = stavke().filter(function (x) { return x.id !== 'zaslon'; }); if (l.length < 2) return;
  oznaci(l[(l.indexOf(odabrana()) + 1) % l.length]);
}, +QS.auto || 2000);

/* ---------- screens ---------- */
function ekran(f, html, dim) {
  if (f !== faza) fok = '';
  faza = f; S.className = dim ? 'dim' : ''; ui.innerHTML = html; crtajLikove(); fokus(); smjestiZapa(); svira(); objavi();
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
    h += '<div class="f tile" data-a="tema' + i + '" style="width:270px;left:' + ((i < 4 ? 70 : 215) + (i % 4) * 290) + 'px;top:' + (220 + (i / 4 | 0) * 160) + 'px">' + t + '</div>';
  });
  h += '<div class="c" id="napomena" style="top:540px;font-size:26px;color:#ffe628"></div>';
  h += gumb('natrag', 'Natrag', 'left:390px;top:590px;width:240px') + gumb('postavke', 'Postavke', 'left:650px;top:590px;width:240px');
  ekran('tema', h, true); fokus('tema' + n);
}
function odabirDuljine() {
  var h = '<div class="c" style="top:110px;font-size:56px">Koliko dugo igramo?</div>';
  DULJINE.forEach(function (d, i) {
    var x = i < 3 ? 90 + i * 380 : 280 + (i - 3) * 380, y = i < 3 ? 220 : 420;
    h += '<div class="f tile" data-a="duljina' + i + '" style="left:' + x + 'px;top:' + y + 'px;height:100px;line-height:88px">' + d.ime + '</div><div style="position:absolute;left:' + x + 'px;width:340px;top:' + (y + 112) + 'px;text-align:center;font-size:24px">' + d.opis + '</div>';
  });
  h += gumb('natrag', 'Natrag', 'left:520px;top:620px;width:240px');
  ekran('duljina', h, true); fokus('duljina' + duljina); zap('duljina');
}
function izborRundi() {
  var h = '<div class="c" style="top:60px;font-size:48px">Koje runde igramo?</div>';
  RUNDE.forEach(function (r, i) {
    if (r.tip === 'sat') return;
    var da = post.izbor.indexOf(r.kljuc) >= 0;
    h += '<div class="f red-m runda' + (da ? ' da' : '') + '" data-a="r' + i + '" style="position:absolute;left:' + (150 + (i % 2) * 500) + 'px;top:' + (150 + (i / 2 | 0) * 72) + 'px;width:480px;margin:0">' + (da ? '✓ ' : '') + r.ime + '</div>';
  });
  h += gumb('dalje', 'Dalje', 'left:390px;top:560px;width:240px') + gumb('natrag', 'Natrag', 'left:650px;top:560px;width:240px') +
    '<div class="c" id="napomena" style="top:660px;font-size:24px;color:#ffe628"></div>';
  ekran('izbor', h, true);
}
function adresa() {
  var baza = QS.baza || location.href.split('?')[0].replace(/index\.html$/, '');
  return baza + 'm.html?s=' + kod + '&b=' + broker + (QS.broker ? '&broker=' + encodeURIComponent(QS.broker) : '') + (QS.peer ? '&peer=' + encodeURIComponent(QS.peer) : '');
}
function prijava() {
  if (faza !== 'prijava') izbaceni = [];
  var h = '<div class="c" style="top:34px;font-size:48px">' + TEME[n] + ': skeniraj i uđi u igru</div>';
  h += '<div id="qr"></div><div style="position:absolute;left:430px;top:130px;width:740px;font-size:30px;line-height:42px">1. Otvori kameru na mobitelu i skeniraj kôd<br>2. Upiši nadimak i odaberi svoj lik<br>3. Kad su svi unutra, odaberi <span style="color:#ffe628">Počni</span> i pritisni OK<div style="margin-top:22px"><span class="pill" id="stanje"></span></div></div>';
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
  e.textContent = !spojen ? 'Spajam se na internet…' : igraci.length ? 'Igrača: ' + igraci.length + ' od ' + MAX : 'Čekam prvog igrača · šifra ' + kod;
}
function mijesaj(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function videna() { try { return JSON.parse(localStorage.getItem('zapVideno') || '[]'); } catch (e) { return []; } }
function zapamti(v) { try { localStorage.setItem('zapVideno', JSON.stringify(v)); } catch (e) {} }
// questions not seen on this TV come first
function napuni() {
  var v = videna();
  var novo = baza.filter(function (q) { return v.indexOf(q[0]) < 0; });
  if (!novo.length) { zapamti(v.filter(function (x) { return !baza.some(function (q) { return q[0] === x; }); })); novo = baza.slice(); }
  pitanja = mijesaj(novo).concat(mijesaj(baza.filter(function (q) { return novo.indexOf(q) < 0; })));
  idx = 0;
}
function iducePitanje() {
  if (idx >= pitanja.length) napuni();
  var q = pitanja[idx++], o = mijesaj(q.slice(1, 5)), v = videna();
  if (v.indexOf(q[0]) < 0) { v.push(q[0]); zapamti(v); }
  return { q: q[0], o: o, t: o.indexOf(q[1]), obj: q[5] || '' };
}
function pocni() {
  baza = [];
  TEME.slice(0, 5).forEach(function (t, i) { if (n === 5 || n === i) PITANJA[t].forEach(function (q) { baza.push(q); }); });
  if (n >= 5) obitelj().forEach(function (q) { baza.push(q); });
  if (!baza.length) return;
  napuni();
  if (duljina === 2) cekaju = igraci.splice(1).concat(cekaju);
  igraci.forEach(function (p) { p.bod = 0; p.ispao = 0; p.h = 0; p.pog = 0; });
  redIspada = 0; finaleIgrano = false; rbrRunde = 0; utihni();
  if (duljina !== 2) primi();
  niz = {}; vodi = ''; sat = SAT_MS;
  runda = -1; runda = iducaRunda(); if (runda < 0) runda = 0; br = 0; P = null; redPopis = []; najava();
}
var redIspada = 0, finaleIgrano = false, brPitanja = 0;
var IZBORNIK = '<div class="f gumb mali" data-a="izbornik" style="left:540px;top:6px;width:200px">Izbornik</div>';
function primi() {
  cekaju.splice(0).forEach(function (p) { if (igraci.length < MAX) { p.h = 0; p.ispao = 0; igraci.push(p); } });
}
function najava() {
  var r = RUNDE[runda];
  if (r.finale) {
    // points turn into seconds: the more points, the more time
    var naj = Math.max(1, Math.max.apply(null, igraci.map(function (p) { return p.bod; })));
    finaleIgrano = true;
    igraci.forEach(function (p) { p.h = Math.round(20 + (FINALE_MAX - 20) * p.bod / naj); p.ispao = 0; });
  } else if (duljina !== 2) primi();
  rbrRunde++; redIspada = 0; bombe = 0; drzi = ''; bacene = 0;
  igraci.forEach(function (p) { p.pog = 0; if (!r.finale) p.ispao = 0; });
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  ekran('najava', '<div class="c" style="top:100px;font-size:34px;color:#35e0ff">' + rbrRunde + '. runda</div><div class="c logo" style="top:160px;font-size:76px">' + r.ime + '</div><div class="c" style="top:290px;left:260px;width:760px;font-size:34px">' + r.opis + '</div>' + IZBORNIK, true);
  ucinak('bubanj'); ucinak('pljesak', .35); navijaj(); pokret('skok'); br = 0; zap(r.kljuc, function () { za(r.tip ? 2500 : 800, pitanje); });
}
function pitanje() {
  utihni();
  var x = tip() === 'redoslijed' ? iduciRed() : iducePitanje();
  T_PITANJE = +QS.t || post.vrijeme * 1000;
  P = { broj: ++brPitanja, x: x, otvoreno: false, ostalo: T_PITANJE, odg: {}, red: [], bilo: redIspada };
  igraci.forEach(function (p) { oznaka(p, p.ispao ? 'ispao' : '', 'x'); anim(p, 'ceka'); });
  if (tip() === 'bomba' && !nadji(drzi)) {
    drzi = igraci[Math.random() * igraci.length | 0].id;
    fitilj = +QS.fitilj || 12000 + Math.random() * 13000;
  }
  var brojac = tip() === 'sat' ? 'rekord ' + rekord() : tip() === 'pita' ? 'u igri ' + zivi().length : tip() === 'bomba' ? 'bomba ' + (bombe + 1) + '/3' : (br + 1) + (RUNDE[runda].tip || RUNDE[runda].finale ? '' : '/' + RUNDE[runda].n);
  var h = '<div style="position:absolute;top:10px;left:230px;font-size:24px;color:#35e0ff">' + RUNDE[runda].ime + ' · ' + brojac + '</div><div style="position:absolute;top:10px;right:110px;font-size:24px;color:#35e0ff">' + TEME[n] + '</div><div class="q" id="pq"></div>';
  x.o.forEach(function (o, i) {
    h += '<div class="o a' + i + ' off" id="o' + i + '" style="left:' + (230 + (i % 2) * 468) + 'px;top:' + (204 + (i / 2 | 0) * 94) + 'px"><i>' + 'ABCD'[i] + '</i><span></span></div>';
  });
  h += (tip() === 'bomba' ? '' : '<div class="bar"><b></b></div>') + IZBORNIK;
  ekran('pitanje', h); znacke(); if (tip() === 'sat') crtajSat();
  document.getElementById('pq').textContent = x.q;
  x.o.forEach(function (o, i) { document.querySelector('#o' + i + ' span').textContent = o; });
  var otvori = function () {
    if (P.otvoreno || faza !== 'pitanje') return;
    P.otvoreno = true;
    x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.remove('off'); });
    zvuk(880, .15, 'triangle'); objavi();
  };
  var p0 = P, nova = NOVE[tip()] || {};
  if (nova.crtaj) nova.crtaj();
  var kreni = function () { if (P !== p0 || P.otvoreno || faza !== 'pitanje') return; if (nova.otvori) nova.otvori(); else otvori(); };
  if (nova.prije) return za(800, function () { if (P === p0) nova.prije(kreni); });
  // a device with a Croatian voice reads the question before the clock starts
  za(500, function () { reci('', function () { za(300, kreni); }, post.glas && hrGlas() ? x.q : ''); });
}
/* ---------- hot potato ---------- */
function predaj(id) {
  var i = igraci.indexOf(nadji(id));
  drzi = igraci[(i + 1) % igraci.length].id; znacke();
}
function otkrijBombu() {
  if (!P.otvoreno) return;
  P.otvoreno = false; faza = 'tocno';
  var x = P.x, p = nadji(drzi), o = p && P.odg[p.id], ok = !!o && o.c === x.t;
  if (p) { oznaka(p, ok ? 'predaje!' : 'ostaje mu!', ok ? 'g' : 'x'); anim(p, ok ? 'slavi' : 'tuga'); }
  if (o) document.getElementById('o' + o.c).classList.add('off');
  if (ok) { var el = document.getElementById('o' + x.t); el.classList.remove('off'); el.classList.add('ok'); zvuk(990, .2, 'triangle'); }
  else zvuk(180, .4, 'sawtooth');
  objavi();
  var p0 = P;
  za(1100, function () { if (P !== p0) return; if (ok) predaj(p.id); objavi(); za(500, function () { if (P === p0) dalje(); }); });
}
function prasak() {
  P.otvoreno = false; faza = 'tocno'; bombe++;
  var p = nadji(drzi);
  if (p) { p.bod = Math.max(0, p.bod - 300); bodovi(p); oznaka(p, '-300', 'x'); anim(p, 'tuga'); znacke('prasak'); }
  [80, 60, 45].forEach(function (f, i) { zvuk(f, .8, 'sawtooth', i * .05, .2); });
  glumi('zadirkuje', 3000); drzi = ''; objavi();
  var p0 = P;
  var tko = p ? p.ime : '';
  za(600, function () { reci(tko ? jedan(['Bum! ' + tko + ', nova frizura ti odlično stoji.', 'Bum! ' + tko + ' se dimi kao dimnjak.', tko + ', bomba te baš voli!']) : RECI.buum, function () { za(1200, function () { if (P === p0) dalje(); }); }); });
}

/* ---------- pie fight ---------- */
function gadjaj(bacac) {
  var mete = zivi().filter(function (p) { return p !== bacac; });
  if (!mete.length) return dalje();
  faza = 'gadjanje';
  P.baca = bacac.id; P.mete = mete.map(function (p) { return p.id; }); P.cilj = 0; P.koraka = 0; P.baceno = false;
  igraci.forEach(function (p) { oznaka(p, p.ispao ? 'ispao' : '', 'x'); anim(p, p === bacac ? 'slavi' : 'ceka'); });
  najaviBacaca(bacac); znacke(); objavi();
  var p0 = P;
  var korak = function () {
    if (P !== p0 || P.baceno || faza !== 'gadjanje') return;
    if (++P.koraka > 12) return baci();
    P.cilj = (P.cilj + 1) % P.mete.length; znacke(); ciljNapis(); zvuk(700, .05);
    za(+QS.korak || 900, korak);
  };
  za(1500, korak);
}
function baci() {
  if (faza !== 'gadjanje' || P.baceno) return;
  P.baceno = true;
  var m = nadji(P.mete[P.cilj]), p0 = P;
  if (m) {
    bacene++; m.pog++; anim(m, 'tuga'); znacke('pljas');
    oznaka(m, 'pogodak!', 'x');
    if (m.pog >= PITA_MAX) { m.ispao = ++redIspada; oznaka(m, 'ispao!', 'x'); energija(m); }
    zvuk(150, .25, 'sawtooth', 0, .2); zvuk(420, .15, 'triangle', .1); glumi('slavi', 2500); navijaj();
    titl(jedan(['Pljas! ' + m.ime + ' sad miriše na vaniliju.', m.ime + ', obriši naočale!', 'Ravno u nos! ' + m.ime + ', oblizni se.']));
  }
  ciljNapis(); objavi();
  za(2200, function () { if (P === p0) dalje(); });
}
function najaviBacaca(bacac) {
  var e = document.createElement('div'); e.id = 'bacac'; e.style.borderColor = HEX[bacac.boja];
  e.innerHTML = KREMA + '<b></b><span></span>';
  ui.appendChild(e);
  e.querySelector('b').textContent = bacac.ime + ' gađa!';
  ciljNapis();
}
function ciljNapis() {
  var e = document.querySelector('#bacac span'); if (!e) return;
  var m = nadji(P.mete[P.cilj]);
  e.textContent = !m ? '' : P.baceno ? 'Pogođen je ' + m.ime + ' · ' + m.pog + '. pita od ' + PITA_MAX : 'Na meti: ' + m.ime;
}
function krajPite() {
  // the last one standing; if the questions run out, the one with the fewest pies
  var zadnji = zivi().sort(function (a, b) { return a.pog - b.pog || b.bod - a.bod; })[0];
  faza = 'tocno'; P.otvoreno = false; ceka = [];
  var bn = document.getElementById('bacac'); if (bn) bn.parentNode.removeChild(bn);
  igraci.forEach(function (p) {
    var w = p === zadnji;
    if (w) p.bod += 500;
    p.ispao = 0; p.pog = 0; bodovi(p); energija(p); oznaka(p, w ? '+500' : '', 'g'); anim(p, w ? 'slavi' : 'tuga');
  });
  znacke(); fanfara(); ucinak('pljesak'); navijaj(); objavi();
  var p0 = P;
  za(3500, function () { if (P === p0) krajRunde(); });
}

/* ---------- bomb, target and cream over the characters ---------- */
var BOMBA = '<svg viewBox="0 0 100 100"><circle cx="46" cy="58" r="33" fill="#1b1b2b" stroke="#fff" stroke-width="4"/><rect x="58" y="20" width="18" height="16" rx="3" transform="rotate(40 67 28)" fill="#555a70"/><path d="M72 24q8-18 20-10" fill="none" stroke="#e8c27a" stroke-width="5"/><path class="iskra" d="M92 2l3 9 9 1-8 6 3 9-8-5-8 6 3-10-7-6 9-1z" fill="#ffe628" stroke="#ff2e88" stroke-width="2"/><circle cx="34" cy="47" r="8" fill="#fff" opacity=".5"/></svg>';
var META = '<svg viewBox="0 0 100 100" fill="none" stroke="#ff2e88" stroke-width="7"><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="16"/><path d="M50 2v26M50 72v26M2 50h26M72 50h26"/></svg>';
var KREMA = '<svg viewBox="0 0 100 100"><g fill="#fff6d8" stroke="#e0b765" stroke-width="3"><path d="M50 14c10-6 18 6 22 12 14-2 20 14 10 22 12 10 2 28-12 24 0 16-20 20-26 8-10 12-30 4-26-10-16 0-18-20-6-26-10-12 4-30 18-22 2-8 10-12 20-8z"/></g><g fill="#c98a3c"><path d="M30 30l26-6 4 12-26 6zM58 60l20-4 3 11-20 4z"/></g><g fill="#fff"><circle cx="14" cy="80" r="6"/><circle cx="90" cy="24" r="5"/><circle cx="86" cy="84" r="7"/></g></svg>';
function znacke(efekt) {
  igraci.forEach(function (p) {
    if (!p.el) return;
    p.el.classList.toggle('baca', tip() === 'pita' && faza === 'gadjanje' && P.baca === p.id);
    p.el.classList.toggle('vani', tip() === 'pita' && !!p.ispao);
    if (p.el.classList.contains('baca')) p.el.style.setProperty('--boja', HEX[p.boja]);
    var e = p.el.querySelector('.m');
    if (!e) { e = document.createElement('div'); p.el.appendChild(e); }
    var h = '', k = 'm';
    if (tip() === 'bomba') {
      if (p.id === drzi) h = BOMBA;
      else if (efekt === 'prasak' && p.tekst === '-300') { h = '<div class="bum">BUM!</div>'; k = 'm'; }
      else if (e.querySelector('.bum') && efekt !== 'prasak') h = '';
    } else if (tip() === 'pita') {
      var meta = faza === 'gadjanje' && P.mete[P.cilj] === p.id;
      if (p.pog) h = '<div class="krema' + (p.pog > 1 ? ' dvije' : '') + '">' + KREMA + '</div><div class="puta">' + p.pog + '×</div>';
      if (meta && !P.baceno) h += '<div class="meta">' + META + '</div>';
      if (faza === 'gadjanje' && P.baca === p.id) h += '<div class="pitaruka">' + KREMA + '</div><div class="baca-napis">BACA!</div>';
    }
    if (e.innerHTML !== h) e.innerHTML = h;
    e.className = k;
  });
}

function krajRunde() {
  ceka = []; drzi = '';
  if (iducaRunda() >= 0) return poredak();
  kraj();
}
function jedan(a) { return a[Math.random() * a.length | 0]; }
var niz = {}, vodi = '', potvrdaBrisanja = false;
// Zap teases by name; forms are kept gender neutral
function komentar(tocni) {
  var igraju = zivi(), niza = null;
  igraci.forEach(function (p) { niz[p.id] = tocni.indexOf(p) >= 0 ? (niz[p.id] || 0) + 1 : 0; if (niz[p.id] >= 3 && (!niza || niz[p.id] > niz[niza.id])) niza = p; });
  var prvi = ljestvica()[0], novoVodstvo = igraci.length > 1 && prvi && prvi.bod > 0 && vodi && vodi !== prvi.id;
  if (prvi && prvi.bod > 0) vodi = prvi.id;
  if (niza) return jedan([niza.ime + ' gori! Točnih zaredom: ' + niz[niza.id] + '.', 'Zovite vatrogasce, ' + niza.ime + ' je u naletu!']);
  if (novoVodstvo) return jedan(['Obrat! Sad vodi ' + prvi.ime + '.', prvi.ime + ' preuzima vrh. Hoće li potrajati?']);
  if (!tocni.length) return jedan(['Svi u krivo. Kakva složna obitelj!', 'Ništa! Čak ni moja baterija nije tako spora.', 'Tišina u studiju. Pravit ćemo se da nije bilo.']);
  if (tocni.length === igraju.length && igraju.length > 1) return jedan(['Svi točno! Očito sam vam prelagan.', 'Sve točno. Sumnjivo pametna ekipa.']);
  var spavac = igraju.filter(function (p) { return !P.odg[p.id]; })[0];
  if (spavac && Math.random() < .5) return jedan([spavac.ime + ', kviz je počeo, javi se!', spavac.ime + ', da ti donesemo jastuk?']);
  var krivi = igraju.filter(function (p) { return P.odg[p.id] && tocni.indexOf(p) < 0; });
  if (krivi.length === 1 && tocni.length > 1) return jedan([krivi[0].ime + ', hrabar odgovor. Netočan, ali hrabar.', 'Svi znaju, osim... neću prstom pokazivati, ' + krivi[0].ime + '.']);
  return jedan([tocni[0].ime + ', munjevito!', tocni[0].ime + ' ima turbo palac!', 'Bravo, ' + tocni[0].ime + '!']);
}

/* ---------- one player against the clock ---------- */
function rekord() { try { return +localStorage.getItem('zapRekord') || 0; } catch (e) { return 0; } }
function crtajSat() {
  var b = document.querySelector('.bar b'); if (b) b.style.width = Math.min(100, sat / SAT_MS * 100) + '%';
  var s = document.getElementById('sek');
  if (!s) { var bar = document.querySelector('.bar'); if (!bar) return; bar.insertAdjacentHTML('afterend', '<div id="sek" style="position:absolute;left:960px;top:376px;font-size:40px;line-height:46px;color:#ffe628;text-shadow:0 3px 8px #000"></div>'); s = document.getElementById('sek'); }
  s.textContent = Math.ceil(sat / 1000) + ' s';
}
function otkrijSat() {
  P.otvoreno = false; faza = 'tocno';
  var x = P.x, p = igraci[0], o = p && P.odg[p.id], ok = !!o && o.c === x.t;
  if (ok) { var d = 100 + Math.max(0, Math.round((8000 - o.ms) / 100)); p.bod += d; sat += 3000; oznaka(p, '+' + d); anim(p, 'slavi'); zvuk(990, .2, 'triangle'); navijaj(1200); }
  else if (p) { if (o) sat = Math.max(0, sat - 5000); oznaka(p, o ? '-5 s' : 'vrijeme!', 'x'); anim(p, 'tuga'); zvuk(180, .4, 'sawtooth'); }
  if (p) bodovi(p);
  x.o.forEach(function (q, i) { var el = document.getElementById('o' + i); if (el) el.classList.add(i === x.t ? 'ok' : 'off'); });
  crtajSat(); objavi();
  var p0 = P;
  za(1300, function () { if (P === p0) dalje(); });
}

/* ---------- family questions, kept on this TV only ---------- */
function obitelj() {
  try { var a = JSON.parse(localStorage.getItem('zapObitelj') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function dodajObiteljsko(m, p) {
  var cist = function (s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n); };
  var q = cist(m.q, 110), o = (Array.isArray(m.o) ? m.o : []).slice(0, 4).map(function (s) { return cist(s, 30); });
  if (!q || o.length !== 4 || o.some(function (s, i) { return !s || o.indexOf(s) !== i; })) return;
  var a = obitelj();
  if (a.length >= 200 || a.some(function (x) { return x[0] === q; })) return;
  a.push([q].concat(o));
  try { localStorage.setItem('zapObitelj', JSON.stringify(a)); } catch (e) { return; }
  oznaka(p, 'novo pitanje!', 'g'); zvuk(880, .15, 'triangle'); objavi();
}

function svi() {
  if (tip() === 'prijatelj' && P.prijatelj) return !!P.odg[P.prijatelj];
  var a = igraci.filter(function (p) { return !p.ispao && p.ziv > Date.now() - 12000; });
  return a.length > 0 && a.every(function (p) { return P.odg[p.id]; });
}
function otkrij() {
  if (!P.otvoreno) return;
  if (NOVE[tip()] && NOVE[tip()].otkrij) return NOVE[tip()].otkrij();
  if (tip() === 'bomba') return otkrijBombu();
  if (tip() === 'sat') return otkrijSat();
  P.otvoreno = false; faza = 'tocno';
  var x = P.x, tocni = igraci.filter(function (p) { return P.odg[p.id] && P.odg[p.id].c === x.t; });
  tocni.sort(function (a, b) { return P.odg[a.id].ms - P.odg[b.id].ms; });
  igraci.forEach(function (p) {
    var o = P.odg[p.id], i = tocni.indexOf(p), d = i < 0 ? 0 : RUNDE[runda].kljuc === 'skupljanje' ? 250 : [400, 300, 200, 100][i] || 100;
    if (tip() === 'pita') {
      if (p.ispao) return;
      // a wrong or missing answer costs points; never below zero
      if (i < 0) { p.bod = Math.max(0, p.bod - 200); bodovi(p); }
      oznaka(p, i === 0 ? 'najbrži!' : i > 0 ? 'točno' : '-200', i === 0 ? 'g' : i > 0 ? '' : 'x');
      return anim(p, i >= 0 ? 'slavi' : 'tuga');
    }
    var finale = RUNDE[runda].finale;
    if (finale) {
      if (p.ispao) return;
      d = 0;
      if (i === 0) p.h = Math.min(FINALE_MAX, p.h + 5);
      else if (o && i < 0) p.h = Math.max(0, p.h - 8);
    }
    p.bod += d; bodovi(p); energija(p);
    if (i >= 0) { oznaka(p, finale ? (i === 0 ? '+5 s' : 'točno') : '+' + d); anim(p, 'slavi'); }
    else { oznaka(p, o ? (finale ? '−8 s' : 'ABCD'[o.c] + ' ✗') : 'bez odgovora', 'x'); anim(p, 'tuga'); }
  });
  x.o.forEach(function (o, i) { document.getElementById('o' + i).classList.add(i === x.t ? 'ok' : 'off'); });
  var bar = document.querySelector('.bar');
  if (bar && x.obj) { bar.className = 'obj'; bar.textContent = x.obj; }
  if (tocni.length) fanfara(); else { zvuk(180, .5, 'sawtooth'); zvuk(130, .6, 'sawtooth', .18); }
  if (RUNDE[runda].finale) izbaciPotonule();
  var ispali = RUNDE[runda].finale && redIspada > P.bilo;
  var rijec = komentar(tocni);
  if (tocni.length) navijaj(); if (tocni.length > 1 && tocni.length === zivi().length) ucinak('pljesak', .5);
  glumi(tocni.length ? 'slavi' : 'zadirkuje', 4000);
  objavi();
  if (tip() === 'pita') { var p0 = P; za(2200, function () { if (P !== p0) return; if (tocni.length) gadjaj(tocni[0]); else dalje(); }); return; }
  za(700, function () { reci(ispali ? RECI.ispao : rijec, function () { za(x.obj ? 3500 : 1800, dalje); }); });
}
function izbaciPotonule() {
  var zivi = igraci.filter(function (p) { return !p.ispao; });
  var tonu = zivi.filter(function (p) { return p.h <= 0; });
  // if everybody sinks at once, the one with most points stays up
  if (tonu.length && tonu.length === zivi.length) tonu = tonu.sort(function (a, b) { return b.bod - a.bod; }).slice(1);
  if (tonu.length) redIspada++;
  tonu.forEach(function (p) {
    // first one out loses 500 points, the second 400, and so on
    var kazna = Math.max(100, 600 - 100 * redIspada);
    p.ispao = redIspada; p.h = 0; p.bod = Math.max(0, p.bod - kazna); bodovi(p); oznaka(p, 'ispao −' + kazna, 'x'); anim(p, 'tuga'); energija(p);
  });
  return tonu.length;
}
function dalje() {
  br++;
  if (tip() === 'sat') return sat <= 0 ? kraj() : pitanje();
  if (tip() === 'bomba') {
    // the questions of a round never run out before the third bomb
    if (bombe >= 3 || (igraci.length < 2)) return krajRunde();
    return pitanje();
  }
  // the round runs until one is left; the question limit only matters if hardly anyone answers
  if (tip() === 'pita') return zivi().length <= 1 || br >= RUNDE[runda].n ? krajPite() : pitanje();
  if (RUNDE[runda].finale) return zivi().length <= 1 || br >= RUNDE[runda].n ? kraj() : pitanje();
  if (br < RUNDE[runda].n) return pitanje();
  krajRunde();
}
// most points wins; whoever lasted longer in the finale is ahead on a tie
function mjesto(p) { return p.bod * 100000 + (finaleIgrano ? (p.ispao || 99) * 100 + (p.h || 0) : 0); }
function ljestvica() { return igraci.slice().sort(function (a, b) { return mjesto(b) - mjesto(a) || b.bod - a.bod; }); }
function redovi(top) {
  var h = '';
  ljestvica().forEach(function (p, i) {
    var dva = igraci.length > 4;
    h += '<div class="red" style="top:' + (top + (dva ? i % 4 : i) * 62) + 'px;' + (dva ? 'left:' + (i < 4 ? 130 : 660) + 'px;width:490px;' : '') + 'border-color:' + HEX[p.boja] + '">' + (i + 1) + '. <span data-ime="' + i + '"></span><b>' + p.bod + '</b></div>';
  });
  return h;
}
function imena() { ljestvica().forEach(function (p, i) { var e = ui.querySelector('[data-ime="' + i + '"]'); if (e) e.textContent = p.ime; }); }
function poredak() {
  igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); });
  ekran('poredak', '<div class="c" style="top:40px;font-size:56px">Poredak</div>' + redovi(130) + IZBORNIK, true); imena();
  ucinak('pljesak', .5); navijaj();
  var l = ljestvica(), z = l[l.length - 1];
  reci(l.length > 1 ? jedan([l[0].ime + ' vodi, ostali u potjeru!', z.ime + ', sad je pravo vrijeme za čudo.', l[0].ime + ' se već smješka. Prerano?']) : RECI.poredak, function () { za(3500, novaRunda); });
}
function novaRunda() { utihni(); var j = iducaRunda(); if (j < 0) return kraj(); runda = j; najava(); }
function preskoci() {
  utihni();
  if (faza === 'najava') { ceka = []; pitanje(); }
  else if (uRundi()) { ceka = []; P.otvoreno = false; if (tip() === 'bomba') { bombe++; drzi = ''; } dalje(); }
  else if (faza === 'poredak') { ceka = []; novaRunda(); }
}
function kraj() {
  utihni();
  var l = ljestvica(), prvi = l.filter(function (p) { return mjesto(p) === mjesto(l[0]); });
  igraci.forEach(function (p) { var w = prvi.indexOf(p) >= 0; oznaka(p, w ? 'POBJEDA!' : '', 'g'); anim(p, w ? 'slavi' : 'tuga'); });
  ekran('kraj', '<div class="c logo" style="top:36px;font-size:74px" id="pob"></div>' + redovi(132) + '', true); imena();
  document.getElementById('pob').textContent = prvi.map(function (p) { return p.ime; }).join(' i ');
  if (duljina !== 2) primi();
  ui.insertAdjacentHTML('beforeend', gumb('ponovno', 'Igraj ponovno', 'left:16px;top:10px;width:260px;height:56px;line-height:48px') + gumb('drugi', 'Drugi kviz', 'left:16px;top:74px;width:260px;height:56px;line-height:48px') + gumb('postavke', 'Postavke', 'left:970px;top:10px;width:230px;height:56px;line-height:48px'));
  fokus('ponovno'); crtajLikove();
  ucinak('bubanj'); za(1200, function () { ucinak('pljesak'); fanfara(); }); navijaj(9000); glumi('slavi', 8000);
  if (duljina === 2) {
    var bio = rekord(), novi = l[0].bod > bio;
    if (novi) { try { localStorage.setItem('zapRekord', l[0].bod); } catch (e) {} }
    document.getElementById('pob').textContent = novi ? 'Novi rekord: ' + l[0].bod + '!' : l[0].ime + ': ' + l[0].bod + ' (rekord ' + bio + ')';
  }
  za(900, function () { zap('kraj'); });
}

/* ---------- messages ---------- */
function objavi() {
  if (!veza) return;
  var stanjeIgre = {
    e: sesija, s: ++rbr, tip: P && uRundi() ? tip() : '', drzi: tip() === 'bomba' && uRundi() ? drzi : '', baca: faza === 'gadjanje' && !P.baceno ? P.baca : '', ispali: uFinalu() || (tip() === 'pita' && uRundi()) ? igraci.filter(function (p) { return p.ispao; }).map(function (p) { return p.id; }) : [], cekaju: cekaju.map(function (p) { return p.id; }), izbaceni: izbaceni, obitelj: obitelj().length,
    f: faza, q: P ? P.broj : 0, open: !!(P && P.otvoreno), pauza: pauza, t: P && faza === 'tocno' ? P.x.t : -1,
    igraci: igraci.map(function (p) { return { id: p.id, ime: p.ime, boja: p.boja, bod: p.bod, odg: P && P.odg[p.id] ? P.odg[p.id].c : -1 }; })
  };
  if (P && uRundi() && NOVE[tip()] && NOVE[tip()].stanje) NOVE[tip()].stanje(stanjeIgre);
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
      if (svih.length >= MAX) return;
      var boja = m.boja % MAX || 0;
      while (svih.some(function (x) { return x.boja === boja; })) boja = (boja + 1) % MAX;
      p = { id: m.id, ime: String(m.ime || 'Igrač').slice(0, 10), boja: boja, bod: 0, anim: 'ceka', f: 0 };
      // late players join between rounds
      if (uRundi() || uFinalu() || (uIgri() && faza !== 'poredak' && tip()) || (uIgri() && duljina === 2)) cekaju.push(p);
      else { igraci.push(p); crtajLikove(); stanjePrijave(); }
      zujalica(p);
    }
    p.ziv = Date.now(); objavi(); return;
  }
  if (!p) return;
  p.ziv = Date.now();
  if (P && uRundi() && NOVE[tip()] && NOVE[tip()].poruka && NOVE[tip()].poruka(p, m)) return;
  if (m.vrsta === 'tipkalo' && (faza === 'prijava' || faza === 'kraj')) { anim(p, 'stisce'); zujalica(p); }
  if (m.vrsta === 'pitanje' && (faza === 'prijava' || faza === 'tema' || faza === 'duljina')) dodajObiteljsko(m, p);
  if (m.vrsta === 'tipkalo' && faza === 'gadjanje' && !pauza && p.id === P.baca && P.koraka > 0) baci();
  if (m.vrsta === 'odg' && faza === 'pitanje' && P.otvoreno && !pauza && m.q === P.broj && !P.odg[p.id] && !p.ispao && (tip() !== 'bomba' || p.id === drzi) && m.c >= 0 && m.c < 4) {
    P.odg[p.id] = { c: m.c | 0, ms: +m.ms || 1e9 };
    anim(p, 'stisce'); oznaka(p, 'odgovorio', 'g'); zujalica(p); objavi();
  }
}
var stanje = function (ok, i) { spojen = ok; broker = i; if (faza === 'prijava') prijava(); };
veza = spoji(0, 'zapkviz/' + kod + '/p', poruka, stanje);
izravna = izravnoTV(kod, poruka);
setInterval(objavi, 1500);

/* ---------- menus ---------- */
function uIgri() { return faza === 'najava' || uRundi() || faza === 'poredak'; }
function izbornik(vrsta) {
  var staro = document.getElementById('meni'), prije = meni;
  if (staro) S.removeChild(staro);
  meni = vrsta; pauza = !!vrsta && uIgri();
  if (pauza) { odbrojavaj(0); usuti(); }
  if (!vrsta) { fok = ''; fokus(uIgri() ? 'izbornik' : ''); objavi(); return; }
  var st = [], naslovM = '';
  if (vrsta === 'pauza') {
    naslovM = 'Pauza';
    st = [['nastavi', 'Nastavi'], ['preskoci', faza === 'pitanje' ? 'Preskoči pitanje' : 'Preskoči'], ['postavke', 'Postavke'], ['zaslon', jePuni() ? 'Isključi cijeli zaslon' : 'Cijeli zaslon'], ['drugi', 'Izađi na odabir kviza']];
  } else if (vrsta === 'postavke') {
    naslovM = 'Postavke';
    st = [['vrijeme', 'Vrijeme za odgovor: ' + post.vrijeme + ' s'], ['zvuk', 'Zvučni efekti: ' + (post.zvuk ? 'da' : 'ne')], ['glazba', 'Glazba: ' + (post.glazba ? 'da' : 'ne')], 
      ['glas', 'Glas voditelja: ' + (!post.glas ? 'ne' : hrGlas() ? 'hrvatski' : 'zapski')], ['titlovi', 'Titlovi: ' + (post.titlovi ? 'da' : 'ne')],
      ['auto', 'Samostalno kruženje: ' + (post.auto ? 'uključeno' : 'isključeno')], ['obrisi', potvrdaBrisanja ? 'Sigurno obrisati? Pritisni opet' : 'Obriši obiteljska pitanja (' + obitelj().length + ')'], ['izbaci', 'Izbaci igrača'], ['zatvori', 'Natrag']];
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
  if (drzi === p.id) drzi = igraci.length ? igraci[0].id : '';
  if (faza === 'gadjanje' && !P.baceno && (P.baca === p.id || P.mete.indexOf(p.id) >= 0)) { P.baceno = true; var p0 = P; za(500, function () { if (P === p0) dalje(); }); }
  if (faza === 'biraj' && P.odabrano) { P.mete = P.mete.filter(function (x) { return x !== p.id; }); if (P.bira === p.id || !P.mete.length) { P.odabrano = null; var p1 = P; za(500, function () { if (P === p1) dalje(); }); } }
  crtajLikove(); stanjePrijave();
  if (!igraci.length && !cekaju.length && uIgri()) return izadji();
  izbornik('izbaci');
}
function izadji() { izbornik(null); utihni(); ceka = []; P = null; primi(); igraci.forEach(function (p) { oznaka(p, ''); anim(p, 'ceka'); }); tema(); }
function natragIzPostavki() { if (uIgri()) izbornik('pauza'); else { izbornik(null); if (faza === 'naslov') stanjeDaljinskog(); } }

/* ---------- remote control ---------- */
function radnja(a) {
  if (a !== 'obrisi') potvrdaBrisanja = false;
  if (a === 'igraj') { fanfara(); tema(); zap('uvod', function () { if (faza === 'tema') zap('kviz'); }); }
  else if (a.indexOf('tema') === 0) {
    var br_ = obitelj().length;
    if (+a.slice(4) === 6 && br_ < OBITELJ_MIN) { document.getElementById('napomena').textContent = 'Obiteljska pitanja dodajete mobitelom u predvorju bilo kojeg kviza. Ima ih ' + br_ + ', treba barem ' + OBITELJ_MIN + '.'; return; }
    n = +a.slice(4); odabirDuljine();
  }
  else if (a === 'obrisi') {
    if (potvrdaBrisanja) { potvrdaBrisanja = false; try { localStorage.removeItem('zapObitelj'); } catch (e) {} if (n === 6) n = 5; } else potvrdaBrisanja = true;
    izbornik('postavke');
  }
  else if (a.indexOf('duljina') === 0) { duljina = +a.slice(7); if (duljina === 4) { izborRundi(); fokus('r0'); } else { prijava(); zap('prijava'); } }
  else if (/^r\d+$/.test(a)) { var k = RUNDE[+a.slice(1)].kljuc, j = post.izbor.indexOf(k); if (j < 0) post.izbor.push(k); else post.izbor.splice(j, 1); spremi(); izborRundi(); fokus(a); }
  else if (a === 'dalje') { if (post.izbor.length) { prijava(); zap('prijava'); } else document.getElementById('napomena').textContent = 'Odaberite barem jednu rundu.'; }
  else if (a === 'pocni') { if (igraci.length) pocni(); }
  else if (a === 'ponovno') pocni();
  else if (a === 'drugi') izadji();
  else if (a === 'zaslon') { bezPunog = jePuni(); puniZaslon(!jePuni()); }
  else if (a === 'izbornik') izbornik('pauza');
  else if (a === 'nastavi') izbornik(null);
  else if (a === 'preskoci') { izbornik(null); preskoci(); }
  else if (a === 'postavke') izbornik('postavke');
  else if (a === 'vrijeme') { var v = [10, 15, 20, 30]; post.vrijeme = v[(v.indexOf(post.vrijeme) + 1) % 4]; spremi(); izbornik('postavke'); }
  else if (a === 'zvuk') { post.zvuk = !post.zvuk; spremi(); izbornik('postavke'); }
  else if (a === 'glazba' || a === 'glas' || a === 'titlovi') { post[a] = !post[a]; spremi(); if (a === 'glas') { usuti(); } svira(); izbornik('postavke'); }
  else if (a === 'auto') { post.auto = !post.auto; spremi(); izbornik('postavke'); }
  else if (a === 'izbaci') izbornik('izbaci');
  else if (a.indexOf('van') === 0) izbaci(+a.slice(3));
  else if (a === 'zatvori') { if (meni === 'izbaci') izbornik('postavke'); else natragIzPostavki(); }
  else if (a === 'natrag') natrag();
}
var bezPunog = false;
function jePuni() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function puniZaslon(da) {
  var el = document.documentElement;
  var fn = da ? el.requestFullscreen || el.webkitRequestFullscreen : document.exitFullscreen || document.webkitExitFullscreen;
  if (fn) { try { var r = fn.call(da ? el : document); if (r && r.catch) r.catch(function () {}); } catch (er) {} }
}
function ikonaZaslona() { document.getElementById('zaslon').classList.toggle('puni', jePuni()); }
addEventListener('fullscreenchange', ikonaZaslona); addEventListener('webkitfullscreenchange', ikonaZaslona);
function aktiviraj(e) {
  // some TVs send both a key press and a click for one OK
  if (Date.now() - zadnjaAkcija < 350) return;
  zadnjaAkcija = Date.now();
  // some TV browsers turn Back into page navigation instead of a key press
  if (!history.state) history.pushState(1, '');
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (er) {} }
  if (AC && AC.resume) AC.resume();
  svira(); ['glazba', 'bomba', 'odbrojavanje', 'pljesak', 'bubanj', 'gong'].forEach(function (i) { ucitaj(i); });
  if (faza === 'naslov' && !meni && !bezPunog && !(e && e.getAttribute('data-a') === 'zaslon')) puniZaslon(true);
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
  else if (faza === 'izbor') odabirDuljine();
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
ikonaZaslona();
addEventListener('popstate', function () { if (faza !== 'naslov' || meni) { history.pushState(1, ''); natrag(); } });
naslov();

// Looks only: watches the game and dresses the stage. Nothing here changes scores or timing.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var ZNAK = [
    // chequer, ball, note, bulb, clapperboard
    'M1 1h7v7H1zM15 1h7v7h-7zM8 8h7v7H8zM1 15h7v7H1zM15 15h7v7h-7z',
    'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 6l4.8 3.5-1.8 5.6H9l-1.8-5.6z',
    'M9 3l12-2v14.5a3.5 3.5 0 1 1-2-3.2V6.4L11 7.8v10.7a3.5 3.5 0 1 1-2-3.2z',
    'M12 1a7.5 7.5 0 0 0-4 13.9V18h8v-3.1A7.5 7.5 0 0 0 12 1zM8.5 19.5h7V21h-7zM10 22h4v1.5h-4z',
    'M2 9h20v13H2zM2 3l19-2 .5 5-19 2z'
  ];
  var S = document.getElementById('S'), pub = document.getElementById('publika');
  function el(id, prije) { var e = document.createElement('div'); e.id = id; S.insertBefore(e, prije); return e; }
  var tema = el('tema', pub), svj = el('svjetla', document.getElementById('veo'));
  var h = '<u style="left:150px"></u><u style="left:940px;animation-delay:-2.2s;animation-duration:5.5s"></u>';
  for (var i = 0; i < 16; i++) h += '<s style="left:' + (30 + i * 79 + (i * 37) % 40) + 'px;top:' + (420 + (i * 53) % 130) + 'px;animation-delay:-' + ((i * 7) % 26) / 10 + 's"></s>';
  svj.innerHTML = h;

  var zadnjaTema = -1;
  function postaviTemu(t) {
    if (t === zadnjaTema) return;
    zadnjaTema = t; S.className = t < 0 ? '' : 't' + t; tema.innerHTML = '';
    if (t < 0) return;
    for (var i = 0; i < 12; i++) {
      var s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', ZNAK[t === 5 ? i % 5 : t]); s.appendChild(p);
      s.style.left = (20 + i * 108) + 'px'; s.style.top = (20 + (i * 97) % 300) + 'px'; s.style.animationDelay = '-' + (i * 13 % 70) / 10 + 's';
      tema.appendChild(s);
    }
  }
  function ukloni(e) { if (e.parentNode) e.parentNode.removeChild(e); }
  function konfeti(x, w, kom) {
    var k = document.createElement('div'); k.className = 'konfeti';
    var h = '';
    for (var i = 0; i < kom; i++) h += '<s style="left:' + (x + Math.random() * w | 0) + 'px;background:' + HEX[i % 8] + ';animation-delay:' + (Math.random() * .7).toFixed(2) + 's"></s>';
    k.innerHTML = h; S.appendChild(k); setTimeout(function () { ukloni(k); }, 3400);
  }
  function kadar(id, html, ms) {
    var k = document.createElement('div'); k.className = 'kadar'; k.id = id; k.innerHTML = html;
    S.appendChild(k); setTimeout(function () { ukloni(k); }, ms); return k;
  }
  var bila = '', biloSlavlje = '';
  setInterval(function () {
    postaviTemu(faza === 'naslov' || faza === 'tema' ? -1 : n);
    var sada = faza + ' ' + runda;
    if (sada !== bila) {
      bila = sada;
      ['najava-rez', 'pobjednik'].forEach(function (id) { var e = document.getElementById(id); if (e) ukloni(e); });
      if (faza === 'najava') kadar('najava-rez', '<div></div><b>' + RUNDE[runda].ime + '</b><span class="zapc"></span>', 1500);
      if (faza === 'poredak' && igraci.length > 1) {
        var p = igraci.slice().sort(function (a, b) { return b.bod - a.bod; });
        if (p[0].bod > p[1].bod) {
          var k = kadar('pobjednik', '<i></i><div class="s"></div><span class="zapc"></span><b></b>', 3200);
          k.querySelector('.s').style.cssText = 'background-image:url(a/' + BOJE[p[0].boja] + '.webp?v=6);background-position:-1400px -315px';
          k.querySelector('b').textContent = 'Vodi ' + p[0].ime + '!';
          konfeti(140, 1000, 40);
        }
      }
    }
    // a two-line answer bar pushes Zap's speech bubble down
    var traka = document.querySelector('.obj');
    if (traka) traka.style.fontSize = traka.textContent.length > 85 ? '26px' : '';
    document.getElementById('titlovi').style.top = traka && traka.offsetHeight > 60 ? (traka.offsetTop + traka.offsetHeight + 8) + 'px' : '';
    var tocno = faza === 'tocno', pogodili = [];
    igraci.forEach(function (p) {
      if (!p.el) return;
      p.el.style.setProperty('--boja', HEX[p.boja]);
      var z = tocno && p.el.querySelector('.d span'), c = z ? z.className : null;
      p.el.classList.toggle('hit', c === '');
      p.el.classList.toggle('miss', c === 'x');
      p.el.classList.toggle('fokus', faza === 'biraj' && !!P && p.id === P.bira);
      if (c === '') pogodili.push(p);
    });
    var kljuc = tocno && P ? runda + ' ' + br : '';
    if (pogodili.length && kljuc !== biloSlavlje) {
      biloSlavlje = kljuc;
      var x = pogodili[0].el.offsetLeft;
      konfeti(x + 20, 240, 22);
    }
  }, 120);
})();

// Zap never just stands: he dances in the menus, leans in on questions, panics near the end and celebrates.
(function () {
  var z = document.getElementById('zap'), tijelo = z.firstChild;
  for (var i = 0; i < 4; i++) { var u = document.createElement('u'); u.style.animationDelay = '-' + i + 's'; z.appendChild(u); }
  function k(popis) { return popis.map(function (t) { return { transform: t }; }); }
  var POTEZI = {
    ples: [k(['rotate(0)', 'translateX(-34px) rotate(-12deg)', 'translateX(0) translateY(-22px)', 'translateX(34px) rotate(12deg)', 'rotate(0)']), 900, 3],
    poskok: [k(['none', 'scale(1.12,.86)', 'translateY(-70px) scale(.94,1.08)', 'scale(1.1,.9)', 'none']), 620, 2],
    vrtnja: [k(['rotate(0) scale(1)', 'translateY(-50px) rotate(180deg) scale(.9)', 'rotate(360deg) scale(1)']), 900, 1],
    okret: [k(['scaleX(1)', 'scaleX(-1) translateY(-30px)', 'scaleX(1)']), 700, 2],
    lebdi: [k(['none', 'translate(50px,-40px) rotate(8deg)', 'translate(10px,-70px)', 'translate(-30px,-30px) rotate(-8deg)', 'none']), 2200, 1],
    nagni: [k(['none', 'translateX(44px) rotate(15deg) scale(1.08)', 'translateX(44px) rotate(15deg) scale(1.08)', 'none']), 1500, 1],
    kimaj: [k(['none', 'translateY(14px) rotate(5deg)', 'none']), 420, 4],
    drhti: [k(['translateX(-7px) rotate(-3deg)', 'translateX(7px) rotate(3deg)']), 90, 6],
    slavlje: [k(['none', 'translateY(-90px) rotate(-18deg) scale(1.15)', 'translateY(0) scale(1.15,.85)', 'translateY(-90px) rotate(18deg) scale(1.15)', 'none']), 900, 2],
    klonuo: [k(['none', 'translateY(34px) rotate(-18deg) scale(1.04,.9)', 'translateY(34px) rotate(-18deg) scale(1.04,.9)', 'none']), 1900, 1]
  };
  function potez(ime) {
    if (!tijelo.animate) return;
    var p = POTEZI[ime];
    tijelo.animate(p[0], { duration: p[1], iterations: p[2], easing: 'ease-in-out' });
  }
  var iduci = 0, stanje = '', zadnji = '';
  function odaberi(popis) {
    var m; do m = popis[Math.random() * popis.length | 0]; while (popis.length > 1 && m === zadnji);
    zadnji = m; return m;
  }
  setInterval(function () {
    if (pauza) return;
    var sad = Date.now(), nervozan = !!document.querySelector('#odbroj.hitno');
    z.classList.toggle('nervozan', nervozan);
    var s = faza + ' ' + runda + ' ' + br;
    if (s !== stanje) {
      stanje = s; iduci = sad + 1600;
      if (faza === 'pitanje') potez('nagni');
      else if (faza === 'tocno') {
        var netko = igraci.some(function (p) { var e = p.el && p.el.querySelector('.d span'); return e && !e.className; });
        potez(netko ? 'slavlje' : 'klonuo');
      } else if (faza === 'biraj') potez('poskok');
      else potez(odaberi(['vrtnja', 'poskok', 'slavlje']));
      return;
    }
    if (nervozan) { potez('drhti'); return; }
    if (sad < iduci) return;
    var mirno = faza === 'pitanje' || faza === 'tocno';
    potez(odaberi(mirno ? ['kimaj', 'nagni', 'poskok'] : ['ples', 'ples', 'poskok', 'vrtnja', 'okret', 'lebdi']));
    iduci = sad + (mirno ? 3200 : 2600) + Math.random() * 1600;
  }, 500);
})();

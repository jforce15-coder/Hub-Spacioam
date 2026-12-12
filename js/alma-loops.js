/* LOOPS DEL TEMA (Juan, 10-dic-2026, banco «Loops del tema»: «Me gustaría que usáramos A durante el día y a partir de las
   7:00 p.m. debería usarse C, geometría»). En la ventana de arriba de la roca (js/alma-bento.js, .gv) ya no sale un GIF de
   película del tema: sale un loop nuestro, hecho en código, uno por tema (las llaves de GIF_TEMAS_ en apps-script/gif.js).
   Los GIF quedan solo para las bromas de Alma (js/alma-gif.js).
   · Copia del prototipo elegido (temas, colores, tiempos): cada tema es una lista de figuras en un lienzo de 300 × 200 que
     depende solo de la fase p (0 a 1); en p = 1 todo vuelve a donde estaba en p = 0 (sin salto). Cada vuelta dura T = 6 s.
   · El estilo según la hora del aparato (loopEstilo, la ÚNICA que decide): A · Papel recortado de las 6:00 a las 18:59
     (12 cuadros por segundo, bordes de tijera, sombra de papel) y C · Geometría desde las 19:00 hasta las 5:59 (formas
     planas sobre tinta, a 60 cuadros). Lo revisa .github/loops-tema.js.
   · Liviano (iPhone y iPad): UN solo bucle de animación para todos los loops a la vista, que se apaga solo cuando no queda
     ninguno (o la página se esconde); el papel solo pinta cuando cambia su cuadro (12 por segundo); el lienzo a lo más 2×.
   · Reducir movimiento: un cuadro quieto (el «quieto» de cada tema), sin bucle.
   Sin imágenes ni nada de fuera.
   API: AlmaLoops.poner(canvas, tema) · quitar(canvas) · estilo(fecha?) · loopEstilo(hora) · pintar(canvas, estilo, tema, p)
        · temas() · nombre(k) · T · figuras(k, p) y quieto(k) (pruebas) */
(function (W) {
  "use strict";
  if (W.AlmaLoops) return;
  /* La hora del estilo: A de día; C desde las 19:00 (hora del aparato) hasta las 6:00. */
  function loopEstilo(hora) { var h = Math.floor(+hora); return h >= 19 || h < 6 ? "C" : "A"; }
  var TAU = Math.PI * 2, T = 6;   // segundos por vuelta
  var cl = function (x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.max(a, Math.min(b, x)); };
  var seg = function (p, a, b) { return cl((p - a) / (b - a)); };
  var ss = function (a, b, x) { var t = seg(x, a, b); return t * t * (3 - 2 * t); };
  var eo = function (t) { return 1 - Math.pow(1 - t, 3); };
  var eio = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var back = function (t) { if (t <= 0) return 0; if (t >= 1) return 1; var c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  var sw = function (p, k, ph) { return Math.sin(TAU * (k * p + (ph || 0))); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var frac = function (x) { return x - Math.floor(x); };
  var bump = function (p, a, b) { var t = seg(p, a, b); return t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0; };

  /* ── Formas (listas de puntos) ── */
  function rrect(x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); var pts = [], n = r > 0 ? 5 : 0;
    [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]].forEach(function (c) {
      for (var i = 0; i <= n; i++) { var a = c[2] + (n ? i / n : 0) * Math.PI / 2; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
    });
    return pts;
  }
  function circ(cx, cy, r, n) { n = n || Math.max(10, Math.round(r * 1.2)); var pts = []; for (var i = 0; i < n; i++) { var a = i / n * TAU; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pts; }
  function estrella(cx, cy, R, r, n, rot) { var pts = []; for (var i = 0; i < n * 2; i++) { var a = (rot || 0) - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; pts.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return pts; }
  function corazon(cx, cy, s) { var pts = []; for (var i = 0; i < 32; i++) { var t = i / 32 * TAU, x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push([cx + x * s, cy - y * s]); } return pts; }
  function engrane(cx, cy, R, dientes, rot) {
    var pts = [], hd = R * .2, n = dientes;
    for (var i = 0; i < n; i++) {
      var a = rot + i / n * TAU, d = TAU / n;
      [[-.5, R - hd], [-.28, R + hd * .9], [.02, R + hd * .9], [.24, R - hd]].forEach(function (q) { var aa = a + q[0] * d; pts.push([cx + q[1] * Math.cos(aa), cy + q[1] * Math.sin(aa)]); });
    }
    return pts;
  }
  function luna(cx, cy, R) {   // creciente: el borde de fuera que no tapa el círculo de dentro, y el borde de dentro
    var ix = cx + R * .48, iy = cy - R * .28, ir = R * .84, N = 120, fuera = [], dentro = [], i;
    for (i = 0; i < N; i++) { var a = i / N * TAU, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); fuera.push([x, y, Math.hypot(x - ix, y - iy) > ir]); }
    var k = 0; while (k < N && !(fuera[k][2] && !fuera[(k + N - 1) % N][2])) k++;
    var arco = []; for (i = 0; i < N; i++) { var q = fuera[(k + i) % N]; if (!q[2]) break; arco.push([q[0], q[1]]); }
    for (i = 0; i < N; i++) { var b = i / N * TAU, x2 = ix + ir * Math.cos(b), y2 = iy + ir * Math.sin(b); if (Math.hypot(x2 - cx, y2 - cy) < R) dentro.push([x2, y2]); }
    /* el arco de dentro va del final del de fuera a su comienzo */
    var fin = arco[arco.length - 1], j0 = 0, mejor = 1e9; dentro.forEach(function (q, j) { var dd = Math.hypot(q[0] - fin[0], q[1] - fin[1]); if (dd < mejor) { mejor = dd; j0 = j; } });
    var M = dentro.length, A = [], B = []; for (i = 0; i < M; i++) { A.push(dentro[(j0 + i) % M]); B.push(dentro[(j0 - i + M) % M]); }
    var ini = arco[0], camino = Math.hypot(A[M - 1][0] - ini[0], A[M - 1][1] - ini[1]) < Math.hypot(B[M - 1][0] - ini[0], B[M - 1][1] - ini[1]) ? A : B;
    /* solo los puntos de dentro en orden continuo (los que siguen al vecino) */
    var res = [], prev = fin; camino.forEach(function (q) { if (Math.hypot(q[0] - prev[0], q[1] - prev[1]) < R * .25) { res.push(q); prev = q; } });
    return arco.concat(res);
  }
  function tf(pts, o) {
    var c = Math.cos(o.r || 0), s = Math.sin(o.r || 0), sx = (o.sx === undefined ? 1 : o.sx) * (o.s === undefined ? 1 : o.s), sy = (o.sy === undefined ? 1 : o.sy) * (o.s === undefined ? 1 : o.s);
    var ox = o.ox || 0, oy = o.oy || 0, x = o.x || 0, y = o.y || 0;
    return pts.map(function (q) { var dx = (q[0] - ox) * sx, dy = (q[1] - oy) * sy; return [ox + x + dx * c - dy * s, oy + y + dx * s + dy * c]; });
  }
  function recortar(pts, f) {   // la parte de una línea abierta hasta la fracción f de su largo
    if (f >= 1) return pts; if (f <= 0) return [];
    var L = 0, i, d = []; for (i = 1; i < pts.length; i++) { d.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); L += d[i - 1]; }
    var meta = L * f, out = [pts[0]], acc = 0;
    for (i = 1; i < pts.length; i++) { if (acc + d[i - 1] >= meta) { var t = (meta - acc) / (d[i - 1] || 1); out.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]); return out; } acc += d[i - 1]; out.push(pts[i]); }
    return out;
  }
  var F = function (pts, c) { return { p: pts, c: c }; };              // figura cerrada
  var L = function (pts, c, w) { return { p: pts, c: c, w: w || 3, abierta: true }; };   // línea
  var G = 170;   // el piso

  /* ── Los temas (las llaves de GIF_TEMAS_ en apps-script/gif.js) ── */
  function maleta(x, y, s, r) {
    var o = { x: x, y: y, s: s, r: r || 0 };
    return [F(tf(rrect(-26, -38, 52, 38, 7), o), 'peach'), F(tf(rrect(-26, -24, 52, 7, 0), o), 'light'),
      L(tf([[-9, -38], [-9, -50], [9, -50], [9, -38]], o), 'ink', 3.5), F(tf(circ(-15, 2, 4.5, 10), o), 'ink'), F(tf(circ(15, 2, 4.5, 10), o), 'ink')];
  }
  function puerta(x, abre, piso) {
    var w = 60, ancho = w * (1 - .82 * abre), l = [];
    l.push(F(rrect(x - 4, 62, w + 8, G - 62, 5), 'ink'));
    l.push(F(rrect(x, 66, w, G - 66, 2), 'soft'));
    if (abre > 0) l.push(F([[x, G], [x + w, G], [x + w + 26 * abre, G + 24 * abre], [x - 26 * abre, G + 24 * abre]], 'soft'));
    l.push(F(rrect(x, 66, ancho, G - 66, 2), 'light'));
    if (ancho > 26) l.push(F(circ(x + ancho - 9, 120, 3.6, 10), 'ink'));
    if (piso) l.push(L([[16, G], [284, G]], 'ink', 3));
    return l;
  }
  function nube(x, y, s) { return [F(circ(x - 14 * s, y + 3 * s, 11 * s), 'light'), F(circ(x + 2 * s, y - 4 * s, 15 * s), 'light'), F(circ(x + 18 * s, y + 4 * s, 10 * s), 'light'), F(rrect(x - 24 * s, y + 2 * s, 52 * s, 12 * s, 6 * s), 'light')]; }
  function chispa(x, y, s, rot) { return F(estrella(x, y, 10 * s, 3 * s, 4, rot || 0), 'coral'); }

  var TEMAS = {
    huesped: { nombre: 'Huésped llega', quieto: .44, f: function (p) {
      var rueda = eio(seg(p, .04, .36)), abre = eio(seg(p, .34, .46)) * (1 - eio(seg(p, .72, .84))), entra = eio(seg(p, .46, .66));
      var x = lerp(-40, 150, rueda) + 70 * entra, bote = -2.5 * Math.abs(Math.sin(TAU * 5 * seg(p, .04, .36))), s = 1 - entra;
      var l = puerta(190, abre, true);
      if (s > .02) l = l.concat(maleta(x, G - 6 + bote * (rueda < 1 ? 1 : 0), s, rueda > 0 && rueda < 1 ? -.05 : 0));
      var c = back(seg(p, .6, .7)) * (1 - ss(.8, .9, p)); if (c > .02) l.push(F(corazon(220, 40 - 8 * seg(p, .6, .9), .9 * c), 'coral'));
      return l;
    } },
    salida: { nombre: 'Salida', quieto: .36, f: function (p) {
      var abre = eio(seg(p, .04, .16)) * (1 - eio(seg(p, .36, .48))), sale = back(seg(p, .14, .3)), va = eio(seg(p, .32, .72));
      var l = puerta(50, abre, true), s = sale;
      var ang = .28 * Math.sin(TAU * 2 * p) * (1 + .4 * bump(p, .5, .7));
      l.push(L([[150, 84], [150, 90]], 'ink', 3));
      l.push(L(tf([[150, 90], [150, 108]], { r: ang, ox: 150, oy: 90 }), 'ink', 2.5));
      l.push(F(tf(circ(150, 114, 8, 14), { r: ang, ox: 150, oy: 90 }), 'peach'));
      l.push(F(tf(circ(150, 114, 3, 8), { r: ang, ox: 150, oy: 90 }), 'bg'));
      if (s > .02) l = l.concat(maleta(lerp(82, 340, va), G - 6 - 2 * Math.abs(Math.sin(TAU * 6 * va)) * (va > 0 && va < 1 ? 1 : 0), s, va > 0 && va < 1 ? .05 : 0));
      return l;
    } },
    limpieza: { nombre: 'Limpieza', quieto: .37, f: function (p) {
      var l = [F(rrect(24, 142, 252, 44, 8), 'soft'), L([[24, 142], [276, 142]], 'ink', 3)];
      l.push(F(rrect(46, 90, 28, 52, 6), 'light'), F(rrect(49, 74, 22, 18, 3), 'ink'), F(rrect(68, 76, 14, 7, 2), 'ink'));
      for (var b = 0; b < 3; b++) { var q = frac(p * 3 + b / 3), r = 3 + 6 * q, e = Math.sin(Math.PI * q); if (e > .05) l.push(F(circ(88 + 26 * q + b * 3, 79 - 6 * q + b * 2, r * e, 10), 'soft')); }
      var x = 175 + 58 * Math.sin(TAU * 2 * p), rot = .14 * Math.cos(TAU * 2 * p);
      for (var i = 0; i < 5; i++) { var qq = frac(p * 2 + i / 5), rr = 6 * Math.sin(Math.PI * qq); if (rr > .3) l.push(F(circ(150 + i * 22 + 8 * Math.sin(TAU * (qq + i / 5)), 126 - 80 * qq, rr, 12), 'light')); }
      l.push(F(tf(rrect(-26, -9, 52, 18, 7), { x: x, y: 132, r: rot }), 'coral'));
      [[120, 112, 0], [222, 104, .3], [258, 124, .6], [196, 120, .15]].forEach(function (c) { var s = Math.max(0, Math.sin(TAU * (2 * p + c[2]))); if (s > .05) l.push(chispa(c[0], c[1], s * 1.1, 0)); });
      return l;
    } },
    mantenimiento: { nombre: 'Mantenimiento', quieto: .4, f: function (p) {
      var a = TAU * p, l = [];   // una vuelta por loop: el mismo engrane en p = 0 y p = 1
      l.push(F(engrane(118, 98, 44, 12, a), 'peach'), F(circ(118, 98, 13, 18), 'bg'));
      l.push(F(engrane(118 + 66, 98 - 34, 22, 6, -a * 2 + TAU / 12), 'ink'), F(circ(184, 64, 7, 12), 'bg'));
      var g = -.6 + .32 * Math.sin(TAU * 2 * p), o = { r: g, ox: 222, oy: 146 };
      l.push(F(tf(rrect(214, 138, 96, 16, 8), o), 'coral'));
      l.push(F(tf([[200, 132], [222, 128], [238, 140], [238, 152], [222, 164], [200, 160], [210, 146]], o), 'coral'));
      l.push(F(engrane(222, 146, 9, 6, 0).filter(function (q, i) { return i % 4 === 0; }), 'ink'));
      l.push(L([[16, G + 6], [284, G + 6]], 'ink', 3));
      return l;
    } },
    cobro: { nombre: 'Cobro', quieto: .33, f: function (p) {
      var cae = seg(p, .3, .42), y = 54 + 3 * Math.sin(TAU * 3 * p) + (p < .42 ? 64 * cae * cae : 0), nace = p >= .74 ? back(seg(p, .74, .9)) : (p < .42 ? 1 : 0);
      var gira = Math.max(.12, Math.abs(Math.cos(TAU * 4 * p))), l = [];
      if (nace > .02) { var o = { x: 150, y: y, sx: gira * nace, sy: nace }; l.push(F(tf(circ(0, 0, 17, 22), o), 'coral'), F(tf(circ(0, 0, 11, 18), o), 'peach'), F(tf(rrect(-2, -7, 4, 14, 2), o), 'light')); }
      var bb = bump(p, .42, .56), ob = { sx: 1 + .07 * bb, sy: 1 - .1 * bb, ox: 150, oy: G };
      l.push(F(tf(rrect(100, 106, 100, G - 106, 12), ob), 'peach'), F(tf(rrect(128, 100, 44, 8, 4), ob), 'ink'), F(tf(rrect(100, 136, 100, 8, 0), ob), 'soft'));
      var m = back(seg(p, .46, .56)) * (1 - ss(.64, .74, p)), my = 74 - 14 * seg(p, .46, .74);
      if (m > .02) { var om = { x: 232, y: my, s: m }; l.push(F(tf(rrect(-12, -3, 24, 6, 3), om), 'ink'), F(tf(rrect(-3, -12, 6, 24, 3), om), 'ink')); }
      l.push(L([[16, G], [284, G]], 'ink', 3));
      return l;
    } },
    socio: { nombre: 'Socio', quieto: .5, f: function (p) {
      var junta = eio(seg(p, .06, .3)) * (1 - eio(seg(p, .72, .94))), d = 60 * (1 - junta), cl2 = 1 + .08 * bump(p, .3, .4), fl = 2 * Math.sin(TAU * 2 * p), l = [];
      var oR = { x: d, y: fl, s: cl2, ox: 150, oy: 100 }, oL = { x: -d, y: -fl, s: cl2, ox: 150, oy: 100 };
      l.push(F(tf(rrect(150, 70, 62, 60, 10), oR), 'ink'), F(tf(circ(150, 100, 12, 16), oR), 'bg'));
      l.push(F(tf(rrect(88, 70, 62, 60, 10), oL), 'peach'), F(tf(circ(150, 100, 10.5, 16), oL), 'peach'));
      var q = seg(p, .3, .52);
      if (q > 0 && q < 1) for (var i = 0; i < 6; i++) { var a = i / 6 * TAU + .3, r = 30 + 46 * eo(q), s = Math.sin(Math.PI * q); l.push(chispa(150 + r * Math.cos(a), 100 + r * Math.sin(a) * .8, .7 * s, a)); }
      return l;
    } },
    buena_noticia: { nombre: 'Buena noticia', quieto: .3, f: function (p) {
      var l = [], rot = .2 * Math.sin(TAU * p), larga = 1 + .08 * Math.sin(TAU * 2 * p);
      for (var i = 0; i < 8; i++) { var a = rot + i / 8 * TAU; l.push(F([[150 + 30 * Math.cos(a - .1), 98 + 30 * Math.sin(a - .1)], [150 + 92 * larga * Math.cos(a), 98 + 92 * larga * Math.sin(a)], [150 + 30 * Math.cos(a + .1), 98 + 30 * Math.sin(a + .1)]], 'soft')); }
      var q = seg(p, .12, .62), col = ['peach', 'ink', 'coral'];
      if (q > 0 && q < 1) for (var k = 0; k < 14; k++) { var b = k / 14 * TAU + .2, r = 26 + 92 * eo(q), s = Math.pow(Math.sin(Math.PI * q), .6); l.push(F(tf(rrect(-5, -2.5, 10, 5, 1.5), { x: 150 + r * Math.cos(b), y: 98 + r * Math.sin(b) * .72 + 46 * q * q, r: 7 * q + k, s: s }), col[k % 3])); }
      var pul = 1 + .16 * bump(p, .08, .24) - .04 * bump(p, .24, .34);
      l.push(F(estrella(150, 98, 40 * pul, 18 * pul, 5, .08 * Math.sin(TAU * p)), 'coral'));
      return l;
    } },
    reserva_nueva: { nombre: 'Reserva nueva', quieto: .5, f: function (p) {
      var vuelta = seg(p, .8, .96), sy = vuelta < .5 ? 1 - eio(vuelta * 2) : eio(vuelta * 2 - 1), nueva = vuelta >= .5, l = [], o = { sy: Math.max(sy, .001), ox: 150, oy: 44 };
      l.push(F(rrect(84, 44, 132, 122, 12), 'sand'));
      if (sy > .02) {
        l.push(F(tf(rrect(84, 44, 132, 118, 12), o), 'light'), F(tf(rrect(84, 44, 132, 30, 12), o), 'coral'), F(tf(rrect(84, 62, 132, 12, 0), o), 'coral'));
        for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) {
          var marca = !nueva && r === 2 && c === 3, s = marca ? back(seg(p, .18, .3)) : 0;
          l.push(F(tf(rrect(96 + 23 * c, 84 + 18 * r, 16, 11, 3), o), 'sand'));
          if (s > .02) l.push(F(tf(tf(rrect(92 + 23 * 3, 80 + 18 * 2, 24, 19, 5), { s: s, ox: 104 + 69, oy: 89.5 + 36 }), o), 'peach'));
        }
        if (!nueva) { var f = eo(seg(p, .3, .42)); if (f > 0) l.push(L(tf(recortar([[164, 124], [172, 132], [188, 112]], f), o), 'ink', 4)); }
      }
      l.push(F(rrect(110, 36, 7, 18, 3.5), 'ink'), F(rrect(183, 36, 7, 18, 3.5), 'ink'));
      return l;
    } },
    apartamento: { nombre: 'Apartamento', quieto: .4, f: function (p) {
      var l = [];
      [[0, 46, 1], [.5, 30, .8]].forEach(function (n) { l = l.concat(nube(-60 + 420 * frac(p + n[0]), n[1], n[2])); });
      l.push(F(rrect(96, 52, 108, G - 52, 6), 'ink'));
      for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) { var k = r * 3 + c, on = Math.sin(TAU * (p + ((k * 7) % 12) / 12)) > .25; l.push(F(rrect(108 + c * 32, 64 + r * 22, 20, 14, 2), on ? 'peach' : 'sand')); }
      l.push(F(rrect(138, 152, 24, 18, 3), 'coral'));
      var m = .06 * Math.sin(TAU * 2 * p);
      l.push(F(tf(circ(244, 142, 20, 18), { r: m, ox: 244, oy: G }), 'soft'), F(tf(circ(262, 152, 14, 16), { r: -m, ox: 262, oy: G }), 'peach'));
      l.push(F(rrect(54, 150, 30, 20, 10), 'soft'));
      l.push(L([[16, G], [284, G]], 'ink', 3));
      return l;
    } },
    datos: { nombre: 'Datos', quieto: .4, f: function (p) {
      var l = [L([[46, 30], [46, G], [266, G]], 'ink', 3)], tope = [];
      for (var i = 0; i < 5; i++) { var h = 34 + 84 * (.5 - .5 * Math.cos(TAU * (p - i * .13))); var x = 64 + 40 * i; l.push(F(rrect(x, G - h, 26, h, 4), i % 2 ? 'soft' : 'peach')); tope.push([x + 13, G - h - 14]); }
      l.push(L(tope, 'ink', 3));
      tope.forEach(function (q, i) { l.push(F(circ(q[0], q[1], i === 2 ? 6 : 4.5, 12), 'coral')); });
      return l;
    } },
    claudio: { nombre: 'Claudio', quieto: .62, f: function (p) {
      var l = [F(rrect(54, 36, 192, 132, 14), 'ink')];
      ['coral', 'peach', 'soft'].forEach(function (c, i) { l.push(F(circ(72 + i * 13, 52, 4, 10), c)); });
      var borra = eio(seg(p, .82, .94)), ancho = [128, 96, 148, 72, 110], ult = null;
      for (var i = 0; i < 5; i++) {
        var g = eo(seg(p, .06 + .11 * i, .15 + .11 * i)) * (1 - borra), w = ancho[i] * g;
        if (w > 1) { l.push(F(rrect(72 + (i % 2 ? 14 : 0), 72 + 17 * i, w, 9, 4.5), i % 2 ? 'soft' : 'peach')); ult = [72 + (i % 2 ? 14 : 0) + w + 6, 72 + 17 * i]; }
      }
      if (!ult) ult = [72, 72];
      if (Math.sin(TAU * 6 * p) > 0) l.push(F(rrect(ult[0], ult[1] - 1, 7, 11, 1.5), 'light'));
      l.push(chispa(250, 40, 1.2 + .25 * Math.sin(TAU * 2 * p), TAU * p));
      return l;
    } },
    reposo: { nombre: 'Reposo', quieto: .4, f: function (p) {
      var l = [];
      [[70, 44, 0], [118, 28, .3], [240, 34, .55], [258, 90, .8], [96, 92, .15]].forEach(function (e, i) { var s = .55 + .4 * Math.sin(TAU * (2 * p + e[2])); l.push(F(estrella(e[0], e[1], 7 * s, 2.2 * s, 4, 0), i % 2 ? 'ink' : 'coral')); });
      l = l.concat(nube(-60 + 420 * frac(p + .3), 70, .75));
      l.push(F(tf(luna(176, 72, 32), { r: .12 * Math.sin(TAU * p), y: 3 * Math.sin(TAU * p), ox: 176, oy: 72 }), 'peach'));
      var cerro = function (base, amp, fase, c) { var pts = [[0, 200]]; for (var x = 0; x <= 300; x += 12) pts.push([x, base + amp * Math.sin(x / 46 + TAU * p * fase)]); pts.push([300, 200]); return F(pts, c); };
      l.push(cerro(150, 7, 1, 'soft'), cerro(168, 5, -1, 'sand'));
      return l;
    } }
  };

  function hash(a, b, c) { var x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; return (x >>> 0) / 4294967295; }
  function remuestrear(pts, cerrada, paso) {
    var n = pts.length, out = [], per = 0, i; if (n < 2) return pts.slice();
    var segs = cerrada ? n : n - 1;
    for (i = 0; i < segs; i++) { var a = pts[i], b = pts[(i + 1) % n]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    paso = Math.min(paso, per / (cerrada ? 9 : 3)); if (!(paso > 0)) return pts.slice();
    for (i = 0; i < segs; i++) {
      var p0 = pts[i], p1 = pts[(i + 1) % n], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), k = Math.max(1, Math.round(d / paso));
      for (var j = 0; j < k; j++) out.push([lerp(p0[0], p1[0], j / k), lerp(p0[1], p1[1], j / k)]);
    }
    if (!cerrada) out.push(pts[n - 1]);
    return out;
  }
  function trazar(ctx, pts, cerrada) { ctx.beginPath(); pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); if (cerrada) ctx.closePath(); }
  function area(pts) { var a = 0; for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); }
  function largo(pts) { var L2 = 0; for (var i = 1; i < pts.length; i++) L2 += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L2; }
  var granos = {};
  function grano(ctx, semilla, alfa, oscuro) {
    var k = semilla + '|' + alfa + '|' + oscuro;
    if (!granos[k]) {
      var c = document.createElement('canvas'); c.width = c.height = 96; var g = c.getContext('2d'), im = g.createImageData(96, 96);
      for (var i = 0; i < 96 * 96; i++) { var r = hash(i, semilla, 7); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = oscuro ? 0 : 255; im.data[i * 4 + 3] = r > .55 ? Math.round(255 * alfa * (r - .55) / .45) : 0; }
      g.putImageData(im, 0, 0); granos[k] = c;
    }
    return ctx.createPattern(granos[k], 'repeat');
  }


  /* ── Los dos estilos que eligió Juan (copiados del prototipo) ── */
  var ESTILOS = {
    A: { nombre: "Papel recortado", fps: 12,
      col: { bg: "#FAFAFA", ink: "#3E3F3F", light: "#FFFFFF", peach: "#E9826A", coral: "#F2755A", soft: "#F7D3C6", sand: "#E6DED6" },
      pintar: function (ctx, lista, p, k) {
        var C = this.col, cuadro = Math.round(p * T * 12), variante = Math.floor(cuadro / 2) % 3;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 300, 200);
        ctx.fillStyle = grano(ctx, 3, .09, true); ctx.fillRect(0, 0, 300, 200);
        lista.forEach(function (it, i) {
          var cerr = !it.abierta, pts = remuestrear(it.p, cerr, 11).map(function (q, j) { return [q[0] + (hash(i, j, variante) - .5) * 2.6, q[1] + (hash(j, i, variante + 9) - .5) * 2.6]; });
          if (cerr && area(it.p) < 2) return;
          ctx.save();
          ctx.shadowColor = "rgba(80,50,38,.30)"; ctx.shadowBlur = 3 * k; ctx.shadowOffsetX = 1.1 * k; ctx.shadowOffsetY = 2 * k;
          if (it.c === "bg") ctx.shadowColor = "rgba(80,50,38,.18)";
          trazar(ctx, pts, cerr);
          if (cerr) { ctx.fillStyle = C[it.c] || C.ink; ctx.fill(); }
          else { ctx.strokeStyle = C[it.c] || C.ink; ctx.lineWidth = it.w + .8; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); }
          ctx.restore();
        });
      } },
    C: { nombre: "Geometría", fps: 60,
      col: { bg: "#3E3F3F", ink: "#FAFAFA", light: "#8A8C8C", peach: "#E9826A", coral: "#F2755A", soft: "#F4B4A1", sand: "#5E6060" },
      pintar: function (ctx, lista) {
        var C = this.col;
        var g = ctx.createRadialGradient(150, 70, 10, 150, 100, 220); g.addColorStop(0, "#4A4B4B"); g.addColorStop(1, "#3A3B3B");
        ctx.fillStyle = g; ctx.fillRect(0, 0, 300, 200);
        lista.forEach(function (it) {
          var cerr = !it.abierta; if (cerr && area(it.p) < 2) return;
          trazar(ctx, it.p, cerr);
          if (cerr) { ctx.fillStyle = it.c === "bg" ? "#424343" : (C[it.c] || C.ink); ctx.fill(); }
          else { ctx.strokeStyle = C[it.c] || C.ink; ctx.lineWidth = it.w; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); }
        });
      } }
  };

  /* Pinta el tema en el lienzo con la fase p. «Cubre» como object-fit: cover (la ventana no es exactamente 3:2). */
  function pintar(canvas, estilo, tema, p) {
    var E = ESTILOS[estilo], Tm = TEMAS[tema] || TEMAS.reposo; if (!E || !canvas || !canvas.getContext) return;
    p = frac(p);
    if (E.fps < 60) p = (Math.round(p * T * E.fps) % (T * E.fps)) / (T * E.fps);   // cuadros de 1/12 s: el último vuelve al primero
    var ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height, s = Math.max(w / 300, h / 200);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.setTransform(s, 0, 0, s, (w - 300 * s) / 2, (h - 200 * s) / 2);
    E.pintar(ctx, Tm.f(p), p, s);
  }

  /* ── UN solo bucle para todos los loops a la vista ── */
  var RM = false; try { RM = W.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  try { W.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function (e) { RM = e.matches; VIVOS.forEach(function (v) { v.ult = null; }); arrancar(); }); } catch (e) {}
  var VIVOS = [], RAF = 0, T0 = 0;
  function estilo(fecha) { return loopEstilo((fecha || new Date()).getHours()); }
  function medir(c) {
    var w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, W.devicePixelRatio || 1);
    if (!w || !h) return false;
    var cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; return "nuevo"; }
    return true;
  }
  function cuadro(t) {
    RAF = 0;
    VIVOS = VIVOS.filter(function (v) { return v.c.isConnected; });
    if (!VIVOS.length || document.hidden) return;
    if (!T0) T0 = t;
    var es = estilo(), E = ESTILOS[es], sigue = false;
    VIVOS.forEach(function (v) {
      var m = medir(v.c); if (!m) { sigue = true; return; }   // todavía sin tamaño (la ventana entrando): el próximo cuadro
      var p = RM ? (TEMAS[v.tema] || TEMAS.reposo).quieto : frac((t - T0) / 1000 / T);
      var q = RM ? "quieto" : E.fps < 60 ? Math.round(p * T * E.fps) % (T * E.fps) : p, firma = es + "|" + v.tema + "|" + q;
      if (m === "nuevo" || v.ult !== firma) { v.ult = firma; pintar(v.c, es, v.tema, p); }   // el papel: solo cuando cambia su cuadro
      if (!RM) sigue = true;
    });
    if (sigue) RAF = requestAnimationFrame(cuadro);
  }
  function arrancar() { if (!RAF && VIVOS.length) RAF = requestAnimationFrame(cuadro); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) arrancar(); });
  function poner(canvas, tema) {
    if (!canvas) return;
    tema = TEMAS[tema] ? tema : "reposo";
    var v = VIVOS.filter(function (x) { return x.c === canvas; })[0];
    if (!v) VIVOS.push({ c: canvas, tema: tema, ult: null }); else if (v.tema !== tema) { v.tema = tema; v.ult = null; }
    canvas.setAttribute("aria-label", "Loop del tema " + (TEMAS[tema] || TEMAS.reposo).nombre);
    arrancar();
  }
  function quitar(canvas) { VIVOS = VIVOS.filter(function (x) { return x.c !== canvas; }); }

  W.AlmaLoops = { poner: poner, quitar: quitar, estilo: estilo, loopEstilo: loopEstilo, pintar: pintar, T: T,
    temas: function () { return Object.keys(TEMAS); }, nombre: function (k) { return (TEMAS[k] || TEMAS.reposo).nombre; },
    /* Para las pruebas: las figuras de un tema en la fase p y su fase quieta */
    figuras: function (k, p) { return TEMAS[k].f(p); }, quieto: function (k) { return TEMAS[k].quieto; } };
})(window);

/* Aprender · el oído (Decisión 229 (docs/decisiones/229-aprender-piano.md)). Lo usa alma/musica-aprender.html; lo mide .github/aprender-oido.js. */
if (typeof window === "undefined") globalThis.window = globalThis;
/* ── EL OÍDO ── no transcribe a ciegas: sabe qué nota o acorde toca ahora y comprueba si ESO sonó.
   1) espera un ataque nuevo (el sonido sube de golpe); 2) mira el espectro justo después, menos lo que ya venía sonando;
   3) lo explica con una suma de notas de piano posibles (fundamental y armónicos), donde las vecinas de medio tono y de
   octava compiten con la esperada; 4) dice qué esperadas están y, si no hay ninguna, cuál cree que sonó. Sin red, sin guardar. */
(window.Aprender = window.Aprender || {}).oido = (function () {
  var U = { parte: .3, vecina: .7, parteA: .16, octava: .5, enMedio: .22, octavaArr: 1.6, pico: .012, ataque: 1.35, ruido: 4, pares: .07, nueva: .32 };   // los umbrales, medidos con .github/aprender-oido.js
  var N = 8192, cos = {}, sen = {}, HZ = 60, TOPE = 4800;
  for (var i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sen[i] = Math.sin(2 * Math.PI * i / N); }
  var CO = new Float64Array(N / 2), SE = new Float64Array(N / 2), REV = new Uint16Array(N), VENT = {};
  for (i = 0; i < N / 2; i++) { CO[i] = cos[i]; SE[i] = sen[i]; }
  for (i = 0; i < N; i++) { var r = 0, x = i; for (var b = 0; b < 13; b++) { r = r << 1 | x & 1; x >>= 1; } REV[i] = r; }
  function ventana(L) { if (!VENT[L]) { var w = VENT[L] = new Float32Array(L), s = 0; for (var i = 0; i < L; i++) { w[i] = .5 - .5 * Math.cos(2 * Math.PI * i / L); s += w[i]; } for (i = 0; i < L; i++) w[i] /= s / 2; } return VENT[L]; }
  /* magnitudes del tramo buf[fin-L, fin) */
  function espectro(buf, fin, L) {
    var re = new Float64Array(N), im = new Float64Array(N), w = ventana(L), i, ini = fin - L;
    for (i = 0; i < L; i++) re[REV[i]] = (buf[ini + i] || 0) * w[i];
    for (var t = 2; t <= N; t <<= 1) { var m = t >> 1, p = N / t; for (i = 0; i < N; i += t) for (var j = 0; j < m; j++) { var a = i + j, b = a + m, c = CO[j * p], s = SE[j * p], xr = re[b] * c + im[b] * s, xi = im[b] * c - re[b] * s; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    var o = new Float32Array(N / 2); for (i = 0; i < N / 2; i++) o[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]); return o;
  }
  function hz(m, cents) { return 440 * Math.pow(2, (m - 69 + (cents || 0) / 100) / 12); }
  function rigidez(m) { return .00012 * Math.pow(2, (m - 40) / 9); }          // las cuerdas de verdad suben un poco sus armónicos
  function parcial(m, k, cents) { return hz(m, cents) * k * Math.sqrt(1 + rigidez(m) * k * k); }
  var EXP = .5, MOLDES = {};
  /* el molde de una nota: el lóbulo de cada armónico, en dos timbres (claro y oscuro) */
  function moldes(m, sr, L, cents) {
    var key = m + '|' + sr + '|' + L + '|' + Math.round(cents); if (MOLDES[key]) return MOLDES[key];
    var bw = sr / N, a = Math.floor(HZ / bw), z = Math.ceil(TOPE / bw), anc = 2 * N / L;
    return MOLDES[key] = [.55, 1.5].map(function (p) {
      var v = new Float32Array(z - a), n = 0;
      for (var k = 1; k <= 24; k++) { var f = parcial(m, k, cents) / bw; if (f > z) break; var g = Math.pow(k, -p); for (var i = Math.max(a, Math.floor(f - anc)); i < Math.min(z, f + anc); i++) { var d = (i - f) / anc; if (d > -1 && d < 1) v[i - a] += g * Math.pow(.5 + .5 * Math.cos(Math.PI * d), 1.6); } }
      for (i = 0; i < v.length; i++) { v[i] = Math.pow(v[i], EXP); n += v[i] * v[i]; } n = Math.sqrt(n) || 1; for (i = 0; i < v.length; i++) v[i] /= n;
      v.max = 0; return v;
    });
  }
  /* cuánto de cada nota candidata hay en el espectro (mínimos cuadrados sin negativos, pasos multiplicativos) */
  function explicar(esp, sr, L, cents, cand) {
    var bw = sr / N, a = Math.floor(HZ / bw), z = Math.ceil(TOPE / bw), M = z - a, y = new Float32Array(M), i, j, piso;
    /* el piso local: lo que hay entre los armónicos no cuenta */
    var orden = []; for (i = 0; i < M; i++) y[i] = esp[a + i]; var B = 48, pis = [];
    for (i = 0; i < M; i += B) { orden = Array.prototype.slice.call(y, i, i + B).sort(function (p, q) { return p - q; }); pis.push(orden[Math.floor(orden.length * .4)]); }
    var max = 0; for (i = 0; i < M; i++) { piso = pis[Math.floor(i / B)] * 1.6; y[i] = Math.max(0, y[i] - piso); if (y[i] > max) max = y[i]; }
    if (!max) return {}; for (i = 0; i < M; i++) y[i] = y[i] < max * .004 ? 0 : Math.pow(y[i] / max, EXP);
    var W = [], de = []; cand.forEach(function (m) { moldes(m, sr, L, cents).forEach(function (w) { W.push(w); de.push(m); }); });
    var K = W.length, G = [], c = new Float64Array(K), h = new Float64Array(K), s;
    for (j = 0; j < K; j++) { s = 0; for (i = 0; i < M; i++) s += W[j][i] * y[i]; c[j] = s; h[j] = s; }
    for (j = 0; j < K; j++) { G[j] = new Float64Array(K); for (var q = 0; q <= j; q++) { s = 0; if (Math.abs(de[j] - de[q]) < 60) { var u = W[j], v = W[q]; for (i = 0; i < M; i++) s += u[i] * v[i]; } G[j][q] = s; G[q][j] = s; } }
    for (var it = 0; it < 120; it++) for (j = 0; j < K; j++) { if (h[j] < 1e-6 && it > 20) continue; s = 0; for (q = 0; q < K; q++) s += G[j][q] * h[q]; s -= G[j][j] * h[j]; h[j] = Math.max(0, c[j] - s - .012); }
    var o = {}; for (j = 0; j < K; j++) o[de[j]] = (o[de[j]] || 0) + h[j]; return o;
  }
  /* ¿hay un pico de verdad en el armónico k? compara contra los costados de medio tono */
  function pico(esp, sr, f, L) {
    var bw = sr / N, c = f / bw, anc = Math.max(1, Math.round(c * .012)), m = 0, l = 0, i; for (i = Math.floor(c - anc); i <= Math.ceil(c + anc); i++) m = Math.max(m, esp[i] || 0);
    var d = Math.max(2 * N / L, c * .04); l = Math.max(Math.min(esp[Math.round(c - d)] || 0, esp[Math.round(c + d)] || 0), 1e-9); var A = Math.max(1, Math.floor(c * .84)), Z = Math.min(N / 2 - 1, Math.ceil(c * 1.16) + 4), o = [], ps = Math.max(1, Math.floor((Z - A) / 40)); for (i = A; i <= Z; i += ps) o.push(esp[i]); o.sort(function (p, q) { return p - q; });
    return { m: m, r: m / l, s: m / (o[o.length >> 1] || 1e-9) };
  }
  /* las esperadas que están. esperadas: [midi]; antes: el espectro de lo que ya sonaba (o null) */
  function comprobar(buf, fin, sr, esperadas, op) {
    op = op || {}; var cents = op.cents || 0, L = op.L || largo(esperadas), esp = espectro(buf, fin, L), i, lo = Math.min.apply(0, esperadas) - 13, hi = Math.max.apply(0, esperadas) + 13;
    var crudo = op.antes ? esp.slice() : esp; if (op.antes) for (i = 0; i < esp.length; i++) esp[i] = Math.max(0, esp[i] - op.antes[i] * (op.resta == null ? .9 : op.resta));
    var cand = []; for (i = Math.max(21, lo); i <= Math.min(108, hi); i++) cand.push(i);
    var h = explicar(esp, sr, L, cents, cand), max = 0, mej = 0, suma = 0; cand.forEach(function (m) { suma += h[m] || 0; if (h[m] > max) { max = h[m]; mej = m; } });
    var tot = 0; for (i = Math.floor(HZ * N / sr); i < TOPE * N / sr; i++) tot = Math.max(tot, esp[i]);
    /* ¿ese armónico es solo suyo, o también lo daría otra de las notas esperadas? */
    function propio(f, m) { return !esperadas.some(function (o) { if (o === m) return false; for (var k = 1; k <= 8; k++) if (Math.abs(1200 * Math.log(f / parcial(o, k, cents)) / Math.LN2) < 45) return true; return false; }); }
    function prueba(m, ks) { var s = 0, n = 0, c = 0; ks.forEach(function (k) { var f = parcial(m, k, cents); if (!propio(f, m)) return; var p = pico(esp, sr, f, L); if (p.r > 2 && p.s > U.ruido && p.m > tot * U.pico) { n += k === 1 ? 2 : 1; s += p.m; c += pico(crudo, sr, f, L).m; } }); return { n: n, s: s, c: c }; }
    var oidas = esperadas.filter(function (m) {
      if (esperadas.indexOf(m - 12) >= 0 || (op.octavaDe || []).indexOf(m - 12) >= 0) return false;   // se decide abajo
      var v = h[m] || 0, yo = prueba(m, [1, 3, 5]), ab = esperadas.indexOf(m - 12) < 0 ? prueba(m - 12, [1, 3, 5]) : { n: 0, s: 0 }, par = prueba(m, [2, 4]);
      
      if (v < max * (esperadas.length > 1 ? U.parteA : U.parte)) return false;
      if (Math.max(h[m - 1] || 0, h[m + 1] || 0) > v * U.vecina) return false;
      /* una octava abajo tendría armónicos en medio de los nuestros: si de verdad están, no era esta */
      if ((h[m - 12] || 0) > v * U.octava && ab.n && ab.s > yo.s * U.enMedio) return false;
      if ((h[m + 12] || 0) > v * U.octavaArr && esperadas.indexOf(m + 12) < 0 && yo.n < 3) return false;
      /* si tocaron la de una octava arriba, solo brillan nuestros armónicos pares */
      if (yo.s < par.s * U.pares) return false;
      /* y tiene que ser un golpe nuevo, no la misma nota que seguía sonando */
      if (op.antes && yo.s < yo.c * U.nueva) return false;
      return yo.n >= (m < 52 ? 1 : 2);
    });
    /* una octava repetida dentro del acorde (Do3 y Do4 juntos) no se distingue por micrófono: si la de abajo sonó, se da por buena */
    esperadas.forEach(function (m) { if ((oidas.indexOf(m - 12) >= 0 || (op.octavaDe || []).indexOf(m - 12) >= 0) && oidas.indexOf(m) < 0) oidas.push(m); });
    return { oidas: oidas, mejor: mej, seguro: suma ? max / suma : 0, h: h };
  }
  /* el espectro corto del ataque: 2048 muestras, solo de 80 a 4000 Hz, en raíz (para que lo suave también cuente) */
  function corto(buf, fin, sr) {
    var n = 2048, e = espectroN(buf, fin, n), a = Math.floor(80 * n / sr), z = Math.ceil(4000 * n / sr), o = new Float32Array(z - a); for (var i = a; i < z; i++) o[i - a] = Math.sqrt(e[i]); return o;
  }
  function espectroN(buf, fin, n) {
    var re = new Float64Array(n), im = new Float64Array(n), w = ventana(n), i, sal = 13 - Math.round(Math.log(n) / Math.LN2), ini = fin - n;
    for (i = 0; i < n; i++) re[REV[i] >> sal] = (buf[ini + i] || 0) * w[i];
    for (var t = 2; t <= n; t <<= 1) { var m = t >> 1, p = N / t; for (i = 0; i < n; i += t) for (var j = 0; j < m; j++) { var a = i + j, b = a + m, c = CO[j * p], s = SE[j * p], xr = re[b] * c + im[b] * s, xi = im[b] * c - re[b] * s; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    var o = new Float32Array(n / 2); for (i = 0; i < n / 2; i++) o[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]); return o;
  }
  function largo(ms) { return Math.min.apply(0, ms) >= 60 ? 4096 : 8192; }
  function rms(b, a, z) { var s = 0; for (var i = a; i < z; i++) s += b[i] * b[i]; return Math.sqrt(s / Math.max(1, z - a)); }
  /* Una sola nota, casi a ciegas (la prueba de oído): se sabe de qué zona es, así que solo compiten las de esa zona */
  var ZONAS = { grave: [21, 62], centro: [55, 65], aguda: [68, 108] };
  function unaNota(buf, fin, sr, zona) {
    var L = 8192, esp = espectro(buf, fin, L), cand = [], i, z = ZONAS[zona] || [21, 108]; for (i = z[0]; i <= z[1]; i++) cand.push(i);
    var h = explicar(esp, sr, L, 0, cand), mej = 0, max = 0, suma = 0, tot = 0; for (i = Math.floor(HZ * N / sr); i < TOPE * N / sr; i++) tot = Math.max(tot, esp[i]);
    cand.forEach(function (m) { suma += h[m]; var v = h[m]; if (zona !== 'grave') { var p = pico(esp, sr, parcial(m, 1, 0), L); if (p.s < 4 || p.m < tot * (zona === 'aguda' ? .25 : .015)) v *= .15; } if (v > max) { max = v; mej = m; } }); if (!mej) return null;
    return { m: mej, seguro: max / (suma || 1), cents: desafina(esp, sr, mej) };
  }
  function desafina(esp, sr, m) {
    var bw = sr / N, sp = 0, sw = 0; for (var k = 1; k <= 6; k++) {
      var c = parcial(m, k, 0) / bw, a = Math.floor(c * .968), z = Math.ceil(c * 1.032), q = a; if (c * .03 < 1.2 || z > 3600) continue; for (var i = a; i <= z; i++) if (esp[i] > esp[q]) q = i;
      var x = Math.log(esp[q - 1] + 1e-9), y = Math.log(esp[q] + 1e-9), w = Math.log(esp[q + 1] + 1e-9), d = (x - w) / (2 * (x - 2 * y + w) || 1), f = (q + Math.max(-.5, Math.min(.5, d))) * bw, ct = 1200 * Math.log(f / (c * bw)) / Math.LN2; if (Math.abs(ct) < 50) { sp += ct * esp[q]; sw += esp[q]; }
    } return sw ? sp / sw : 0;
  }
  /* El oído en vivo: recibe el sonido de los últimos instantes y avisa. buf: las últimas 16384 muestras; t en segundos */
  function Vivo(sr) { this.sr = sr; this.piso = .002; this.min = .003; this.cents = 0; this.ult = -9; this.pend = null; this.calma = .2; }
  Vivo.prototype.cuadro = function (buf, t, esperadas, prueba, yaOidas) {
    var n = buf.length, sr = this.sr, W = Math.round(sr * .02), ya = rms(buf, n - W * 2, n), P = this.pend, i, sube = 0, base = 1e-6;
    this.nivel = ya; if (ya < this.piso) this.piso += (ya - this.piso) * .1; else if (!P) this.piso += (ya - this.piso) * .004; this.piso = Math.max(.0002, this.piso);
    /* ataque: aparece energía nueva frente a hace 50 ms, más de lo que el cuarto varía solo */
    var c = corto(buf, n, sr), v = corto(buf, n - Math.round(sr * .05), sr); for (i = 0; i < c.length; i++) { base += v[i]; if (c[i] > v[i]) sube += c[i] - v[i]; } sube /= base + this.min * 6;
    var tope = this.calma * U.ataque + .1; if (!P && sube < tope * 1.4) this.calma += (sube - this.calma) * .04;
    if (t - this.ult > .16 && ya > this.min && sube > tope) { this.ult = t; this.pend = P = { t: t, i: 0, antes: null, ini: buf.slice(0, n - W * 3) }; }
    if (!P || !esperadas.length && !prueba) return null;
    var L = prueba ? 8192 : largo(esperadas), falta = L / sr * .86, cortes = [falta, falta + .09, falta + .2];
    if (t - P.t < cortes[P.i]) return null; P.i++;
    if (prueba) { this.pend = null; var u = unaNota(buf, n, sr, prueba); return u ? { tipo: 'nota', m: u.m, cents: u.cents, seguro: u.seguro, nivel: ya } : null; }
    if (!P.antes) { P.antes = espectro(P.ini, P.ini.length, L); /* lo que quedaba sonando justo antes del golpe, no el promedio de la nota anterior */ var fi = P.ini.length; P.resta = Math.min(1, rms(P.ini, fi - W * 2, fi) / (rms(P.ini, fi - L, fi) || 1)) * .85; }
    var r = comprobar(buf, n, sr, esperadas, { cents: this.cents, L: L, antes: P.antes, resta: P.resta, octavaDe: yaOidas }), fin = P.i >= cortes.length, algo = P.algo; if (r.oidas.length) P.algo = true;
    if (r.oidas.length === esperadas.length || fin) this.pend = null;
    if (r.oidas.length) { if (!this.previas || !algo) this.previas = []; this.previas = this.previas.concat(r.oidas); return { tipo: 'bien', oidas: r.oidas, r: r }; }
    /* si lo que más suena es la nota anterior, que sigue vibrando, no se acusa un error: se espera */
    if (fin && !algo) return { tipo: (this.previas || []).indexOf(r.mejor) >= 0 ? 'nose' : r.seguro > .42 && esperadas.indexOf(r.mejor) < 0 ? 'otra' : 'nose', m: r.mejor, r: r }; return null;
  };
  return { U: U, Vivo: Vivo, comprobar: comprobar, unaNota: unaNota, espectro: espectro, hz: hz, largo: largo, rms: rms };
})();

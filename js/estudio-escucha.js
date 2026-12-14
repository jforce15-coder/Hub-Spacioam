/* Spacio AM · EL OÍDO DEL ESTUDIO: «Escuchar» (Juan, 14-dic-2026: «un botón para escuchar… graba y escucha música… identificar,
   digamos, es reggae o es blues, está en do mayor… y poner los settings de nuestro dispositivo con esos settings»).
   Lo usa alma/musica-estudio.html (el botón Escuchar de la consola) y lo prueba .github/estudio-escucha.js con señales sintéticas.

   Todo corre EN EL APARATO, sin servicios ni internet, y el audio NO se guarda: cada pedazo que llega del micrófono se
   reduce aquí mismo a unos pocos números (cuánto suena cada nota y dónde caen los golpes) y se olvida. Tres oídos:
     · Tonalidad: cromagrama (cuánto suena cada una de las 12 notas, de 70 a 2 100 Hz, ventanas de ~0,37 s) comparado con
       los perfiles de Krumhansl y Kessler de las 24 tonalidades (correlación); gana la que más se parece.
     · Tempo (BPM): flujo espectral en tres bandas (grave, media, aguda) → la envolvente de golpes (~43 por segundo);
       su autocorrelación, con una preferencia suave por los tempos de en medio, da el pulso, y sus múltiplos lo afinan.
     · Estilo: SOLO entre los ritmos que el Estudio ya tiene (sus pistas K, S, H…, el bajo y los acordes, que la página le
       pasa). Cada ritmo se vuelve una plantilla por banda (bombo y bajo abajo, caja, aro, palmas y acordes en medio, hats y
       maracas arriba); lo que se oyó se dobla sobre el compás de ese ritmo (con su pulso, sus pasos y su swing), se busca el
       desfase que mejor calza y gana el que más se parece, con su tempo de costumbre de desempate. Si no hay una ventaja
       clara, la confianza es «baja» y la página dice «Parece …».
   API (en la página, window.EstudioEscucha; en Node, module.exports):
     EstudioEscucha.nuevo(frecuencia) → oyente { empujar(Float32Array), segundos(), nivel(), resultado(estilos) }
       resultado → { silencio, segundos, tonica (0 = Do … 11 = Si), menor, tono («Do mayor»), confTono, bpm,
                     estilo (id), estiloNombre, confianza («alta» | «baja»), candidatos [[id, puntaje]…] }
     EstudioEscucha.estilosDe(EST_DEF) → los ritmos del Estudio en la forma que usa resultado().
     EstudioEscucha.linea(r) → «Reggae · Do mayor · 76 BPM» (o «Parece blues · …» si la confianza es baja).
     EstudioEscucha.MIN_SEG, MAX_SEG: de 6 a 15 s de escucha. */
(function (raiz) {
  'use strict';
  var MIN_SEG = 6, MAX_SEG = 15;
  var NOMBRES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  /* Krumhansl y Kessler (1982): qué tanto «pertenece» cada grado a una tonalidad mayor y a una menor */
  var KK_MAYOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  var KK_MENOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  /* Lo afinado con .github/estudio-escucha.js (los 40 ritmos del Estudio, clics, reggae y blues): la preferencia de tempo
     (centro y ancho en octavas), el rango del cromagrama, cuánto pesa el piso de ruido al buscar picos, los tempos vecinos
     que el estilo puede corregir (la mitad, el doble, 3/4, 4/3, 2/3, 3/2) y lo que cuesta cambiar al vecino. */
  var OPC = { centro: 110, sigma: 0.9, fmin: 70, fmax: 2100, picos: 1, vec: 8, rel: [1, 0.5, 2, 0.75, 4 / 3, 2 / 3, 1.5], pen: 0.05, pen2: 0.3 };

  /* ── FFT radix 2 en su lugar (solo importan las magnitudes) ── */
  function fft(n) {
    var lev = Math.round(Math.log(n) / Math.LN2), rev = new Uint32Array(n), co = new Float64Array(n / 2), si = new Float64Array(n / 2), i;
    for (i = 0; i < n; i++) { var r = 0, x = i; for (var b = 0; b < lev; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    for (i = 0; i < n / 2; i++) { co[i] = Math.cos(2 * Math.PI * i / n); si[i] = Math.sin(2 * Math.PI * i / n); }
    return function (re, im) {
      var i, j, t;
      for (i = 0; i < n; i++) { j = rev[i]; if (j > i) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (var s = 2; s <= n; s <<= 1) {
        var h = s >> 1, paso = n / s;
        for (var a0 = 0; a0 < n; a0 += s) for (var k = 0, q = 0; k < h; k++, q += paso) {
          var a = a0 + k, bb = a + h, tr = re[bb] * co[q] + im[bb] * si[q], ti = im[bb] * co[q] - re[bb] * si[q];
          re[bb] = re[a] - tr; im[bb] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    };
  }
  function hann(n) { var w = new Float64Array(n); for (var i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); return w; }
  function media(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
  function pearson(a, b) {
    var n = a.length, ma = media(a), mb = media(b), sab = 0, saa = 0, sbb = 0;
    for (var i = 0; i < n; i++) { var x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
    return saa > 1e-12 && sbb > 1e-12 ? sab / Math.sqrt(saa * sbb) : 0;
  }

  /* ── El oyente: recibe pedazos del micrófono y guarda solo sus rasgos ── */
  function nuevo(frecuencia) {
    var sr = +frecuencia || 44100, fac = Math.max(1, Math.round(sr / 11025)), srd = sr / fac;
    var N1 = 1024, H1 = 256, N2 = 4096, H2 = 1024, f1 = fft(N1), f2 = fft(N2), w1 = hann(N1), w2 = hann(N2);
    var anillo = new Float64Array(N2), pos = 0, total = 0;
    var re1 = new Float64Array(N1), im1 = new Float64Array(N1), re2 = new Float64Array(N2), im2 = new Float64Array(N2);
    /* bandas del flujo: grave < 160 Hz, media hasta 2 500 Hz, aguda arriba */
    var banda = new Uint8Array(N1 / 2), k;
    for (k = 1; k < N1 / 2; k++) { var fk = k * srd / N1; banda[k] = fk < 160 ? 0 : fk < 2500 ? 1 : 2; }
    /* cada casilla del cromagrama a su nota (70 a 2 100 Hz), con más peso cuanto más cerca del centro de la nota */
    var notaDe = new Int8Array(N2 / 2), pesoDe = new Float64Array(N2 / 2);
    for (k = 1; k < N2 / 2; k++) {
      var f = k * srd / N2; notaDe[k] = -1; if (f < OPC.fmin || f > OPC.fmax) continue;
      var p = 69 + 12 * Math.log(f / 440) / Math.LN2, d = Math.abs(p - Math.round(p));
      notaDe[k] = ((Math.round(p) % 12) + 12) % 12; pesoDe[k] = Math.cos(Math.PI * d / 1.2);
    }
    var antes = new Float64Array(N1 / 2), fl = [[], [], []], rmsH = [], croma = new Float64Array(12), cromaN = 0;
    /* paso bajo (dos polos a ~4,5 kHz) antes de quedarse con 1 de cada «fac» muestras */
    var a = Math.exp(-2 * Math.PI * 4500 / sr), z1 = 0, z2 = 0, acc = 0, cuenta = 0, ultimoRms = 0, sumaH = 0;

    function marcoGolpes() {
      var i, j = pos - N1; if (j < 0) j += N2;
      for (i = 0; i < N1; i++) { re1[i] = anillo[(j + i) % N2] * w1[i]; im1[i] = 0; }
      f1(re1, im1);
      var s = [0, 0, 0];
      for (i = 1; i < N1 / 2; i++) {
        var m = Math.log(1 + 400 * Math.sqrt(re1[i] * re1[i] + im1[i] * im1[i]) / N1), dd = m - antes[i];
        if (dd > 0) s[banda[i]] += dd; antes[i] = m;
      }
      fl[0].push(s[0]); fl[1].push(s[1]); fl[2].push(s[2]);
    }
    function marcoNotas() {
      var i, j = pos - N2; if (j < 0) j += N2;
      var e = 0; for (i = 0; i < N2; i++) { var x = anillo[(j + i) % N2]; e += x * x; re2[i] = x * w2[i]; im2[i] = 0; }
      if (Math.sqrt(e / N2) < 0.004) return;   // silencio: no cuenta
      f2(re2, im2);
      var c = new Float64Array(12), sum = 0;
      if (OPC.picos) {
        var MG = new Float64Array(N2 / 2); for (i = 1; i < N2 / 2; i++) MG[i] = Math.sqrt(re2[i] * re2[i] + im2[i] * im2[i]);
        for (i = 2; i < N2 / 2 - 1; i++) {
          if (notaDe[i] < 0 || MG[i] < MG[i - 1] || MG[i] < MG[i + 1]) continue;
          var lo = Math.max(1, i - OPC.vec), hi = Math.min(N2 / 2 - 1, i + OPC.vec), sm = 0; for (var q = lo; q <= hi; q++) sm += MG[q]; sm /= (hi - lo + 1);
          var v2 = (MG[i] - OPC.picos * sm) * pesoDe[i]; if (v2 > 0) { c[notaDe[i]] += v2; sum += v2; }
        }
      } else
      for (i = 1; i < N2 / 2; i++) { if (notaDe[i] < 0) continue; var mg = Math.sqrt(re2[i] * re2[i] + im2[i] * im2[i]) * pesoDe[i]; if (mg > 0) { c[notaDe[i]] += mg; sum += mg; } }
      if (sum <= 0) return;
      var mx = 0; for (i = 0; i < 12; i++) mx = Math.max(mx, c[i]);
      for (i = 0; i < 12; i++) croma[i] += c[i] / mx;
      cromaN++;
    }
    function una(x) {
      anillo[pos] = x; pos = (pos + 1) % N2; total++; sumaH += x * x;
      if (total % H1 === 0) { var r = Math.sqrt(sumaH / H1); rmsH.push(r); ultimoRms = r; sumaH = 0; if (total >= N1) marcoGolpes(); }
      if (total % H2 === 0 && total >= N2) marcoNotas();
    }
    return {
      empujar: function (pedazo) {
        if (!pedazo) return;
        for (var i = 0; i < pedazo.length; i++) {
          var x = +pedazo[i] || 0; z1 = (1 - a) * x + a * z1; z2 = (1 - a) * z1 + a * z2;
          acc += z2; if (++cuenta === fac) { una(acc / fac); acc = 0; cuenta = 0; }
        }
      },
      segundos: function () { return total / srd; },
      nivel: function () { return ultimoRms; },
      resultado: function (estilos) { return analizar({ fl: fl, rms: rmsH, croma: croma, cromaN: cromaN, fps: srd / H1, seg: total / srd }, estilos || []); }
    };
  }

  /* ── Tonalidad: el cromagrama contra los 24 perfiles ── */
  function tonalidad(croma) {
    var mejor = { r: -2 }, seg = { r: -2 };
    for (var t = 0; t < 12; t++) for (var m = 0; m < 2; m++) {
      var perfil = m ? KK_MENOR : KK_MAYOR, rot = [];
      for (var i = 0; i < 12; i++) rot.push(perfil[((i - t) % 12 + 12) % 12]);
      var r = pearson(croma, rot), x = { tonica: t, menor: !!m, r: r };
      if (r > mejor.r) { seg = mejor; mejor = x; } else if (r > seg.r) seg = x;
    }
    mejor.margen = mejor.r - seg.r; return mejor;
  }

  /* ── La envolvente de golpes: cada banda sin su nivel medio (lo que sube de golpe) y a la misma escala ── */
  function envolventes(fl) {
    return fl.map(function (b) {
      var n = b.length, o = new Float64Array(n), W = 8, s = 0, i;
      for (i = 0; i < n; i++) {
        var lo = Math.max(0, i - W), hi = Math.min(n - 1, i + W), m = 0;
        for (var j = lo; j <= hi; j++) m += b[j];
        m /= (hi - lo + 1); o[i] = Math.max(0, b[i] - m); s += o[i];
      }
      var mm = s / Math.max(1, n); if (mm > 1e-9) for (i = 0; i < n; i++) o[i] /= mm;
      return o;
    });
  }
  function interp(a, x) { var i = Math.floor(x), f = x - i; if (i < 0 || i + 1 >= a.length) return 0; return a[i] * (1 - f) + a[i + 1] * f; }
  /* La autocorrelación de la envolvente, normalizada (1 = sin desfase) */
  function autocorr(e, maxLag) {
    var n = e.length, m = media(e), x = new Float64Array(n), i, ac = new Float64Array(maxLag + 2);
    for (i = 0; i < n; i++) x[i] = e[i] - m;
    for (var l = 0; l <= maxLag + 1 && l < n; l++) { var s = 0; for (i = 0; i + l < n; i++) s += x[i] * x[i + l]; ac[l] = s / (n - l); }
    var c0 = ac[0] || 1; for (l = 0; l < ac.length; l++) ac[l] /= c0;
    return ac;
  }
  /* La fuerza de un pulso: la autocorrelación en el periodo y sus múltiplos (afina el tempo y compara vecinos) */
  function fuerzaTempo(ac, fps, bpm) {
    var P = 60 * fps / bpm, s = 0, w = 0;
    for (var k = 1; k <= 4; k++) { if (k * P >= ac.length - 1) break; s += interp(ac, k * P) / k; w += 1 / k; }
    return w ? s / w : 0;
  }
  function tempo(e, fps) {
    var ac = autocorr(e, Math.ceil(60 * fps / 50 * 4) + 2), mejor = 0, bb = 100, b;
    for (b = 50; b <= 200; b += 0.5) {
      var pr = Math.exp(-0.5 * Math.pow(Math.log(b / OPC.centro) / Math.LN2 / OPC.sigma, 2)), P = 60 * fps / b;
      var s = (interp(ac, P) + 0.5 * interp(ac, 2 * P)) * pr;
      if (s > mejor) { mejor = s; bb = b; }
    }
    /* el pulso grueso: el periodo y su doble, con preferencia suave por ~110 BPM; luego se afina ±1,5 BPM con los múltiplos */
    var fino = bb, mf = -1;
    for (b = bb - 1.5; b <= bb + 1.5; b += 0.05) { var f = fuerzaTempo(ac, fps, b); if (f > mf) { mf = f; fino = b; } }
    return { bpm: fino, ac: ac, fuerza: mf };
  }

  /* ── Los ritmos del Estudio como plantillas por banda ── */
  var BANDAS_DE = {   // [grave, media, aguda]
    K: [1, 0, 0], sb: [1, 0, 0], cj: [.6, .4, 0], B: [.5, .5, 0], A: [.2, .8, 0],
    S: [0, .55, .45], M: [0, .6, .4], C: [0, .7, .3], ca: [0, 1, 0], cl: [0, 1, 0], bg: [0, 1, 0], cv: [0, .5, .5], ce: [0, .8, .2], tb: [0, .5, .5],
    H: [0, 0, 1], O: [0, 0, 1], R: [0, .2, .8], P: [0, .2, .8], ma: [0, 0, 1], gu: [0, .3, .7], pd: [0, 0, 1], tr: [0, 0, 1]
  };
  function vel(ch) { return ch === 'X' ? 1 : ch === 'x' ? .7 : ch === 'o' ? .35 : ch === 'L' ? 1 : /[1-9]/.test(ch) ? .8 : 0; }
  function estilosDe(def) {
    return (def || []).map(function (e) {
      var o = { id: e[0], t: e[1], cat: e[2], bpm: e[3], pc: e[4], bpb: e[5], sw: e[6] || 0 }, n = o.pc, pl = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
      Object.keys(e[7] || {}).forEach(function (k) { var bd = BANDAS_DE[k], pat = e[7][k]; if (!bd) return; for (var j = 0; j < n; j++) { var v = vel(pat.charAt(j)); for (var q = 0; q < 3; q++) pl[q][j] += v * bd[q]; } });
      var bajo = e[8] || '', aco = e[9] || '';
      for (var j = 0; j < n; j++) { pl[0][j] += .7 * vel(bajo.charAt(j)); pl[1][j] += .6 * vel(aco.charAt(j)); }
      o.plantilla = pl; return o;
    });
  }
  /* Dobla lo que se oyó sobre el compás de un ritmo (a un tempo) y busca el desfase que mejor calza */
  function calce(env, fps, bpm, s) {
    var P = 60 * fps / bpm, L = P * s.bpb, n = s.pc, paso = L / n, N = env[0].length, barras = Math.floor((N - 2) / L);
    if (barras < 1) return -1;
    var mejor = -2, dob = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
    var pesos = s.plantilla.map(function (p) { var mx = 0; for (var j = 0; j < p.length; j++) mx = Math.max(mx, p[j]); return mx > 0 ? 1 : 0; });
    var sp = pesos[0] + pesos[1] + pesos[2]; if (!sp) return -1;
    for (var o = 0; o < L; o += 1) {
      var q, j, b;
      for (q = 0; q < 3; q++) for (j = 0; j < n; j++) dob[q][j] = 0;
      for (b = 0; b < barras; b++) for (j = 0; j < n; j++) {
        var t = o + b * L + j * paso + (n === 16 && j % 2 ? s.sw * paso : 0), ti = Math.round(t);
        if (ti + 1 >= N) continue;
        for (q = 0; q < 3; q++) { if (!pesos[q]) continue; var e = env[q], v = e[ti]; if (ti > 0 && e[ti - 1] > v) v = e[ti - 1]; if (e[ti + 1] > v) v = e[ti + 1]; dob[q][j] += v; }
      }
      var sc = 0; for (q = 0; q < 3; q++) if (pesos[q]) sc += pearson(dob[q], s.plantilla[q]);
      sc /= sp; if (sc > mejor) mejor = sc;
    }
    return mejor;
  }
  function estilo(env, fps, t0, ac, estilos) {
    if (!estilos.length) return null;
    var f0 = fuerzaTempo(ac, fps, t0) || 1e-9;
    var tempos = OPC.rel.map(function (x) { return t0 * x; }).filter(function (b) { return b >= 50 && b <= 200; });
    var lista = estilos.map(function (s) {
      var mejor = { s: -9, bpm: t0 };
      tempos.forEach(function (b, i) {
        var c = calce(env, fps, b, s); if (c < -1) return;
        var ajuste = Math.exp(-0.5 * Math.pow(Math.log(b / s.bpm) / Math.LN2 / 0.2, 2));
        /* otro tempo que el oído (la mitad o el doble) solo si su pulso también se oye */
        var otro = i === 0 ? 0 : OPC.pen + OPC.pen2 * Math.max(0, 1 - fuerzaTempo(ac, fps, b) / f0);
        var sc = c + 0.3 * ajuste - otro;
        if (sc > mejor.s) mejor = { s: sc, bpm: b, calce: c };
      });
      return { id: s.id, t: s.t, s: mejor.s, bpm: mejor.bpm, calce: mejor.calce };
    }).sort(function (a, b) { return b.s - a.s; });
    return lista;
  }

  function analizar(x, estilos) {
    var activos = x.rms.filter(function (r) { return r > 0.004; }).length;
    var r = { silencio: false, segundos: Math.round(x.seg * 10) / 10 };
    if (x.seg < 2 || activos < Math.max(2, x.rms.length * 0.02)) { r.silencio = true; return r; }
    /* sin notas que se sostengan (solo golpes o un clic) no hay tonalidad: queda la que estaba */
    if (x.cromaN >= 3) {
      var k = tonalidad(x.croma);
      r.tonica = k.tonica; r.menor = k.menor; r.tono = NOMBRES[k.tonica] + (k.menor ? ' menor' : ' mayor'); r.confTono = Math.round(k.margen * 100) / 100;
    }
    var env = envolventes(x.fl), suma = new Float64Array(env[0].length);
    for (var i = 0; i < suma.length; i++) suma[i] = env[0][i] + env[1][i] + env[2][i];
    var tp = tempo(suma, x.fps);
    r.bpm = Math.round(tp.bpm); r.pulso = r.bpm;
    var lista = estilo(env, x.fps, tp.bpm, tp.ac, estilos);
    if (lista && lista.length) {
      var g = lista[0], s2 = lista[1] ? lista[1].s : -9;
      r.estilo = g.id; r.estiloNombre = g.t; r.bpm = Math.round(g.bpm);
      r.confianza = g.calce > 0.35 && g.s - s2 > 0.05 ? 'alta' : 'baja';
      r.candidatos = lista.slice(0, 5).map(function (c) { return [c.id, Math.round(c.s * 100) / 100]; });
    }
    r.bpm = Math.max(50, Math.min(200, r.bpm));
    return r;
  }

  function linea(r) {
    if (!r || r.silencio) return 'No oí música';
    var e = r.estiloNombre ? (r.confianza === 'baja' ? 'Parece ' + r.estiloNombre.toLowerCase() : r.estiloNombre) + ' · ' : '';
    return e + r.tono + ' · ' + r.bpm + ' BPM';
  }

  var api = { nuevo: nuevo, estilosDe: estilosDe, linea: linea, MIN_SEG: MIN_SEG, MAX_SEG: MAX_SEG, NOMBRES: NOMBRES, _tonalidad: tonalidad, _opc: OPC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.EstudioEscucha = api;
})(typeof window !== 'undefined' ? window : this);

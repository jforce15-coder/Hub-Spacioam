/* Profundidad de escena del Modo creador (Juan, 30-dic-2026; registro pjmya161lb556).
   En el Movie still, cada panel sabe a qué distancia está cada cosa: el piso sale del horizonte del panel y cada figura del
   pie donde la dibuja el lápiz (CreadorLapiz.capas). Con esa distancia se alumbra por separado lo cercano, el medio y el fondo.
   Juan eligió la C · «Luz viva» del banco «Profundidad de escena» y pidió además (30-dic-2026):
     - que la luz viva también se mueva en vertical (sube y baja), no solo de lado y hacia el fondo;
     - ajustes para elegir: solo oscurecer el fondo, solo aclarar el frente, luces de estudio al frente, luz de cine,
       niebla en el fondo y niebla al frente.
   Una sola pieza: aquí viven los ajustes, la distancia, la cuenta de la luz y la frase que va a la ficha (iluminación),
   de donde sale el prompt del movie still (storyboardPromptStill_ de apps-script/storyboardestilo.js: aquí no se arma
   ningún prompt). No llama a nadie ni gasta nada.
   Lo revisa .github/creador-luz.js. Decisión 255 (docs/decisiones/255-profundidad-de-escena.md). */
(function (raiz) {
  'use strict';
  var AJUSTES = {
    luz: ['original', 'viva', 'estudio', 'cine'],
    fondo: ['normal', 'oscuro', 'niebla'],
    frente: ['normal', 'claro', 'niebla'],
    tono: ['fria', 'neutra', 'calida']
  };
  var NOMBRE = {
    luz: { original: 'Original', viva: 'Luz viva', estudio: 'Estudio', cine: 'Cine' },
    fondo: { normal: 'Normal', oscuro: 'Oscurecer', niebla: 'Niebla' },
    frente: { normal: 'Normal', claro: 'Aclarar', niebla: 'Niebla' },
    tono: { fria: 'Fría', neutra: 'Neutra', calida: 'Cálida' }
  };
  var DEF = { luz: 'viva', fondo: 'normal', frente: 'normal', tono: 'calida', x: -0.35, z: 0.45, alto: 0.4 };

  function uno(v, l, d) { return l.indexOf(v) >= 0 ? v : d; }
  function num(v, a, b, d) { var n = Number(v); return isFinite(n) ? Math.max(a, Math.min(b, n)) : d; }
  function r2(n) { return Math.round(n * 100) / 100; }
  /* La luz de un panel: { luz, fondo, frente, tono, x (-1 izquierda a 1 derecha), z (0 cerca a 1 al fondo), alto (0 al piso a 1 arriba) }. */
  function normLuz(l) {
    l = l && typeof l === 'object' ? l : {};
    return { luz: uno(l.luz, AJUSTES.luz, DEF.luz), fondo: uno(l.fondo, AJUSTES.fondo, DEF.fondo), frente: uno(l.frente, AJUSTES.frente, DEF.frente),
      tono: uno(l.tono, AJUSTES.tono, DEF.tono), x: r2(num(l.x, -1, 1, DEF.x)), z: r2(num(l.z, 0, 1, DEF.z)), alto: r2(num(l.alto, 0, 1, DEF.alto)) };
  }
  function esOriginal(l) { l = normLuz(l); return l.luz === 'original' && l.fondo === 'normal' && l.frente === 'normal'; }

  /* La frase para la ficha (campo iluminación): dice lo que se ve, en palabras de dirección de fotografía. */
  function describir(lIn) {
    var l = normLuz(lIn), partes = [];
    var tono = { fria: 'fría', neutra: 'blanca', calida: 'cálida' }[l.tono];
    if (l.luz === 'viva') {
      var lado = l.x < -0.33 ? 'a la izquierda' : l.x > 0.33 ? 'a la derecha' : 'al centro';
      var dist = l.z < 0.34 ? 'cerca de la cámara' : l.z > 0.66 ? 'al fondo' : 'a media distancia';
      var alto = l.alto < 0.34 ? 'baja, casi al piso' : l.alto > 0.66 ? 'alta, desde arriba' : 'a la altura de las personas';
      partes.push('Escena en penumbra con una sola luz ' + tono + ' ' + lado + ', ' + dist + ' y ' + alto + ': alumbra solo lo que tiene cerca');
    } else if (l.luz === 'estudio') partes.push('Luces de estudio profesionales al frente: luz principal suave y de relleno, ' + tono + ', sobre los personajes; el fondo más bajo');
    else if (l.luz === 'cine') partes.push('Luz de cine: luz principal ' + tono + ' de lado sobre los personajes, contraluz y fondo en tonos azul verdoso, contraste alto y viñeta');
    if (l.fondo === 'oscuro') partes.push('el fondo oscurecido');
    if (l.fondo === 'niebla') partes.push('niebla en el fondo que borra la distancia');
    if (l.frente === 'claro') partes.push('el frente aclarado');
    if (l.frente === 'niebla') partes.push('niebla baja al frente, entre la cámara y los personajes');
    if (!partes.length) return '';
    var t = partes.join('; ');
    return t.charAt(0).toUpperCase() + t.slice(1) + '.';
  }

  /* ── La distancia: una cámara a 1,6 m del piso, mirando al horizonte del panel ── */
  var CAM = 1.6, FOCO = 1.2, LEJOS = 60, CERCA = 1.2;
  function pisoA(v, hz) { return v > hz + 0.002 ? Math.min(LEJOS, Math.max(CERCA, CAM * FOCO / (v - hz))) : LEJOS; }   // v y hz de 0 (arriba) a 1 (abajo) → metros
  /* El mapa de distancia de un panel de W × H puntos: metros y de 0 (lo más cerca) a 1 (lo más lejos) por punto.
     capas = CreadorLapiz.capas(panel, escena): { hz, figuras: [{ x0, x1, y0, y1, pie }] } en 160 × 90.
     mascara (opcional, RGBA de las figuras solas: CreadorLapiz.panel(p, e, { solo: 'figuras' })): la figura toma su distancia
     solo donde está dibujada, no en el piso de alrededor; así la luz sigue su silueta y no se ve un rectángulo. */
  function mapa(capas, W, H, mascara) {
    capas = capas || {}; var hz = num(capas.hz, 0, 90, 50) / 90, figs = (capas.figuras || []).slice();
    var asp = W / H, n = W * H, d = new Float32Array(n), t = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n);
    var i, x, y;
    for (y = 0; y < H; y++) { var v = (y + 0.5) / H, dp = pisoA(v, hz); for (x = 0; x < W; x++) d[y * W + x] = dp; }
    figs.forEach(function (g) {   // de atrás para adelante: la de adelante tapa
      var dg = pisoA(num(g.pie, 0, 90, 90) / 90, hz);
      var xa = Math.max(0, Math.floor(g.x0 / 160 * W)), xb = Math.min(W - 1, Math.ceil(g.x1 / 160 * W)), ya = Math.max(0, Math.floor(g.y0 / 90 * H)), yb = Math.min(H - 1, Math.ceil(g.y1 / 90 * H));
      var cx = (xa + xb) / 2, rx = Math.max(1, (xb - xa) / 2), cy = (ya + yb) / 2, ry = Math.max(1, (yb - ya) / 2);
      for (y = ya; y <= yb; y++) for (x = xa; x <= xb; x++) {
        var kx = (x - cx) / rx, ky = (y - cy) / ry; if (kx * kx + ky * ky * 0.35 > 1.1) continue;   // la silueta como un óvalo alto
        i = y * W + x;
        if (mascara && mascara[i * 4 + 3] < 24) continue;   // fuera de su dibujo: queda con la distancia de lo que hay detrás
        if (dg < d[i]) d[i] = dg;
      }
    });
    var dmin = LEJOS; for (i = 0; i < n; i++) if (d[i] < dmin) dmin = d[i];
    var l0 = Math.log(Math.min(dmin, LEJOS / 2)), l1 = Math.log(LEJOS);   // 0 es lo más cercano de ESTE panel: cerca, medio y fondo se miden en cada uno
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; var di = d[i], u = (x + 0.5) / W, vv = (y + 0.5) / H;
      t[i] = (Math.log(di) - l0) / (l1 - l0);
      X[i] = (u - 0.5) * asp * di / FOCO;
      Y[i] = Math.max(0, CAM + (hz - vv) * di / FOCO);
    }
    return { W: W, H: H, hz: hz, asp: asp, d: d, t: t, X: X, Y: Y };
  }

  /* Dónde está la luz viva en el mundo (metros) y en la pantalla (0 a 1). La vertical la mueve el riel «Altura». */
  function luzMundo(lIn, asp) {
    var l = normLuz(lIn), z = 1.6 * Math.pow(14, l.z), alto = 0.15 + l.alto * 3.2;
    return { x: l.x * z * (asp || 16 / 9) / (2 * FOCO) * 0.92, y: alto, z: z };
  }
  function enPantalla(lIn, hz, asp) {
    var m = luzMundo(lIn, asp); asp = asp || 16 / 9;
    return { u: 0.5 + m.x * FOCO / (m.z * asp), v: hz + (CAM - m.y) * FOCO / m.z, pu: 0.5 + m.x * FOCO / (m.z * asp), pv: hz + CAM * FOCO / m.z };   // pu, pv: su punto en el piso
  }
  /* Del dedo en la pantalla (u, v de 0 a 1) a la luz: arrastrar por el piso la lleva de lado y hacia el fondo; la altura no cambia. */
  function desdePantalla(lIn, u, v, hz, asp) {
    var l = normLuz(lIn); asp = asp || 16 / 9;
    var vv = Math.max(hz + 0.02, Math.min(1, v)), d = Math.min(1.6 * 14, Math.max(1.6, CAM * FOCO / (vv - hz)));
    l.z = r2(Math.log(d / 1.6) / Math.log(14));
    l.x = r2(num((u - 0.5) * 2 / 0.92, -1, 1, 0));   // la inversa de luzMundo: el lado no depende de la distancia en pantalla
    return l;
  }

  function liso(a, b, x) { var k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }
  var TONO = { fria: [0.62, 0.78, 1.15], neutra: [1, 0.97, 0.92], calida: [1.25, 0.86, 0.5] };
  /* La cuenta de la luz: de la imagen base (RGBA) a la iluminada, punto por punto, con el mapa de distancia. */
  function iluminar(base, M, lIn, salida) {
    var l = normLuz(lIn), n = M.W * M.H, o = salida || new Uint8ClampedArray(base.length), c = TONO[l.tono];
    var L = luzMundo(l, M.asp), viva = l.luz === 'viva', est = l.luz === 'estudio', cine = l.luz === 'cine';
    var fog = viva || cine ? [0.42, 0.5, 0.62] : [0.86, 0.85, 0.82];
    for (var i = 0; i < n; i++) {
      var t = M.t[i], j = i * 4, u = (i % M.W + 0.5) / M.W, v = (Math.floor(i / M.W) + 0.5) / M.H;
      var mr = 1, mg = 1, mb = 1;
      if (viva) {
        var dx = M.X[i] - L.x, dy = M.Y[i] - L.y, dz = M.d[i] - L.z, dist2 = dx * dx + dy * dy + dz * dz;
        var k = 2.6 / (1 + dist2 / 3.2);   // se apaga con la distancia: alumbra solo lo que tiene cerca
        mr = 0.3 + c[0] * k; mg = 0.34 + c[1] * k; mb = 0.46 + c[2] * k;
      } else if (est) {
        var key = 0.88 + 0.24 * (1 - u), frente = 1 - liso(0.25, 0.6, t);
        var m = 0.66 + (1.12 * key - 0.66) * frente;
        mr = m * (l.tono === 'calida' ? 1.06 : l.tono === 'fria' ? 0.94 : 1); mg = m; mb = m * (l.tono === 'fria' ? 1.08 : l.tono === 'calida' ? 0.92 : 1);
      } else if (cine) {
        var lad = 0.55 + 0.75 * Math.max(0, 1 - u * 1.4), cerca = 1 - liso(0.3, 0.65, t);
        mr = 0.42 * (1 - cerca) + c[0] * lad * cerca; mg = 0.55 * (1 - cerca) + c[1] * lad * cerca; mb = 0.62 * (1 - cerca) + c[2] * lad * cerca;
      }
      if (l.fondo === 'oscuro') { var f = 1 - 0.62 * liso(0.5, 0.85, t); mr *= f; mg *= f; mb *= f; }
      if (l.frente === 'claro') { var a = 1 + 0.32 * (1 - liso(0.15, 0.5, t)); mr *= a; mg *= a; mb *= a; }
      if (viva || cine) { var vi = 1 - 0.55 * Math.pow(Math.hypot(u - 0.5, v - 0.5) * 1.35, 2.2); mr *= vi; mg *= vi; mb *= vi; }
      var R = base[j] / 255 * mr, G = base[j + 1] / 255 * mg, B = base[j + 2] / 255 * mb;
      if (cine) { R = R * R * (3 - 2 * R); G = G * G * (3 - 2 * G); B = B * B * (3 - 2 * B); }   // la curva de contraste de cine
      var nf = 0;
      if (l.fondo === 'niebla') nf = Math.max(nf, 0.78 * liso(0.42, 0.95, t));
      if (l.frente === 'niebla') nf = Math.max(nf, 0.55 * (1 - liso(0.08, 0.4, t)) * liso(0.45, 1, v));
      if (nf) { R += (fog[0] - R) * nf; G += (fog[1] - G) * nf; B += (fog[2] - B) * nf; }
      o[j] = R * 255; o[j + 1] = G * 255; o[j + 2] = B * 255; o[j + 3] = base[j + 3];
    }
    return o;
  }

  var API = { AJUSTES: AJUSTES, NOMBRE: NOMBRE, normLuz: normLuz, esOriginal: esOriginal, describir: describir, mapa: mapa, iluminar: iluminar,
    luzMundo: luzMundo, enPantalla: enPantalla, desdePantalla: desdePantalla, version: '2026-12-30' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CreadorLuz = API;
})(typeof window !== 'undefined' ? window : this);

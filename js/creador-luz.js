/* Profundidad de escena del Modo creador (Juan, 30-dic-2026; registro pjmya161lb556).
   En el Movie still, cada panel sabe a qué distancia está cada cosa: el piso sale del horizonte del panel y cada figura del
   pie donde la dibuja el lápiz (CreadorLapiz.capas). Con esa distancia se alumbra por separado lo cercano, el medio y el fondo.
   Juan eligió la C · «Luz viva» del banco «Profundidad de escena» y pidió además (30-dic-2026):
     - que la luz viva también se mueva en vertical (sube y baja), no solo de lado y hacia el fondo;
     - ajustes para elegir: solo oscurecer el fondo, solo aclarar el frente, luces de estudio al frente, luz de cine,
       niebla en el fondo y niebla al frente.
   La luz viva es la luz PRINCIPAL de toda la escena (Juan, 31-dic-2026: «debería ser para la iluminación general de la
   escena… de dónde viene la luz del sujeto o de la escena»): alumbra piso, personajes y fondo según de dónde viene, con sus
   sombras, y se combina con el estilo (Natural, Estudio, Cine), el fondo, el frente y el tono. Nunca vuelve a ser un estilo más.
   Una sola pieza: aquí viven los ajustes, la distancia, la cuenta de la luz y la frase que va a la ficha (iluminación),
   de donde sale el prompt del movie still (storyboardPromptStill_ de apps-script/storyboardestilo.js: aquí no se arma
   ningún prompt). No llama a nadie ni gasta nada.
   Lo revisa .github/creador-luz.js. Decisión 255 (docs/decisiones/255-profundidad-de-escena.md). */
(function (raiz) {
  'use strict';
  var AJUSTES = {
    viva: ['apagada', 'suave', 'media', 'fuerte'],
    luz: ['natural', 'estudio', 'cine'],
    fondo: ['normal', 'oscuro', 'niebla'],
    frente: ['normal', 'claro', 'niebla'],
    tono: ['fria', 'neutra', 'calida']
  };
  var NOMBRE = {
    viva: { apagada: 'Apagada', suave: 'Suave', media: 'Media', fuerte: 'Fuerte' },
    luz: { natural: 'Natural', estudio: 'Estudio', cine: 'Cine' },
    fondo: { normal: 'Normal', oscuro: 'Oscurecer', niebla: 'Niebla' },
    frente: { normal: 'Normal', claro: 'Aclarar', niebla: 'Niebla' },
    tono: { fria: 'Fría', neutra: 'Neutra', calida: 'Cálida' }
  };
  var DEF = { viva: 'media', luz: 'natural', fondo: 'normal', frente: 'normal', tono: 'calida', x: -0.35, z: 0.45, alto: 0.4 };

  function uno(v, l, d) { return l.indexOf(v) >= 0 ? v : d; }
  function num(v, a, b, d) { var n = Number(v); return isFinite(n) ? Math.max(a, Math.min(b, n)) : d; }
  function r2(n) { return Math.round(n * 100) / 100; }
  /* La luz de un panel: { viva (de dónde viene y qué tan fuerte), luz (el estilo), fondo, frente, tono, x (-1 izquierda a
     1 derecha), z (0 cerca a 1 al fondo), alto (0 al piso a 1 arriba), sujeto (dónde está el personaje, en la escala de z, o null) }.
     Lo guardado el 30-dic-2026 traía «viva» y «original» como estilos: se leen como lo que eran (luz sin «viva»). */
  function normLuz(l) {
    l = l && typeof l === 'object' ? l : {};
    var viva = AJUSTES.viva.indexOf(l.viva) >= 0 ? l.viva : l.luz === 'original' || l.luz === 'estudio' || l.luz === 'cine' ? 'apagada' : DEF.viva;
    return { viva: viva, luz: uno(l.luz, AJUSTES.luz, DEF.luz), fondo: uno(l.fondo, AJUSTES.fondo, DEF.fondo), frente: uno(l.frente, AJUSTES.frente, DEF.frente),
      tono: uno(l.tono, AJUSTES.tono, DEF.tono), x: r2(num(l.x, -1, 1, DEF.x)), z: r2(num(l.z, 0, 1, DEF.z)), alto: r2(num(l.alto, 0, 1, DEF.alto)),
      sujeto: l.sujeto == null ? null : r2(num(l.sujeto, 0, 1, 0.3)) };
  }
  function hayViva(l) { return normLuz(l).viva !== 'apagada'; }
  function esOriginal(l) { l = normLuz(l); return l.viva === 'apagada' && l.luz === 'natural' && l.fondo === 'normal' && l.frente === 'normal'; }

  /* La frase para la ficha (campo iluminación): dice lo que se ve, en palabras de dirección de fotografía. */
  function describir(lIn) {
    var l = normLuz(lIn), partes = [], viva = l.viva !== 'apagada';
    var tono = { fria: 'fría', neutra: 'blanca', calida: 'cálida' }[l.tono];
    if (viva) {
      var lado = l.x < -0.2 ? 'desde la izquierda' : l.x > 0.2 ? 'desde la derecha' : 'desde el centro';
      var sj = l.sujeto == null ? 0.4 : l.sujeto, dz = l.z - sj, quien = l.sujeto == null ? 'la escena' : 'los personajes';
      var dist = dz > 0.1 ? 'detrás de ' + quien + ' (contraluz)' : dz < -0.1 ? 'por delante de ' + quien : l.sujeto == null ? 'a media distancia' : 'a la altura de los personajes en el piso';
      var alto = l.alto < 0.34 ? 'baja, casi al piso' : l.alto > 0.66 ? 'alta, desde arriba' : 'a la altura de los ojos';
      var caen = [l.x < -0.2 ? 'a la derecha' : l.x > 0.2 ? 'a la izquierda' : '', dz > 0.1 ? 'hacia la cámara' : dz < -0.1 ? 'hacia el fondo' : ''].filter(Boolean).join(' y ');
      partes.push('Luz principal ' + tono + ' ' + { suave: 'suave', media: 'de fuerza media', fuerte: 'fuerte y de sombras marcadas' }[l.viva] + ' ' + lado + ', ' + dist + ' y ' + alto + ': ilumina toda la escena' + (caen ? ' y las sombras caen ' + caen : ''));
    }
    if (l.luz === 'estudio') partes.push(viva ? 'acabado de estudio profesional, con relleno suave en los personajes y el fondo más bajo'
      : 'Luces de estudio profesionales al frente: luz principal suave y de relleno, ' + tono + ', sobre los personajes; el fondo más bajo');
    else if (l.luz === 'cine') partes.push(viva ? 'look de cine, con fondo en tonos azul verdoso, contraste alto y viñeta'
      : 'Luz de cine: luz principal ' + tono + ' de lado sobre los personajes, contraluz y fondo en tonos azul verdoso, contraste alto y viñeta');
    if (l.fondo === 'oscuro') partes.push('el fondo oscurecido');
    if (l.fondo === 'niebla') partes.push('niebla en el fondo que borra la distancia');
    if (l.frente === 'claro') partes.push('el frente aclarado');
    if (l.frente === 'niebla') partes.push('niebla baja al frente, entre la cámara y los personajes');
    if (!partes.length) return '';
    var t = partes.join('; ');
    return t.charAt(0).toUpperCase() + t.slice(1) + '.';
  }
  /* Lo mismo en corto, para leerlo mientras se arrastra: de dónde viene y a qué altura. La frase entera va a la ficha. */
  function corta(lIn) {
    var l = normLuz(lIn); if (l.viva === 'apagada') return esOriginal(l) ? 'Luz original del panel, sin cambios.' : 'La luz viva está apagada.';
    var dz = l.z - (l.sujeto == null ? 0.4 : l.sujeto);
    return 'Viene ' + (l.x < -0.2 ? 'de la izquierda' : l.x > 0.2 ? 'de la derecha' : 'del centro') + (dz > 0.1 ? ', a contraluz' : dz < -0.1 ? ', de frente' : ', de costado') + ' y ' + (l.alto < 0.34 ? 'desde abajo' : l.alto > 0.66 ? 'desde arriba' : 'a la altura de los ojos') + '.';
  }
  /* ¿Este texto de Iluminación lo escribió esta luz (y no la persona)? Solo así «sin cambios» lo puede borrar. */
  function esSuya(texto, l) { return !!l && !!texto && (texto === describir(l) || /^Escena en penumbra con una sola luz /.test(texto)); }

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
    var de = new Int8Array(n).fill(-1), nx = new Float32Array(n), ny = new Float32Array(n), vin = new Float32Array(n), cajas = [];   // de quién es cada punto y hacia dónde mira su superficie
    var i, x, y;
    for (y = 0; y < H; y++) { var v = (y + 0.5) / H, dp = pisoA(v, hz); for (x = 0; x < W; x++) d[y * W + x] = dp; }
    figs.forEach(function (g, q) {   // de atrás para adelante: la de adelante tapa
      var dg = pisoA(num(g.pie, 0, 90, 90) / 90, hz);
      var xa = Math.max(0, Math.floor(g.x0 / 160 * W)), xb = Math.min(W - 1, Math.ceil(g.x1 / 160 * W)), ya = Math.max(0, Math.floor(g.y0 / 90 * H)), yb = Math.min(H - 1, Math.ceil(g.y1 / 90 * H));
      var cx = (xa + xb) / 2, rx = Math.max(1, (xb - xa) / 2), cy = (ya + yb) / 2, ry = Math.max(1, (yb - ya) / 2);
      cajas.push({ xa: xa, xb: xb, ya: ya, yb: yb, d: dg });
      for (y = ya; y <= yb; y++) for (x = xa; x <= xb; x++) {
        var kx = (x - cx) / rx, ky = (y - cy) / ry; if (kx * kx + ky * ky * 0.35 > 1.1) continue;   // la silueta como un óvalo alto
        i = y * W + x;
        if (mascara && mascara[i * 4 + 3] < 24) continue;   // fuera de su dibujo: queda con la distancia de lo que hay detrás
        if (dg <= d[i]) { d[i] = dg; de[i] = q; nx[i] = kx * 0.55; ny[i] = -ky * 0.45; }
      }
    });
    /* Un brazo en alto o la punta del pelo salen de la caja de su figura: lo que está dibujado es de la figura más cercana. */
    if (mascara && cajas.length) {
      var orig = cajas.map(function (f) { return { xa: f.xa, xb: f.xb, ya: f.ya, yb: f.yb }; });
      for (i = 0; i < n; i++) {
        if (de[i] >= 0 || mascara[i * 4 + 3] < 24) continue;
        x = i % W; y = (i - x) / W; var cual = -1, menos = W * 0.2;
        orig.forEach(function (f, q) { var lx = Math.max(f.xa - x, x - f.xb, 0), ly = Math.max(f.ya - y, y - f.yb, 0), l = lx + ly; if (l <= menos) { menos = l; cual = q; } });
        if (cual < 0) continue;
        var fc = cajas[cual]; if (y > orig[cual].yb) continue;   // debajo del pie es su sombra dibujada: queda en el piso
        de[i] = cual; d[i] = Math.min(d[i], fc.d);
        fc.xa = Math.min(fc.xa, x); fc.xb = Math.max(fc.xb, x); fc.ya = Math.min(fc.ya, y);
      }
    }
    /* La silueta suavizada: su borde dice hacia dónde mira el cuerpo (se alumbra del lado de la luz) y es la forma de su sombra. */
    var sil = new Float32Array(n); for (i = 0; i < n; i++) sil[i] = de[i] >= 0 ? 1 : 0;
    var rb = Math.max(1, Math.round(W / 70)); sil = suaviza(suaviza(sil, W, H, rb), W, H, rb);
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      i = y * W + x; if (de[i] < 0) continue;
      nx[i] -= (sil[i + 1] - sil[i - 1]) * rb * 1.5; ny[i] += (sil[i + W] - sil[i - W]) * rb * 1.5;   // hacia afuera del cuerpo; arriba es positivo
      var ln = Math.hypot(nx[i], ny[i]); if (ln > 0.96) { nx[i] *= 0.96 / ln; ny[i] *= 0.96 / ln; }
    }
    var dmin = LEJOS; for (i = 0; i < n; i++) if (d[i] < dmin) dmin = d[i];
    var l0 = Math.log(Math.min(dmin, LEJOS / 2)), l1 = Math.log(LEJOS);   // 0 es lo más cercano de ESTE panel: cerca, medio y fondo se miden en cada uno
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; var di = d[i], u = (x + 0.5) / W, vv = (y + 0.5) / H;
      t[i] = (Math.log(di) - l0) / (l1 - l0);
      X[i] = (u - 0.5) * asp * di / FOCO;
      Y[i] = Math.max(0, CAM + (hz - vv) * di / FOCO);
      vin[i] = 1 - 0.55 * Math.pow(Math.sqrt((u - 0.5) * (u - 0.5) + (vv - 0.5) * (vv - 0.5)) * 1.35, 2.2);   // la viñeta del cine: se hace una vez, no en cada arrastre
    }
    var mayor = cajas.slice().sort(function (a, b) { return (b.xb - b.xa) * (b.yb - b.ya) - (a.xb - a.xa) * (a.yb - a.ya); })[0];
    return { W: W, H: H, hz: hz, asp: asp, d: d, t: t, X: X, Y: Y, de: de, nx: nx, ny: ny, sil: sil, vin: vin, figuras: cajas,
      sujeto: mayor ? r2(num(Math.log(mayor.d / 1.6) / Math.log(14), 0, 1, 0.3)) : null };   // sujeto: dónde está el personaje más grande, en la escala de z
  }
  /* Un promedio de caja de radio r, primero de lado y luego de alto: cuesta lo mismo con cualquier radio. */
  function suaviza(a, W, H, r) {
    var b = new Float32Array(a.length), c = new Float32Array(a.length), x, y, s, k = 2 * r + 1;
    for (y = 0; y < H; y++) { s = 0; for (x = -r; x < W; x++) { s += (x + r < W ? a[y * W + x + r] : 0) - (x - r - 1 >= 0 ? a[y * W + x - r - 1] : 0); if (x >= 0) b[y * W + x] = s / k; } }
    for (x = 0; x < W; x++) { s = 0; for (y = -r; y < H; y++) { s += (y + r < H ? b[(y + r) * W + x] : 0) - (y - r - 1 >= 0 ? b[(y - r - 1) * W + x] : 0); if (y >= 0) c[y * W + x] = s / k; } }
    return c;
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
  /* Cuánta luz viva le llega a un punto (0 en sombra a ~1,3 de frente a ella). Toda la escena recibe: el piso según su ángulo y
     las sombras de las figuras, cada figura del lado que mira a la luz, y el fondo más del lado de donde viene. */
  function llega(M, L, P, i, u) {
    var q = M.de[i], vx = L.x - M.X[i], vz = L.z - M.d[i];
    if (q >= 0) {
      var vy = L.y - M.Y[i], ln = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1, nz = Math.sqrt(1 - M.nx[i] * M.nx[i] - M.ny[i] * M.ny[i]);
      var cae = (M.nx[i] * vx + M.ny[i] * vy - nz * vz) / ln;
      return Math.max(0, (cae + 0.45) / 1.45) * (0.75 + 0.6 / (1 + ln * ln / 14));
    }
    var lado = 1 - Math.min(1, Math.abs(u - P.u)), v = (Math.floor(i / M.W) + 0.5) / M.H;
    if (v <= M.hz) return (0.3 + 0.62 * lado * lado) * (0.8 + 0.4 * P.t);
    var lp = Math.sqrt(vx * vx + L.y * L.y + vz * vz) || 1, s = 0.34 + 0.8 * Math.sqrt(L.y / lp) * (0.6 + 0.4 * lado) + 0.12 * lado, som = 0;
    for (var g = 0; g < M.figuras.length; g++) {   // del piso a la luz: si una figura está en medio, ahí cae su sombra
      var f = M.figuras[g], k = (f.d - M.d[i]) / vz; if (!(k > 0 && k < 1)) continue;
      var px = Math.round((0.5 + (M.X[i] + k * vx) * FOCO / (f.d * M.asp)) * M.W), py = Math.round((M.hz + (CAM - k * L.y) * FOCO / f.d) * M.H);
      if (px < f.xa - 2 || px > f.xb + 2 || py < f.ya - 2 || py > f.yb || px < 0 || px >= M.W || py < 0 || py >= M.H) continue;
      som = Math.max(som, M.sil[py * M.W + px] * (1 - 0.45 * k));
    }
    return s * (1 - 0.8 * som);
  }
  /* Qué tan fuerte: lo que queda sin luz (sombra) y lo que suma la luz viva. */
  var FUERZA = { suave: { base: 0.68, luz: 0.42 }, media: { base: 0.46, luz: 0.78 }, fuerte: { base: 0.24, luz: 1.18 } };
  /* La cuenta de la luz: de la imagen base (RGBA) a la iluminada, punto por punto, con el mapa de distancia. */
  function iluminar(base, M, lIn, salida) {
    var l = normLuz(lIn), n = M.W * M.H, o = salida || new Uint8ClampedArray(base.length), c = TONO[l.tono];
    var L = luzMundo(l, M.asp), viva = l.viva !== 'apagada', est = l.luz === 'estudio', cine = l.luz === 'cine';
    var F = FUERZA[l.viva], P = { u: enPantalla(l, M.hz, M.asp).u, t: l.z }, s = 0, cv = [0, 1, 2].map(function (q) { return 1 + (c[q] - 1) * 0.7; });   // toda la escena toma el tono, sin quemarse
    var fog = cine ? [0.42, 0.5, 0.62] : [0.86, 0.85, 0.82];
    for (var i = 0; i < n; i++) {
      var t = M.t[i], j = i * 4, u = (i % M.W + 0.5) / M.W, v = (Math.floor(i / M.W) + 0.5) / M.H;
      var mr = 1, mg = 1, mb = 1;
      if (viva) s = llega(M, L, P, i, u);
      if (viva && est) {   // estudio: relleno parejo; la viva manda en los personajes y el fondo queda más bajo
        var fe = 1 - liso(0.25, 0.6, t), be = 0.42 + F.base * 0.4, ke = F.luz * 0.62 * (0.35 + 0.65 * fe) * s;
        mr = be + cv[0] * ke; mg = be + cv[1] * ke; mb = be + cv[2] * ke;
      } else if (viva && cine) {   // cine: las sombras se van al azul verdoso y la viva pone el color
        var fc = 1 - liso(0.3, 0.65, t), bc = 0.6 + F.base * 0.55, kc = F.luz * (0.55 + 0.6 * fc) * s;
        mr = 0.42 * bc + c[0] * kc; mg = 0.55 * bc + c[1] * kc; mb = 0.62 * bc + c[2] * kc;
      } else if (viva) {
        mr = F.base * 0.94 + cv[0] * F.luz * s; mg = F.base + cv[1] * F.luz * s; mb = F.base * 1.1 + cv[2] * F.luz * s;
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
      if (cine) { var vi = M.vin[i]; mr *= vi; mg *= vi; mb *= vi; }
      var R = base[j] / 255 * mr, G = base[j + 1] / 255 * mg, B = base[j + 2] / 255 * mb;
      if (cine) { R = Math.min(1, R); G = Math.min(1, G); B = Math.min(1, B); R = R * R * (3 - 2 * R); G = G * G * (3 - 2 * G); B = B * B * (3 - 2 * B); }   // la curva de contraste de cine
      var nf = 0;
      if (l.fondo === 'niebla') nf = Math.max(nf, 0.78 * liso(0.42, 0.95, t));
      if (l.frente === 'niebla') nf = Math.max(nf, 0.55 * (1 - liso(0.08, 0.4, t)) * liso(0.45, 1, v));
      if (nf) { R += (fog[0] - R) * nf; G += (fog[1] - G) * nf; B += (fog[2] - B) * nf; }
      o[j] = R * 255; o[j + 1] = G * 255; o[j + 2] = B * 255; o[j + 3] = base[j + 3];
    }
    return o;
  }

  var API = { AJUSTES: AJUSTES, NOMBRE: NOMBRE, normLuz: normLuz, hayViva: hayViva, esOriginal: esOriginal, esSuya: esSuya, describir: describir, corta: corta, mapa: mapa, iluminar: iluminar,
    luzMundo: luzMundo, enPantalla: enPantalla, desdePantalla: desdePantalla, version: '2026-12-31' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CreadorLuz = API;
})(typeof window !== 'undefined' ? window : this);

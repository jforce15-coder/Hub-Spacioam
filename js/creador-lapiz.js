/* Spacio AM · El lápiz del Modo creador: UNA SOLA PIEZA dibuja (Juan, 14-dic-2026; Hub, registro pjmxnc57n8715).
   La Cámara de Alma → Creador → paso 0 «Escena»: lo que Juan describe lo convierte Claude en JSON (apps-script/creador.js) y
   AQUÍ se vuelve dibujo, al estilo story sketch de los storyboards de cine de los 80 y 90 (opción C, elegida por Juan: lo
   dibuja Claude en SVG, sin servicios de imágenes): lápiz azul de construcción abajo, grafito con presión variable encima,
   tres grises de marcador, flechas y palabras de cámara en rojo, tarjeta crema con grano, tachuela o cinta, «SEQ 03 · 01»
   y la nota a mano. Ni la página (alma/creador.html) ni Claude escriben SVG suelto: mandan JSON y esta pieza dibuja. Lo
   revisa .github/creador-lapiz.js (el mismo JSON da el mismo SVG, tiene el lápiz azul, los grises y la tarjeta, y lo que
   llega mal se rechaza con un mensaje que dice qué hacer).
   Contenido siempre original: figuras genéricas que se arman con la pose y el personaje; ningún personaje de marca.

   API (navegador: window.CreadorLapiz; node: require):
     panel(p, escena)            → <svg viewBox="0 0 160 90"> el dibujo del panel (o la foto, si es de Tu material)
     tarjeta(p, escena, opc)     → <svg> la tarjeta completa: papel, tachuela o cinta, cabecera, dibujo, marca y nota.
                                   opc: { seq, inicio, foto } (foto: el cuadro real de Tu material, data:/blob:/https:)
     hoja(personaje, opc)        → <svg> la hoja del personaje (giro, expresiones, atuendos, notas). opc: { giro, seq }
     giroGrande(personaje, T)    → el grupo del personaje grande de la hoja girado T (para arrastrar sin redibujar todo)
     validarEscena(e)            → { ok, errores: [texto que dice qué hacer], avisos }
     tope(paneles)               → { paneles, total, avisos }: tomas de 3 a 8 s, los tramos propios con su duración real,
                                   y nunca más de 2:00 (TOPE_S); lo que sobra se recorta y se avisa
     aplicarCambios(e, cambios)  → { escena, paneles: [n que se redibujan, primero], personajes: [id] }
     normalizar(e)               → la escena con todo lo que falta puesto (lo mismo que dibuja), con su fase
     El proceso (Juan, 18-dic-2026): fase storyboard → still → creacion. puedeFase(e, fase) → { ok, falta };
     fichaDeStoryboard(p, e) · aplicarFicha(e, n, cambios) (el movie still: personajes, escena, iluminación, escenario,
     efectos) · agregarNota(e, n, 'escena'|'transicion', texto, voz) · transicionDe(texto) · fichaFalta(p).
     Este SVG es el boceto rápido y sin costo; el estilo acordado del cuadro terminado y su prompt viven en
     apps-script/storyboardestilo.js (Decisión 125 (docs/decisiones/125-estilo-de-storyboards-y-proceso-del-creador.md)).
     ESQUEMA                     → las listas que acepta (las lee el prompt de Claude)
     Video de artista (Juan, 17-dic-2026; specs/2026-12-17-videos-artista): la escena lleva video { formato, cancion { nombre, seg } }
     y cada panel quien («tu» lo graba el artista, «avatar» su avatar) y mundo (el Mundo con IA en una frase).
     limites(e) → { tope, tomaMin, tomaMax }: sin video, 2:00 y tomas de 3 a 8 s; Video para redes, el largo de la canción hasta
     2:00; Video musical, la canción completa hasta 4:00 con escenas de 3 a 15 s (16 paneles como siempre). tope() y
     validarEscena() usan esos límites; la tarjeta dibuja la marca TÚ o AVATAR y la línea del mundo. */
(function (raiz) {
  'use strict';
  var PI = Math.PI;
  var TOPE_S = 120, TOMA_MIN = 3, TOMA_MAX = 8;
  /* Los límites del Video de artista (decidido por Claudio al construir T1, 23-dic-2026): el musical llega a 4:00 con escenas
     de hasta 15 s para seguir en 16 paneles; el de redes nunca pasa de 2:00 (el tope del Modo creador). */
  var VIDEO_TOPE = { redes: 120, musical: 240 }, VIDEO_TOMA_MAX = { redes: TOMA_MAX, musical: 15 };

  /* ═════════ Lo que acepta (una lista para el validador, el dibujo y el prompt) ═════════ */
  var ESQUEMA = {
    encuadre: ['general', 'conjunto', 'medio', 'primer_plano', 'detalle'],
    mov: ['fija', 'paneo', 'tilt', 'travelling', 'grua', 'zoom_in', 'zoom_out'],
    dir: ['der', 'izq', 'arriba', 'abajo'],
    altura: ['normal', 'baja', 'alta'],
    lugar: ['calle', 'fachadas', 'interior', 'campo', 'playa', 'ciudad', 'cielo', 'liso'],
    luz: ['dia', 'atardecer', 'noche'],
    cosa: ['volcan', 'arbol', 'arco', 'nubes', 'sol', 'luna', 'montanas', 'mesa', 'silla', 'ventana', 'puerta', 'lampara', 'cerca', 'palmera'],
    figura: ['persona', 'perro', 'bici', 'pelota', 'maleta', 'auto', 'globo'],
    pose: ['parado', 'camina', 'corre', 'salta', 'sentado', 'senala', 'brazos_arriba', 'agachado', 'ciclista', 'saluda', 'cae'],
    perro: ['parado', 'corre', 'ladra', 'sentado'],
    giro: ['frente', 'tres_cuartos', 'perfil', 'espalda'],
    mira: ['der', 'izq'],
    expresion: ['neutro', 'sonrie', 'enojado', 'sorprendido', 'triste', 'risa', 'curioso', 'confundido', 'nervioso', 'llora', 'decidido', 'con_sueno'],
    fuente: ['lapiz', 'por_generar', 'propio'],
    clase: ['b-roll', 'toma'],
    edad: ['adulto', 'nino', 'mayor'],
    complexion: ['normal', 'robusto', 'delgado'],
    pelo: ['corto', 'largo', 'calvo', 'chongos', 'coleta', 'rizado'],
    accesorio: ['lentes', 'lentes_aviador', 'sombrero', 'gorra', 'casco', 'bufanda', 'mochila'],
    atuendo: ['diario', 'chumpa', 'ciclista', 'vestido', 'traje', 'deportivo'],
    /* El proceso (Juan, 18-dic-2026): Storyboard → Movie still → Creación. */
    fase: ['storyboard', 'still', 'creacion'],
    ficha: ['personajes', 'escena', 'iluminacion', 'escenario', 'efectos'],
    acabado: ['cine', 'animacion_3d'],
    transicion: ['corte', 'fundido', 'encadenado', 'barrido', 'raccord', 'fundido_negro'],
    quien: ['tu', 'avatar'],
    formato: ['redes', 'musical']
  };
  var GIRO_T = { frente: 0, tres_cuartos: 0.7, perfil: PI / 2, espalda: PI };

  /* ═════════ El lápiz: trazos imperfectos con semilla (el mismo dibujo cada vez) ═════════ */
  var RS = 1;
  function sem(s) { RS = (Math.imul(s | 0, 2654435761) >>> 0) || 7; }
  function R() { RS = (Math.imul(RS, 1664525) + 1013904223) >>> 0; return RS / 4294967296; }
  function J(a) { return (R() - 0.5) * 2 * a; }
  function f(n) { return Math.round(n * 10) / 10; }
  function f2(n) { return Math.round(n * 100) / 100; }
  function cur(p) {
    if (p.length < 2) return '';
    var d = 'M' + f2(p[0][0]) + ' ' + f2(p[0][1]);
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += 'C' + f2(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f2(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f2(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f2(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f2(p2[0]) + ' ' + f2(p2[1]);
    }
    return d;
  }
  function crv(pts, n, jit) { n = n || 1; jit = jit == null ? 0.35 : jit; var d = ''; for (var k = 0; k < n; k++) d += cur(pts.map(function (p) { return [p[0] + J(jit), p[1] + J(jit)]; })); return d; }
  function lin(x1, y1, x2, y2, n, jit) {
    n = n || 2; var len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len, d = '';
    jit = jit == null ? Math.min(0.6, 0.12 + len * 0.01) : jit;
    for (var k = 0; k < n; k++) { var b = J(len * 0.025), mx = (x1 + x2) / 2 + nx * b, my = (y1 + y2) / 2 + ny * b; d += 'M' + f2(x1 + J(jit)) + ' ' + f2(y1 + J(jit)) + 'Q' + f2(mx) + ' ' + f2(my) + ' ' + f2(x2 + J(jit)) + ' ' + f2(y2 + J(jit)); }
    return d;
  }
  function eli(cx, cy, rx, ry, n, a0, a1) {
    n = n || 2; var d = '';
    for (var k = 0; k < n; k++) {
      var ini = a0 != null ? a0 : R() * 6.283, sp = a0 != null ? (a1 - a0) : 6.283 * 1.07, m = Math.max(5, Math.round(Math.abs(sp) / 6.283 * 16)), pts = [];
      for (var i = 0; i <= m; i++) { var a = ini + sp * i / m, r = 1 + J(0.04); pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
      d += cur(pts);
    }
    return d;
  }
  function circ(cx, cy, r) { return 'M' + f2(cx - r) + ' ' + f2(cy) + 'a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(2 * r) + ' 0a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(-2 * r) + ' 0'; }
  function rect(x, y, w, h, n) { return lin(x, y, x + w, y, n) + lin(x + w, y, x + w, y + h, n) + lin(x + w, y + h, x, y + h, n) + lin(x, y + h, x, y, n); }
  function rayas(x, y, w, h, paso) { var d = ''; for (var t = -h; t < w; t += paso) { var a = Math.max(0, -t), b = Math.min(h, w - t); if (b > a + 0.4) d += lin(x + t + a, y + h - a, x + t + b, y + h - b, 1, 0.15); } return d; }
  /* Los cubos de cada dibujo: az lápiz azul · v1 v2 v3 grises de marcador · sh sombreado fino · gf grafito de atrás ·
     gr grafito · os lo más oscuro · rj rojo de cámara · lf lt los lentes · x lo que ya viene armado */
  function H() { return { pa: '', az: '', v1: '', v2: '', v3: '', sh: '', os: '', gf: '', gr: '', rj: '', lf: '', lt: '', x: '' }; }
  function mancha(pts, jit) { return cur(pts.concat([pts[0]]).map(function (p) { return [p[0] + J(jit || 0.2), p[1] + J(jit || 0.2)]; })) + 'Z'; }
  function manchaEli(cx, cy, rx, ry) { var p = []; for (var i = 0; i < 14; i++) { var a = i / 14 * 6.283; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return mancha(p, Math.min(rx, ry) * 0.06); }
  /* EL TRAZO DE LÁPIZ: cada línea central se vuelve un relleno que nace fino, engorda en el medio y se afina al soltar; las
     líneas de abajo de cada dibujo pesan más (presión, sombra de contorno). */
  function trazos(d, W) {
    var subs = [], c = null, x = 0, y = 0, re = /([MCQ])([^MCQ]*)/g, m, i;
    while ((m = re.exec(d))) {
      var n = m[2].trim().split(/\s+/).map(Number);
      if (m[1] === 'M') { c = [[n[0], n[1]]]; subs.push(c); x = n[0]; y = n[1]; }
      else if (m[1] === 'C') { for (i = 1; i <= 6; i++) { var t = i / 6, u = 1 - t; c.push([u * u * u * x + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t * t * t * n[4], u * u * u * y + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t * t * t * n[5]]); } x = n[4]; y = n[5]; }
      else { for (i = 1; i <= 5; i++) { var t2 = i / 5, u2 = 1 - t2; c.push([u2 * u2 * x + 2 * u2 * t2 * n[0] + t2 * t2 * n[2], u2 * u2 * y + 2 * u2 * t2 * n[1] + t2 * t2 * n[3]]); } x = n[2]; y = n[3]; }
    }
    var y0 = Infinity, y1 = -Infinity;
    subs.forEach(function (p) { p.forEach(function (q) { if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }); });
    var rg = Math.max(0.001, y1 - y0), res = '';
    subs.forEach(function (p, k) {
      if (p.length < 2) return;
      var L = [0]; for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      var tot = L[L.length - 1] || 1, pres = 0.75 + 0.5 * (Math.abs(Math.sin((k + 1) * 12.9898) * 43758.5453) % 1), iz = [], de = [];
      for (i = 0; i < p.length; i++) {
        var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
        var w = W * pres * (0.65 + 0.8 * (p[i][1] - y0) / rg) * (0.15 + 0.85 * Math.pow(Math.max(0, Math.sin(PI * L[i] / tot)), 0.5)) / 2;
        iz.push(f2(p[i][0] - ty / tl * w) + ' ' + f2(p[i][1] + tx / tl * w)); de.unshift(f2(p[i][0] + ty / tl * w) + ' ' + f2(p[i][1] - tx / tl * w));
      }
      res += 'M' + iz.join('L') + 'L' + de.join('L') + 'Z';
    });
    return res;
  }
  /* Los colores van en el SVG mismo (sirve igual en la página, en el banco y en la prueba). La clase queda para animar. */
  var TINTA = {
    az: 'fill="none" stroke="#7FA2DE" opacity=".75"', v1: 'fill="#A99F90" opacity=".32"', v2: 'fill="#7E766B" opacity=".45"',
    v3: 'fill="#3C3834" opacity=".78"', sh: 'fill="none" stroke="#57524c" opacity=".55"', gk2: 'fill="#3a3632" opacity=".72"',
    gk: 'fill="#2b2724" opacity=".9"', os: 'fill="#23201e" opacity=".9"', rj: 'fill="#B5432F" opacity=".9"',
    lf: 'fill="#2c2a28" opacity=".62"', lt: 'fill="none" stroke="#191715"'
  };
  function camino(cl, d, extra) { return '<path class="' + cl + '" ' + TINTA[cl] + (extra || '') + ' d="' + d + '"/>'; }
  function out(h, k) {
    var s = '', pl = ' pathLength="1"'; k = k || 1;
    if (h.pa) s += '<path class="pa" fill="#F5ECDA" opacity=".94" d="' + h.pa + '"/>';
    if (h.az) s += camino('az', h.az, ' stroke-width="' + f2(0.55 * k) + '"' + pl);
    ['v1', 'v2', 'v3'].forEach(function (v) { if (h[v]) s += camino(v, h[v]); });
    if (h.sh) s += camino('sh', h.sh, ' stroke-width="' + f2(0.36 * k) + '"');
    if (h.gf) s += camino('gk2', trazos(h.gf, 0.8 * k));
    if (h.gr) s += camino('gk', trazos(h.gr, 1.35 * k));
    if (h.os) s += camino('os', h.os);
    if (h.rj) s += camino('rj', trazos(h.rj, 1.2 * k));
    s += h.x;
    if (h.lf) s += camino('lf', h.lf);
    if (h.lt) s += camino('lt', h.lt, ' stroke-width="' + f2(0.8 * k) + '"' + pl);
    return s;
  }
  function kDe(s) { return Math.round(Math.max(0.22, Math.min(4.5, 0.9 / s)) * 100) / 100; }
  function grupo(cont, x, y, s, espejo) { return '<g transform="translate(' + f2(x) + ' ' + f2(y) + ') scale(' + f2(espejo ? -s : s) + ' ' + f2(s) + ')">' + cont + '</g>'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var MANO = "'Bradley Hand', Noteworthy, 'Marker Felt', 'Segoe Print', 'Comic Sans MS', cursive";
  function texto(x, y, t, color, tam, extra) { return '<text x="' + f(x) + '" y="' + f(y) + '" fill="' + (color || '#3d3833') + '" font-family="' + MANO + '" font-weight="700" font-size="' + (tam || 5.2) + '" letter-spacing=".15"' + (extra || '') + '>' + esc(t) + '</text>'; }
  var ROJO = '#B5432F', AZUL = '#6E8FD0';

  /* ═════════ La cabeza: un solo dibujo que gira (T = 0 frente, 0.7 tres cuartos, π/2 perfil, π espalda; negativo, al
     otro lado). Centro en (0, -90.5), barbilla en -80.4: 21 unidades de alto (una «cabeza»). ═════════ */
  function cabeza(h, T, o) {
    o = o || {}; var s = Math.sin(T), c = Math.cos(T), ex = o.expr || 'neutro', as = Math.abs(s), nino = !!o.nino;
    function X(th) { return 7.3 * Math.sin(th + T); }
    function C(th) { return Math.cos(th + T); }
    h.pa += manchaEli(0.4 * s, -90.6, 7.4, 10.3);
    h.az += eli(0, -90.5, 7.7, 9.5, 1);
    var eje = []; for (var th = -1.5; th <= 1.51; th += 0.25) if (C(th) > 0) eje.push([X(th), -90.3]);
    if (eje.length > 1) h.az += crv(eje, 1, 0.1);
    if (C(0) > 0) h.az += crv([[X(0) * 0.55, -100.2], [X(0) * 0.97, -92], [X(0) * 0.9, -84], [X(0) * 0.5, -80.8]], 1, 0.1);
    var pts = nino ? [[-7.4, -92], [-7.4, -97.5], [-4.3, -100.9], [0, -101.4], [4.3, -100.9], [7.4, -97.5], [7.4, -92], [7.0, -86.6], [5.0, -82.6], [1.8, -80.8], [0, -80.6], [-1.8, -80.8], [-5.0, -82.6], [-7.0, -86.6], [-7.4, -92]]
      : [[-7.1, -92.5], [-7.25, -97.2], [-4.3, -100.8], [0, -101.4], [4.3, -100.8], [7.25, -97.2], [7.1, -92.5], [6.9, -87], [5.1, -82.6], [1.6, -80.6], [0, -80.4], [-1.6, -80.6], [-5.1, -82.6], [-6.9, -87], [-7.1, -92.5]];
    if (as > 0.2) pts = pts.map(function (p) { var lado = p[0] * s > 0, baja = p[1] > -89; return [p[0] + (baja ? s * (lado ? 1.5 : 0.5) : 0), p[1]]; });
    h.gr += crv(pts, 2, 0.22);
    h.v1 += mancha([[2.6, -100.6], [6.9, -97.4], [7.0, -92.5], [6.8, -87.4], [5.0, -82.8], [1.8, -80.9], [3.9, -85.6], [4.7, -92.4]], 0.15);
    h.v2 += mancha([[-2.9, -81.2], [2.9, -81.2], [3.1, -78.9], [-3.1, -78.9]], 0.1);
    [-PI / 2, PI / 2].forEach(function (th) {   // las orejas
      var cc = C(th); if (cc < -0.4) return;
      var x = X(th), sg = x >= 0 ? 1 : -1, rx = 1.15 + 0.75 * Math.max(0, cc), cx = x + (Math.abs(cc) < 0.35 ? sg * 0.45 : 0) - (cc > 0.35 ? 0.9 * s : 0);
      h.gf += eli(cx, -90, rx, 2.5, 1);
      if (cc > 0.4) h.sh += crv([[cx + 0.4, -91.4], [cx - 0.3, -90], [cx + 0.3, -88.8]], 1, 0.05);
    });
    var tapado = o.casco || o.sombrero || o.gorra, pelo = o.pelo || 'corto';
    if (!tapado && pelo !== 'calvo') {
      var largo = pelo === 'largo' || pelo === 'coleta' || pelo === 'chongos';
      for (var x = -6.6; x <= 6.7; x += 0.8) {
        var t2 = Math.asin(Math.max(-1, Math.min(1, x / 7.3))) - T, atras = Math.cos(t2) < -0.05;
        var yt = -90.5 - 9.4 * Math.sqrt(Math.max(0, 1 - (x / 7.6) * (x / 7.6))) + 0.7, yb = atras ? (pelo === 'largo' ? -79 : -86.6) + Math.abs(x) * 0.15 : -97.6 + Math.abs(x) * 0.25;
        if (yb > yt + 0.8) h.sh += lin(x + 0.3, yt, x - 0.4, yb, 1, 0.12);
      }
      var cap = [[-7.5, -93.5], [-7.4, -98.6], [-3.5, -102.7], [1.5, -103.1], [6, -100.7], [7.5, -95]];
      if (pelo === 'rizado') cap = cap.map(function (p, i) { return [p[0] * 1.08, p[1] - 0.8 - (i % 2) * 0.9]; });
      var mp = cap.slice();
      for (var xp = 7.3; xp >= -7.31; xp -= 0.9) { var tp = Math.asin(Math.max(-1, Math.min(1, xp / 7.3))) - T; mp.push([xp, Math.cos(tp) < -0.05 ? (pelo === 'largo' ? -78.5 : -86.4) + Math.abs(xp) * 0.15 : -97.4 + Math.abs(xp) * 0.25]); }
      h.v3 += mancha(mp, 0.12);
      h.gr += crv(cap, 1, 0.3);
      if (pelo === 'rizado') for (var ri = 0; ri < 7; ri++) h.gf += eli(-6 + ri * 2, -101.5 + Math.abs(ri - 3) * 0.6, 1.2, 1, 1);
      if (C(0) > -0.2 && pelo !== 'rizado') { var tx = X(0) * 0.7; h.gf += crv([[tx - 2.6, -100.9], [tx - 0.5, -98.6], [tx + 1.9, -101.6]], 1, 0.15); }
      var hl = []; for (var t3 = -1.25; t3 <= 1.26; t3 += 0.25) if (C(t3) > 0.1) hl.push([X(t3), -96.4 - 0.6 * Math.cos(t3)]);
      if (hl.length > 1) h.gf += crv(hl, 1, 0.1);
      if (largo) {   // el pelo largo cae a los lados
        [-1, 1].forEach(function (sg) {
          var th = sg * 1.35; if (C(th) < -0.6) return; var xl = X(th) * 1.06;
          if (pelo === 'largo') { h.v3 += mancha([[xl, -94], [xl + sg * 1.6, -86], [xl + sg * 1.2, -78.5], [xl - sg * 0.6, -79], [xl - sg * 0.4, -88]], 0.1); h.gr += crv([[xl, -95], [xl + sg * 1.7, -86], [xl + sg * 1.2, -78]], 1, 0.12); }
        });
      }
      if (pelo === 'chongos') [-1, 1].forEach(function (sg) { var xc = X(sg * 1.25) * 1.18, cc2 = C(sg * 1.25); if (cc2 < -0.7) return; h.v3 += manchaEli(xc, -99, 2.6, 2.4); h.gr += eli(xc, -99, 2.7, 2.5, 1); });
      if (pelo === 'coleta') { var xq = -X(0) * 0.9; if (as > 0.3 || c < 0) { h.v3 += mancha([[xq, -97], [xq - s * 3, -93], [xq - s * 4.6, -86], [xq - s * 2.6, -86.5], [xq - s * 1.2, -93]], 0.1); h.gr += crv([[xq, -97.5], [xq - s * 3.4, -92.5], [xq - s * 4.6, -85.5]], 1, 0.12); } }
      if (c < -0.5) h.gf += crv([[-5, -85.6], [0, -84.7], [5, -85.6]], 1, 0.15);
    }
    if (pelo === 'calvo' && !tapado) h.gf += crv([[-6.5, -95], [0, -100.5], [6.5, -95]], 1, 0.2);
    var B = { neutro: [-93.3, -93.0], sonrie: [-93.9, -93.6], enojado: [-91.9, -94.1], sorprendido: [-95.3, -95.0], triste: [-94.6, -92.4],
      risa: [-94.4, -94.0], curioso: [-93.6, -93.2], confundido: [-93.0, -93.4], nervioso: [-95.0, -93.0], llora: [-95.2, -92.2], decidido: [-92.3, -93.9], con_sueno: [-93.2, -92.8] }[ex] || [-93.3, -93.0];
    [-1, 1].forEach(function (sg) {   // las cejas
      var sube = sg > 0 && (ex === 'curioso' || ex === 'confundido') ? -1.7 : 0;   // una sola ceja en alto
      var p = [], ths = [sg * 0.13, sg * 0.38, sg * 0.63];
      ths.forEach(function (t4, i) { if (C(t4) > 0.03) p.push([X(t4), i === 0 ? B[0] : i === 2 ? B[1] : (B[0] + B[1]) / 2 - (ex === 'sorprendido' ? 0.55 : 0.18) + sube]); });
      if (p.length > 1) h.gr += crv(p, 1, 0.1);
    });
    var ojo = nino ? 1.3 : 1;
    [-0.42, 0.42].forEach(function (t5) {   // los ojos
      var cc = C(t5); if (cc < 0.12) return;
      var x = X(t5), w = 1.05 * cc * ojo, y = -90.2, inner = t5 < 0 ? 1 : -1;
      if (ex === 'sonrie') h.gr += crv([[x - w, y + 0.15], [x, y - 0.75], [x + w, y + 0.15]], 1, 0.06);
      else if (ex === 'risa') h.gr += crv([[x - w * 1.15, y + 0.45], [x, y - 1], [x + w * 1.15, y + 0.45]], 2, 0.05);
      else if (ex === 'con_sueno') { h.gr += crv([[x - w, y - 0.1], [x, y + 0.55], [x + w, y - 0.1]], 1, 0.05); h.gf += crv([[x - w, y + 1.4], [x, y + 1.8], [x + w, y + 1.4]], 1, 0.05); }
      else if (ex === 'llora') {   // ojos cerrados y su lágrima
        h.gr += crv([[x - w, y - 0.1], [x, y + 0.5], [x + w, y - 0.1]], 2, 0.05);
        h.az += crv([[x, y + 1.1], [x - 0.75, y + 3.2], [x, y + 4.1], [x + 0.75, y + 3.2], [x, y + 1.1]], 2, 0.05);
      }
      else if (ex === 'nervioso' || ex === 'curioso') { h.gf += eli(x, y, w * 1.1, 1.05 * ojo, 1); h.os += circ(x + (ex === 'curioso' ? 0.3 : 0.1) * cc, y - (ex === 'curioso' ? 0.25 : 0), (ex === 'nervioso' ? 0.28 : 0.45) * ojo); }
      else if (ex === 'sorprendido') { h.gf += eli(x, y, w * 1.15, 1.3 * ojo, 1); h.os += circ(x + 0.15 * s, y, 0.42 * ojo); }
      else {
        h.gf += eli(x, y, w, 0.62 * ojo, 1); h.os += circ(x + 0.25 * s, y + 0.05, 0.4 * ojo);
        if (ex === 'decidido') h.gr += lin(x - w * 1.1, y - (inner > 0 ? 0.85 : 0.5), x + w * 1.1, y - (inner > 0 ? 0.5 : 0.85), 1, 0.05);
        if (ex === 'enojado') h.gr += lin(x - w * 1.1, y - (inner > 0 ? 1.05 : 0.4), x + w * 1.1, y - (inner > 0 ? 0.4 : 1.05), 1, 0.05);
        if (ex === 'triste') h.gr += lin(x - w * 1.1, y - (inner > 0 ? 0.45 : 1.0), x + w * 1.1, y - (inner > 0 ? 1.0 : 0.45), 1, 0.05);
      }
    });
    if (C(0) > -0.15) {   // la nariz
      var nx = X(0), nz = nino ? 0.6 : 1;
      h.gr += crv([[nx + 0.15 * s, -91.2 + (nino ? 2 : 0)], [nx + 2.1 * s * nz + (as < 0.2 ? -0.15 : 0), -86.9], [nx + 0.5 * s - 0.25, -86.0]], 1, 0.1);
      if (as < 0.8) h.gf += crv([[nx - 0.95 * (1 - as) + 0.3 * s, -86.4], [nx + 0.4 * s, -85.8], [nx + 0.95 * (1 - as) + 0.6 * s, -86.4]], 1, 0.06);
    }
    if (o.bigote) {
      var mu = [], ml = [];
      for (var t6 = -0.6; t6 <= 0.61; t6 += 0.15) { if (C(t6) < 0.02) continue; var fx = X(t6) + 0.9 * s * Math.cos(t6), dy = Math.abs(t6) / 0.6; mu.push([fx, -85.1 + dy * 0.35]); ml.push([fx, -84.0 + dy * 1.1]); }
      if (mu.length > 1) { h.v3 += mancha(mu.concat(ml.slice().reverse()), 0.05); h.gr += crv(mu, 1, 0.08) + crv(ml, 1, 0.08); for (var i = 0; i < mu.length; i++) h.sh += lin(mu[i][0], mu[i][1] + 0.15, ml[i][0], ml[i][1] - 0.15, 1, 0.04); }
    }
    if (o.barba && c > -0.6) {
      var bb = []; for (var t7b = -1.4; t7b <= 1.41; t7b += 0.2) if (C(t7b) > -0.1) bb.push([X(t7b) * 1.02, -88 + (1 - Math.abs(t7b) / 1.4) * 8.6]);
      if (bb.length > 2) { h.v2 += mancha(bb.concat([[X(0) * 0.5, -84]]), 0.15); h.gf += crv(bb, 1, 0.15); }
    }
    /* Las caras nuevas de la hoja completa (Juan, 31-dic-2026: «con diferentes expresiones»): su boca y su seña. */
    var bx = X(0) + 0.6 * s, by = -82.6 - (o.bigote ? 0 : 0.9), bw = 2.3 * Math.max(0.3, C(0));
    if (ex === 'risa' || ex === 'llora') {
      if (C(0) > 0.1) { var bh = ex === 'risa' ? 2.5 : -1.9, dy0 = ex === 'risa' ? -0.7 : 1; h.v3 += mancha([[bx - bw, by + dy0], [bx, by + dy0 + bh * 0.1], [bx + bw, by + dy0], [bx + bw * 0.6, by + dy0 + bh * 0.8], [bx, by + dy0 + bh], [bx - bw * 0.6, by + dy0 + bh * 0.8]], 0.04); h.gr += crv([[bx - bw, by + dy0], [bx - bw * 0.6, by + dy0 + bh * 0.8], [bx, by + dy0 + bh], [bx + bw * 0.6, by + dy0 + bh * 0.8], [bx + bw, by + dy0], [bx, by + dy0 + bh * 0.1], [bx - bw, by + dy0]], 1, 0.05); }
    } else if (ex === 'con_sueno') {
      if (C(0) > 0.1) { h.v3 += manchaEli(bx, by + 0.5, bw * 0.55, 1.5); h.gr += eli(bx, by + 0.5, bw * 0.6, 1.6, 1); }
      h.gf += crv([[8.8, -101], [11, -101], [8.8, -98.6], [11, -98.6]], 1, 0.05) + crv([[11.4, -105], [13, -105], [11.4, -103.3], [13, -103.3]], 1, 0.05);
    } else if (ex === 'nervioso') {
      if (C(0) > 0.1) { h.gr += rect(bx - bw, by - 0.6, bw * 2, 1.5, 1); [-0.5, 0, 0.5].forEach(function (k) { h.gf += lin(bx + bw * k, by - 0.5, bx + bw * k, by + 0.8, 1, 0.03); }); }
      h.az += crv([[8.3, -97.4], [7.4, -95], [8.3, -94], [9.2, -95], [8.3, -97.4]], 2, 0.05);
    } else if (ex === 'confundido') {
      if (C(0) > 0.1) h.gr += crv([[bx - bw, by + 0.3], [bx - bw * 0.45, by - 0.5], [bx + bw * 0.1, by + 0.4], [bx + bw * 0.6, by - 0.3], [bx + bw, by + 0.3]], 1, 0.05);
    } else if (ex === 'curioso') {
      if (C(0) > 0.1) h.gr += crv([[bx - bw * 0.6, by], [bx + bw * 0.2, by + 0.2], [bx + bw * 0.9, by - 0.9]], 1, 0.05);
    } else if (ex === 'sorprendido') { if (C(0) > 0.1) h.gr += eli(X(0) + 0.6 * s, -81.6 - (o.bigote ? 0 : 1), 1.0 * Math.max(0.35, C(0)), 1.35, 1); }
    else {
      var mo = [];
      for (var t7 = -0.34; t7 <= 0.35; t7 += 0.17) {
        if (C(t7) < 0.05) continue; var q = (t7 / 0.34) * (t7 / 0.34);
        mo.push([X(t7) + 0.7 * s * Math.cos(t7), -82.6 - (o.bigote ? 0 : 0.9) + (ex === 'sonrie' ? -q * 0.9 : ex === 'triste' ? q * 0.9 : ex === 'enojado' ? q * 0.45 : -q * 0.4)]);
      }
      if (mo.length > 1) {
        h.gr += crv(mo, 1, 0.06);
        if (ex === 'sonrie') h.gf += crv(mo.map(function (p, j) { var u = (j / (mo.length - 1)) * 2 - 1; return [p[0], p[1] + (1 - u * u) * 1.5]; }), 1, 0.06);
      }
    }
    if (o.casco) {
      h.v2 += mancha([[-8.4, -93.2], [-8.1, -99.5], [-4.4, -104.3], [1, -105.2], [5.6, -103.4], [8.4, -98.5], [8.6, -93.4]], 0.1);
      h.gr += crv([[-8.4, -93.2], [-8.1, -99.5], [-4.4, -104.3], [1, -105.2], [5.6, -103.4], [8.4, -98.5], [8.6, -93.4]], 2, 0.2) + lin(-8.4, -93.2, 8.6, -93.4, 1);
      h.gf += lin(-3.5, -103.4, -2, -100.5, 1, 0.1) + lin(0.5, -104.6, 1.2, -101.2, 1, 0.1) + lin(4.2, -103.2, 4.3, -100, 1, 0.1);
      if (C(0) > -0.2) h.gr += crv([[X(0) - 2.5 * (1 - as), -94.1], [X(0) + 1.8 * s, -93.1], [X(0) + 3 * s + 2.5 * (1 - as), -94.4]], 1, 0.1);
      [-PI / 2, PI / 2].forEach(function (th) { if (C(th) > -0.3) h.gf += lin(X(th) * 0.95, -92.8, X(0) * 0.6 + 0.4 * s, -80.9, 1, 0.08); });
    } else if (o.sombrero) {
      h.v3 += mancha([[-6.4, -98.5], [-5.8, -105.5], [0, -107.2], [5.8, -105.5], [6.4, -98.5]], 0.1);
      h.gr += crv([[-6.4, -98.5], [-5.8, -105.5], [0, -107.2], [5.8, -105.5], [6.4, -98.5]], 2, 0.15);
      h.gr += eli(0, -98.3, 12.5, 2.2 * Math.max(0.35, Math.abs(c)), 2); h.v2 += manchaEli(0, -98.3, 12.3, 2 * Math.max(0.35, Math.abs(c)));
      h.gf += lin(-6.2, -100.4, 6.2, -100.4, 1, 0.08);
    } else if (o.gorra) {
      h.v2 += mancha([[-7.6, -95.5], [-7.2, -101], [-2.5, -104], [3, -103.8], [7.3, -100.5], [7.8, -95.5]], 0.1);
      h.gr += crv([[-7.6, -95.5], [-7.2, -101], [-2.5, -104], [3, -103.8], [7.3, -100.5], [7.8, -95.5]], 2, 0.15) + lin(-7.6, -95.5, 7.8, -95.5, 1, 0.1);
      if (c > -0.3) { var vx = X(0); h.v3 += mancha([[vx - 5 * (1 - as) , -95.6], [vx + 6 * s + 5 * (1 - as), -95.6], [vx + 7.5 * s + 3 * (1 - as), -93.8], [vx - 3 * (1 - as), -94]], 0.08); h.gr += crv([[vx - 5 * (1 - as), -95.6], [vx + 7.5 * s + 3 * (1 - as), -93.8]], 1, 0.08); }
    }
    if (o.lentes) {   // lentes (redondos) o de aviador (gota, oscuros)
      var LF = '', LT = '', av = o.lentes === 'aviador';
      [-0.43, 0.43].forEach(function (t8) {
        var cc = C(t8); if (cc < 0.08) return;
        var x = X(t8), sg = t8 < 0 ? -1 : 1;
        var forma = av ? [[-1, -0.62], [-0.25, -0.8], [0.75, -0.68], [1, -0.2], [0.7, 0.55], [0.05, 0.92], [-0.65, 0.62], [-1, 0.05], [-1, -0.62]]
          : [[-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0]];
        var p = forma.map(function (q2) { return [x + (-sg * q2[0]) * (av ? 2.45 : 1.9) * cc + 0.35 * s, -89.8 + q2[1] * (av ? 2.15 : 1.75)]; });
        if (av) LF += cur(p) + 'Z';
        LT += crv(p, 2, 0.05);
        if (av) LT += lin(p[1][0] * 0.6 + p[2][0] * 0.4, -90.8, p[4][0] * 0.7 + p[3][0] * 0.3, -89.6, 1, 0.03);
      });
      if (C(-0.16) > 0.05 && C(0.16) > 0.05) LT += lin(X(-0.18), -91.1, X(0.18), -91.1, 1, 0.04) + (av ? lin(X(-0.2), -90.4, X(0.2), -90.4, 1, 0.04) : '');
      [-1, 1].forEach(function (sg) { var p = []; for (var t9 = 0.72; t9 <= 1.63; t9 += 0.15) { var tt = sg * t9; if (C(tt) > -0.3) p.push([X(tt) * 1.02, -91.1 + (t9 - 0.72) * 0.3]); } if (p.length > 1) LT += crv(p, 1, 0.04); });
      h.lf += LF; h.lt += LT;
    }
  }

  /* ═════════ El cuerpo con pose: un esqueleto chico en 3D que se gira (T) y se dibuja a lápiz. Las poses exageran la
     línea de acción (lean) como en el story de cine: el cuerpo entero se inclina hacia donde va. Ángulos en grados:
     piernas [adelante, rodilla, afuera], brazos [adelante, codo, afuera]; 0 = colgando. ═════════ */
  var POSES = {
    parado: { lean: 3, pd: [2, 2, 4], pi: [-2, 2, 4], bd: [-4, 12, 9], bi: [4, 14, 9] },
    camina: { lean: 9, pd: [26, 6, 3], pi: [-20, 28, 3], bd: [-28, 14, 7], bi: [30, 28, 7] },
    corre: { lean: 24, alza: 5, pd: [62, 78, 3], pi: [-38, 100, 3], bd: [-55, 85, 8], bi: [70, 85, 8] },
    salta: { lean: -6, alza: 22, pd: [40, 95, 8], pi: [-12, 70, 8], bd: [10, 0, 140, 165], bi: [10, 0, 140, 165] },
    sentado: { lean: 2, pd: [88, 88, 6], pi: [84, 94, 6], bd: [28, 52, 10], bi: [24, 58, 10], asiento: true },
    senala: { lean: 8, pd: [10, 4, 4], pi: [-8, 8, 4], bd: [88, 0, 4], bi: [8, 30, 10] },
    brazos_arriba: { lean: -8, alza: 2, pd: [4, 0, 8], pi: [-4, 0, 8], bd: [5, 0, 150, 170], bi: [5, 0, 150, 170] },
    agachado: { lean: 38, pd: [78, 128, 8], pi: [60, 120, 8], bd: [45, 55, 12], bi: [50, 50, 12] },
    ciclista: { lean: 34, pd: [70, 85, 4], pi: [25, 50, 4], bd: [70, 18, 8], bi: [68, 18, 8] },
    saluda: { lean: 4, pd: [3, 2, 4], pi: [-3, 2, 4], bd: [8, 0, 100, 165], bi: [4, 16, 9] },
    cae: { lean: -38, alza: 12, pd: [45, 30, 14], pi: [75, 15, 14], bd: [120, 30, 70], bi: [140, 20, 60] }
  };
  function dir3(a, b, side) {   // dirección de un hueso: a adelante, b afuera (grados); y hacia abajo es +
    var ar = a * PI / 180, br = b * PI / 180;
    return [side * Math.sin(br), Math.cos(ar) * Math.cos(br), Math.sin(ar) * Math.cos(br)];
  }
  function suma(p, d, l) { return [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]; }
  /* El personaje con sus medidas (en unidades donde una cabeza mide 21). */
  function medidas(pj) {
    var edad = pj.edad || 'adulto', alto = Number(pj.alto) || (edad === 'nino' ? 4 : edad === 'mayor' ? 5.3 : 5.6);
    var U = 21, cuerpo = (alto - 1) * U, cx = pj.complexion === 'robusto' ? 1.22 : pj.complexion === 'delgado' ? 0.86 : 1;
    var ancho = edad === 'nino' ? 0.78 : 1;
    return { U: U, alto: alto, torso: cuerpo * 0.42, pierna: cuerpo * 0.58, brazo: cuerpo * 0.42 * 0.98, sw: 13.4 * ancho, cint: 9.2 * ancho * cx, cad: 10.6 * ancho * Math.sqrt(cx), prof: 6.8 * ancho * cx, gb: (edad === 'nino' ? 0.82 : 1) * Math.sqrt(cx), nino: edad === 'nino' };
  }
  /* Un miembro de 3 puntos (raíz, codo o rodilla, punta) dibujado como tubo que se afina: dos contornos de grafito y su gris. */
  function miembro(h, P, W, capa, gris, hasta) {
    var izq = [], der = [];
    for (var i = 0; i < P.length; i++) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
      izq.push([P[i][0] + nx * W[i], P[i][1] + ny * W[i]]); der.push([P[i][0] - nx * W[i], P[i][1] - ny * W[i]]);
    }
    h[capa] += crv(izq, 1, 0.16) + crv(der, 1, 0.16);
    h.pa += mancha(izq.concat(der.slice().reverse()), 0.05);
    if (gris) { var k = hasta == null ? P.length : hasta; h[gris] += mancha(izq.slice(0, k).concat(der.slice(0, k).reverse()), 0.12); }
    return { izq: izq, der: der };
  }
  /* figura(personaje, pose, T, opc) → { h (los trazos, pies en y = 0), alto, cuello, manos, cadera }. */
  function figura(pj, poseN, T, o) {
    o = o || {};
    var M = medidas(pj), P0 = POSES[poseN] || POSES.parado, h = H(), s = Math.sin(T), c = Math.cos(T);
    var lean = (o.linea != null ? Number(o.linea) : P0.lean) * PI / 180, at = pj.atuendo || 'diario', acc = pj.accesorios || [];
    function pr(v) { return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
    // la columna: cadera → cintura → pecho, cada tramo más inclinado (línea de acción en C)
    var Ph = [0, -M.pierna, 0], li = [lean * 0.55, lean * 0.85, lean * 1.15];
    var Pw = suma(Ph, [0, -Math.cos(li[0]), Math.sin(li[0])], M.torso * 0.45);
    var Pc = suma(Pw, [0, -Math.cos(li[1]), Math.sin(li[1])], M.torso * 0.55);
    var Pn = suma(Pc, [0, -Math.cos(li[2]), Math.sin(li[2])], 2.4);
    var hueso = {};
    [['d', 1], ['i', -1]].forEach(function (lado) {
      var k = lado[0], sg = lado[1], pp = P0['p' + k], bb = P0['b' + k];
      var cad = suma(Ph, [sg, 0, 0], M.cad * 0.5), rod = suma(cad, dir3(pp[0], pp[2], sg), M.pierna * 0.5), pie = suma(rod, dir3(pp[0] - pp[1], pp[2] * 0.5, sg), M.pierna * 0.5);
      var hom = suma(Pc, [sg * M.sw, 0, 0], 1), codo = suma(hom, dir3(bb[0], bb[2], sg), M.brazo * 0.5), mano = suma(codo, dir3(bb[0] + bb[1], bb[3] != null ? bb[3] : bb[2] * 0.7, sg), M.brazo * 0.5);
      hueso[k] = { sg: sg, cad: cad, rod: rod, pie: pie, hom: hom, codo: codo, mano: mano };
    });
    // al piso: el pie más bajo toca y = 0 (o se alza si salta o cae)
    var bajo = Math.max(hueso.d.pie[1], hueso.i.pie[1]), dy = -bajo - (P0.alza || 0);
    function piso(v) { return [v[0], v[1] + dy, v[2]]; }
    Object.keys(hueso).forEach(function (k) { Object.keys(hueso[k]).forEach(function (q) { if (q !== 'sg') hueso[k][q] = pr(piso(hueso[k][q])); }); });
    Ph = pr(piso(Ph)); Pw = pr(piso(Pw)); Pc = pr(piso(Pc)); Pn = pr(piso(Pn));
    var gb = M.gb, chumpa = at === 'chumpa' || at === 'traje';
    // lápiz azul: la línea de acción (del pie de apoyo a la cabeza), las articulaciones y el piso
    var apoyo = hueso.d.pie[1] > hueso.i.pie[1] ? hueso.d.pie : hueso.i.pie;
    h.az += crv([[apoyo[0], apoyo[1]], [Ph[0], Ph[1]], [Pc[0], Pc[1]], [Pn[0] + (Pn[0] - Pc[0]) * 3, Pn[1] - 14]], 1, 0.3);
    h.az += eli(0, 0, 15, 2.8, 1) + eli(Ph[0], Ph[1], M.cad * 0.6, 2, 1) + eli(Pc[0], Pc[1] + 2, M.sw * Math.max(0.3, Math.abs(c)) + 2, 1.8, 1);
    h.v1 += manchaEli(4, 0, 14, 2.3);
    // el torso: el ancho de cada altura según el giro (elipse de ancho y fondo)
    function semi(a, b) { return Math.sqrt(a * a * c * c + b * b * s * s); }
    var ws = semi(M.sw + (chumpa ? 1.4 : 0), M.prof), ww = semi(M.cint + (chumpa ? 1 : 0), M.prof * 0.9), wh = semi(M.cad, M.prof);
    var fwd = 1.3 * s * gb;
    var Lc = [[Pc[0] - ws, Pc[1] + 2], [Pw[0] - ww, Pw[1]], [Ph[0] - wh, Ph[1] + 1]], Rc = [[Pc[0] + ws + (s > 0 ? fwd : 0), Pc[1] + 2], [Pw[0] + ww + (s > 0 ? fwd : 0), Pw[1]], [Ph[0] + wh, Ph[1] + 1]];
    var hombros = [[Pn[0] - 2.8, Pn[1] + 1.5], [Pc[0] - ws * 0.82, Pc[1] - 0.6], Lc[0]], hombrosD = [[Pn[0] + 2.8, Pn[1] + 1.5], [Pc[0] + ws * 0.82, Pc[1] - 0.6], Rc[0]];
    var vestido = at === 'vestido';
    var falda = vestido ? [[Pw[0] - ww - 1, Pw[1]], [Ph[0] - wh * 1.45 - 2, Ph[1] + M.pierna * 0.3], [Ph[0] + wh * 1.45 + 2, Ph[1] + M.pierna * 0.3], [Pw[0] + ww + 1, Pw[1]]] : null;
    h.pa += mancha(hombros.concat(Lc.slice(1), Rc.slice().reverse(), hombrosD.slice(0, 2).reverse()), 0.1) + mancha([[Pn[0] - 2.6, Pn[1] - 4], [Pn[0] + 2.6, Pn[1] - 4], [Pn[0] + 2.9, Pn[1] + 2], [Pn[0] - 2.9, Pn[1] + 2]], 0.05);
    h.gr += lin(Pn[0] - 2.5 + 0.6 * s, Pn[1] - 3.6, Pn[0] - 2.8 + 0.4 * s, Pn[1] + 1.4, 1, 0.08) + lin(Pn[0] + 2.5 + 0.6 * s, Pn[1] - 3.6, Pn[0] + 2.8 + 0.4 * s, Pn[1] + 1.4, 1, 0.08);
    h.v2 += mancha([[Pn[0] - 2.4, Pn[1] - 3.4], [Pn[0] + 2.4, Pn[1] - 3.4], [Pn[0] + 2.6, Pn[1] - 1.2], [Pn[0] - 2.6, Pn[1] - 1.2]], 0.05);
    h.v1 += mancha(hombros.concat(Lc.slice(1), Rc.slice().reverse(), hombrosD.slice(0, 2).reverse()), 0.2);
    if (chumpa) h.v2 += mancha(hombros.concat(Lc.slice(1), Rc.slice().reverse(), hombrosD.slice(0, 2).reverse()), 0.2);
    if (at === 'traje') h.v3 += mancha([[Pn[0] - 1.2, Pn[1] + 3], [Pn[0] + 1.2, Pn[1] + 3], [Pw[0] + 0.8, Pw[1] - 4], [Pw[0], Pw[1] - 1.5], [Pw[0] - 0.8, Pw[1] - 4]], 0.06);
    if (at === 'ciclista') h.v3 += mancha([[Pc[0] - ws + 0.6, Pc[1] + 8], [Pc[0] + ws - 0.6, Pc[1] + 8], [Pc[0] + ws - 0.8, Pc[1] + 11], [Pc[0] - ws + 0.8, Pc[1] + 11]], 0.1);
    if (vestido) { h.pa += mancha(falda, 0.05); h.v1 += mancha(falda, 0.2); h.gr += crv([falda[0], falda[1]], 1, 0.2) + crv([falda[3], falda[2]], 1, 0.2) + crv([falda[1], [Ph[0], falda[1][1] + 1.2], falda[2]], 1, 0.2); }
    h.gr += crv(hombros.concat(Lc.slice(1)), 2, 0.2) + crv(hombrosD.concat(Rc.slice(1)), 2, 0.2);
    if (!vestido) h.gr += lin(Lc[2][0], Lc[2][1], Rc[2][0], Rc[2][1], 1, 0.12);
    if (c > 0.15) {   // de frente: el cuello de la camisa, botones o cierre
      var px = Pn[0] + 0.3 * s;
      h.gr += lin(px - 3, Pn[1] + 1, px, Pn[1] + 5.5, 1, 0.08) + lin(px + 3, Pn[1] + 1, px, Pn[1] + 5.5, 1, 0.08);
      if (at === 'diario') for (var by = Pn[1] + 8; by < Pw[1] - 1; by += 6) h.os += circ(px + (Pw[0] - Pn[0]) * (by - Pn[1]) / (Pw[1] - Pn[1]), by, 0.38);
      if (chumpa) { h.gr += lin(px, Pn[1] + 5, Pw[0] + 0.3 * s, Ph[1], 1, 0.08); h.gf += lin(px - 6 * c, Pw[1], px - 7.6 * c, Pw[1] + 5, 1, 0.1) + lin(px + 6 * c, Pw[1], px + 7.6 * c, Pw[1] + 5, 1, 0.1); }
    } else if (c < -0.15) h.gf += crv([[Pc[0] - ws * 0.8, Pc[1] + 1.5], [Pc[0], Pc[1] + 2.4], [Pc[0] + ws * 0.8, Pc[1] + 1.5]], 1, 0.15);
    if (at === 'diario') [0.3, 0.6].forEach(function (u) { var yy = Pc[1] + (Ph[1] - Pc[1]) * u, wq = ws + (wh - ws) * u; h.sh += lin(Pc[0] - wq + 1, yy, Pc[0] + wq - 1, yy, 1, 0.12); });
    if (acc.indexOf('bufanda') >= 0) { h.v3 += mancha([[Pn[0] - 4.4, Pn[1] + 0.4], [Pn[0] + 4.4, Pn[1] + 0.4], [Pn[0] + 4.6, Pn[1] + 3.6], [Pn[0] - 4.6, Pn[1] + 3.6]], 0.1); h.gr += rect(Pn[0] - 4.5, Pn[1] + 0.4, 9, 3.2, 1); h.v3 += mancha([[Pn[0] + 1.5, Pn[1] + 3], [Pn[0] + 4, Pn[1] + 3], [Pn[0] + 3.4, Pn[1] + 13], [Pn[0] + 1, Pn[1] + 12.5]], 0.1); }
    if (acc.indexOf('mochila') >= 0 && Math.abs(s) > 0.3) { var mx = Pc[0] - Math.sign(s) * (ws + 3.5); h.v2 += mancha([[mx - 3.4, Pc[1] + 2], [mx + 3.4, Pc[1] + 2], [mx + 3.6, Pw[1] + 4], [mx - 3.6, Pw[1] + 4]], 0.15); h.gr += rect(mx - 3.5, Pc[1] + 2, 7, Pw[1] + 2 - Pc[1], 1); }
    // los miembros: los de atrás en grafito suave (gf) y primero; las manos y los pies
    ['d', 'i'].forEach(function (k) {
      var b = hueso[k], atras = b.cad[2] < -0.8 && Math.abs(s) > 0.25, capa = atras ? 'gf' : 'gr';
      var corto = at === 'ciclista' || at === 'deportivo';
      if (!vestido || true) miembro(h, [b.cad, b.rod, b.pie], [4.4 * gb, 3.4 * gb, 2.5 * gb], capa, vestido ? null : 'v2', corto ? 2 : null);
      if (corto || vestido) h.sh += lin(b.rod[0] - 3, b.rod[1], b.rod[0] + 3, b.rod[1], 1, 0.05);
      var fx = b.pie[0] + 2.4 * s * gb, rxp = (2.3 + 2.2 * Math.abs(s)) * gb;
      h.v3 += manchaEli(fx, b.pie[1] - 1.2, rxp, 1.6 * gb);
      h[capa] += eli(fx, b.pie[1] - 1.2, rxp + 0.1, 1.7 * gb, 1);
    });
    ['d', 'i'].forEach(function (k) {
      var b = hueso[k], atras = b.hom[2] < -1.5 && Math.abs(s) > 0.25 && Math.abs(b.hom[0] - Pc[0]) < ws, capa = atras ? 'gf' : 'gr';
      var t = miembro(h, [b.hom, b.codo, b.mano], [2.4 * gb + (chumpa ? 0.4 : 0), 1.9 * gb, 1.4 * gb], capa, chumpa ? 'v2' : 'v1', 2);
      h[capa] += eli(b.mano[0], b.mano[1] + 1.2, 1.9 * gb, 2.4 * gb, 1);
      if (!chumpa) h[capa] += lin(t.izq[1][0], t.izq[1][1], t.der[1][0], t.der[1][1], 1, 0.08);
    });
    // la cabeza: en el cuello, inclinada con la línea de acción
    var hc = H(), giroC = T + (o.giroCabeza || 0);
    cabeza(hc, giroC, { expr: o.expr, lentes: acc.indexOf('lentes_aviador') >= 0 ? 'aviador' : acc.indexOf('lentes') >= 0 ? 'normal' : '', casco: acc.indexOf('casco') >= 0 || at === 'ciclista', sombrero: acc.indexOf('sombrero') >= 0, gorra: acc.indexOf('gorra') >= 0, bigote: !!pj.bigote, barba: !!pj.barba, pelo: pj.pelo, nino: M.nino });
    var incl = (lean * 1.2 + (o.inclinaCabeza || 0) * PI / 180) * (s >= 0 ? 1 : -1) * Math.min(1, Math.abs(s) + 0.25) * 180 / PI;
    var cab = { tr: 'translate(' + f2(Pn[0]) + ' ' + f2(Pn[1]) + ') rotate(' + f2(incl) + ') translate(0 76.4)', h: hc };
    var arriba = Pn[1] - 25;
    return { h: h, cab: cab, alto: -Math.min(arriba, hueso.d.mano[1], hueso.i.mano[1]), cuello: Pn, cadera: Ph, manos: [hueso.d.mano, hueso.i.mano], pies: [hueso.d.pie, hueso.i.pie], asiento: !!P0.asiento, M: M };
  }
  /* La figura armada: cuerpo + cabeza, con el grosor del lápiz según su escala en el panel. */
  function figuraSVG(fg, s) {
    var k = kDe(s);
    return out(fg.h, k) + '<g transform="' + fg.cab.tr + '">' + out(fg.cab.h, k) + '</g>';
  }

  /* ═════════ Perro, bici, cosas y fondos ═════════ */
  function pata(h, P, L) { L = L || 'gr'; [-1, 1].forEach(function (sg) { h[L] += crv(P.map(function (q, i) { var w = (1.1 - i * 0.3) * sg; return [q[0] + w, q[1]]; }), 1, 0.08); }); var e = P[P.length - 1]; h[L] += eli(e[0] + 0.8, e[1] - 0.3, 1.5, 0.8, 1); }
  function perro(pose) {
    var h = H(), hx = 12.5, hy = -15.5;
    if (pose === 'sentado') {
      h.v2 += mancha([[-6, -1], [-8.5, -6], [-6, -11.5], [0, -15.5], [4.5, -18.5], [6.5, -14], [5.6, -6], [4.8, -1]], 0.2);
      h.v1 += manchaEli(2, 0, 12, 1.8);
      h.az += crv([[-12, -2], [-6, -10], [3, -17], [7, -23]], 1, 0.2);
      h.gr += crv([[-6, -1], [-8.5, -6], [-6, -11.5], [0, -15.5], [4.5, -18.5], [6.5, -14], [5.6, -6], [4.8, -1]], 2, 0.25);
      h.gr += lin(3.5, -12, 4.8, -1, 1) + lin(1.8, -11, 2.6, -1, 1) + eli(-4.5, -0.8, 3.6, 1.2, 1);
      h.gr += crv([[-8, -3], [-12, -2.5], [-14.5, -5]], 1, 0.2);
      hx = 6.5; hy = -21.5;
    } else {
      var lev = pose === 'ladra' ? 2 : 0;
      h.pa += mancha([[-10, -11], [-4, -14], [4, -14.5], [9, -12 - lev], [10, -8], [4, -6.5], [-4, -7], [-10, -8]], 0.1) + manchaEli(12.5, lev ? -15.5 : -17, 4, 3.6);
      h.v2 += mancha([[-10, -11], [-4, -14], [4, -14.5], [9, -12 - lev], [10, -8], [4, -6.5], [-4, -7], [-10, -8]], 0.2);
      h.v1 += manchaEli(0, 0, 13, 1.6);
      h.az += crv([[-16, -18], [-10, -11], [0, -12.5], [9, -12], [13, -16 - lev]], 1, 0.2);
      h.gr += crv([[-10, -11], [-4, -14], [4, -14.5], [9, -12 - lev], [10, -8], [4, -6.5], [-4, -7], [-10, -8], [-10, -11]], 2, 0.25);
      h.sh += eli(-2, -11, 3, 2, 1) + rayas(-4, -13, 4, 3, 0.9);
      if (pose === 'corre') {
        pata(h, [[8, -9], [12, -4.5], [15.5, -2.2]]); pata(h, [[6, -8], [8.6, -4], [10, -0.8]], 'gf'); pata(h, [[-8, -9], [-12, -4.5], [-16, -3]]); pata(h, [[-6.5, -8], [-8.6, -4], [-9.4, -0.8]], 'gf');
        h.gf += lin(-24, -12, -17, -12, 1, 0.2) + lin(-23, -8.5, -16, -8.5, 1, 0.2) + lin(-21, -15, -15, -15, 1, 0.2);
      } else {
        pata(h, [[7.5, -9], [8.6, -4.5], [9.6, -0.6]]); pata(h, [[5, -8], [5.2, -4], [5.6, -0.6]], 'gf'); pata(h, [[-7.5, -9], [-9, -4.5], [-10.4, -0.6]]); pata(h, [[-5, -8], [-5.4, -4], [-5.6, -0.6]], 'gf');
        hy = -17;
      }
      h.gr += crv([[-10, -10.5], [-14, -14], [-16, -18.5]], 1, 0.2);
    }
    if (pose !== 'sentado') { h.v2 += mancha([[7.5, -13.6], [hx - 2.4, hy + 1.4], [hx + 1.6, hy + 2.8], [10.2, -8.5]], 0.1); h.gr += crv([[7.5, -13.8], [hx - 1.8, hy + 1.6]], 1, 0.08) + crv([[10.2, -8.4], [hx + 1.6, hy + 2.9]], 1, 0.08); }
    h.v2 += manchaEli(hx, hy, 3.5, 3.1);
    h.az += eli(hx, hy, 3.9, 3.5, 1) + lin(hx - 3.6, hy - 0.6, hx + 3.6, hy - 0.6, 1, 0.1);
    h.v3 += mancha([[hx - 1.3, hy - 2.8], [hx - 2.8, hy + 0.4], [hx - 1, hy + 1], [hx - 0.4, hy - 1.6]], 0.08);
    h.gr += eli(hx, hy, 3.6, 3.2, 2);
    var boca = pose === 'ladra';
    h.gr += crv([[hx + 2, hy - 1.5], [hx + 6, hy - 0.4 - (boca ? 1.4 : 0)], [hx + 6.1, hy + 1.2 - (boca ? 1.2 : 0)]], 1, 0.1);
    h.gr += crv([[hx + 6.1, hy + (boca ? 2.6 : 1.4)], [hx + 2.4, hy + (boca ? 3.6 : 2.4)]], 1, 0.1);
    h.os += circ(hx + 6.1, hy - 0.4 - (boca ? 1.3 : 0), 0.6) + circ(hx + 1.2, hy - 0.9, 0.42);
    h.gr += crv([[hx - 1.3, hy - 2.8], [hx - 2.8, hy + 0.4], [hx - 1, hy + 1]], 1, 0.12);
    if (boca) h.gf += lin(hx + 8, hy - 2.5, hx + 10.5, hy - 4.2, 1, 0.1) + lin(hx + 8.4, hy, hx + 11.2, hy, 1, 0.1) + lin(hx + 8, hy + 2.4, hx + 10.5, hy + 4, 1, 0.1);
    if (pose === 'sentado') { h.gr += crv([[hx + 4.5, hy + 2.2], [hx + 5.4, hy + 4.6], [hx + 4.2, hy + 5.2]], 1, 0.06); h.gf += crv([[hx - 3.5, hy - 5.5], [hx - 3, hy - 7], [hx - 2.5, hy - 5.5], [hx - 3, hy - 5]], 1, 0.05); }
    return h;
  }
  /* La bici (de perfil, mirando a la derecha): ruedas de radio 9, el asiento en (-5.5, -27.8) y el manubrio en (10.5, -30). */
  function bici(h) {
    var r = 9;
    h.gr += eli(-14, -9, r, r, 2) + eli(14, -9, r, r, 2);
    h.sh += eli(-14, -9, r - 1.6, r - 1.6, 1) + eli(14, -9, r - 1.6, r - 1.6, 1);
    for (var i = 0; i < 5; i++) { var a = i * 1.257 + 0.3; h.sh += lin(-14, -9, -14 + Math.cos(a) * (r - 1.6), -9 + Math.sin(a) * (r - 1.6), 1, 0.1) + lin(14, -9, 14 + Math.cos(a + 0.5) * (r - 1.6), -9 + Math.sin(a + 0.5) * (r - 1.6), 1, 0.1); }
    h.gr += lin(-1, -9.5, -5.5, -26, 1) + lin(-5.5, -26, 9.5, -26, 1) + lin(-1, -9.5, 10.3, -23, 1) + lin(-1, -9.5, -14, -9, 1) + lin(-5.5, -26, -14, -9, 1) + lin(9.5, -26, 14, -9, 1);
    h.gr += lin(-8.5, -27.6, -2.5, -27.9, 1) + lin(9.5, -26, 9, -30.5, 1, 0.1) + crv([[7.5, -31], [9.5, -30.8], [11.5, -29.6], [12, -28]], 1, 0.12);
    h.gf += eli(-1, -9.5, 2.2, 2.2, 1);
    h.v1 += manchaEli(0, 0, 26, 1.8);
  }
  function casa(h, x, base, w, ht) {
    h.gf += rect(x, base - ht, w, ht, 1);
    h.gr += lin(x - 1.5, base - ht, x + w + 1.5, base - ht, 1) + lin(x - 1, base - ht - 1.8, x + w + 1, base - ht - 1.8, 1);
    var dw = Math.min(8, w * 0.28), dx = x + w * 0.5 - dw / 2, dh = Math.min(13, ht * 0.55);
    h.gr += lin(dx, base, dx, base - dh + dw / 2, 1) + lin(dx + dw, base, dx + dw, base - dh + dw / 2, 1) + eli(dx + dw / 2, base - dh + dw / 2, dw / 2, dw / 2, 1, PI, 2 * PI);
    h.v3 += mancha([[dx, base], [dx, base - dh + dw / 2], [dx + dw / 2, base - dh], [dx + dw, base - dh + dw / 2], [dx + dw, base]], 0.15);
    if (w > 20) [x + w * 0.12, x + w * 0.88 - 5].forEach(function (wx) { h.gf += rect(wx, base - ht * 0.68, 5, 6.5, 1); for (var i = 1; i < 3; i++) h.sh += lin(wx + i * 1.67, base - ht * 0.68, wx + i * 1.67, base - ht * 0.68 + 6.5, 1, 0.06); });
    h.sh += rayas(x + 0.5, base - ht + 0.5, Math.min(7, w * 0.22), ht - 1, 2.2);
  }
  function empedrado(h, y0, y1, xl, n) { for (var i = 0; i < n; i++) { var u = Math.pow(R(), 1.15), y = y0 + u * (y1 - y0), lim = xl(y), x = lim[0] + R() * (lim[1] - lim[0]), rx = 0.7 + u * 1.8; h.sh += eli(x, y, rx, rx * 0.45, 1); } }
  function volcan(h, cx, base, w, ht, humo) {
    h.v2 += mancha([[cx - w / 2, base], [cx - w * 0.1, base - ht * 0.93], [cx + w * 0.06, base - ht * 0.97], [cx + w / 2, base]], 0.3);
    h.gr += crv([[cx - w / 2, base], [cx - w * 0.26, base - ht * 0.45], [cx - w * 0.1, base - ht * 0.93], [cx - w * 0.03, base - ht], [cx + w * 0.06, base - ht * 0.97], [cx + w * 0.22, base - ht * 0.5], [cx + w / 2, base]], 2, 0.3);
    for (var i = 0; i < 6; i++) { var t = 0.15 + i * 0.12; h.sh += lin(cx + w * 0.08 + t * w * 0.3, base - ht * (0.95 - t), cx + w * 0.02 + t * w * 0.42, base - ht * (0.62 - t * 0.5), 1, 0.2); }
    if (humo) h.gf += crv([[cx - w * 0.02, base - ht - 1], [cx - w * 0.08, base - ht - 6], [cx, base - ht - 10], [cx + w * 0.1, base - ht - 9], [cx + w * 0.14, base - ht - 14], [cx + w * 0.24, base - ht - 15]], 2, 0.4);
  }
  function arbol(h, x, base, ht) {
    var r = ht * 0.32;
    h.v2 += manchaEli(x, base - ht + r, r, r * 0.9) + manchaEli(x - r * 0.6, base - ht + r * 1.5, r * 0.7, r * 0.6);
    h.gr += crv([[x - r * 0.15, base], [x - r * 0.12, base - ht * 0.45]], 1, 0.15) + crv([[x + r * 0.15, base], [x + r * 0.1, base - ht * 0.45]], 1, 0.15);
    var nb = []; for (var i = 0; i <= 12; i++) { var a = PI * 0.75 + i / 12 * PI * 1.6; nb.push([x + Math.cos(a) * r * (1 + (i % 2) * 0.12), base - ht + r + Math.sin(a) * r * 0.9 * (1 + (i % 2) * 0.12)]); }
    h.gr += crv(nb, 1, 0.3); h.sh += rayas(x, base - ht + r * 0.4, r * 0.8, r * 1.1, 1.6);
  }
  function palmera(h, x, base, ht) {
    h.gr += crv([[x, base], [x + ht * 0.08, base - ht * 0.5], [x + ht * 0.2, base - ht]], 1, 0.2) + crv([[x + 1.4, base], [x + ht * 0.08 + 1.2, base - ht * 0.5], [x + ht * 0.2 + 0.8, base - ht]], 1, 0.2);
    var tx = x + ht * 0.2, ty = base - ht;
    [[-1, 0.3], [-0.7, -0.5], [0, -0.8], [0.7, -0.5], [1, 0.3]].forEach(function (d) { h.gr += crv([[tx, ty], [tx + d[0] * ht * 0.22, ty + d[1] * ht * 0.18 - 2], [tx + d[0] * ht * 0.34, ty + d[1] * ht * 0.1 + ht * 0.08]], 1, 0.2); h.v2 += mancha([[tx, ty], [tx + d[0] * ht * 0.22, ty + d[1] * ht * 0.18 - 3], [tx + d[0] * ht * 0.34, ty + d[1] * ht * 0.1 + ht * 0.08], [tx + d[0] * ht * 0.2, ty + d[1] * ht * 0.18]], 0.2); });
  }
  function nube(h, x, y, w) { var p = [[x, y], [x + w * 0.15, y - w * 0.18], [x + w * 0.4, y - w * 0.25], [x + w * 0.62, y - w * 0.2], [x + w * 0.8, y - w * 0.1], [x + w, y]]; h.gf += crv(p, 1, 0.2) + lin(x, y, x + w, y, 1, 0.2); }
  function flecha(h, x1, y1, x2, y2, t, tx, ty) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, a = 1.5, hb = 3.8, hl = 5;
    var bx = x2 - ux * hl, by = y2 - uy * hl, P = [[x1 + nx * a, y1 + ny * a], [bx + nx * a, by + ny * a], [bx + nx * hb, by + ny * hb], [x2, y2], [bx - nx * hb, by - ny * hb], [bx - nx * a, by - ny * a], [x1 - nx * a, y1 - ny * a], [x1 + nx * a, y1 + ny * a]];
    for (var i = 0; i < P.length - 1; i++) h.rj += lin(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 1, 0.12);
    if (t) h.x += texto(tx != null ? tx : (x1 + x2) / 2 - 8, ty != null ? ty : Math.min(y1, y2) - 4, t, ROJO);
  }
  function lado(xA, yA, xB, yB) { return function (y) { var u = (y - yA) / (yB - yA); return [xA[0] + (xB[0] - xA[0]) * u, xA[1] + (xB[1] - xA[1]) * u]; }; }

  /* El fondo de un panel (viewBox 160 × 90): el lugar, la luz y las cosas. «cerca» (plano medio o más cerca) lo simplifica. */
  function fondo(h, F, hz, cerca, vx) {
    var lugar = F.lugar, luz = F.luz, Y = hz;
    // el cielo según la luz
    if (lugar !== 'interior') {
      if (luz === 'noche') { h.v3 += mancha([[0, 0], [160, 0], [160, Y], [0, Y]], 0.4); h.v2 += mancha([[0, 0], [160, 0], [160, Y], [0, Y]], 0.4); }
      else if (luz === 'atardecer') { h.v2 += mancha([[0, 0], [160, 0], [160, Y * 0.55], [0, Y * 0.7]], 0.5); h.v1 += mancha([[0, 0], [160, 0], [160, Y], [0, Y]], 0.5); }
      else h.v1 += mancha([[0, 0], [160, 0], [160, Math.min(16, Y * 0.5)], [110, Math.min(12, Y * 0.4)], [60, Math.min(18, Y * 0.55)], [0, Math.min(26, Y * 0.8)]], 0.6);
    }
    if (lugar === 'cielo') { nube(h, 20, 30, 40); nube(h, 95, 52, 46); nube(h, 70, 20, 26); return; }
    h.az += lin(0, Y, 160, Y, 1);
    if (lugar === 'calle') {
      var x0 = vx;
      h.az += lin(x0, Y, 6, 92, 1) + lin(x0, Y, 156, 92, 1) + lin(x0, Y, 0, Y - 29, 1) + lin(x0, Y, 160, Y - 26, 1) + eli(x0, Y, 2, 2, 1);
      if (!cerca) {
        h.v2 += mancha([[0, Y - 29], [x0 - 8, Y - 1.5], [x0 - 8, Y + 2.5], [0, Y + 34]], 0.5);
        h.v1 += mancha([[160, Y - 26], [x0 + 9, Y - 1.5], [x0 + 9, Y + 3], [160, Y + 36]], 0.5) + mancha([[x0 - 8, Y + 3], [x0 + 9, Y + 3], [150, 90], [10, 90]], 0.6);
        h.gr += lin(0, Y - 29, x0 - 8, Y - 1.5, 1) + lin(0, Y + 34, x0 - 8, Y + 2.5, 1) + lin(160, Y - 26, x0 + 9, Y - 1.5, 1) + lin(160, Y + 36, x0 + 9, Y + 3, 1);
        [12, 30, 48].forEach(function (x) { if (x > x0 - 10) return; var u = x / (x0 - 8), yt = Y - 29 + 27.5 * u, yb = Y + 34 - 31.5 * u; h.gf += lin(x, yt, x, yb, 1); h.v3 += mancha([[x + 2.5, yb - (yb - yt) * 0.5], [x + 6 - x * 0.03, yb - (yb - yt) * 0.47], [x + 6 - x * 0.03, yb - 0.6], [x + 2.5, yb]], 0.2); });
        [146, 128, 112].forEach(function (x) { if (x < x0 + 12) return; var u = (160 - x) / (160 - x0 - 9), yt = Y - 26 + 24.5 * u, yb = Y + 36 - 33 * u; h.gf += lin(x, yt, x, yb, 1); });
      }
      h.gr += lin(x0 - 6, Y + 2, 12, 90, 1) + lin(x0 + 6, Y + 2, 150, 90, 1);
      empedrado(h, Y + 3, 89, lado([x0 - 6, x0 + 6], Y + 2, [12, 150], 90), cerca ? 16 : 40);
    } else if (lugar === 'fachadas') {
      var b = Math.max(Y + 6, 58);
      h.v2 += mancha([[0, b], [160, b], [160, b + 6], [0, b + 7]], 0.4);
      if (!cerca) { casa(h, 2, b, 40, b * 0.56); casa(h, 44, b, 34, b * 0.46); casa(h, 80, b, 44, b * 0.6); casa(h, 126, b, 34, b * 0.5); }
      else { h.v1 += mancha([[0, 0], [160, 0], [160, b], [0, b]], 0.4); h.gf += lin(40, 0, 40, b, 1) + lin(112, 0, 112, b, 1); h.sh += rayas(0, 4, 30, b - 6, 3); }
      h.gr += lin(0, b + 2, 160, b + 2, 1);
      empedrado(h, b + 6, 89, function () { return [0, 160]; }, cerca ? 12 : 30);
    } else if (lugar === 'interior') {
      var pw = 22, ph = Math.max(14, Y - 22), pb = Y + 10;
      h.v1 += mancha([[0, 0], [160, 0], [160, pb], [0, pb]], 0.4);
      h.v2 += mancha([[0, pb], [160, pb], [160, 90], [0, 90]], 0.4);
      h.gr += lin(0, pb, 160, pb, 1); h.gf += lin(0, pb - 2.5, 160, pb - 2.5, 1, 0.1);
      if (!cerca) { h.gf += lin(pw, 0, 0, 0, 1); h.az += lin(80, Y, 0, 90, 1) + lin(80, Y, 160, 90, 1); for (var i = 1; i < 6; i++) h.sh += lin(i * 32 - 20, pb, i * 32 - 40 - (i - 3) * 14, 90, 1, 0.2); }
    } else if (lugar === 'campo') {
      h.v1 += mancha([[0, Y], [40, Y - 10], [90, Y - 4], [130, Y - 12], [160, Y - 6], [160, 90], [0, 90]], 0.6);
      h.gr += crv([[0, Y], [40, Y - 10], [90, Y - 4], [130, Y - 12], [160, Y - 6]], 1, 0.4);
      h.gf += crv([[0, Y + 12], [50, Y + 6], [110, Y + 14], [160, Y + 8]], 1, 0.4);
      h.v2 += mancha([[vx - 3, Y + 2], [vx + 3, Y + 2], [vx + 40, 90], [vx - 40, 90]], 0.5); h.gr += lin(vx - 3, Y + 2, vx - 40, 90, 1) + lin(vx + 3, Y + 2, vx + 40, 90, 1);
      for (var g = 0; g < (cerca ? 10 : 26); g++) { var gx = R() * 160, gy = Y + 8 + R() * (82 - Y); h.sh += lin(gx, gy, gx + J(1), gy - 2.5, 1, 0.1); }
    } else if (lugar === 'playa') {
      h.v2 += mancha([[0, Y], [160, Y], [160, Y + 14], [0, Y + 16]], 0.4);
      for (var w = 0; w < 5; w++) { var wy = Y + 3 + w * 3; h.gf += crv([[8 + w * 9, wy], [22 + w * 9, wy - 1], [36 + w * 9, wy]], 1, 0.15); }
      h.gr += crv([[0, Y + 16], [60, Y + 13], [120, Y + 17], [160, Y + 14]], 1, 0.3);
      for (var a2 = 0; a2 < 30; a2++) h.os += circ(R() * 160, Y + 18 + R() * (72 - Y), 0.25);
    } else if (lugar === 'ciudad') {
      var xs = 0; sem(1234);
      while (xs < 160) { var bw = 14 + R() * 18, bh = 18 + R() * (Y - 12); h.v2 += mancha([[xs, Y], [xs, Y - bh], [xs + bw, Y - bh], [xs + bw, Y]], 0.3); h.gf += rect(xs, Y - bh, bw, bh, 1); if (!cerca) for (var wy2 = Y - bh + 4; wy2 < Y - 4; wy2 += 6) for (var wx2 = xs + 3; wx2 < xs + bw - 3; wx2 += 5) h.sh += rect(wx2, wy2, 2, 2.6, 1); xs += bw + 2; }
      h.v1 += mancha([[0, Y], [160, Y], [160, 90], [0, 90]], 0.5); h.gr += lin(0, Y + 1, 160, Y + 1, 1); h.az += lin(vx, Y, 0, 90, 1) + lin(vx, Y, 160, 90, 1);
    } else {   // liso
      h.v1 += mancha([[0, Y], [160, Y], [160, 90], [0, 90]], 0.5);
    }
    (F.cosas || []).forEach(function (cs, i) {
      var x = (cs.x != null ? cs.x : 0.75) * 160, e = cs.escala || 1;
      if (cerca && ['volcan', 'montanas', 'nubes', 'sol', 'luna'].indexOf(cs.tipo) < 0 && e < 1.4) e *= 1.6;
      if (cs.tipo === 'volcan') volcan(h, x, Y, 70 * e, 32 * e, true);
      else if (cs.tipo === 'montanas') { h.v2 += mancha([[x - 60 * e, Y], [x - 30 * e, Y - 16 * e], [x, Y - 8 * e], [x + 28 * e, Y - 20 * e], [x + 60 * e, Y]], 0.4); h.gf += crv([[x - 60 * e, Y], [x - 30 * e, Y - 16 * e], [x, Y - 8 * e], [x + 28 * e, Y - 20 * e], [x + 60 * e, Y]], 1, 0.3); }
      else if (cs.tipo === 'arbol') arbol(h, x, Y + 6 * e, 34 * e);
      else if (cs.tipo === 'palmera') palmera(h, x, Y + 8 * e, 40 * e);
      else if (cs.tipo === 'nubes') { nube(h, x - 30, 14, 30 * e); nube(h, x + 10, 24, 22 * e); }
      else if (cs.tipo === 'sol') { var sy = luz === 'atardecer' ? Y - 4 : 16; h.gr += eli(x, sy, 6 * e, 6 * e, 1); for (var k = 0; k < 8; k++) { var aa = k * PI / 4; h.gf += lin(x + Math.cos(aa) * 8 * e, sy + Math.sin(aa) * 8 * e, x + Math.cos(aa) * 11 * e, sy + Math.sin(aa) * 11 * e, 1, 0.1); } }
      else if (cs.tipo === 'luna') { h.x += '<circle cx="' + f(x) + '" cy="16" r="' + f(6 * e) + '" fill="#F3E7D0" opacity=".9"/>'; h.gr += eli(x, 16, 6 * e, 6 * e, 1); for (var st = 0; st < 9; st++) h.os += circ(R() * 160, R() * Y * 0.8, 0.35); }
      else if (cs.tipo === 'arco') { var aw = 40 * e, ah = 50 * e, base2 = Math.min(88, Y + 26); h.v3 += mancha([[x - aw / 2 + 5, base2], [x - aw / 2 + 5, base2 - ah + aw / 2], [x, base2 - ah + 5], [x + aw / 2 - 5, base2 - ah + aw / 2], [x + aw / 2 - 5, base2]], 0.3); h.gr += lin(x - aw / 2, base2, x - aw / 2, base2 - ah + aw / 2, 1) + lin(x + aw / 2, base2, x + aw / 2, base2 - ah + aw / 2, 1) + eli(x, base2 - ah + aw / 2, aw / 2, aw / 2, 1, PI, 2 * PI) + eli(x, base2 - ah + aw / 2, aw / 2 - 5, aw / 2 - 5, 1, PI, 2 * PI); h.gf += lin(x - aw / 2 + 5, base2, x - aw / 2 + 5, base2 - ah + aw / 2, 1) + lin(x + aw / 2 - 5, base2, x + aw / 2 - 5, base2 - ah + aw / 2, 1); }
      else if (cs.tipo === 'ventana') { var vw = 22 * e, vh = 26 * e, vy = Math.max(4, Y - vh - 6); h.v1 += mancha([[x - vw / 2, vy], [x + vw / 2, vy], [x + vw / 2, vy + vh], [x - vw / 2, vy + vh]], 0.2); h.gr += rect(x - vw / 2, vy, vw, vh, 1); h.gf += lin(x, vy, x, vy + vh, 1) + lin(x - vw / 2, vy + vh / 2, x + vw / 2, vy + vh / 2, 1); h.sh += rayas(x - vw / 2 + 1, vy + 1, vw * 0.4, vh - 2, 2.4); }
      else if (cs.tipo === 'puerta') { var dw2 = 20 * e, dh2 = 42 * e, db = lugar === 'interior' ? Y + 10 : Y + 6; h.v3 += mancha([[x - dw2 / 2, db], [x - dw2 / 2, db - dh2], [x + dw2 / 2, db - dh2], [x + dw2 / 2, db]], 0.2); h.gr += rect(x - dw2 / 2, db - dh2, dw2, dh2, 1); h.os += circ(x + dw2 * 0.32, db - dh2 * 0.48, 0.8); }
      else if (cs.tipo === 'mesa') { var mw = 40 * e, my = Math.min(84, Y + 16 + 6 * e); h.v2 += mancha([[x - mw / 2, my], [x + mw / 2, my], [x + mw / 2 - 3, my + 3], [x - mw / 2 + 3, my + 3]], 0.2); h.gr += lin(x - mw / 2, my, x + mw / 2, my, 1) + lin(x - mw / 2 + 3, my + 3, x + mw / 2 - 3, my + 3, 1) + lin(x - mw / 2 + 4, my + 3, x - mw / 2 + 5, my + 18 * e, 1) + lin(x + mw / 2 - 4, my + 3, x + mw / 2 - 5, my + 18 * e, 1); }
      else if (cs.tipo === 'silla') { var sy2 = Math.min(84, Y + 22); h.gr += lin(x - 6 * e, sy2, x + 6 * e, sy2, 1) + lin(x - 6 * e, sy2, x - 6 * e, sy2 + 12 * e, 1) + lin(x + 6 * e, sy2, x + 6 * e, sy2 + 12 * e, 1) + lin(x - 6 * e, sy2, x - 7 * e, sy2 - 14 * e, 1); h.v2 += mancha([[x - 6 * e, sy2], [x + 6 * e, sy2], [x + 6 * e, sy2 + 2], [x - 6 * e, sy2 + 2]], 0.1); }
      else if (cs.tipo === 'lampara') { h.gr += lin(x, 0, x, 14 * e, 1) + crv([[x - 7 * e, 22 * e], [x, 13 * e], [x + 7 * e, 22 * e]], 1, 0.1) + lin(x - 7 * e, 22 * e, x + 7 * e, 22 * e, 1); h.az += lin(x - 7 * e, 22 * e, x - 22 * e, 70, 1) + lin(x + 7 * e, 22 * e, x + 22 * e, 70, 1); }
      else if (cs.tipo === 'cerca') { for (var p2 = 0; p2 < 9; p2++) { var px = x - 40 * e + p2 * 10 * e; h.gr += lin(px, Y + 12, px, Y - 2, 1); } h.gr += lin(x - 42 * e, Y + 2, x + 42 * e, Y + 2, 1) + lin(x - 42 * e, Y + 8, x + 42 * e, Y + 8, 1); }
    });
  }
  /* Las marcas de cámara en rojo (como en el story de cine): la flecha del movimiento y la altura. */
  function marcasCamara(h, cam, cerca) {
    var m = cam.mov, d = cam.dir;
    if (m === 'paneo') { var der = d !== 'izq'; flecha(h, der ? 18 : 72, 11, der ? 72 : 18, 11, 'PAN', 38, 7); }
    else if (m === 'tilt') { var arr = d === 'arriba'; flecha(h, 151, arr ? 40 : 8, 151, arr ? 8 : 40, arr ? 'TILT UP' : 'TILT DOWN', 118, arr ? 12 : 12); }
    else if (m === 'travelling') { var de = d !== 'izq'; flecha(h, de ? 40 : 120, 84, de ? 120 : 40, 84, 'TRAVELLING', 66, 80); }
    else if (m === 'grua') { var sube = d === 'arriba'; flecha(h, 151, sube ? 30 : 7, 151, sube ? 7 : 30, sube ? 'CRANE UP' : 'CRANE DOWN', 117, 12); }
    else if (m === 'zoom_in' || m === 'zoom_out') {
      var dentro = m === 'zoom_in';
      h.rj += rect(26, 10, 108, 72, 1);
      if (dentro) { flecha(h, 6, 3, 23, 9, '', 0, 0); flecha(h, 154, 3, 137, 9, '', 0, 0); flecha(h, 6, 88, 23, 82, '', 0, 0); flecha(h, 154, 88, 137, 82, '', 0, 0); }
      else { flecha(h, 23, 9, 6, 3, '', 0, 0); flecha(h, 137, 9, 154, 3, '', 0, 0); }
      h.x += texto(54, 8, dentro ? 'ZOOM IN' : 'ZOOM OUT', ROJO);
    }
    if (cam.altura === 'baja') h.x += texto(4, 8.5, 'CÁMARA BAJA', ROJO);
    else if (cam.altura === 'alta') h.x += texto(4, 8.5, 'CÁMARA ALTA', ROJO);
  }

  /* ═════════ Normalizar y validar (lo que Claude manda mal se rechaza con un mensaje que dice qué hacer) ═════════ */
  function uno(v, lista, def) { return lista.indexOf(v) >= 0 ? v : def; }
  function num(v, a, b, def) { var n = Number(v); return isFinite(n) ? Math.max(a, Math.min(b, n)) : def; }
  function limpio(v, n) { return String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }   // igual que creadorHojaLimpia_ del Hub: así la firma de una hoja no cambia al guardarla
  function normPersonaje(p) {
    p = p || {};
    var edad = uno(p.edad, ESQUEMA.edad, 'adulto');
    var atu = (Array.isArray(p.atuendos) ? p.atuendos : []).filter(function (a, i, l) { return ESQUEMA.atuendo.indexOf(a) >= 0 && l.indexOf(a) === i; });
    if (!atu.length) atu = ['diario'];
    return {
      id: String(p.id || '').toLowerCase(), nombre: limpio(p.nombre || p.id, 40), edad: edad,
      alto: num(p.alto, 3, 8, edad === 'nino' ? 4 : edad === 'mayor' ? 5.3 : 5.6), complexion: uno(p.complexion, ESQUEMA.complexion, 'normal'),
      pelo: uno(p.pelo, ESQUEMA.pelo, 'corto'), bigote: !!p.bigote, barba: !!p.barba,
      accesorios: (Array.isArray(p.accesorios) ? p.accesorios : []).filter(function (a, i, l) { return ESQUEMA.accesorio.indexOf(a) >= 0 && l.indexOf(a) === i; }),
      atuendos: atu, atuendo: uno(p.atuendo, atu, atu[0]),
      notas: (Array.isArray(p.notas) ? p.notas : []).slice(0, 4).map(function (n) { return limpio(n, 160); }),
      colores: (Array.isArray(p.colores) ? p.colores : []).filter(function (c) { return c && limpio(c.que, 24) && /^#[0-9a-f]{6}$/i.test(String(c.hex || '')); }).slice(0, 6).map(function (c) { return { que: limpio(c.que, 24), nombre: limpio(c.nombre, 24), hex: String(c.hex).toUpperCase() }; }),
      hoja: normHoja(p.hoja)
    };
  }

  /* ═════════ La hoja que manda (Juan eligió A · Pasos, 31-dic-2026; specs/2026-12-31-creador-hojas-animacion, T1) ═════════
     Cada personaje tiene una sola hoja, guardada aparte de la escena. Aprobada = lo que se ve es igual a lo que se aprobó
     (su firma); si algo cambia, vuelve a «cambió» y hay que aprobarla otra vez. Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
  function normHoja(h) { return h && /^ho[a-z0-9]{6,16}$/.test(String(h.id || '')) ? { id: String(h.id), version: Math.round(num(h.version, 1, 9999, 1)), firma: String(h.firma || '').slice(0, 16) } : null; }
  function sinHoja(p) { var q = normPersonaje(p); delete q.hoja; return q; }
  function firmaHoja(p) {   // no cuenta el id: el mismo personaje puede llamarse distinto en otra escena
    var q = sinHoja(p); delete q.id; return corta36(JSON.stringify(q));
  }
  function corta36(t) {
    var a = 5381, b = 52711;
    for (var i = 0; i < t.length; i++) { a = (Math.imul(a, 33) ^ t.charCodeAt(i)) >>> 0; b = (Math.imul(b, 31) + t.charCodeAt(i)) >>> 0; }
    return a.toString(36) + b.toString(36).slice(0, 6);
  }
  function estadoHoja(p) { var h = p && normHoja(p.hoja); return !h ? 'lapiz' : h.firma === firmaHoja(p) ? 'aprobada' : 'cambio'; }
  /* Los personajes que salen en la escena y todavía no tienen su hoja aprobada. En un Video de artista no se pide: el artista es la persona. */
  function hojasFaltan(e) {
    if (!e || normVideo(e.video)) return [];
    var salen = {}; (e.paneles || []).forEach(function (p) { (p.figuras || []).forEach(function (g) { if (g && g.tipo === 'persona' && g.personaje) salen[String(g.personaje).toLowerCase()] = 1; }); });
    return (e.personajes || []).filter(function (p) { return salen[String(p.id).toLowerCase()] && estadoHoja(p) !== 'aprobada'; });
  }
  /* Traer una hoja guardada: si la escena ya tiene a alguien con ese nombre, toma su lugar (y sus paneles); si no, entra como nuevo. */
  function mismoNombre(a, b) { function n(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); } return !!n(a) && n(a) === n(b); }
  function traerHoja(e, g, donde) {
    e = JSON.parse(JSON.stringify(e || {})); e.personajes = e.personajes || [];
    var i = e.personajes.map(function (p) { return donde ? p.id === donde : (p.hoja && p.hoja.id === g.id) || mismoNombre(p.nombre, g.personaje.nombre); }).indexOf(true);
    var id = i >= 0 ? e.personajes[i].id : String(g.personaje.id || 'pj').toLowerCase(), base = id, k = 2;
    if (i < 0) while (e.personajes.some(function (p) { return p.id === id; })) id = base.slice(0, 20) + '_' + k++;
    var p = normPersonaje(Object.assign({}, g.personaje, { id: id })); p.hoja = { id: g.id, version: g.version, firma: firmaHoja(p) };
    if (i >= 0) e.personajes[i] = p; else e.personajes.push(p);
    return { escena: e, id: id };
  }
  /* Una escena nueva de Claude no toca a los que ya tienen hoja: se quedan como están y se suman los demás. */
  function conHojas(nuevos, actuales) {
    var fijos = (actuales || []).filter(function (p) { return p && normHoja(p.hoja); }), ids = fijos.map(function (p) { return p.id; });
    return fijos.concat((nuevos || []).filter(function (p) { return p && ids.indexOf(String(p.id || '').toLowerCase()) < 0; }));
  }
  /* «Así se queda» aprueba la hoja abierta; después solo cabe el nombre del personaje. Una pregunta, un «pero» o un cambio no aprueban. */
  function apruebaHoja(texto, nombre) {
    if (/[¿?]/.test(String(texto || ''))) return false;
    function llano(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,;:!¡]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    var t = llano(texto), n = llano(nombre);
    [n, n.split(' ')[0]].some(function (x) { if (!x || t.slice(-x.length - 1) !== ' ' + x) return false; t = t.slice(0, -x.length - 1); return true; });
    return /^((si|ok|listo|perfecto) )?(asi (se|me la|lo|la) (queda|quedo|dejo|deja|dejamos)|asi esta (bien|perfecto|perfecta)|(la )?aprueb(o|a|ala|alo)( la hoja)?|queda aprobad[oa])$/.test(t);
  }
  function normPanel(p, i) {
    p = p || {};
    var cam = p.camara || {}, F = p.fondo || {}, fu = p.fuente || {};
    var fuente = { tipo: uno(fu.tipo, ESQUEMA.fuente, 'lapiz') };
    if (fuente.tipo === 'por_generar') fuente.clase = uno(fu.clase, ESQUEMA.clase, 'toma');
    if (fuente.tipo === 'propio') { fuente.material = String(fu.material || ''); fuente.desde = num(fu.desde, 0, 36000, 0); fuente.hasta = num(fu.hasta, 0, 36000, fuente.desde + 4); }
    return {
      n: i + 1, seg: num(p.seg, 1, 60, 5), nota: String(p.nota || '').slice(0, 160), dialogo: String(p.dialogo || '').slice(0, 120),
      fuente: fuente, encuadre: uno(p.encuadre, ESQUEMA.encuadre, 'conjunto'),
      camara: { mov: uno(cam.mov, ESQUEMA.mov, 'fija'), dir: uno(cam.dir, ESQUEMA.dir, 'der'), altura: uno(cam.altura, ESQUEMA.altura, 'normal'), lente: String(cam.lente || '').slice(0, 10) },
      fondo: { lugar: uno(F.lugar, ESQUEMA.lugar, 'liso'), luz: uno(F.luz, ESQUEMA.luz, 'dia'), horizonte: num(F.horizonte, 0.2, 0.85, 0.55),
        cosas: (Array.isArray(F.cosas) ? F.cosas : []).filter(function (c) { return c && ESQUEMA.cosa.indexOf(c.tipo) >= 0; }).slice(0, 6).map(function (c) { return { tipo: c.tipo, x: num(c.x, 0, 1, 0.75), escala: num(c.escala, 0.3, 3, 1) }; }) },
      figuras: (Array.isArray(p.figuras) ? p.figuras : []).slice(0, 5).map(function (g) {
        g = g || {};
        var tipo = uno(g.tipo, ESQUEMA.figura, 'persona');
        return { tipo: tipo, personaje: g.personaje ? String(g.personaje).toLowerCase() : '', x: num(g.x, 0, 1, 0.5), y: g.y == null ? null : num(g.y, 0.1, 1.4, 0.9), tam: num(g.tam, 0.3, 3, 1),
          pose: tipo === 'perro' ? uno(g.pose, ESQUEMA.perro, 'parado') : uno(g.pose, ESQUEMA.pose, 'parado'), linea: g.linea == null ? null : num(g.linea, -60, 60, 0),
          giro: uno(g.giro, ESQUEMA.giro, 'tres_cuartos'), mira: uno(g.mira, ESQUEMA.mira, 'der'), expresion: uno(g.expresion, ESQUEMA.expresion, 'neutro'),
          en: g.en === 'bici' ? 'bici' : '', atuendo: g.atuendo ? String(g.atuendo) : '' };
      }),
      palabra: String(p.palabra || '').slice(0, 16),
      quien: p.quien == null || p.quien === '' ? '' : uno(p.quien, ESQUEMA.quien, 'tu'), mundo: String(p.mundo || '').slice(0, 90),
      still: normStill(p.still), notas: normNotas(p.notas),
      transicion: { tipo: uno((p.transicion || {}).tipo, ESQUEMA.transicion, 'corte'), notas: normNotas((p.transicion || {}).notas) }
    };
  }
  /* El movie still de la escena (su ficha) y las notas de la Creación: viven pegados al panel. */
  function normStill(st) {
    st = st || {}; var o = {};
    ESQUEMA.ficha.forEach(function (k) { o[k] = String(st[k] == null ? '' : st[k]).replace(/\s+/g, ' ').trim().slice(0, 400); });
    o.acabado = uno(st.acabado, ESQUEMA.acabado, 'cine');
    o.imagen = fotoOk(st.imagen) && !/^data:/.test(st.imagen) ? st.imagen : '';
    var CL = raiz.CreadorLuz || (typeof require === 'function' ? (function () { try { return require('./creador-luz.js'); } catch (er) { return null; } })() : null);
    var h = normHecho(st.hecho); if (h) o.hecho = h;
    if (st.luz && CL) o.luz = CL.normLuz(st.luz);   // la Profundidad de escena del panel (js/creador-luz.js), para volver a editarla
    return o;
  }
  /* ═════════ De qué está hecho un still (T3 de specs/2026-12-31-creador-hojas-animacion; R-03) ═════════
     Un still guarda la versión de cada hoja con la que se hizo y la firma de su panel. Así se rehacen solo los viejos: el que
     cambió, o el que lleva la hoja anterior de alguien que sale en él. Quien lo escribe es el Hub, nunca Claude. */
  function normHecho(h) {
    if (!h || !/^st[a-z0-9]{6,16}$/.test(String(h.id || ''))) return null;
    var v = {}; Object.keys(h.hojas || {}).slice(0, 5).forEach(function (k) { if (/^ho[a-z0-9]{6,16}$/.test(k)) v[k] = Math.round(num(h.hojas[k], 1, 9999, 1)); });
    var o = { id: String(h.id), hojas: v, firma: String(h.firma || '').slice(0, 16) };
    if (h.quien && typeof h.quien === 'object') { o.quien = {}; Object.keys(h.quien).slice(0, 5).forEach(function (k) { if (/^[a-z0-9_]{1,24}$/.test(k) && /^ho[a-z0-9]{6,16}$/.test(h.quien[k])) o.quien[k] = h.quien[k]; }); }   // qué hoja llevó cada personaje
    return o;
  }
  function salenEn(p, e) { return ((e && e.personajes) || []).filter(function (x) { return ((p && p.figuras) || []).some(function (g) { return g && g.tipo === 'persona' && String(g.personaje || '').toLowerCase() === x.id; }); }); }
  /* La firma de un still: lo que se ve en él. Ni su número, ni los segundos, ni las notas lo vuelven viejo. */
  function firmaStill(p) { var q = normPanel(p, 0), s = q.still; return corta36(JSON.stringify([q.encuadre, q.camara, q.fondo, q.figuras, q.palabra, ESQUEMA.ficha.map(function (k) { return s[k]; }), s.acabado, s.luz || 0])); }
  function estadoStill(p, e) {
    var h = normHecho(p && p.still && p.still.hecho); if (!h) return 'lapiz';
    if (h.firma !== firmaStill(p)) return 'cambio';
    return salenEn(p, e).every(function (x) { return estadoHoja(x) === 'aprobada' && h.hojas[x.hoja.id] === x.hoja.version && (!h.quien || h.quien[x.id] === x.hoja.id); }) ? 'hecho' : 'hoja';
  }
  function stillsPorHacer(e) { return ((e && e.paneles) || []).filter(function (p) { return estadoStill(p, e) !== 'hecho'; }).map(function (p) { return p.n; }); }
  function normNotas(l) {
    return (Array.isArray(l) ? l : []).filter(function (x) { return x && String(x.texto || '').trim(); }).slice(-20).map(function (x) {
      return { texto: String(x.texto).replace(/\s+/g, ' ').trim().slice(0, 600), voz: x.voz !== false, ts: num(x.ts, 0, 4102444800000, 0) };
    });
  }
  /* Lo que Claude manda casi bien se arregla antes de validar (primera prueba real, 14-dic-2026): «encuadre general» o
     «plano medio» → general / medio; una bici con personaje es esa persona en bici; un perro no es personaje. */
  function casi(v, lista) {
    if (v == null || v === '' || lista.indexOf(v) >= 0) return v;
    var t = String(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/[\s-]+/g, '_');
    if (lista.indexOf(t) >= 0) return t;
    if (t === 'b_roll' && lista.indexOf('b-roll') >= 0) return 'b-roll';
    for (var i = 0; i < lista.length; i++) if (t.slice(-lista[i].length - 1) === '_' + lista[i]) return lista[i];
    return v;
  }
  function reparar(e) {
    e = JSON.parse(JSON.stringify(e || {}));
    var K = ESQUEMA;
    (e.personajes || []).forEach(function (p) {
      if (!p) return;
      ['edad', 'complexion', 'pelo'].forEach(function (k) { p[k] = casi(p[k], K[k]); });
      if (Array.isArray(p.accesorios)) p.accesorios = p.accesorios.map(function (a) { return casi(a, K.accesorio); });
      if (Array.isArray(p.atuendos)) p.atuendos = p.atuendos.map(function (a) { return casi(a, K.atuendo); });
    });
    var perros = (e.personajes || []).filter(function (p) { return p && /^(perro|perra|gato|dog)/i.test(String(p.id || '') + ' ' + String(p.nombre || '')); }).map(function (p) { return String(p.id || '').toLowerCase(); });
    e.personajes = (e.personajes || []).filter(function (p) { return p && perros.indexOf(String(p.id || '').toLowerCase()) < 0; });
    (e.paneles || []).forEach(function (p) {
      if (!p) return;
      p.encuadre = casi(p.encuadre, K.encuadre);
      if (p.camara) { p.camara.mov = casi(p.camara.mov, K.mov); p.camara.dir = casi(p.camara.dir, K.dir); p.camara.altura = casi(p.camara.altura, K.altura); }
      if (p.fondo) { p.fondo.lugar = casi(p.fondo.lugar, K.lugar); p.fondo.luz = casi(p.fondo.luz, K.luz); (p.fondo.cosas || []).forEach(function (c) { if (c) c.tipo = casi(c.tipo, K.cosa); }); }
      if (p.fuente) { p.fuente.tipo = casi(p.fuente.tipo, K.fuente); p.fuente.clase = casi(p.fuente.clase, K.clase); }
      (p.figuras || []).forEach(function (g) {
        if (!g) return;
        g.tipo = casi(g.tipo, K.figura);
        if (g.tipo === 'bici' && g.personaje) { g.tipo = 'persona'; g.en = 'bici'; }
        if (g.tipo === 'persona' && g.pose === 'ciclista') g.en = 'bici';
        if (g.tipo === 'perro' || perros.indexOf(String(g.personaje || '').toLowerCase()) >= 0) { g.tipo = 'perro'; g.personaje = ''; }
        g.pose = casi(g.pose, g.tipo === 'perro' ? K.perro : K.pose); g.giro = casi(g.giro, K.giro); g.mira = casi(g.mira, K.mira); g.expresion = casi(g.expresion, K.expresion);
      });
    });
    return e;
  }
  function normalizar(e) {
    e = e || {};
    return {
      id: String(e.id || ''), titulo: String(e.titulo || '').slice(0, 80), seq: num(e.seq, 1, 99, 1),
      personajes: (Array.isArray(e.personajes) ? e.personajes : []).map(normPersonaje),
      material: (Array.isArray(e.material) ? e.material : []).map(function (m) { return { id: String(m.id || ''), tipo: m.tipo === 'foto' ? 'foto' : 'video', nombre: String(m.nombre || '').slice(0, 60), dur: num(m.dur, 0, 36000, 0), fotos: Array.isArray(m.fotos) ? m.fotos : [] }; }),
      paneles: (Array.isArray(e.paneles) ? e.paneles : []).map(normPanel),
      fase: uno(e.fase, ESQUEMA.fase, 'storyboard'),
      video: normVideo(e.video)
    };
  }
  /* El Video de artista: { formato: redes | musical, cancion: { nombre, seg } } o null (escena normal del Modo creador). */
  function normVideo(v) {
    if (!v || typeof v !== 'object') return null;
    var formato = uno(v.formato, ESQUEMA.formato, 'redes'), c = v.cancion || {};
    return { formato: formato, cancion: { nombre: String(c.nombre || '').slice(0, 60), seg: Math.round(num(c.seg, 0, VIDEO_TOPE[formato], 0)) } };
  }
  function limites(e) {
    var v = normVideo(e && e.video);
    if (!v) return { tope: TOPE_S, tomaMin: TOMA_MIN, tomaMax: TOMA_MAX, video: null };
    var tope = v.cancion.seg >= TOMA_MIN ? Math.min(v.cancion.seg, VIDEO_TOPE[v.formato]) : VIDEO_TOPE[v.formato];
    return { tope: tope, tomaMin: TOMA_MIN, tomaMax: VIDEO_TOMA_MAX[v.formato], video: v };
  }
  function lista(l) { return l.join(', '); }
  function revisa(errores, cosa, v, l, donde) { if (v != null && v !== '' && l.indexOf(v) < 0) errores.push(donde + ': «' + cosa + '» llegó «' + String(v).slice(0, 30) + '»; usa uno de: ' + lista(l) + '.'); }
  function validarPersonaje(p, donde) {
    var er = []; donde = donde || 'Personaje';
    if (!p || typeof p !== 'object') return [donde + ': llegó vacío; manda un objeto con id, nombre y edad.'];
    if (!/^[a-z0-9_]{1,24}$/.test(String(p.id || '').toLowerCase())) er.push(donde + ': falta «id» (letras sin espacios, p. ej. «papa»); con él lo nombran las figuras.');
    revisa(er, 'edad', p.edad, ESQUEMA.edad, donde); revisa(er, 'complexion', p.complexion, ESQUEMA.complexion, donde); revisa(er, 'pelo', p.pelo, ESQUEMA.pelo, donde);
    (p.accesorios || []).forEach(function (a) { revisa(er, 'accesorios', a, ESQUEMA.accesorio, donde); });
    (p.atuendos || []).forEach(function (a) { revisa(er, 'atuendos', a, ESQUEMA.atuendo, donde); });
    return er;
  }
  function validarPanel(p, i, ctx) {
    var er = [], donde = 'Panel ' + (i + 1); ctx = ctx || {};
    if (!p || typeof p !== 'object') return [donde + ': llegó vacío; manda un objeto con encuadre, camara, fondo, figuras, seg y nota.'];
    revisa(er, 'encuadre', p.encuadre, ESQUEMA.encuadre, donde);
    var c = p.camara || {}; revisa(er, 'camara.mov', c.mov, ESQUEMA.mov, donde); revisa(er, 'camara.dir', c.dir, ESQUEMA.dir, donde); revisa(er, 'camara.altura', c.altura, ESQUEMA.altura, donde);
    var F = p.fondo || {}; revisa(er, 'fondo.lugar', F.lugar, ESQUEMA.lugar, donde); revisa(er, 'fondo.luz', F.luz, ESQUEMA.luz, donde);
    (F.cosas || []).forEach(function (cs) { revisa(er, 'fondo.cosas.tipo', cs && cs.tipo, ESQUEMA.cosa, donde); });
    if (!String(p.nota || '').trim()) er.push(donde + ': falta «nota» (qué pasa, en una frase corta, como la escribiría el dibujante).');
    var fu = p.fuente || {}; revisa(er, 'fuente.tipo', fu.tipo, ESQUEMA.fuente, donde);
    var tipoF = fu.tipo || 'lapiz', lim = limites(ctx);
    if (tipoF !== 'propio' && !(Number(p.seg) >= lim.tomaMin && Number(p.seg) <= lim.tomaMax)) er.push(donde + ': «seg» llegó «' + p.seg + '»; una toma dura de ' + lim.tomaMin + ' a ' + lim.tomaMax + ' s.');
    revisa(er, 'quien', p.quien, ESQUEMA.quien, donde);
    if (tipoF === 'propio') {
      var m = (ctx.material || []).filter(function (x) { return x.id === fu.material; })[0];
      if (!m) er.push(donde + ': «fuente.material» llegó «' + (fu.material || '') + '»; usa el id de un material de Tu material (' + (lista((ctx.material || []).map(function (x) { return x.id; })) || 'no hay: entonces usa «por_generar»') + ').');
      else if (m.tipo === 'video' && !(Number(fu.hasta) > Number(fu.desde) && Number(fu.desde) >= 0 && (!m.dur || Number(fu.hasta) <= m.dur + 0.5))) er.push(donde + ': el tramo de ' + m.id + ' va de «desde» a «hasta» en segundos, dentro de 0 y ' + (m.dur || '?') + ' s.');
    }
    var ids = (ctx.personajes || []).map(function (x) { return String(x.id || '').toLowerCase(); });
    (p.figuras || []).forEach(function (g, j) {
      var d2 = donde + ', figura ' + (j + 1);
      if (!g || typeof g !== 'object') { er.push(d2 + ': llegó vacía.'); return; }
      revisa(er, 'tipo', g.tipo, ESQUEMA.figura, d2);
      revisa(er, 'pose', g.pose, (g.tipo === 'perro' ? ESQUEMA.perro : ESQUEMA.pose), d2);
      revisa(er, 'giro', g.giro, ESQUEMA.giro, d2); revisa(er, 'mira', g.mira, ESQUEMA.mira, d2); revisa(er, 'expresion', g.expresion, ESQUEMA.expresion, d2);
      if (g.personaje && ids.indexOf(String(g.personaje).toLowerCase()) < 0) er.push(d2 + ': «personaje» llegó «' + g.personaje + '»; usa uno de: ' + (lista(ids) || '(ninguno)') + ', o agrégalo a «personajes».');
      if (g.x != null && !(Number(g.x) >= 0 && Number(g.x) <= 1)) er.push(d2 + ': «x» va de 0 (izquierda) a 1 (derecha).');
    });
    return er;
  }
  function validarEscena(e) {
    var er = [], av = [];
    if (!e || typeof e !== 'object') return { ok: false, errores: ['La escena llegó vacía: manda { titulo, personajes, paneles }.'], avisos: [] };
    if (!Array.isArray(e.paneles) || !e.paneles.length) er.push('Faltan «paneles»: de 4 a 16 paneles, cada uno una toma.');
    (e.personajes || []).forEach(function (p, i) { er = er.concat(validarPersonaje(p, 'Personaje ' + (i + 1))); });
    (e.paneles || []).forEach(function (p, i) { er = er.concat(validarPanel(p, i, e)); });
    var t = tope((e.paneles || []).map(normPanel), e.material, limites(e));
    av = av.concat(t.avisos);
    return { ok: !er.length, errores: er, avisos: av };
  }

  /* ═════════ El tope: tomas de 3 a 8 s, los tramos propios con su duración real, nunca más de 2:00 ═════════ */
  function tope(paneles, material, lim) {
    lim = lim && lim.tope ? lim : limites(null);
    var av = [], total = 0, res = [], TOPE = lim.tope, MIN = lim.tomaMin, MAX = lim.tomaMax, largo = mmss(TOPE);
    (paneles || []).forEach(function (p) {
      var q = JSON.parse(JSON.stringify(p)), s;
      if (q.fuente && q.fuente.tipo === 'propio') {
        s = Math.round((Number(q.fuente.hasta) - Number(q.fuente.desde)) * 10) / 10;
        if (!(s > 0)) s = MIN;
        if (s > MAX) { av.push('El panel ' + q.n + ' usaba ' + s + ' s de tu video; lo dejé en ' + MAX + ' s.'); s = MAX; q.fuente.hasta = Math.round((Number(q.fuente.desde) + s) * 10) / 10; }
      } else s = Math.max(MIN, Math.min(MAX, Math.round(Number(q.seg) || 5)));
      if (total + s > TOPE) {
        var queda = Math.round((TOPE - total) * 10) / 10;
        if (queda >= MIN) { av.push('El panel ' + q.n + ' quedaba fuera de ' + largo + '; lo corté a ' + queda + ' s.'); s = queda; if (q.fuente && q.fuente.tipo === 'propio') q.fuente.hasta = Math.round((Number(q.fuente.desde) + s) * 10) / 10; }
        else { av.push('El panel ' + q.n + ' no cabía: ' + (lim.video ? 'el video dura ' + largo + ', lo que dura la canción.' : 'la escena llega a 2:00 como máximo.')); return; }
      }
      q.seg = s; total = Math.round((total + s) * 10) / 10; res.push(q);
    });
    res.forEach(function (q, i) { q.n = i + 1; });
    return { paneles: res, total: total, avisos: av };
  }
  /* Un still hecho solo lo anota el Hub: lo que diga Claude de eso no cuenta. */
  function hechoDe(p, v) { if (!p.still) return; p.still = Object.assign({}, p.still); delete p.still.hecho; if (v && v.still && v.still.hecho) p.still.hecho = v.still.hecho; }
  /* Los cambios por voz: Claude manda solo lo que cambia (personajes y paneles enteros, y los que se quitan). Lo que usa a un
     personaje que cambió se redibuja; el storyboard va primero, la hoja después (Juan, 14-dic-2026). */
  function aplicarCambios(e, cb) {
    e = JSON.parse(JSON.stringify(e || {})); cb = cb || {};
    var tocP = [], tocN = [];
    (cb.personajes || []).forEach(function (p) {
      var id = String(p.id || '').toLowerCase(), i = (e.personajes || []).map(function (x) { return x.id; }).indexOf(id);
      var nuevo = normPersonaje(Object.assign({}, i >= 0 ? e.personajes[i] : {}, p, { id: id, hoja: i >= 0 ? e.personajes[i].hoja : null }));
      if (i >= 0) e.personajes[i] = nuevo; else (e.personajes = e.personajes || []).push(nuevo);
      tocP.push(id);
    });
    var quitar = (cb.quitar || []).map(Number);
    e.paneles = (e.paneles || []).filter(function (p) { return quitar.indexOf(Number(p.n)) < 0; });
    (cb.paneles || []).forEach(function (p) {
      var n = Number(p.n), i = e.paneles.map(function (x) { return Number(x.n); }).indexOf(n);
      if (i >= 0) { var v = e.paneles[i]; e.paneles[i] = Object.assign({ still: v.still, notas: v.notas, transicion: v.transicion }, p); hechoDe(e.paneles[i], v); } else { hechoDe(p, null); e.paneles.push(p); }   // el movie still y las notas no se pierden al redibujar
      tocN.push(n);
    });
    e.paneles.sort(function (a, b) { return (Number(a.n) || 0) - (Number(b.n) || 0); });
    // los que usan un personaje que cambió también se redibujan (después de los que cambiaron ellos)
    e.paneles.forEach(function (p) { if (tocN.indexOf(Number(p.n)) < 0 && (p.figuras || []).some(function (g) { return tocP.indexOf(String(g.personaje || '').toLowerCase()) >= 0; })) tocN.push(Number(p.n)); });
    var viejos = e.paneles.map(function (p) { return Number(p.n); });
    e.paneles.forEach(function (p, i) { p.n = i + 1; });
    return { escena: e, paneles: tocN.map(function (n) { return viejos.indexOf(n) + 1; }).filter(function (n) { return n > 0; }), personajes: tocP };
  }


  /* ═════════ El proceso del Modo creador (Juan, 18-dic-2026): Storyboard → Movie still → Creación ═════════
     «Una vez que tengamos el storyboard, vamos a generar un movie still de la escena. Ahí la persona va a empezar a definir
     el personaje, las personas que están involucradas, la escena, iluminación, escenario, efectos… Lo define primero en el
     movie still y ya después nos vamos a la creación… el usuario va poniendo notas sobre cada storyboard, sobre qué le
     gustaría que pasara en esa escena y cómo le gustaría que fuera la transición entre esa escena y la siguiente. Dirigir
     prácticamente la escena, pero con la voz.» El orden lo cuida puedeFase: no se salta un paso. */
  var NOMBRE_FICHA = { personajes: 'personajes', escena: 'escena', iluminacion: 'iluminación', escenario: 'escenario', efectos: 'efectos' };
  var FICHA_OBLIGA = ['personajes', 'escena', 'iluminacion', 'escenario'];   // los efectos pueden quedar en «ninguno»
  function fichaFalta(p) {
    var st = (p && p.still) || {}, conGente = ((p && p.figuras) || []).some(function (g) { return g && g.tipo === 'persona'; });
    return FICHA_OBLIGA.filter(function (k) { return !(k === 'personajes' && !conGente) && !String(st[k] || '').trim(); });
  }
  /* El movie still arranca con lo que ya dice el storyboard (luz, lugar, quién sale y la nota): la persona solo corrige. */
  var LUZ_TXT = { dia: 'luz de día', atardecer: 'luz cálida de atardecer', noche: 'de noche, luces prácticas' };
  var LUGAR_TXT = { calle: 'una calle', fachadas: 'una calle con fachadas', interior: 'un interior', campo: 'el campo', playa: 'la playa', ciudad: 'la ciudad', cielo: 'el cielo', liso: '' };
  function fichaDeStoryboard(p, e) {
    var st = normStill(p && p.still), quien = [];
    ((p && p.figuras) || []).forEach(function (g) {
      if (!g || g.tipo !== 'persona') return;
      var pj = personajeDe(e, g.personaje), t = pj ? (pj.nombre || pj.id) : 'una persona';
      if (quien.indexOf(t) < 0) quien.push(t);
    });
    if (!st.personajes && quien.length) st.personajes = quien.join(', ');
    if (!st.escena) st.escena = String((p && p.nota) || '');
    if (!st.iluminacion && p && p.fondo) st.iluminacion = LUZ_TXT[p.fondo.luz] || '';
    if (!st.escenario && p && p.fondo) st.escenario = LUGAR_TXT[p.fondo.lugar] || '';
    return st;
  }
  function puedeFase(e, fase) {
    var falta = [], ps = (e && e.paneles) || [];
    if (ESQUEMA.fase.indexOf(fase) < 0) return { ok: false, falta: ['Esa fase no existe; usa una de: ' + lista(ESQUEMA.fase) + '.'] };
    if (fase !== 'storyboard' && !ps.length) falta.push('Primero el storyboard: describe la escena.');
    if (fase === 'creacion') ps.forEach(function (p) { var f = fichaFalta(p); if (f.length) falta.push('Movie still del panel ' + p.n + ': falta ' + f.map(function (k) { return NOMBRE_FICHA[k]; }).join(', ') + '.'); });
    /* La hoja manda: del storyboard al movie still se pasa con las hojas aprobadas (una escena que ya iba adelante no se frena). */
    var hojas = fase === 'still' && ps.length && uno(e.fase, ESQUEMA.fase, 'storyboard') === 'storyboard' ? hojasFaltan(e) : [];
    hojas.forEach(function (p) { falta.push('Aprueba la hoja de ' + (p.nombre || p.id) + '.'); });
    return { ok: !falta.length, falta: falta, hojas: hojas.map(function (p) { return p.id; }) };
  }
  /* «Fundido a negro», «que se funda», «corte», «barrido»… → el tipo de transición (sin Claude, sin costo). */
  function transicionDe(texto) {
    var t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/fund\w* (a|en) negro|a negro/.test(t)) return 'fundido_negro';
    if (/encaden|disuelv|disolv|se mezcl/.test(t)) return 'encadenado';
    if (/barr(ido|e)|swipe|whip/.test(t)) return 'barrido';
    if (/raccord|match|misma forma|mismo movimiento/.test(t)) return 'raccord';
    if (/fund/.test(t)) return 'fundido';
    if (/corte|corta|cortar|directo/.test(t)) return 'corte';
    return '';
  }
  /* ═════════ El salto entre un panel y el siguiente (T4 de specs/2026-12-31-creador-hojas-animacion; R-08) ═════════
     Lo que cambia sin razón en un corte: la ropa de alguien, el lado al que va o la luz del mismo lugar. Sale de los datos del panel,
     sin pagar. Si el paso dice que pasó tiempo (fundido, encadenado o por negro), no es un salto. */
  var PASA_TIEMPO = ['fundido', 'encadenado', 'fundido_negro'], VA = ['camina', 'corre', 'ciclista'], LADO = { der: 'la derecha', izq: 'la izquierda' };
  function va(g) { return (VA.indexOf(g.pose) >= 0 || g.en === 'bici') && g.giro !== 'frente' && g.giro !== 'espalda'; }
  function saltos(e, n) {
    var a = ((e && e.paneles) || [])[n - 1], b = ((e && e.paneles) || [])[n], r = []; if (!a || !b || PASA_TIEMPO.indexOf(a.transicion.tipo) >= 0) return r;
    var lugar = a.fondo.lugar === b.fondo.lugar;
    b.figuras.forEach(function (g) {
      if (g.tipo !== 'persona' || !g.personaje) return;
      var f = a.figuras.filter(function (x) { return x.tipo === 'persona' && x.personaje === g.personaje; })[0], pj = personajeDe(e, g.personaje); if (!f || !pj) return;
      var ra = f.atuendo || pj.atuendo, rb = g.atuendo || pj.atuendo, nom = pj.nombre || pj.id;
      if (ra !== rb) r.push({ que: 'ropa', quien: g.personaje, valor: ra, texto: nom + ' cambia de ropa: ' + ra + ' y luego ' + rb + '.', arreglo: 'Dejarle la misma ropa' });
      if (lugar && va(f) && va(g) && f.mira !== g.mira) r.push({ que: 'lado', quien: g.personaje, valor: f.mira, texto: nom + ' iba hacia ' + LADO[f.mira] + ' y ahora va hacia ' + LADO[g.mira] + '.', arreglo: 'Que siga hacia ' + LADO[f.mira] });
    });
    if (lugar && a.fondo.luz !== b.fondo.luz) r.push({ que: 'luz', quien: '', valor: a.fondo.luz, texto: 'La luz cambia de golpe en el mismo lugar.', arreglo: 'Dejar la misma luz' });
    return r;
  }
  /* Arreglar un salto toca solo el panel que sigue, a lápiz: no cuesta. */
  function arreglaSalto(e, n, s) {
    var b = e.paneles[n]; if (s.que === 'luz') { b.fondo.luz = s.valor; return b; }
    b.figuras.forEach(function (g) { if (g.tipo === 'persona' && g.personaje === s.quien) g[s.que === 'ropa' ? 'atuendo' : 'mira'] = s.valor; });
    return b;
  }
  /* Una nota dictada se pega a su cuadro: donde = 'escena' (qué pasa) o 'transicion' (cómo pasa al siguiente). */
  function agregarNota(e, n, donde, texto, voz) {
    e = JSON.parse(JSON.stringify(e || {}));
    var t = String(texto || '').replace(/\s+/g, ' ').trim(), ps = e.paneles || [], i = ps.map(function (p) { return Number(p.n); }).indexOf(Number(n));
    if (!t) return { ok: false, error: 'La nota llegó vacía: dila otra vez.' };
    if (i < 0) return { ok: false, error: 'Toca primero el cuadro de la nota.' };
    if (donde === 'transicion' && i === ps.length - 1) return { ok: false, error: 'El último cuadro no tiene siguiente: su nota va en la escena.' };
    var p = ps[i] = normPanel(ps[i], i), nota = { texto: t.slice(0, 600), voz: voz !== false, ts: Date.now() };
    if (donde === 'transicion') { p.transicion.notas = normNotas(p.transicion.notas.concat([nota])); var tp = transicionDe(t); if (tp) p.transicion.tipo = tp; }
    else p.notas = normNotas(p.notas.concat([nota]));
    return { ok: true, escena: e, panel: p.n };
  }
  /* Un cambio del movie still (de Claude, por voz): solo los campos de la ficha. */
  function aplicarFicha(e, n, cambios) {
    e = JSON.parse(JSON.stringify(e || {}));
    var ps = e.paneles || [], i = ps.map(function (p) { return Number(p.n); }).indexOf(Number(n));
    if (i < 0) return { ok: false, error: 'No está el panel ' + n + '.' };
    var st = fichaDeStoryboard(ps[i], e), c = cambios || {};
    ESQUEMA.ficha.concat(['acabado']).forEach(function (k) { if (c[k] != null && String(c[k]).trim()) st[k] = c[k]; });
    ps[i].still = normStill(st);
    return { ok: true, escena: e, panel: Number(n) };
  }

  /* ═════════ El panel: fondo + figuras + cámara (o el cuadro real de Tu material) ═════════ */
  var REF = 112;   // el alto de una persona adulta en unidades (la escala del mundo)
  var ENCUADRE = { general: { alto: 30 }, conjunto: { alto: 68 }, medio: { tramo: 0.55 }, primer_plano: { tramo: 0.26 }, detalle: { tramo: 0.16 } };
  function personajeDe(e, id) { var l = (e && e.personajes) || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function generico(g) { return normPersonaje({ id: 'x', edad: g.tipo === 'persona' ? 'adulto' : 'adulto' }); }
  /* Las capas del panel para la Profundidad de escena (js/creador-luz.js): dónde queda cada figura y su pie, con la misma
     cuenta que la dibuja. Solo anota: el SVG sale igual con o sin capas (lo revisa .github/creador-luz.js).
     Decisión 255 (docs/decisiones/255-profundidad-de-escena.md). */
  var CAPAS = null;
  function anota(x, y, w, h) { if (CAPAS) CAPAS.figuras.push({ x0: f2(x - w / 2), x1: f2(x + w / 2), y0: f2(y - h), y1: f2(y), pie: f2(y) }); }
  function dibujoPanel(p, e, o) {
    var soloFig = !!(o && o.solo === 'figuras');   // la máscara de la Profundidad de escena: las figuras solas, en su mismo lugar
    var h = H(), cam = p.camara, cerca = ['medio', 'primer_plano', 'detalle'].indexOf(p.encuadre) >= 0;
    sem(9100 + p.n * 31);
    var hz = p.fondo.horizonte * 90 + (cam.altura === 'baja' ? 12 : cam.altura === 'alta' ? -16 : 0);
    hz = Math.max(16, Math.min(80, hz));
    if (CAPAS) CAPAS.hz = hz;
    var vx = 70 + ((p.n * 37) % 30);
    fondo(h, p.fondo, hz, cerca, vx);
    var capas = soloFig ? '' : out(h, 1), fig = '';
    // la escala del mundo según el encuadre (el más alto de las personas manda)
    var hayPersona = p.figuras.some(function (g) { return g.tipo === 'persona'; });
    var EN = cerca && !hayPersona ? { alto: p.encuadre === 'medio' ? 120 : 170 } : ENCUADRE[p.encuadre], esc;   // sin personas, el encuadre cercano se acerca a lo que hay
    var altos = p.figuras.filter(function (g) { return g.tipo === 'persona'; }).map(function (g) { var pj = personajeDe(e, g.personaje) || generico(g); return medidas(pj).alto * 21 * 0.96 * g.tam; });
    var ref = Math.max(REF * 0.6, altos.length ? Math.max.apply(null, altos) : REF);
    var Mx = p.figuras.filter(function (g) { return g.tipo === 'persona'; }).map(function (g) { return medidas(personajeDe(e, g.personaje) || generico(g)); }).sort(function (a, b) { return b.alto - a.alto; })[0] || medidas(generico({}));
    var visible = p.encuadre === 'medio' ? 25 + Mx.torso * 1.1 : p.encuadre === 'primer_plano' ? 42 : 24;
    if (EN.alto) esc = EN.alto / ref; else esc = 82 / visible;
    var sentados = hayPersona && p.figuras.every(function (g) { return g.tipo !== 'persona' || ['sentado', 'agachado'].indexOf(g.pose) >= 0; });
    var Hfig = Mx.pierna * (sentados ? 0.45 : 1) + Mx.torso + 27;
    var suelo = EN.alto ? Math.min(88, hz + (90 - hz) * (p.encuadre === 'general' ? 0.5 : 0.82)) : 6 + Hfig * esc;
    // de atrás para adelante: las de y menor primero
    var orden = p.figuras.map(function (g, i) { return { g: g, i: i }; }).sort(function (a, b) { return (a.g.y == null ? 1 : a.g.y) - (b.g.y == null ? 1 : b.g.y); });
    orden.forEach(function (o) {
      var g = o.g, x = g.x * 160, y = g.y != null ? (EN.alto ? g.y * 90 : suelo + (g.y - 0.9) * 60) : suelo, s = esc * g.tam;
      sem(9100 + p.n * 31 + o.i * 7 + 1);
      var espejo = g.mira === 'izq', T = GIRO_T[g.giro] * (espejo ? -1 : 1);
      if (g.tipo === 'persona') {
        var pj = personajeDe(e, g.personaje) || generico(g);
        if (g.atuendo && pj.atuendos.indexOf(g.atuendo) >= 0) pj = Object.assign({}, pj, { atuendo: g.atuendo });
        if (g.en === 'bici') {
          var hb = H(); bici(hb); var sb = s * 2.25 * (pj.edad === 'nino' ? 0.74 : 1);
          var fgB = figura(pj, 'ciclista', (espejo ? -1 : 1) * PI / 2, { expr: g.expresion, linea: g.linea });
          var dx = -fgB.cadera[0], dy2 = -fgB.cadera[1];   // la cadera al asiento de la bici
          fig += '<g transform="translate(' + f2(x) + ' ' + f2(y) + ') scale(' + f2(espejo ? -1 : 1) + ' 1)">' + grupo(out(hb, kDe(sb)), 0, 0, sb) + '</g>';
          anota(x, y, 34 * sb, fgB.alto * s + 28.6 * sb);
          fig += '<g transform="translate(' + f2(x + (espejo ? 5.5 : -5.5) * sb) + ' ' + f2(y - 28.6 * sb) + ') scale(' + f2(s) + ') translate(' + f2(dx) + ' ' + f2(dy2) + ')">' + figuraSVG(fgB, s) + '</g>';
        } else {
          var fg = figura(pj, g.pose, T, { expr: g.expresion, linea: g.linea });
          if (fg.asiento) { var ha = H(); var cy = fg.cadera[1]; ha.v2 += mancha([[fg.cadera[0] - 14, cy + 2], [fg.cadera[0] + 6, cy + 2], [fg.cadera[0] + 6, 0], [fg.cadera[0] - 14, 0]], 0.2); ha.gr += rect(fg.cadera[0] - 14, cy + 2, 20, -cy - 2, 1); fig += grupo(out(ha, kDe(s)), x, y, s); }
          fig += '<g transform="translate(' + f2(x) + ' ' + f2(y) + ') scale(' + f2(s) + ')">' + figuraSVG(fg, s) + '</g>';
          anota(x, y, fg.alto * s * 0.42, fg.alto * s);
        }
      } else if (g.tipo === 'perro') { var sp = s * 1.9; anota(x, y, 34 * sp, 24 * sp); fig += grupo(out(perro(g.pose), kDe(sp)), x, y, sp, espejo); }
      else if (g.tipo === 'bici') { var hb2 = H(); bici(hb2); var sb2 = s * 2.25; anota(x, y, 34 * sb2, 30 * sb2); fig += grupo(out(hb2, kDe(sb2)), x, y, sb2, espejo); }
      else {
        var ho = H(), so = s;
        if (g.tipo === 'pelota') { ho.v1 += manchaEli(0, -8, 8, 8); ho.gr += eli(0, -8, 8, 8, 2) + crv([[-7, -11], [0, -6], [7, -11]], 1, 0.1); ho.v1 += manchaEli(3, 0, 9, 1.2); }
        else if (g.tipo === 'maleta') { ho.v2 += mancha([[-14, 0], [-14, -24], [14, -24], [14, 0]], 0.2); ho.gr += rect(-14, -24, 28, 24, 2) + crv([[-5, -24], [-5, -29], [5, -29], [5, -24]], 1, 0.1); ho.sh += lin(-14, -12, 14, -12, 1, 0.1); }
        else if (g.tipo === 'globo') { ho.v1 += manchaEli(0, -78, 11, 13); ho.gr += eli(0, -78, 11, 13, 2) + crv([[0, -65], [3, -50], [-2, -30], [1, -10], [0, 0]], 1, 0.3); }
        else if (g.tipo === 'auto') {
          ho.v2 += mancha([[-70, -12], [-70, -32], [-40, -34], [-26, -52], [28, -52], [44, -34], [70, -30], [70, -12]], 0.3);
          ho.gr += crv([[-70, -12], [-70, -32], [-40, -34], [-26, -52], [28, -52], [44, -34], [70, -30], [70, -12]], 2, 0.4) + lin(-70, -12, 70, -12, 1);
          ho.v3 += mancha([[-22, -36], [-16, -48], [6, -48], [6, -36]], 0.2) + mancha([[12, -36], [12, -48], [25, -48], [36, -36]], 0.2);
          [-44, 44].forEach(function (wx) { ho.v3 += manchaEli(wx, -12, 11, 11); ho.gr += eli(wx, -12, 12, 12, 2); ho.sh += eli(wx, -12, 5, 5, 1); });
          ho.v1 += manchaEli(0, 0, 76, 3);
        }
        fig += grupo(out(ho, kDe(so)), x, y, so, espejo);
        var med = { pelota: [18, 16], maleta: [30, 29], globo: [24, 92], auto: [150, 53] }[g.tipo] || [20, 20];
        anota(x, y, med[0] * so, med[1] * so);
      }
      if (p.palabra && o.i === 0) fig += texto(Math.min(140, x + 8), Math.max(14, y - (EN.alto ? 60 * s : 50)), p.palabra);
    });
    if (soloFig) return fig;
    var hc = H(); sem(9100 + p.n * 31 + 99); marcasCamara(hc, cam, cerca);
    if (o && o.limpio) return capas + fig;   // el tablero y Ver corrido: sin las flechas ni las palabras rojas (la cámara se dice o se mueve de verdad)
    return capas + fig + out(hc, 1);
  }
  /* capas(panel, escena) → { hz, figuras: [{ x0, x1, y0, y1, pie }] } en el viewBox 160 × 90, de atrás para adelante. */
  function capas(pIn, e) {
    var p = pIn && pIn.fondo && pIn.camara && pIn.n ? pIn : normPanel(pIn, 0);
    e = e && e.personajes && (!e.personajes[0] || e.personajes[0].atuendos) ? e : normalizar(e);
    CAPAS = { hz: 50, figuras: [] };
    try { dibujoPanel(p, e); return CAPAS; } finally { CAPAS = null; }
  }
  function panel(pIn, e, o) {
    var p = pIn && pIn.fondo && pIn.camara && pIn.n ? pIn : normPanel(pIn, 0);
    e = e && e.personajes && e.personajes[0] && e.personajes[0].atuendos ? e : normalizar(e);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid meet" data-panel="' + p.n + '" stroke-linecap="round" stroke-linejoin="round">' + dibujoPanel(p, e, o) + '</svg>';
  }

  /* ═════════ La tarjeta: papel con grano, tachuela o cinta, cabecera, dibujo (o tu cuadro), marca y nota a mano ═════════ */
  var GRANO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .26 0 0 0 0 .16 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E";
  function mmss(x) { x = Math.round(Number(x) || 0); return Math.floor(x / 60) + ':' + ('0' + (x % 60)).slice(-2); }
  function partir(t, n, max) { var ps = String(t || '').split(/\s+/), ls = [], l = ''; ps.forEach(function (w) { if ((l + ' ' + w).trim().length > n && l) { ls.push(l); l = w; } else l = (l + ' ' + w).trim(); }); if (l) ls.push(l); if (ls.length > max) { ls = ls.slice(0, max); ls[max - 1] = ls[max - 1].replace(/.{0,2}$/, '…'); } return ls; }
  function fotoOk(u) { return typeof u === 'string' && /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|blob:https?:\/\/[^"'<>\s]+|https:\/\/[^"'<>\s]+)$/.test(u); }
  var CAMN = { fija: 'Fija', paneo: 'Paneo', tilt: 'Tilt', travelling: 'Travelling', grua: 'Grúa', zoom_in: 'Zoom in', zoom_out: 'Zoom out' };
  var ENCN = { general: 'Plano general', conjunto: 'Plano conjunto', medio: 'Plano medio', primer_plano: 'Primer plano', detalle: 'Detalle' };
  function rotulo(p) { return ENCN[p.encuadre] + ' · ' + (CAMN[p.camara.mov] || CAMN.fija).toLowerCase(); }
  function tarjeta(pIn, e, o) {
    o = o || {};
    var p = pIn && pIn.fondo && pIn.camara && pIn.n ? pIn : normPanel(pIn, 0);
    e = e && e.paneles && e.personajes && (!e.personajes[0] || e.personajes[0].atuendos) ? e : normalizar(e);
    var u = 'cl' + (Number(o.seq) || 1) + '-' + p.n + '-' + (p.fuente.tipo === 'propio' ? 'p' : 'l');
    var W = 176, x0 = 8, y0 = 20, w = 160, hF = 90;
    var nota = partir((p.dialogo ? p.dialogo + ' ' : '') + p.nota, 34, 3), mundo = p.mundo ? partir('Mundo: ' + p.mundo, 40, 1) : [];
    var hN = 6 + nota.length * 8.4 + mundo.length * 7.6, HT = y0 + hF + hN + 4;
    var seq = 'SEQ ' + ('0' + (Number(o.seq) || 1)).slice(-2) + ' · ' + ('0' + p.n).slice(-2);
    var ini = Number(o.inicio) || 0, cam = (CAMN[p.camara.mov] || '') + (p.camara.lente ? ' · ' + p.camara.lente : ' · ' + ENCN[p.encuadre]);
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + f(HT) + '" data-tarjeta="' + p.n + '" data-fuente="' + p.fuente.tipo + '" stroke-linecap="round" stroke-linejoin="round">';
    s += '<defs><pattern id="g' + u + '" width="120" height="120" patternUnits="userSpaceOnUse"><image href="' + GRANO + '" width="120" height="120"/></pattern>' +
      '<radialGradient id="t' + u + '" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#ffd79b"/><stop offset=".45" stop-color="#F0A64A"/><stop offset="1" stop-color="#9c5d17"/></radialGradient>' +
      '<clipPath id="c' + u + '"><rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '"/></clipPath></defs>';
    // el papel crema con su grano
    s += '<rect class="papel" x="1" y="1" width="' + (W - 2) + '" height="' + f(HT - 2) + '" rx="1.5" fill="#F3E7D0"/><rect x="1" y="1" width="' + (W - 2) + '" height="' + f(HT - 2) + '" fill="url(#g' + u + ')"/>';
    // la cabecera: SEQ · tiempo · cámara
    s += texto(x0, 15.5, seq, '#34302C', 7.4, ' letter-spacing=".5"') + '<text x="' + (x0 + w) + '" y="15.5" text-anchor="end" fill="#6b645b" font-family="Montserrat, -apple-system, system-ui, sans-serif" font-size="5.4">' + mmss(ini) + '–' + mmss(ini + p.seg) + '  ' + esc(cam) + '</text>';
    // el cuadro
    var cuadro = fotoOk(o.still) ? o.still : p.fuente.tipo === 'propio' && fotoOk(o.foto) ? o.foto : '';   // el still hecho manda sobre el lápiz y tu material
    if (cuadro) {
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" fill="#1d1b19"/><image href="' + esc(cuadro) + '" x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#c' + u + ')"/>' +
        '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" fill="#F3E7D0" opacity=".07"/>';
      var hc = H(); sem(7700 + p.n); marcasCamara(hc, p.camara, false);
      s += '<svg x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" viewBox="0 0 160 90">' + out(hc, 1) + '</svg>';
    } else if (p.fuente.tipo === 'propio') {
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" fill="#2a2826"/>' + texto(x0 + 52, y0 + 48, 'tu video…', '#cfc6b8', 7);
    } else {
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" fill="#FBF4E5" opacity=".55"/>';
      s += '<svg x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" viewBox="0 0 160 90" overflow="hidden">' + dibujoPanel(p, e) + '</svg>';
    }
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + hF + '" fill="none" stroke="#2f2b28" stroke-width=".9"/>';
    // la marca: TU VIDEO (ámbar) o POR GENERAR (lápiz azul)
    if (p.fuente.tipo === 'propio') {
      var m = (e.material || []).filter(function (x) { return x.id === p.fuente.material; })[0], tm = m && m.tipo === 'foto' ? 'TU FOTO' : 'TU VIDEO · ' + mmss(p.fuente.desde) + '–' + mmss(p.fuente.hasta);
      var tw = tm.length * 3.9 + 8;
      s += '<g class="marca-propio" transform="translate(' + (x0 + w - tw - 3) + ' ' + (y0 + hF - 13) + ') rotate(-2)"><rect width="' + f(tw) + '" height="10" rx="2" fill="#F0A64A"/><text x="4" y="7" fill="#1a1310" font-family="Montserrat, -apple-system, system-ui, sans-serif" font-weight="700" font-size="5.6" letter-spacing=".4">' + esc(tm) + '</text></g>';
    } else if (p.fuente.tipo === 'por_generar') {
      var tg = 'POR GENERAR' + (p.fuente.clase === 'b-roll' ? ' · B-ROLL' : ''), tw2 = tg.length * 3.9 + 8;
      s += '<g class="marca-generar" transform="translate(' + (x0 + w - tw2 - 3) + ' ' + (y0 + hF - 13) + ') rotate(-2)"><rect width="' + f(tw2) + '" height="10" rx="2" fill="#FBF4E5" stroke="' + AZUL + '" stroke-width=".8" stroke-dasharray="2 1.2"/><text x="4" y="7" fill="' + AZUL + '" font-family="Montserrat, -apple-system, system-ui, sans-serif" font-weight="700" font-size="5.6" letter-spacing=".4">' + esc(tg) + '</text></g>';
    }
    // Video de artista: quién hace el panel (TÚ en ámbar, AVATAR en lápiz azul), arriba a la izquierda del cuadro
    if (p.quien) {
      var tq = p.quien === 'avatar' ? 'AVATAR' : 'TÚ', twq = tq.length * 4.2 + 8, av = p.quien === 'avatar';
      s += '<g class="marca-quien" data-quien="' + (av ? 'avatar' : 'tu') + '" transform="translate(' + (x0 + 3) + ' ' + (y0 + 3) + ') rotate(-2)"><rect width="' + f(twq) + '" height="10" rx="2" fill="' + (av ? '#FBF4E5' : '#F0A64A') + '"' + (av ? ' stroke="' + AZUL + '" stroke-width=".8"' : '') + '/><text x="4" y="7" fill="' + (av ? AZUL : '#1a1310') + '" font-family="Montserrat, -apple-system, system-ui, sans-serif" font-weight="700" font-size="5.6" letter-spacing=".4">' + tq + '</text></g>';
    }
    // la nota a mano
    nota.forEach(function (l, i) { s += texto(x0 + 1, y0 + hF + 9 + i * 8.4, l, '#34302C', 7.2); });
    // la línea del mundo con IA, en lápiz azul debajo de la nota
    mundo.forEach(function (l) { s += texto(x0 + 1, y0 + hF + 9 + nota.length * 8.4, l, AZUL, 6.2); });
    // tachuela o cinta
    if (p.n % 3 === 1) s += '<circle cx="' + (W / 2) + '" cy="5" r="3.6" fill="url(#t' + u + ')" stroke="#7a4a12" stroke-width=".3"/>';
    else s += '<rect x="' + (W / 2 - 20) + '" y="-1" width="40" height="8" fill="#EEE4CB" opacity=".85" transform="rotate(' + (p.n % 2 ? -3 : 4) + ' ' + (W / 2) + ' 3)"/>';
    return s + '</svg>';
  }

  /* ═════════ La hoja del personaje: una pose de pie, vista desde donde se pida ═════════ */
  function poseHoja(pj, T, s, sem0, o) { sem(sem0); var fg = figura(pj, 'parado', T, o || {}); return '<g transform="scale(' + f2(s) + ')">' + figuraSVG(fg, s) + '</g>'; }

  /* ═════════ La hoja completa, por partes (A · Pasos): Giro (6 vistas), Caras (12), Acciones con sus objetos (8) y la ropa ═════════
     Cada parte es una lista de casillas { k, nombre, svg }: la página las acomoda. El dibujo sale de las mismas piezas del panel. */
  var VISTAS = [['Frente', 0], ['3/4', 0.7], ['Derecho', PI / 2], ['3/4 atrás', 2.4], ['Espalda', PI], ['Izquierdo', -PI / 2]];
  var CARAS = [['neutro', 'Tranquilo'], ['sonrie', 'Feliz'], ['risa', 'Se ríe'], ['sorprendido', 'Sorprendido'], ['curioso', 'Curioso'], ['confundido', 'Confundido'], ['nervioso', 'Nervioso'], ['triste', 'Triste'], ['llora', 'Llora'], ['decidido', 'Decidido'], ['enojado', 'Enojado'], ['con_sueno', 'Con sueño']];
  var ACCIONES = [
    { n: 'Lleva su maleta', p: { pose: 'camina', giro: 'perfil' }, con: { tipo: 'maleta', x: 0.52, y: 0.67, tam: 0.8 } }, { n: 'Corre', p: { pose: 'corre', giro: 'perfil', expresion: 'decidido' } },
    { n: 'Salta', p: { pose: 'salta', expresion: 'risa' } }, { n: 'Se sienta', p: { pose: 'sentado', expresion: 'curioso' } },
    { n: 'Señala', p: { pose: 'senala', expresion: 'sorprendido' } }, { n: 'Saluda a un perro', p: { pose: 'saluda', expresion: 'sonrie' }, con: { tipo: 'perro', x: 0.68, pose: 'sentado', mira: 'izq' } },
    { n: 'Va en bici', p: { pose: 'ciclista', en: 'bici' } }, { n: 'Persigue una pelota', p: { pose: 'corre', giro: 'perfil', expresion: 'sonrie' }, con: { tipo: 'pelota', x: 0.66 } }
  ];
  function svgCaja(vb, d) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  function lentesDe(pj) { return pj.accesorios.indexOf('lentes_aviador') >= 0 ? 'aviador' : pj.accesorios.indexOf('lentes') >= 0 ? 'normal' : ''; }
  function tiene(pj, a) { return pj.accesorios.indexOf(a) >= 0; }
  function hojaCara(pj, ex, i, T) {
    var hc = H(); sem(4300 + i);
    cabeza(hc, T == null ? 0.3 : T, { expr: ex, lentes: lentesDe(pj), casco: tiene(pj, 'casco'), sombrero: tiene(pj, 'sombrero'), gorra: tiene(pj, 'gorra'), bigote: pj.bigote, barba: pj.barba, pelo: pj.pelo, nino: pj.edad === 'nino' });
    return svgCaja('-25 -31 50 52', '<g transform="scale(1.7) translate(0 90.5)">' + out(hc, kDe(1.7)) + '</g>');
  }
  function hojaParte(pjIn, parte) {
    var pj = pjIn && pjIn.atuendos ? pjIn : normPersonaje(pjIn), M = medidas(pj), alto = M.pierna + M.torso + 34;
    if (parte === 'caras') return CARAS.map(function (c, i) { return { k: 'cara-' + c[0], nombre: c[1], svg: hojaCara(pj, c[0], i) }; });
    if (parte === 'acciones') return ACCIONES.map(function (a, i) {
      var figs = [Object.assign({ tipo: 'persona', personaje: pj.id, x: a.con ? 0.42 : 0.5 }, a.p)]; if (a.con) figs.push(a.con);
      var esc = { personajes: [pj], paneles: [] }, q = normPanel({ n: 1, seg: 5, encuadre: 'conjunto', fondo: { lugar: 'liso', horizonte: 0.5 }, figuras: figs }, i);
      return { k: 'accion-' + i, nombre: a.n, svg: panel(q, esc, { solo: 'figuras' }).replace('viewBox="0 0 160 90"', 'viewBox="33 -5 94 95" aria-hidden="true"') };
    });
    if (parte === 'ropa') return pj.atuendos.map(function (a, i) { return { k: 'ropa-' + a, nombre: dato(a), svg: svgCaja('-34 ' + f(-alto - 6) + ' 68 ' + f(alto + 12), poseHoja(Object.assign({}, pj, { atuendo: a }), 0.45, 1, 4400 + i)) }; });
    return VISTAS.map(function (g, i) { return { k: 'giro-' + i, nombre: g[0], svg: svgCaja('-34 ' + f(-alto - 6) + ' 68 ' + f(alto + 12), poseHoja(pj, g[1], 1, 4200 + i)) }; });
  }
  /* La figura grande de Giro, sola, para darle vuelta con el dedo. */
  function hojaGrande(pjIn, T) { var pj = pjIn && pjIn.atuendos ? pjIn : normPersonaje(pjIn), M = medidas(pj), alto = M.pierna + M.torso + 34; return svgCaja('-44 ' + f(-alto - 6) + ' 88 ' + f(alto + 12), poseHoja(pj, Number(T) || 0, 1, 4100, { expr: 'neutro' })); }
  var DATO = { adulto: 'Adulto', nino: 'Niño', mayor: 'Mayor', normal: 'Normal', robusto: 'Robusto', delgado: 'Delgado', corto: 'Corto', largo: 'Largo', calvo: 'Calvo', chongos: 'Chongos', coleta: 'Coleta', rizado: 'Rizado', lentes_aviador: 'Lentes de aviador', diario: 'De diario' };
  function dato(v) { return DATO[v] || String(v).charAt(0).toUpperCase() + String(v).slice(1).replace(/_/g, ' '); }
  function hojaDatos(pjIn) {
    var pj = pjIn && pjIn.atuendos ? pjIn : normPersonaje(pjIn);
    return [['Edad', dato(pj.edad)], ['Alto', String(pj.alto).replace('.', ',') + ' cabezas'], ['Cuerpo', dato(pj.complexion)], ['Pelo', dato(pj.pelo) + (pj.bigote ? ', con bigote' : '') + (pj.barba ? ', con barba' : '')],
      ['Ropa', pj.atuendos.map(function (a) { return dato(a) + (a === pj.atuendo && pj.atuendos.length > 1 ? ' (la que lleva)' : ''); }).join(' · ')], ['Siempre lleva', pj.accesorios.map(dato).join(' · ') || 'Nada más']]
      .concat(pj.notas.length ? [['Nunca cambia', pj.notas.join(' · ')]] : []);
  }

  var API = { panel: panel, capas: capas, tarjeta: tarjeta, hojaParte: hojaParte, hojaGrande: hojaGrande, hojaDatos: hojaDatos, hojaCara: hojaCara,
    rotulo: rotulo, firmaStill: firmaStill, estadoStill: estadoStill, stillsPorHacer: stillsPorHacer, salenEn: salenEn, firmaHoja: firmaHoja, estadoHoja: estadoHoja, hojasFaltan: hojasFaltan, traerHoja: traerHoja, conHojas: conHojas, apruebaHoja: apruebaHoja, mismoNombre: mismoNombre, sinHoja: sinHoja, validarEscena: validarEscena, reparar: reparar, validarPanel: validarPanel, validarPersonaje: validarPersonaje,
    tope: tope, limites: limites, normVideo: normVideo, aplicarCambios: aplicarCambios, normalizar: normalizar, normPanel: normPanel, normPersonaje: normPersonaje, mmss: mmss, fotoOk: fotoOk,
    fichaFalta: fichaFalta, fichaDeStoryboard: fichaDeStoryboard, puedeFase: puedeFase, transicionDe: transicionDe, saltos: saltos, arreglaSalto: arreglaSalto, agregarNota: agregarNota, aplicarFicha: aplicarFicha,
    ESQUEMA: ESQUEMA, TOPE_S: TOPE_S, TOMA_MIN: TOMA_MIN, TOMA_MAX: TOMA_MAX, VIDEO_TOPE: VIDEO_TOPE, version: '2026-12-31' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CreadorLapiz = API;
})(typeof window !== 'undefined' ? window : this);

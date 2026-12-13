/* ═══ KINDLE · TABLERO, REPOSO Y EL PIE DEL ARTE (Juan, 29-nov-2026, diseño «A», T1 y T9) ═══════════════════════════════
   Tres imágenes para el Kindle acostado (logo a la derecha), dibujadas en horizontal (1024 × 758 de diseño, el tamaño
   real del Paperwhite 2 acostado) y giradas con kpGirar_ para la pantalla vertical:
   · Tablero = Inicio (modo o vista «tablero»): mientras el Kindle carga. Menú oscuro a la izquierda (Inicio · Libros ·
     Spacio · Casa · Música · Lectura · Familia · Enfoque · Ciudades · Ajustes) y, desde el 30-nov (Ronda 8), el
     «Inicio C» que eligió Juan, SIEMPRE con los mismos bloques y todo tocable (ver INICIO C más abajo): la banda de la
     hora (Valencia en paletas, Guatemala y el clima chicos), Familia, Para hoy (oscuro), Sonando (con ⏯ y ⏭), Casa y
     Hoy en Spacio (banda oscura con paletas, solo cantidades). Si falta un dato, el bloque dice qué falta. En un Kindle
     de familia (kindleperfil.js, 2-dic-2026) no hay «Hoy en Spacio» (d.ve_spacio falso: Casa baja hasta abajo) y el menú
     dice «Mi tablero» en lugar de Spacio (d.menu).
   · Reposo (modo o vista «reposo»): con batería, sobrio: la hora de Valencia grande, Guatemala chica, la fecha y el mes;
     nada que cambie seguido (se renueva cada 30 min).
   · Pie del arte (op «arte»): la pantalla blanca con una franja abajo «título · artista · año»; el Kindle pinta encima la
     obra que baja directo del museo (kindlearte.js da la dirección IIIF).
   · Ajustes (29-nov, Ronda 7 · Sistema): la última opción del menú; su pantalla la dibuja el Kindle (tablero_ajustes.lua).
   · Zonas del menú (ktZonasMenu_, 29-nov, Ronda 3): el rectángulo de cada opción del menú en la imagen horizontal sin
     girar, para que el complemento de KOReader (kindle/koreader/tablero.koplugin) sepa qué se tocó sin números escritos;
     las del Inicio (irciudades, irfamilia…, play|pausa, siguiente, cosa) van en lz.zonas, como las pantallas del menú.
   Este archivo NO lee nada (ni hojas, ni internet, ni calendarios): recibe los datos ya limpios en d (kpDibujar_ de
   kindlepantalla.js, con kindlewidgets.js). Lo revisa .github/kindle-pantalla.js. Nombres con kt. */

var KT_W_ = 1024, KT_H_ = 758, KT_MENU_W_ = 96;
var KT_MENU_ = [['inicio', 'Inicio'], ['libros', 'Libros'], ['spacio', 'Spacio'], ['casa', 'Casa'], ['musica', 'Música'], ['lectura', 'Lectura'], ['familia', 'Familia'], ['enfoque', 'Enfoque'], ['ciudades', 'Ciudades'], ['ajustes', 'Ajustes']];

/* ── El pincel: las piezas de kindlepintor.js en unidades de diseño (1024 × 758), escaladas y centradas ── */
function ktPincel_(lz) {
  var U = Math.min(lz.w / KT_W_, lz.h / KT_H_), ox = (lz.w - KT_W_ * U) / 2, oy = (lz.h - KT_H_ * U) / 2;
  var X = function (v) { return ox + v * U; }, Y = function (v) { return oy + v * U; }, S = function (v) { return v * U; };
  var p = { lz: lz, U: U, X: X, Y: Y, S: S, idioma: lz.idioma || 'es' };   // idioma: el de la llave (kiT_(p, …), kindleidioma_vistas.js)
  p.caja = function (x0, y0, x1, y1, r, c) { kpCaja_(lz, X(x0), Y(y0), X(x1), Y(y1), S(r), c); };
  p.borde = function (x0, y0, x1, y1, r, g, c) { kpBorde_(lz, X(x0), Y(y0), X(x1), Y(y1), S(r), S(g), c); };
  p.circ = function (cx, cy, r, c) { kpCirculo_(lz, X(cx), Y(cy), S(r), c); };
  p.raya = function (xa, ya, xb, yb, g, c) { kpRaya_(lz, X(xa), Y(ya), X(xb), Y(yb), S(g), c); };
  p.linea = function (xa, ya, xb, yb, g, c) { p.raya(xa, ya, xb, yb, g, c); p.circ(xa, ya, g / 2, c); p.circ(xb, yb, g / 2, c); };
  p.poli = function (pts, c) { kpRellenar_(lz, [pts.map(function (v, i) { return i % 2 ? Y(v) : X(v); })], c); };
  p.aro = function (cx, cy, r, g, c) { var a = [], b = []; kpArco_(a, X(cx), Y(cy), S(r), S(r), 0, 2 * Math.PI); kpArco_(b, X(cx), Y(cy), S(r - g), S(r - g), 2 * Math.PI, 0); kpRellenar_(lz, [a, b], c); };
  p.w = function (t, f, s) { return kpMedir_(ktLetras_(t, f), f, s); };
  p.t = function (x, y, t, f, s, c, a) { t = ktLetras_(t, f); if (!t) return 0; kpTexto_(lz, X(x), Y(y), t, f, S(s), c, a || 'ls'); return p.w(t, f, s); };
  p.corta = function (t, f, s, ancho) { return kpRecortar_(ktLetras_(t, f), f, s, ancho); };
  /* Etiqueta en mayúsculas con espacio entre letras (un solo texto en lienzo.textos). */
  p.esp = function (x, y, t, f, s, c, track, a) {
    t = ktLetras_(t, f); var w = 0, i, ch = t.split('');
    ch.forEach(function (l, j) { w += p.w(l, f, s) + (j < ch.length - 1 ? track : 0); });
    var h = (a || 'ls').charAt(0), v = (a || 'ls').charAt(1), x0 = h === 'm' ? x - w / 2 : h === 'r' ? x - w : x;
    lz.textos.push(t); var n = lz.textos.length;
    for (i = 0; i < ch.length; i++) { kpTexto_(lz, X(x0), Y(y), ch[i], f, S(s), c, 'l' + v); x0 += p.w(ch[i], f, s) + track; }
    lz.textos.length = n;   // las letras sueltas no se anotan: la etiqueta ya quedó entera
    return w;
  };
  p.partir = function (t, f, s, ancho) {
    var l = [], a = ''; ktLetras_(t, f).split(' ').forEach(function (q) { var x = a ? a + ' ' + q : q; if (p.w(x, f, s) > ancho && a) { l.push(a); a = q; } else a = x; });
    if (a) l.push(a); return l;
  };
  return p;
}
/* Solo letras que la fuente tiene: los acentos que no están (à, ö, ç…) se quedan con su letra base; lo demás se va. */
function ktLetras_(t, f) {
  var g = (kpLetras_()[f] || {}).g || {}, s = String(t == null ? '' : t), out = '';
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (g[ch] !== undefined) { out += ch; continue; }
    var base = ch.normalize ? ch.normalize('NFD').charAt(0) : '';
    if (base && g[base] !== undefined) out += base;
    else if (/[‘’ʼ]/.test(ch) && g['’'] !== undefined) out += '’';
    else if (/["“”]/.test(ch) && g['«'] !== undefined) out += ch === '”' ? '»' : '«';
    else if (/\s/.test(ch)) out += ' ';
  }
  return out.replace(/\s+/g, ' ');
}
function ktMay_(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
/* ── Iconos (cx, cy al centro; r = medida) ── */
function ktSol_(p, cx, cy, r, c) {
  p.circ(cx, cy, r * 0.55, c);
  for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, k = Math.cos(a), s = Math.sin(a); p.linea(cx + k * r * 0.78, cy + s * r * 0.78, cx + k * r, cy + s * r, r * 0.13, c); }
}
function ktNube_(p, cx, cy, r, c) {
  p.circ(cx - r * 0.5, cy + r * 0.12, r * 0.42, c); p.circ(cx + r * 0.05, cy - r * 0.18, r * 0.58, c);
  p.circ(cx + r * 0.6, cy + r * 0.15, r * 0.38, c); p.caja(cx - r * 0.5, cy + r * 0.1, cx + r * 0.6, cy + r * 0.54, 0, c);
}
function ktLibro_(p, cx, cy, r, c, f) {
  p.poli([cx, cy - r * 0.45, cx - r, cy - r * 0.65, cx - r, cy + r * 0.55, cx, cy + r * 0.75], c);
  p.poli([cx, cy - r * 0.45, cx + r, cy - r * 0.65, cx + r, cy + r * 0.55, cx, cy + r * 0.75], c);
  p.raya(cx, cy - r * 0.45, cx, cy + r * 0.75, r * 0.07, f);
  for (var i = 0; i < 3; i++) { var y = cy - r * 0.2 + i * r * 0.25; p.raya(cx - r * 0.8, y - r * 0.15, cx - r * 0.2, y, r * 0.05, f); p.raya(cx + r * 0.2, y, cx + r * 0.8, y - r * 0.15, r * 0.05, f); }
}
function ktIco_(p, n, cx, cy, r, c, f) {
  if (n === 'inicio') { var a = r * 0.42, g = r * 0.12; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { var x = cx + s[0] * (a / 2 + g / 2), y = cy + s[1] * (a / 2 + g / 2); p.caja(x - a / 2, y - a / 2, x + a / 2, y + a / 2, a * 0.22, c); }); }
  else if (n === 'spacio') { p.caja(cx - r * 0.55, cy - r * 0.8, cx + r * 0.55, cy + r * 0.85, r * 0.08, c); for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) p.caja(cx - r * 0.33 + j * r * 0.4, cy - r * 0.6 + i * r * 0.4, cx - r * 0.1 + j * r * 0.4, cy - r * 0.38 + i * r * 0.4, 0, f); p.caja(cx - r * 0.14, cy + r * 0.5, cx + r * 0.14, cy + r * 0.85, 0, f); }
  else if (n === 'casa') { p.poli([cx, cy - r * 0.85, cx + r * 0.85, cy - r * 0.05, cx + r * 0.62, cy - r * 0.05, cx + r * 0.62, cy + r * 0.8, cx - r * 0.62, cy + r * 0.8, cx - r * 0.62, cy - r * 0.05, cx - r * 0.85, cy - r * 0.05], c); p.caja(cx - r * 0.18, cy + r * 0.3, cx + r * 0.18, cy + r * 0.8, r * 0.05, f); }
  else if (n === 'musica') { p.circ(cx - r * 0.35, cy + r * 0.5, r * 0.3, c); p.caja(cx - r * 0.12, cy - r * 0.8, cx + r * 0.02, cy + r * 0.5, 0, c); p.poli([cx - r * 0.12, cy - r * 0.85, cx + r * 0.6, cy - r * 0.45, cx + r * 0.6, cy - r * 0.15, cx - r * 0.12, cy - r * 0.5], c); }
  else if (n === 'lectura') ktLibro_(p, cx, cy, r * 0.85, c, f);
  else if (n === 'libros') {   // tres lomos en la repisa y uno inclinado (la biblioteca; Lectura es el libro abierto)
    p.caja(cx - r * 0.9, cy - r * 0.6, cx - r * 0.5, cy + r * 0.75, r * 0.06, c); p.caja(cx - r * 0.42, cy - r * 0.85, cx - r * 0.02, cy + r * 0.75, r * 0.06, c);
    p.caja(cx - r * 0.78, cy - r * 0.35, cx - r * 0.62, cy - r * 0.25, 0, f); p.caja(cx - r * 0.3, cy - r * 0.6, cx - r * 0.14, cy - r * 0.5, 0, f);
    p.poli([cx + r * 0.1, cy - r * 0.45, cx + r * 0.42, cy - r * 0.58, cx + r * 0.9, cy + r * 0.62, cx + r * 0.58, cy + r * 0.75], c);
    p.caja(cx - r * 1, cy + r * 0.8, cx + r * 1, cy + r * 0.95, 0, c);
  }
  else if (n === 'familia') { p.circ(cx - r * 0.35, cy - r * 0.45, r * 0.28, c); p.caja(cx - r * 0.8, cy - r * 0.08, cx + r * 0.1, cy + r * 0.8, r * 0.3, c); p.circ(cx + r * 0.45, cy - r * 0.1, r * 0.22, c); p.caja(cx + r * 0.12, cy + r * 0.2, cx + r * 0.8, cy + r * 0.8, r * 0.22, c); p.raya(cx + r * 0.12, cy + r * 0.2, cx + r * 0.12, cy + r * 0.8, r * 0.1, f); }
  else if (n === 'enfoque') { p.aro(cx, cy, r * 0.85, r * 0.15, c); p.aro(cx, cy, r * 0.5, r * 0.15, c); p.circ(cx, cy, r * 0.17, c); }
  else if (n === 'ajustes') { for (var t = 0; t < 8; t++) { var ta = t * Math.PI / 4, tx = cx + Math.cos(ta) * r * 0.7, ty = cy + Math.sin(ta) * r * 0.7; p.caja(tx - r * 0.17, ty - r * 0.17, tx + r * 0.17, ty + r * 0.17, r * 0.04, c); } p.aro(cx, cy, r * 0.55, r * 0.22, c); p.circ(cx, cy, r * 0.14, c); }
  else if (n === 'ciudades') { p.aro(cx, cy, r * 0.85, r * 0.13, c); p.raya(cx - r * 0.85, cy, cx + r * 0.85, cy, r * 0.12, c); p.raya(cx, cy - r * 0.85, cx, cy + r * 0.85, r * 0.12, c); p.aro(cx, cy, r * 0.42, r * 0.12, c); }
  else if (n === 'luz') { p.aro(cx, cy - r * 0.2, r * 0.6, r * 0.12, c); p.caja(cx - r * 0.28, cy + r * 0.42, cx + r * 0.28, cy + r * 0.56, r * 0.04, c); p.caja(cx - r * 0.22, cy + r * 0.62, cx + r * 0.22, cy + r * 0.76, r * 0.06, c); }
  else if (n === 'aire') {
    for (var k = 0; k < 3; k++) { var an = k * Math.PI / 3, kx = Math.cos(an) * r * 0.85, ky = Math.sin(an) * r * 0.85; p.linea(cx - kx, cy - ky, cx + kx, cy + ky, r * 0.14, c); }
    for (var m = 0; m < 6; m++) { var b = m * Math.PI / 3, ex = cx + Math.cos(b) * r * 0.55, ey = cy + Math.sin(b) * r * 0.55;
      [b + 0.8, b - 0.8].forEach(function (z) { p.linea(ex, ey, ex + Math.cos(z) * r * 0.26, ey + Math.sin(z) * r * 0.26, r * 0.11, c); }); }
  }
  else if (n === 'tele') { p.caja(cx - r, cy - r * 0.62, cx + r, cy + r * 0.5, r * 0.12, c); p.caja(cx - r * 0.8, cy - r * 0.44, cx + r * 0.8, cy + r * 0.32, r * 0.05, f); p.caja(cx - r * 0.4, cy + r * 0.66, cx + r * 0.4, cy + r * 0.78, r * 0.05, c); p.raya(cx, cy + r * 0.5, cx, cy + r * 0.7, r * 0.12, c); }
  else if (n === 'enchufe') { p.caja(cx - r * 0.7, cy - r * 0.7, cx + r * 0.7, cy + r * 0.7, r * 0.3, c); p.circ(cx - r * 0.25, cy, r * 0.13, f); p.circ(cx + r * 0.25, cy, r * 0.13, f); }
  else if (n === 'ant') { p.poli([cx + r * 0.6, cy - r * 0.6, cx + r * 0.6, cy + r * 0.6, cx - r * 0.2, cy], c); p.caja(cx - r * 0.6, cy - r * 0.6, cx - r * 0.35, cy + r * 0.6, 0, c); }
  else if (n === 'sig') { p.poli([cx - r * 0.6, cy - r * 0.6, cx - r * 0.6, cy + r * 0.6, cx + r * 0.2, cy], c); p.caja(cx + r * 0.35, cy - r * 0.6, cx + r * 0.6, cy + r * 0.6, 0, c); }
  else if (n === 'pausa') { p.caja(cx - r * 0.5, cy - r * 0.65, cx - r * 0.15, cy + r * 0.65, r * 0.06, c); p.caja(cx + r * 0.15, cy - r * 0.65, cx + r * 0.5, cy + r * 0.65, r * 0.06, c); }
  else if (n === 'sol') ktSol_(p, cx, cy, r, c);
  else if (n === 'luna') { p.circ(cx, cy, r * 0.8, c); p.circ(cx + r * 0.36, cy - r * 0.24, r * 0.68, f); }
  else if (n === 'nube') ktNube_(p, cx, cy, r, c);
  else if (n === 'solnube') { ktSol_(p, cx + r * 0.35, cy - r * 0.3, r * 0.7, c); ktNube_(p, cx - r * 0.1, cy + r * 0.2, r * 0.95, f); ktNube_(p, cx - r * 0.1, cy + r * 0.2, r * 0.8, c); }
  else if (n === 'lluvia') { ktNube_(p, cx, cy - r * 0.15, r, c); for (var q = -1; q <= 1; q++) p.linea(cx + q * r * 0.38 + r * 0.08, cy + r * 0.6, cx + q * r * 0.38 - r * 0.06, cy + r * 0.92, r * 0.1, c); }
}

/* ── Piezas del reloj de paletas ── */
function ktFicha_(p, x, y, w, h, ch, tam, col) {
  var r = Math.min(w, h) * 0.09;
  p.caja(x, y + 3, x + w, y + h + 3, r, col[3]);
  p.caja(x, y, x + w, y + h, r, col[0]);
  p.caja(x, y + h / 2, x + w, y + h, r, col[1]); p.caja(x, y + h / 2, x + w, y + h / 2 + r, 0, col[1]);
  p.t(x + w / 2, y + h / 2 + tam * 0.02, ch, 'reloj', tam, col[2], 'mm');
  var g = Math.max(1, h * 0.008); p.caja(x, y + h / 2 - g, x + w, y + h / 2 + g, 0, col[3]);
  p.caja(x - 2, y + h / 2 - h * 0.06, x + 3, y + h / 2 + h * 0.06, 1, col[3]); p.caja(x + w - 3, y + h / 2 - h * 0.06, x + w + 2, y + h / 2 + h * 0.06, 1, col[3]);
}
/* HH:MM en 4 paletas; col = [arriba, abajo, número, raya, puntos]. Devuelve el ancho. */
function ktReloj_(p, x, y, hhmm, w, h, gap, dos, col) {
  var t = hhmm.replace(':', '');
  for (var i = 0; i < 4; i++) ktFicha_(p, x + i * (w + gap) + (i >= 2 ? dos : 0), y, w, h, t.charAt(i), h * 0.86, col);
  var cx = x + 2 * w + gap + (gap + dos) / 2, rr = Math.max(2.5, h * 0.035);
  p.circ(cx, y + h * 0.33, rr, col[4]); p.circ(cx, y + h * 0.67, rr, col[4]);
  return 4 * w + 3 * gap + dos;
}

/* ═══ INICIO C (Juan, 30-nov-2026, Ronda 8: «Inicio C con los siguientes ajustes: el bloque Hoy en Spacio debe verse
   similar al header de la pestaña Spacio; el bloque Para hoy oscuro igual que en Inicio A»; antes: «quitaste Familia y
   Para hoy y me gustaban mucho; Música sí agregarlo; el clima más pequeño; al presionar el reloj de Madrid ir a
   Ciudades; todo lo de la pantalla de inicio debe ser presionable») ═══
   SIEMPRE los mismos bloques (ya no cambian por la hora ni el día), en unidades de diseño (1024 × 758):
     banda de la hora (oscura, arriba): Valencia en paletas con la fecha · Guatemala chico · el clima chico
     Familia (AHORA / LUEGO de «Nuestro ritmo»)      · Para hoy (oscuro: la frase en serif y «Prioridad de hoy: …»)
     Sonando (con ⏯ y ⏭ que actúan ahí mismo)        · Casa (cuántas cosas prendidas)
                                                      · Hoy en Spacio (banda oscura con paletas: SOLO cantidades)
   Todo se toca (lz.zonas, todas de 90 o más): Valencia, Guatemala y el clima → Ciudades (irciudades); Familia → Familia
   (irfamilia); Para hoy → Enfoque (irenfoque); Sonando → Música (irmusica) salvo sus botones play|pausa y siguiente (la
   misma acción que en la pantalla Música: POST /accion); Casa → Casa (ircasa); Hoy en Spacio → Spacio (irspacio). Las
   zonas de los botones van ANTES que la del bloque: el Kindle se queda con la primera que contiene el toque.
   «cosa»: los 90 de abajo de Para hoy. La una cosa de Enfoque vive solo en el Kindle (tablero_enfoque.lua): aquí se
   dibuja «Prioridad de hoy: toca para elegirla» y el complemento pinta encima la de hoy (tablero_pantalla.lua, pintarCosa).
   Si falta un dato, el bloque lo dice en una línea y sigue llevando a su pantalla. Nunca nombres de huéspedes, montos,
   teléfonos ni correos (los datos llegan limpios de kindlewidgets.js y kindlepantalla.js). */
var KT_INICIO_ = { banda: 244, fila2: 504, medio: 652, casa: 610, cosa: 90, estado: { ancho: 152, alto: 34, toque: [124, 90] } };
function ktTarjeta_(p, x0, y0, x1, y1, c) { p.caja(x0, y0, x1, y1, 22, c == null ? 255 : c); }
function ktTit_(p, x, y, t, c) { p.esp(x, y, t, 'semi', 14, c == null ? 102 : c, 2.5, 'ls'); }
/* La flechita › (la fuente no la trae). */
function ktFlecha_(p, cx, cy, r, c) { p.linea(cx - r * 0.45, cy - r, cx + r * 0.45, cy, r * 0.36, c); p.linea(cx + r * 0.45, cy, cx - r * 0.45, cy + r, r * 0.36, c); }
/* ⏯: el triángulo y las dos barras juntos. */
function ktPlayPausa_(p, cx, cy, r, c) {
  p.poli([cx - r * 0.95, cy - r * 0.62, cx - r * 0.95, cy + r * 0.62, cx - r * 0.05, cy], c);
  p.caja(cx + r * 0.15, cy - r * 0.62, cx + r * 0.42, cy + r * 0.62, r * 0.05, c); p.caja(cx + r * 0.6, cy - r * 0.62, cx + r * 0.87, cy + r * 0.62, r * 0.05, c);
}

function ktTablero_(w, h, d) {
  var lz = kpLienzo_(w, h, 221); lz.idioma = d.idioma;
  var p = ktPincel_(lz), K = KT_INICIO_, X0 = KT_MENU_W_ + 16, X1 = KT_W_ - 16, g = 14, Y1 = KT_H_ - 14;
  p.caja(0, 0, KT_W_, KT_H_, 0, 221);
  ktMenu_(p, 'inicio', d.menu);
  lz.zonas = [];
  /* Una zona táctil en unidades de diseño → píxeles de la imagen (como ktZonasMenu_ y kmLienzo_). */
  p.zona = function (id, x0, y0, x1, y1) { lz.zonas.push([id, Math.round(p.X(x0)), Math.round(p.Y(y0)), Math.round(p.S(x1 - x0)), Math.round(p.S(y1 - y0))]); };
  ktInicioHora_(p, X0, 14, X1, K.banda, d);
  ktInicioFamilia_(p, X0, K.banda + g, K.medio, K.fila2, d);
  ktInicioParaHoy_(p, K.medio + g, K.banda + g, X1, K.fila2);
  ktInicioSonando_(p, X0, K.fila2 + g, K.medio, Y1, d.musica);
  /* Sin Spacio (perfil de familia, kindleperfil.js): Casa ocupa también el lugar de «Hoy en Spacio». */
  ktInicioCasa_(p, K.medio + g, K.fila2 + g, X1, d.ve_spacio ? K.casa : Y1, d.casa);
  if (d.ve_spacio) ktInicioSpacio_(p, K.medio + g, K.casa + 12, X1, Y1, d.spacio);
  return lz;
}
/* La banda de la hora: Valencia en paletas con la fecha; a la derecha Guatemala chico y el clima chico. */
function ktInicioHora_(p, x0, y0, x1, y1, d) {
  var col = [85, 68, 250, 17, 187], div = x0 + 560, rx = div + 28, mad = d.mad;
  ktTarjeta_(p, x0, y0, x1, y1, 34);
  ktTit_(p, x0 + 28, y0 + 36, 'VALENCIA', 187);
  p.t(div - 20, y0 + 38, ktMay_(kivFecha_(p, mad)) + ' · ' + kivMomento_(p, mad.h), 'semi', 18, 238, 'rs');
  ktReloj_(p, x0 + 28, y0 + 54, kpHhmm_(mad), 110, 136, 10, 18, col);
  p.caja(div, y0 + 18, div + 1, y1 - 18, 0, 85);
  ktTit_(p, rx, y0 + 36, 'GUATEMALA', 187);
  var gw = ktReloj_(p, rx, y0 + 52, kpHhmm_(d.gc), 34, 46, 4, 10, col);
  p.t(rx + gw + 14, y0 + 82, kivMomento_(p, d.gc.h), 'medio', 15, 204, 'ls');
  var c = d.clima || { error: true }, cy = y0 + 150, ciudad = String(c.ciudad || 'Valencia').toUpperCase();
  if (c.error || !isFinite(c.temp)) p.t(rx, cy + 8, kiT_(p, 'Sin clima por ahora'), 'semi', 18, 204, 'ls');
  else {
    ktIco_(p, c.icono === 'sol' && c.dia === 0 ? 'luna' : c.icono || 'nube', rx + 22, cy, 22, 250, 34);
    var t = c.temp + '°', tw = p.t(rx + 54, cy + 14, t, 'negra', 34, 250, 'ls'), cx = rx + 54 + tw + 12, ancho = x1 - 20 - cx;
    var hh = (c.horas || [])[0], linea = (isFinite(c.max) ? c.max + '°' : '–') + ' / ' + (isFinite(c.min) ? c.min + '°' : '–') + (hh ? ' · ' + kivHm_(p, hh[0], 0).replace(':00', '') + ' ' + hh[1] + '°' : '');
    p.t(cx, cy - 2, p.corta(kiT_(p, c.cielo || ''), 'medio', 15, ancho), 'medio', 15, 221, 'ls');
    p.t(cx, cy + 18, p.corta(linea, 'medio', 15, ancho), 'medio', 15, 221, 'ls');
  }
  ktTit_(p, rx, y1 - 22, kiT_(p, 'CLIMA · {ciudad}', { ciudad: ciudad }), 187);
  /* Batería y wifi (Ronda 8): arriba a la derecha, en la línea de GUATEMALA. «wifi» va ANTES que Ciudades (se toca);
     «estado» va después (solo se pinta: el Kindle tapa el respaldo y dibuja el suyo en vivo, tablero_estado.lua). */
  var E = KT_INICIO_.estado, ex1 = x1 - 16, ey0 = y0 + 14;
  ktInicioEstado_(p, ex1 - E.ancho, ey0, ex1, ey0 + E.alto, d);
  p.zona('wifi', KT_W_ - E.toque[0], 0, KT_W_, E.toque[1]);
  p.zona('irciudades', x0, y0, div, y1);
  p.zona('irciudades', div, y0, x1, y0 + 104);
  p.zona('irciudades', div, y0 + 104, x1, y1);
  p.zona('estado', ex1 - E.ancho, ey0, ex1, ey0 + E.alto);
}
/* Batería y wifi del Kindle (Juan, 30-nov-2026: «en pequeño en alguna esquina el porcentaje de batería del Kindle y si
   está conectado al wifi»), en gris claro, de derecha a izquierda dentro de la zona «estado» (152 × 34 de diseño): el
   wifi (abanico lleno = conectado), la pila con su parte llena y la punta, «82 %» y un rayito si carga. Esto es el
   RESPALDO con X-Kindle-Bateria (y wifi lleno: si el pedido llegó, había red): el complemento lo tapa con el gris de la
   banda y pinta lo de ese momento con la misma geometría (tablero_estado.lua, Estado.pintar). Sin batería: solo el wifi. */
function ktInicioEstado_(p, x0, y0, x1, y1, d) {
  var cy = (y0 + y1) / 2, wx = x1 - 12 - 10, bx1 = wx - 10 - 14, bx0 = bx1 - 29, c = 187;
  ktWifi_(p, wx, cy + 7, 14, true, c);
  var b = d && isFinite(d.bateria) && d.bateria !== null ? Math.max(0, Math.min(100, Math.round(Number(d.bateria)))) : null;
  if (b === null) return;
  p.borde(bx0, cy - 7, bx1 - 3, cy + 7, 3, 2, c);
  p.caja(bx1 - 3, cy - 3, bx1, cy + 3, 1, c);
  if (b > 0) p.caja(bx0 + 4, cy - 3, bx0 + 4 + Math.max(2, 18 * b / 100), cy + 3, 1, c);
  var tw = p.t(bx0 - 8, cy, b + ' %', 'semi', 15, c, 'rm');
  if (d.cargando) ktRayo_(p, bx0 - 8 - tw - 6 - 9, cy - 7, 9, 14, c);
}
/* El wifi: tres anillos en abanico (90°, hacia arriba) desde (cx, cy). Sin red: más oscuro y tachado. Las mismas
   medidas que tablero_estado.lua. */
function ktWifi_(p, cx, cy, r, conectado, c) {
  var col = conectado ? c : 85, a0 = -3 * Math.PI / 4, a1 = -Math.PI / 4;
  KT_WIFI_ANILLOS_.forEach(function (b) {
    var pts = [];
    if (b[0] === 0) { pts.push(cx, cy); kpArco_(pts, cx, cy, r * b[1], r * b[1], a0, a1); } else pts = ktAnillo_(cx, cy, r * b[0], r * b[1], a0, a1);
    p.poli(pts, col);
  });
  if (!conectado) { p.linea(cx - r * 0.75, cy - r * 1.05, cx + r * 0.75, cy + r * 0.05, 4.5, 34); p.linea(cx - r * 0.75, cy - r * 1.05, cx + r * 0.75, cy + r * 0.05, 2, c); }
}
var KT_WIFI_ANILLOS_ = [[0, 0.3], [0.46, 0.64], [0.8, 1]];
function ktAnillo_(cx, cy, ri, ro, a0, a1) { var pts = []; kpArco_(pts, cx, cy, ro, ro, a0, a1); kpArco_(pts, cx, cy, ri, ri, a1, a0); return pts; }
/* El rayito de «cargando» en la caja (x, y, w, h). */
function ktRayo_(p, x, y, w, h, c) {
  p.poli([[0.62, 0], [0.04, 0.58], [0.44, 0.58], [0.3, 1], [0.96, 0.4], [0.56, 0.4], [0.78, 0]].reduce(function (a, q) { a.push(x + q[0] * w, y + q[1] * h); return a; }, []), c);
}
/* Familia: AHORA (o SIGUE) en la caja oscura, LUEGO con su nota y uno más. Sin el calendario, qué falta (una línea). */
function ktInicioFamilia_(p, x0, y0, x1, y1, d) {
  var R = d.ritmo || {}, px = 24, ax = x0 + px, bx = x1 - px;
  ktTarjeta_(p, x0, y0, x1, y1);
  ktTit_(p, ax, y0 + 32, kiT_(p, 'FAMILIA'));
  p.t(bx, y0 + 32, kiT_(p, 'Nuestro ritmo'), 'medio', 15, 102, 'rs');
  p.zona('irfamilia', x0, y0, x1, y1);
  var pill = function (x, y, t, oscuro) {
    var w = p.w(t, 'negra', 12) + 2 * (t.length - 1) + 18;
    if (oscuro) p.caja(x, y, x + w, y + 24, 7, 255); else p.borde(x, y, x + w, y + 24, 7, 2, 17);
    p.esp(x + 9, y + 12, t, 'negra', 12, 17, 2, 'lm');
    return w;
  };
  if (R.estado !== 'ok') {
    var falta = kiT_(p, (typeof KM_RITMO_AVISOS_ !== 'undefined' ? (KM_RITMO_AVISOS_[R.estado] || KM_RITMO_AVISOS_.error)[0] : '') || 'Falta el calendario «Nuestro ritmo».');
    var fl = p.partir(falta, 'negra', 20, bx - ax - 36).slice(0, 2);
    p.caja(ax, y0 + 48, bx, y0 + 130, 16, 17);
    fl.forEach(function (l, k) { p.t(ax + 18, y0 + 89 + (k - (fl.length - 1) / 2) * 28, l, 'negra', 20, 255, 'lm'); });
    p.t(ax, y0 + 170, kiT_(p, 'Toca para ver cómo ponerlo.'), 'medio', 17, 102, 'ls');
    return;
  }
  var hoy = (R.hoy || []).filter(function (x) { return !x.todo; }), ahora = hoy.filter(function (x) { return x.ahora; })[0];
  var foco = ahora || hoy.filter(function (x) { return x.sigue; })[0];
  var resto = hoy.filter(function (x) { return !x.paso && !x.ahora && x !== foco && (!foco || x.t0 >= foco.t0); });
  p.caja(ax, y0 + 48, bx, y0 + 130, 16, 17);
  pill(ax + 16, y0 + 60, ahora ? kiT_(p, 'AHORA') : kiT_(p, 'SIGUE'), true);
  if (foco) {
    p.t(bx - 18, y0 + 78, ahora ? (foco.fin ? kiT_(p, 'hasta las {h}', { h: kivHoraTexto_(p, foco.fin) }) : kiT_(p, 'hasta la noche')) : kiT_(p, 'a las {h}', { h: kivHoraTexto_(p, foco.ini) }), 'medio', 15, 221, 'rs');
    p.t(ax + 18, y0 + 116, p.corta(foco.t, 'negra', 22, bx - ax - 36), 'negra', 22, 255, 'ls');
  } else p.t(ax + 18, y0 + 116, kiT_(p, 'Nada más hoy. A descansar.'), 'negra', 22, 255, 'ls');
  var luego = resto[0], otro = resto[1];
  if (luego) {
    var pw = pill(ax, y0 + 150, kiT_(p, 'LUEGO'), false), hx = ax + pw + 14;
    p.t(hx, y0 + 170, kivHoraTexto_(p, luego.ini), 'semi', 20, 17, 'ls');
    var tx = hx + p.w(kivHoraTexto_(p, luego.ini), 'semi', 20) + 12;
    p.t(tx, y0 + 170, p.corta(luego.t, 'negra', 20, bx - tx), 'negra', 20, 17, 'ls');
    if (luego.s) p.t(hx, y0 + 194, p.corta(luego.s, 'medio', 16, bx - hx), 'medio', 16, 102, 'ls');
  }
  if (otro) {
    var oy = y0 + (luego && luego.s ? 228 : 206);
    if (oy < y1 - 12) { p.t(ax, oy, kivHoraTexto_(p, otro.ini), 'medio', 16, 68, 'ls'); p.t(ax + 86, oy, p.corta(otro.t, 'semi', 19, bx - ax - 86), 'semi', 19, 17, 'ls'); }
  }
}
/* Para hoy, oscuro como en Inicio A: la frase en serif; abajo, en «cosa», «Prioridad de hoy: …» (Juan, 30-nov: «Tu una cosa» confundía; el Kindle pinta la de hoy). */
function ktInicioParaHoy_(p, x0, y0, x1, y1) {
  var px = 24, ax = x0 + px, bx = x1 - px, cy0 = y1 - KT_INICIO_.cosa;
  ktTarjeta_(p, x0, y0, x1, y1, 34);
  ktTit_(p, ax, y0 + 32, kiT_(p, 'PARA HOY'), 170);
  var frase = kiT_(p, KP_FRASE_), fs = 34, fl = p.partir(frase, 'serif', fs, bx - ax);
  if (fl.length > 3) { fs = 28; fl = p.partir(frase, 'serif', fs, bx - ax); }
  fl.slice(0, 3).forEach(function (l, i) { p.t(ax, y0 + 76 + i * (fs + 4), p.corta(l, 'serif', fs, bx - ax), 'serif', fs, 255, 'ls'); });
  /* El renglón de la una cosa: de cosa+26 a cosa+82 (el complemento lo tapa con el mismo gris y escribe encima). */
  p.caja(ax, cy0 + 20, bx, cy0 + 21, 0, 119);
  var lw = p.t(ax, cy0 + 58, kiT_(p, 'Prioridad de hoy: '), 'medio', 16, 221, 'ls');
  p.t(ax + lw + 4, cy0 + 58, kiT_(p, 'toca para elegirla'), 'semi', 16, 255, 'ls');
  ktFlecha_(p, bx - 6, cy0 + 52, 7, 255);
  p.zona('cosa', x0, cy0, x1, y1);
  p.zona('irenfoque', x0, y0, x1, y1);
}
/* Sonando: lo que suena y ⏯ ⏭ (acción directa). Sin Spotify listo: qué falta, sin botones. */
function ktInicioSonando_(p, x0, y0, x1, y1, m) {
  m = m || { conectado: false, error: true };
  var px = 24, ax = x0 + px, bx = x1 - px, listo = m.conectado && !m.error;
  ktTarjeta_(p, x0, y0, x1, y1);
  ktTit_(p, ax, y0 + 32, m.suena ? kiT_(p, 'SONANDO') : kiT_(p, 'MÚSICA'));
  if (listo && m.donde) p.t(bx, y0 + 32, p.corta(m.donde, 'medio', 15, 220), 'medio', 15, 102, 'rs');
  var cs = 64, dy = y0 + 50;
  p.caja(ax, dy, ax + cs, dy + cs, 10, 17); p.aro(ax + cs / 2, dy + cs / 2, 22, 3, 238); p.aro(ax + cs / 2, dy + cs / 2, 13, 3, 238); p.circ(ax + cs / 2, dy + cs / 2, 4, 238);
  var tx = ax + cs + 16, ancho = bx - tx;
  if (!listo) {
    var tit = kmMusicaTitulo_(p, m);
    p.t(tx, dy + 28, p.corta(tit, 'negra', 21, ancho), 'negra', 21, 17, 'ls');
    p.t(tx, dy + 54, kiT_(p, 'Toca para ver qué falta.'), 'medio', 17, 102, 'ls');
    p.zona('irmusica', x0, y0, x1, y1);
    return;
  }
  if (m.hay && m.titulo) {
    p.t(tx, dy + 28, p.corta(m.titulo, 'negra', 22, ancho), 'negra', 22, 17, 'ls');
    p.t(tx, dy + 54, p.corta(m.artista || '–', 'medio', 17, ancho), 'medio', 17, 102, 'ls');
    if (!m.suena) p.t(ax, y1 - 58, kiT_(p, 'En pausa'), 'semi', 17, 102, 'ls');
  } else {
    p.t(tx, dy + 28, kiT_(p, 'Nada sonando'), 'negra', 22, 17, 'ls');
    p.t(tx, dy + 54, p.corta(m.ultimo ? kiT_(p, 'Último: {d}', { d: m.ultimo }) : kiT_(p, 'Sigue donde sonó con el botón'), 'medio', 17, ancho), 'medio', 17, 102, 'ls');
  }
  /* ⏯ y ⏭ abajo a la derecha (zonas de 112 × 128): play o pausa según lo que suena, como la pantalla Música. */
  var r = 45, by = y1 - 18 - r, c2 = x1 - 22 - r - 6, c1 = c2 - 2 * r - 26;
  p.circ(c1, by, r, 17); ktPlayPausa_(p, c1, by, 20, 255);
  p.aro(c2, by, r, 3, 17); ktIco_(p, 'sig', c2, by, 18, 17, 255);
  p.zona(m.suena ? 'pausa' : 'play', c1 - 56, by - 64, c1 + 56, by + 64);
  p.zona('siguiente', c2 - 56, by - 64, c2 + 56, by + 64);
  p.zona('irmusica', x0, y0, x1, y1);
}
/* Casa: cuántas cosas prendidas (del estado que recuerda el Hub). */
function ktInicioCasa_(p, x0, y0, x1, y1, c) {
  c = c || { total: 0 };
  var cy = (y0 + y1) / 2, n = c.prendidos || 0;
  ktTarjeta_(p, x0, y0, x1, y1);
  ktIco_(p, 'casa', x0 + 38, cy, 16, 17, 255);
  p.t(x0 + 66, cy - 4, kiT_(p, 'Casa'), 'negra', 20, 17, 'ls');
  var sub = !c.total ? kiT_(p, 'Agrégalos en Ajustes → Casa') : n ? (n === 1 ? kiT_(p, '{n} cosa prendida', { n: n }) : kiT_(p, '{n} cosas prendidas', { n: n })) : c.sabidos ? kiT_(p, 'Todo apagado')
    : c.total === 1 ? kiT_(p, '{n} cosa · sin estado', { n: c.total }) : kiT_(p, '{n} cosas · sin estado', { n: c.total });
  p.t(x0 + 66, cy + 21, p.corta(sub, 'medio', 16, x1 - x0 - 112), 'medio', 16, 68, 'ls');
  ktFlecha_(p, x1 - 28, cy, 9, 17);
  p.zona('ircasa', x0, y0, x1, y1);
}
/* Hoy en Spacio, como el encabezado de la pantalla Spacio: banda oscura con paletas chicas. SOLO cantidades. */
function ktInicioSpacio_(p, x0, y0, x1, y1, s) {
  s = s || {};
  var px = 24, ax = x0 + px, bx = x1 - px, col = [85, 68, 250, 17, 187];
  ktTarjeta_(p, x0, y0, x1, y1, 255);   // blanca (Juan, 30-nov: «white version»), con las paletas oscuras de Spacio
  ktTit_(p, ax, y0 + 28, kiT_(p, 'HOY EN SPACIO'), 85);
  ktFlecha_(p, bx - 4, y0 + 22, 7, 17);
  p.zona('irspacio', x0, y0, x1, y1);
  if (s.llegadas == null && s.limpiezas == null) { p.t(ax, y0 + 74, kiT_(p, 'No pude leer Hola ni Epi ahora.'), 'semi', 17, 51, 'ls'); return; }
  var fw = 34, fh = 44, gap = 4, par = 2 * fw + gap, paso = (bx - ax - par) / 2;
  [[s.llegadas, kiT_(p, 'LLEGADAS')], [s.salidas, kiT_(p, 'SALIDAS')], [s.limpiezas, kiT_(p, 'LIMPIEZAS')]].forEach(function (k, i) {
    var x = ax + i * paso, cx = x + par / 2, n = k[0];
    if (n == null || !isFinite(n)) p.t(cx, y0 + 64, '–', 'negra', 30, 17, 'mm');
    else { var t = ('0' + Math.min(99, Math.max(0, Math.round(n)))).slice(-2); for (var j = 0; j < 2; j++) ktFicha_(p, x + j * (fw + gap), y0 + 40, fw, fh, t.charAt(j), fh * 0.86, col); }
    p.esp(cx, y1 - 14, k[1], 'semi', 11, 68, 1.5, 'ms');
  });
}
/* El menú de la izquierda con las etiquetas del perfil (menu = kpfPerfil_(…).menu: los mismos ids y el mismo orden que
   KT_MENU_; para familia, «spacio» se llama «Mi tablero»). Sin menu no se dibuja: así nadie dibuja el del principal por
   olvido en un Kindle de familia. */
function ktMenu_(p, sel, menu) {
  if (!Array.isArray(menu) || menu.length !== KT_MENU_.length) throw new Error('ktMenu_: falta el menú del perfil (kpfPerfil_)');
  var mw = KT_MENU_W_, ih = KT_H_ / menu.length, tinta = 17; p.caja(0, 0, mw, KT_H_, 0, 34);
  menu.forEach(function (it, i) {
    var cy = i * ih + ih / 2, si = it[0] === sel;
    if (si) p.caja(8, i * ih + 6, mw - 8, (i + 1) * ih - 6, 16, 238);
    ktIco_(p, it[0], mw / 2, cy - 12, 17, si ? tinta : 221, si ? 238 : 34);
    var tam = 14; while (tam > 11 && p.w(it[1], 'negra', tam) > mw - 8) tam--;   // una etiqueta larga (en inglés, «My dashboard») baja de tamaño; las de siempre quedan en 14
    p.t(mw / 2, cy + 28, it[1], si ? 'negra' : 'medio', tam, si ? tinta : 187, 'ms');
  });
}
/* Las zonas del menú en píxeles de la imagen horizontal (w × h, w > h), con la misma escala y centro que ktPincel_:
   «inicio:0,0,96,84;libros:0,84,96,84;…». El Worker la pasa en X-Tablero-Zonas; el complemento de KOReader la lee. */
function ktZonasMenu_(w, h) {
  var U = Math.min(w / KT_W_, h / KT_H_), ox = (w - KT_W_ * U) / 2, oy = (h - KT_H_ * U) / 2, ih = KT_H_ / KT_MENU_.length;
  return KT_MENU_.map(function (it, i) {
    var x0 = Math.round(ox), y0 = Math.round(oy + i * ih * U), y1 = Math.round(oy + (i + 1) * ih * U);
    return it[0] + ':' + [x0, y0, Math.round(ox + KT_MENU_W_ * U) - x0, y1 - y0].join(',');
  }).join(';');
}
/* ═══ REPOSO (con batería): la hora, la fecha y el mes; nada que cambie seguido ═══ */
function ktReposo_(w, h, d) {
  var papel = 245, tinta = 17, gris = 110, lz = kpLienzo_(w, h, papel); lz.idioma = d.idioma;
  var p = ktPincel_(lz), hoy = d.hoy;
  p.caja(0, 0, KT_W_, KT_H_, 0, papel);
  var M = 64, mid = 560;
  /* Izquierda: Valencia grande, Guatemala chica */
  p.esp(M, 120, 'VALENCIA · ' + kivMomento_(p, d.mad.h).toUpperCase(), 'semi', 18, gris, 4, 'ls');
  var hm = kpHhmm_(d.mad), th = Math.min(300, (mid - 48 - M) / Math.max(1, p.w(hm, 'reloj', 1)));
  p.t(M - 4, 410, hm, 'reloj', th, tinta, 'ls');
  p.caja(M, 452, mid - 48, 454, 0, 187);
  p.esp(M, 506, 'GUATEMALA', 'semi', 16, gris, 3, 'ls');
  p.t(M, 584, kpHhmm_(d.gc), 'reloj', 92, tinta, 'ls');
  p.t(M + p.w(kpHhmm_(d.gc), 'reloj', 92) + 18, 584, kiT_(p, '{momento} · Valencia va {dif} h', { momento: kivMomento_(p, d.gc.h), dif: kpDifHoras_(d) }), 'medio', 20, gris, 'ls');
  /* Derecha: el día y el mes */
  p.caja(mid, 70, mid + 2, KT_H_ - 70, 0, 204);
  var x0 = mid + 48, x1 = KT_W_ - M;
  p.t(x0, 150, ktMay_(kivDia_(p, hoy.dow)), 'serif', 64, tinta, 'ls');
  p.t(x0, 196, kiT_(p, '{d} de {mes} de {anio}', { d: hoy.dia, mes: kivMes_(p, hoy.mes), anio: hoy.anio }), 'cursiva', 28, gris, 'ls');
  var cw = (x1 - x0) / 7, y0 = 262, rh = 52, primero = (hoy.dow - 1 - (hoy.dia - 1) % 7 + 7) % 7, dias = new Date(Date.UTC(hoy.anio, hoy.mes, 0)).getUTCDate();
  kivSemana_(p).forEach(function (l, i) { p.t(x0 + cw * (i + 0.5), y0, l, 'semi', 18, i >= 5 ? 153 : gris, 'mm'); });
  for (var n = 1; n <= dias; n++) {
    var pos = primero + n - 1, col = pos % 7, fil = Math.floor(pos / 7), xx = x0 + cw * (col + 0.5), yy = y0 + rh * (fil + 1);
    if (n === hoy.dia) { p.circ(xx, yy, 22, tinta); p.t(xx, yy, String(n), 'negra', 22, papel, 'mm'); }
    else p.t(xx, yy, String(n), 'semi', 22, n < hoy.dia ? 153 : col >= 5 ? 119 : tinta, 'mm');
  }
  var pie = kiT_(p, 'actualizado {h} · {zona}', { h: kivHm_(p, hoy.h, hoy.m), zona: d.etiqueta }) + (d.bateria != null ? kiT_(p, ' · batería {n} %', { n: d.bateria }) : '');
  p.t(KT_W_ / 2, KT_H_ - 28, pie, 'medio', 16, 136, 'ms');
  return lz;
}

/* ═══ PIE DEL ARTE: pantalla blanca + la franja de abajo (KT_PIE_ de alto); el Kindle pinta la obra encima ═══ */
var KT_PIE_ = 52;
function ktPieArte_(w, h, o, idioma) {
  var lz = kpLienzo_(w, h, 255); lz.idioma = idioma;
  var p = ktPincel_(lz), y0 = KT_H_ - KT_PIE_;
  p.caja(0, 0, KT_W_, KT_H_, 0, 255);
  p.caja(0, y0, KT_W_, KT_H_, 0, 238); p.caja(0, y0, KT_W_, y0 + 1, 0, 204);
  var fuente = kiT_(p, 'Art Institute of Chicago · dominio público'), fw = p.w(fuente, 'medio', 13);
  var linea = [o.titulo, o.artista, o.fecha].filter(function (x) { return x; }).join(' · ');
  p.t(24, y0 + 33, p.corta(linea, 'semi', 19, KT_W_ - 72 - fw), 'semi', 19, 34, 'ls');
  p.t(KT_W_ - 24, y0 + 32, fuente, 'medio', 13, 119, 'rs');
  return lz;
}

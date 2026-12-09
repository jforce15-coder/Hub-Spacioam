/* ═══ KINDLE · LAS PANTALLAS DEL MENÚ DEL TABLERO (Juan, 29-nov-2026, Ronda 5) ═══════════════════════════════════════
   Spacio · Casa · Música · Lectura · Familia · Ciudades: las opciones del menú de la izquierda del Tablero que antes
   decían «Próximamente». Mismo lenguaje que el tablero A (kindletablero.js): fondo gris claro, fichas blancas y oscuras
   redondeadas, paletas, menú oscuro con la opción marcada. Se dibujan en horizontal (1024 × 758 de diseño) y el Worker
   las entrega sin girar a KOReader (vista = nombre de la pantalla, X-Kindle-Horizontal: 1), con sus zonas táctiles:
   las del menú (ktZonasMenu_) y las de la pantalla (lz.zonas: Casa p0…, vista, actualizar, pgant, pgsig y d<n><letra>
   por dispositivo; Música anterior/play|pausa/siguiente; Lectura: las de la revista, en kindlerevista.js).
   Enfoque es solo del Kindle (tablero_enfoque.lua): no pasa por aquí.
   Este archivo NO lee nada: recibe los datos ya limpios en d (kpDibujar_ con kindlewidgets.js). NUNCA nombres de
   huéspedes ni montos (lo revisa .github/kindle-pantalla.js, sección 9). Nombres con km. */

var KM_VISTAS_ = ['spacio', 'casa', 'musica', 'lectura', 'familia', 'ciudades'];
var KM_DIAS_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/* El lienzo de una pantalla: fondo, menú con «sel» marcado (menu = d.menu, el del perfil de la llave: kindleperfil.js) y la
   lista de zonas táctiles de la pantalla. idioma = d.idioma (el de la llave): el pincel lo lleva (kiT_(p, …)). */
function kmLienzo_(w, h, sel, menu, fondo, idioma) {
  var lz = kpLienzo_(w, h, fondo == null ? 221 : fondo); lz.idioma = idioma;
  var p = ktPincel_(lz);
  p.caja(0, 0, KT_W_, KT_H_, 0, fondo == null ? 221 : fondo);
  ktMenu_(p, sel, menu);
  lz.zonas = [];
  /* Una zona táctil en unidades de diseño → píxeles de la imagen (como ktZonasMenu_). */
  p.zona = function (id, x0, y0, x1, y1) { lz.zonas.push([id, Math.round(p.X(x0)), Math.round(p.Y(y0)), Math.round(p.S(x1 - x0)), Math.round(p.S(y1 - y0))]); };
  return { lz: lz, p: p, X0: KT_MENU_W_ + 16, X1: KT_W_ - 16 };
}
/* Las zonas de la pantalla en el texto de X-Tablero-Zonas («id:x,y,w,h;…»). */
function kmZonas_(lz) {
  return (lz.zonas || []).map(function (z) { return z[0] + ':' + [Math.max(0, z[1]), Math.max(0, z[2]), Math.max(1, z[3]), Math.max(1, z[4])].join(','); }).join(';');
}
function kmTitulo_(p, x, y, t, c) { p.esp(x, y, t, 'semi', 14, c == null ? 102 : c, 2.5, 'ls'); }
/* «17:30» (la hora interna de la lista de Spacio) → «5:30 p. m.». */
function kmHoraVer_(t) { var m = /^(\d\d?):(\d\d)$/.exec(String(t || '')); return m ? horaPantallaHm_(Number(m[1]), Number(m[2])) : ''; }
function kmHm_(min) { min = Math.round(Number(min) || 0); return horaPantallaHm_(Math.floor(min / 60), min % 60); }
/* Dos paletas (número de 0 a 99) con su etiqueta debajo. */
function kmContador_(p, x, y, n, etiqueta, claro) {
  var t = n == null || !isFinite(n) ? '––' : ('0' + Math.min(99, Math.max(0, Math.round(n)))).slice(-2), col = [85, 68, 250, 17, 187];
  if (t === '––') p.t(x + 76, y + 62, '–', 'reloj', 90, claro ? 255 : 17, 'mm');
  else for (var i = 0; i < 2; i++) ktFicha_(p, x + i * 78, y, 72, 100, t.charAt(i), 86, col);
  p.esp(x + 75, y + 132, etiqueta, 'semi', 14, claro ? 221 : 102, 2.5, 'ms');
}

/* ── Spacio: hoy en Guatemala (como el tablero de un aeropuerto) ── */
function kmSpacio_dibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'spacio', d.menu, null, d.idioma), p = L.p, X0 = L.X0, X1 = L.X1, s = d.spacio || {}, filas = (s.filas || []);
  p.caja(X0, 14, X1, 214, 22, 34);
  kmTitulo_(p, X0 + 24, 48, kiT_(p, 'SPACIO AM · OPERACIÓN DE HOY'), 221);
  p.t(X1 - 160, 48, 'GUATEMALA · ' + kivMomento_(p, d.gc.h).toUpperCase(), 'semi', 15, 187, 'rs');
  ktReloj_(p, X1 - 150, 24, kpHhmm_(d.gc), 30, 40, 3, 8, [85, 68, 250, 17, 187]);
  kmContador_(p, X0 + 40, 70, s.llegadas, kiT_(p, 'LLEGADAS'), true);
  kmContador_(p, X0 + 330, 70, s.salidas, kiT_(p, 'SALIDAS'), true);
  kmContador_(p, X0 + 620, 70, s.limpiezas, kiT_(p, 'LIMPIEZAS'), true);
  p.caja(X0, 228, X1, KT_H_ - 14, 22, 255);
  var cx = [X0 + 24, X0 + 140, X0 + 380, X0 + 620];
  [kiT_(p, 'HORA'), kiT_(p, 'APARTAMENTO'), kiT_(p, 'MOVIMIENTO'), kiT_(p, 'QUIÉN')].forEach(function (t, i) { kmTitulo_(p, cx[i], 262, t); });
  p.caja(X0 + 24, 274, X1 - 24, 275, 0, 221);
  if (!filas.length) p.t(X0 + 24, 330, s.llegadas == null && s.limpiezas == null ? kiT_(p, 'No pude leer Hola ni Epi en este momento.') : kiT_(p, 'Hoy no hay movimientos.'), 'semi', 24, 102, 'ls');
  filas.slice(0, 8).forEach(function (f, i) {
    var y = 312 + i * 52, chip = { llegada: kiT_(p, 'LLEGADA'), salida: kiT_(p, 'SALIDA'), limpieza: kiT_(p, 'LIMPIEZA'), mantenimiento: kiT_(p, 'MANTENIMIENTO') }[f.tipo] || kiT_(p, 'LIMPIEZA');
    p.t(cx[0], y, kivHoraTexto_(p, kmHoraVer_(f.hora)) || '—', 'negra', 18, 17, 'ls');
    p.t(cx[1], y, p.corta(f.apto || '—', 'negra', 24, 220), 'negra', 24, 17, 'ls');
    var cw = p.w(chip, 'semi', 15) + 28, oscuro = f.tipo === 'llegada', borde = f.tipo === 'salida';
    if (oscuro) p.caja(cx[2], y - 24, cx[2] + cw, y + 6, 15, 17);
    else if (borde) p.borde(cx[2], y - 24, cx[2] + cw, y + 6, 15, 2, 17);
    else p.caja(cx[2], y - 24, cx[2] + cw, y + 6, 15, 221);
    p.t(cx[2] + cw / 2, y - 9, chip, 'semi', 15, oscuro ? 255 : 17, 'mm');
    p.t(cx[3], y, f.tecnico || '—', 'medio', 21, 102, 'ls');
    if (i < Math.min(8, filas.length) - 1) p.caja(X0 + 24, y + 20, X1 - 24, y + 21, 0, 238);
  });
  if (filas.length > 8) p.t(X1 - 24, KT_H_ - 30, kiT_(p, 'y {n} más en la app de Alma', { n: filas.length - 8 }), 'medio', 15, 153, 'rs');
  p.t(X0 + 24, KT_H_ - 30, kiT_(p, 'solo cantidades, apartamentos y el técnico (sin nombres de quien llega o sale)'), 'medio', 14, 153, 'ls');
  return L.lz;
}

/* ── Casa (Ronda 6 · Casa C, Juan 29-nov-2026): por dispositivo y con su estado ──
   Arriba, siempre, las pestañas de las habitaciones (un ícono por cuarto, la elegida en negro y «● 2 prendidos»), el botón
   de la vista y «Actualizar» (con hace cuánto lo confirmó Google). En medio, los dispositivos de la pestaña en una de tres
   vistas que Juan elige con el botón (se guarda por pantalla, kmCasaUi_): A tarjetas, B lista y C cuarto grande (de fábrica).
   Abajo, si hay, la música (⏯, − volumen + y parar toda la casa). Tocar la tarjeta o el interruptor prende o apaga
   («d3e» / «d3a», según el estado que se ve); − y + cambian brillo, temperatura o volumen («d3m» / «d3s»). Las zonas p0…,
   vista, pgant y pgsig solo cambian lo que se ve. Sin estado confirmado por Google, la tarjeta dice «sin confirmar»; con
   una orden en camino, «Prendiendo…»; si no respondió, «No respondió».
   Colores de la luz (Ronda 7, Juan 29-nov-2026): una luz con color (control «c») muestra la paleta fija de 8 (c.paleta)
   como muestras redondas, cada una con su tono de gris y su nombre debajo; la elegida (x.color) con borde grueso y ✓.
   Zona «d<i>c<k>» (el color k). En C van dentro de la tarjeta, bajo el brillo (dos filas de 4); en A y B, el botón
   «Color» («col<i>», solo cambia lo que se ve) abre la luz en grande con sus 8 colores en una fila, y «Listo» la cierra. */
var KM_CASA_POR_PAG_ = { a: 6, b: 4, c: 2 };
var KM_CASA_NOMBRE_VISTA_ = { a: 'Tarjetas', b: 'Lista', c: 'Cuarto' };
var KM_CASA_PEND_ = { e: 'Prendiendo…', a: 'Apagando…', m: 'Cambiando…', s: 'Cambiando…', r: 'Poniendo música…', z: 'Pausando…', x: 'Parando…', c: 'Cambiando color…' };
/* El ícono de una pestaña según el nombre del cuarto. */
function kmCasaIcono_(sala) {
  var s = String(sala || '').toLowerCase();
  return /ni[ñn]o|bebe|beb[eé]|kids|infantil/.test(s) ? 'ninos' : /play|juego|juguete/.test(s) ? 'juguete' : /principal|matrimonio|master|dormitorio|habitaci|cuarto|rec[aá]mara/.test(s) ? 'cama' : 'casa';
}
function kmIcoCasaC_(p, n, cx, cy, r, c, f) {
  if (n === 'cama') {
    p.caja(cx - r, cy - r * 0.55, cx - r * 0.82, cy + r * 0.75, r * 0.05, c);
    p.caja(cx - r * 0.82, cy + r * 0.05, cx + r, cy + r * 0.45, r * 0.06, c);
    p.caja(cx + r * 0.82, cy + r * 0.05, cx + r, cy + r * 0.75, 0, c);
    p.caja(cx - r * 0.72, cy - r * 0.25, cx - r * 0.2, cy + r * 0.02, r * 0.12, c);
    p.caja(cx - r * 0.12, cy - r * 0.2, cx + r * 0.95, cy + r * 0.05, r * 0.1, c);
  } else if (n === 'juguete') {   // dos cubos y una pelota
    p.caja(cx - r * 0.95, cy - r * 0.05, cx - r * 0.1, cy + r * 0.8, r * 0.1, c); p.caja(cx - r * 0.72, cy + r * 0.18, cx - r * 0.33, cy + r * 0.57, 0, f);
    p.caja(cx - r * 0.7, cy - r * 0.85, cx + r * 0.05, cy - r * 0.12, r * 0.1, c);
    p.circ(cx + r * 0.52, cy + r * 0.38, r * 0.43, c); p.raya(cx + r * 0.12, cy + r * 0.38, cx + r * 0.92, cy + r * 0.38, r * 0.08, f);
  } else if (n === 'ninos') {   // un niño y una niña
    p.circ(cx - r * 0.45, cy - r * 0.5, r * 0.26, c); p.caja(cx - r * 0.75, cy - r * 0.15, cx - r * 0.15, cy + r * 0.8, r * 0.18, c);
    p.circ(cx + r * 0.45, cy - r * 0.5, r * 0.26, c); p.poli([cx + r * 0.45, cy - r * 0.18, cx + r * 0.9, cy + r * 0.8, cx, cy + r * 0.8], c);
  } else if (n === 'reloj') {   // reloj de arena
    p.poli([cx - r * 0.6, cy - r * 0.85, cx + r * 0.6, cy - r * 0.85, cx + r * 0.08, cy, cx + r * 0.6, cy + r * 0.85, cx - r * 0.6, cy + r * 0.85, cx - r * 0.08, cy], c);
    p.caja(cx - r * 0.75, cy - r, cx + r * 0.75, cy - r * 0.82, 0, c); p.caja(cx - r * 0.75, cy + r * 0.82, cx + r * 0.75, cy + r, 0, c);
  } else if (n === 'actualizar') {
    var a = [], b = []; kpArco_(a, p.X(cx), p.Y(cy), p.S(r * 0.8), p.S(r * 0.8), -1.2, 4.2); kpArco_(b, p.X(cx), p.Y(cy), p.S(r * 0.56), p.S(r * 0.56), 4.2, -1.2);
    kpRellenar_(p.lz, [a.concat(b)], c);
    p.poli([cx + r * 0.2, cy - r * 1.05, cx + r * 0.85, cy - r * 0.62, cx + r * 0.25, cy - r * 0.2], c);
  } else if (n === 'vista_a') { for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) p.caja(cx - r + i * r * 0.7, cy - r * 0.7 + j * r * 0.75, cx - r + i * r * 0.7 + r * 0.58, cy - r * 0.7 + j * r * 0.75 + r * 0.62, r * 0.1, c); }
  else if (n === 'vista_b') { for (var k = 0; k < 3; k++) { p.circ(cx - r * 0.8, cy - r * 0.6 + k * r * 0.6, r * 0.16, c); p.caja(cx - r * 0.5, cy - r * 0.68 + k * r * 0.6, cx + r, cy - r * 0.52 + k * r * 0.6, r * 0.08, c); } }
  else if (n === 'vista_c') { p.caja(cx - r, cy - r * 0.75, cx - r * 0.08, cy + r * 0.75, r * 0.14, c); p.caja(cx + r * 0.08, cy - r * 0.75, cx + r, cy + r * 0.75, r * 0.14, c); }
  else if (n === 'parar') p.caja(cx - r * 0.6, cy - r * 0.6, cx + r * 0.6, cy + r * 0.6, r * 0.1, c);
  else if (n === 'alerta') { p.caja(cx - r * 0.13, cy - r * 0.8, cx + r * 0.13, cy + r * 0.3, r * 0.1, c); p.circ(cx, cy + r * 0.65, r * 0.16, c); }
  else ktIco_(p, n, cx, cy, r, c, f);
}
/* − o + dibujado (la fuente no tiene «−»). */
function kmMasMenos_(p, cx, cy, r, c, mas) { p.caja(cx - r, cy - r * 0.13, cx + r, cy + r * 0.13, r * 0.08, c); if (mas) p.caja(cx - r * 0.13, cy - r, cx + r * 0.13, cy + r, r * 0.08, c); }
/* Un botón cuadrado con − o +: fondo y tinta según la tarjeta (oscura, clara o gris). */
function kmBotonMM_(p, x0, y0, x1, y1, mas, tono) {
  var fondo = tono === 'oscuro' ? 17 : tono === 'gris' ? 187 : 255, tinta = tono === 'oscuro' ? 255 : tono === 'gris' ? 85 : 17;
  p.caja(x0, y0, x1, y1, 18, fondo); p.borde(x0, y0, x1, y1, 18, 3, tinta);
  kmMasMenos_(p, (x0 + x1) / 2, (y0 + y1) / 2, Math.min(22, (y1 - y0) * 0.22), tinta, mas);
}
/* El valor de − y + («60 %», «22°», «40») y su nombre. */
function kmCasaValor_(x, p) {
  var def = { luz: 50, aire: 22, musica: 30 }[x.tipo], v = x.valor === null || x.valor === undefined ? null : x.valor;
  var t = v === null ? '–' : x.tipo === 'luz' ? v + ' %' : x.tipo === 'aire' ? v + '°' : String(v);
  return { t: t, nombre: { luz: kiT_(p, 'brillo'), aire: kiT_(p, 'temperatura'), musica: kiT_(p, 'volumen') }[x.tipo] || '', def: def };
}
/* Cómo está, en palabras («Prendida», «Apagado», «Prendiendo…», «No respondió», «Sin estado»). */
function kmCasaEstado_(x, p) {
  var fem = x.tipo === 'luz' && /^(luz|luces|l[aá]mpara)/i.test(x.etiqueta);
  if (x.pend) return KM_CASA_PEND_[x.pend] ? kiT_(p, KM_CASA_PEND_[x.pend]) : kiT_(p, 'Mandando…');
  if (x.err) return kiT_(p, 'No respondió');
  if (x.on === null) return kiT_(p, 'Sin estado');
  return x.on ? (fem ? kiT_(p, 'Prendida') : kiT_(p, 'Prendido')) : (fem ? kiT_(p, 'Apagada') : kiT_(p, 'Apagado'));
}
/* La pestaña dice cuántos están prendidos («● 1 prendido», «apagado», «sin estado»). */
function kmCasaPestanaEstado_(s, p) { return s.prendidos ? (s.prendidos > 1 ? kiT_(p, '{n} prendidos', { n: s.prendidos }) : kiT_(p, '{n} prendido', { n: s.prendidos })) : s.sabidos ? kiT_(p, 'apagado') : kiT_(p, 'sin estado'); }
/* La pastilla «? sin confirmar» (el estado lo recordamos, Google todavía no lo dijo). */
function kmSinConfirmar_(p, xd, y, oscuro, chico) {
  var s = chico ? 14 : 16, t = kiT_(p, '? sin confirmar'), w = p.w(t, 'semi', s) + 24, h = chico ? 28 : 32;
  p.caja(xd - w, y, xd, y + h, h / 2, oscuro ? 17 : 255); p.borde(xd - w, y, xd, y + h, h / 2, 2, oscuro ? 255 : 17);
  p.t(xd - w / 2, y + h / 2, t, 'semi', s, oscuro ? 255 : 17, 'mm');
}
/* La zona de prender o apagar según lo que se ve (en camino: lo contrario de lo que va). */
function kmCasaZonaToggle_(x) {
  if (x.controles.indexOf('e') < 0) return '';
  var on = x.pend === 'e' ? true : x.pend === 'a' ? false : x.on === true;
  return 'd' + x.i + (on ? 'a' : 'e');
}
function kmCasaTono_(x) { return x.pend ? 'gris' : x.on === true && !x.err ? 'oscuro' : 'claro'; }
function kmCasaTarjetaFondo_(p, x0, y0, x1, y1, r, tono) {
  if (tono === 'oscuro') p.caja(x0, y0, x1, y1, r, 17);
  else if (tono === 'gris') { p.caja(x0, y0, x1, y1, r, 187); p.borde(x0, y0, x1, y1, r, 3, 85); }
  else { p.caja(x0, y0, x1, y1, r, 255); p.borde(x0, y0, x1, y1, r, 3, 17); }
}
function kmCasaIcoDe_(x) { return x.pend ? 'reloj' : x.err ? 'alerta' : x.tipo === 'aire' ? 'aire' : x.tipo === 'luz' ? 'luz' : x.tipo === 'musica' ? 'musica' : 'enchufe'; }
/* La fila de − valor + (zonas d<i>m y d<i>s). */
function kmCasaMM_(p, x, x0, y0, x1, y1, tono, bw, sinNombre) {
  var v = kmCasaValor_(x, p), cx = (x0 + x1) / 2, tinta = tono === 'oscuro' ? 255 : tono === 'gris' ? 68 : 17, gris = tono === 'oscuro' ? 187 : 102;
  bw = bw || Math.min(120, (x1 - x0) * 0.32);
  kmBotonMM_(p, x0, y0, x0 + bw, y1, false, tono); kmBotonMM_(p, x1 - bw, y0, x1, y1, true, tono);
  var tam = Math.min(54, (y1 - y0) * 0.5, (x1 - x0 - 2 * bw) * 0.32);
  var chico = v.nombre && !sinNombre && (y1 - y0) < 100;
  p.t(cx, (y0 + y1) / 2 + (chico ? -6 : 2), v.t, 'negra', tam, tinta, 'mm');
  if (chico) p.t(cx, y1 - 6, v.nombre, 'medio', 14, gris, 'ms');
  p.zona('d' + x.i + 'm', x0, y0, x0 + bw, y1); p.zona('d' + x.i + 's', x1 - bw, y0, x1, y1);
}
/* ── Colores de la luz (Ronda 7) ── */
function kmCasaTieneColor_(x, paleta) { return x.controles.indexOf('c') >= 0 && (paleta || []).length > 0; }
/* «Prendida · Rojo» (el color recordado). */
function kmCasaColorTexto_(x, paleta, p) { var col = x.color !== null && x.color !== undefined ? (paleta || [])[x.color] : null; return col ? kiT_(p, col.n) : ''; }
function kmCasaCheck_(p, cx, cy, r, c) {
  p.linea(cx - r * 0.6, cy + r * 0.05, cx - r * 0.18, cy + r * 0.48, r * 0.26, c); p.linea(cx - r * 0.18, cy + r * 0.48, cx + r * 0.62, cy - r * 0.42, r * 0.26, c);
}
/* Una muestra: el círculo con su tono de gris y el nombre debajo; la elegida, borde grueso y ✓ (sobre una tarjeta
   oscura, además un aro blanco por fuera). Zona d<i>c<k>. */
function kmCasaMuestra_(p, x, k, col, x0, y0, x1, y1, oscuro) {
  var sel = x.color === k, cx = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0, r = Math.min(w * 0.3, h * 0.27), cy = y0 + 10 + r;
  if (sel && oscuro) p.borde(x0 - 4, y0 - 4, x1 + 4, y1 + 4, 19, 4, 255);
  p.caja(x0, y0, x1, y1, 16, 255); p.borde(x0, y0, x1, y1, 16, sel ? 6 : 2, sel ? 17 : 136);
  p.circ(cx, cy, r, col.g); p.aro(cx, cy, r, 2, 51);
  if (sel) kmCasaCheck_(p, cx, cy, r * 0.75, col.g > 140 ? 17 : 255);
  var n = kiT_(p, col.n), f = sel ? 'negra' : 'semi', tam = 15; while (tam > 11 && p.w(n, f, tam) > w - 10) tam--;
  p.t(cx, y1 - 10, p.corta(n, f, tam, w - 8), f, tam, 17, 'ms');
  p.zona('d' + x.i + 'c' + k, x0, y0, x1, y1);
}
/* Los 8 colores en «filas» filas (C: dos de 4; la luz en grande: una de 8). */
function kmCasaColores_(p, x, paleta, x0, y0, x1, y1, filas) {
  var por = Math.ceil(paleta.length / filas), g = 8, cw = (x1 - x0 - (por - 1) * g) / por, ch = (y1 - y0 - (filas - 1) * g) / filas, osc = kmCasaTono_(x) === 'oscuro';
  paleta.forEach(function (col, k) { var a = x0 + (k % por) * (cw + g), b = y0 + Math.floor(k / por) * (ch + g); kmCasaMuestra_(p, x, k, col, a, b, a + cw, b + ch, osc); });
}
/* El botón «Color» de A y B (con el color recordado en el circulito). La zona (col<i>) la pone quien lo llama. */
function kmCasaBotonColor_(p, x, paleta, x0, y0, x1, y1, apilado) {
  var col = x.color !== null && x.color !== undefined ? paleta[x.color] : null, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  p.caja(x0, y0, x1, y1, 16, 255); p.borde(x0, y0, x1, y1, 16, 3, 17);
  var r = apilado ? 14 : 11, ccx = apilado ? cx : x0 + 22, ccy = apilado ? cy - 12 : cy;
  if (col) p.circ(ccx, ccy, r, col.g);
  p.aro(ccx, ccy, r, 2, 17);
  if (apilado) p.t(cx, y1 - 10, kiT_(p, 'Color'), 'negra', 16, 17, 'ms'); else p.t(x0 + 40, cy, kiT_(p, 'Color'), 'negra', 17, 17, 'lm');
}
/* A y B con los colores abiertos: la luz en grande (prender y apagar arriba, los 8 colores en una fila, el brillo) y
   «Listo» (col<i> otra vez) para volver. */
function kmCasaPanelColor_(p, x, paleta, X0, X1, y0, y1) {
  var tono = kmCasaTono_(x), osc = tono === 'oscuro', tinta = osc ? 255 : 17, mm = /[ms]/.test(x.controles);
  kmCasaTarjetaFondo_(p, X0, y0, X1, y1, 26, tono);
  kmIcoCasaC_(p, kmCasaIcoDe_(x), X0 + 54, y0 + 58, 30, tinta, osc ? 17 : tono === 'gris' ? 187 : 255);
  p.t(X0 + 104, y0 + 60, p.corta(x.etiqueta, 'negra', 30, X1 - X0 - 330), 'negra', 30, tinta, 'ls');
  var ct = kmCasaColorTexto_(x, paleta, p), est = kmCasaEstado_(x, p) + (ct && !x.pend ? ' · ' + ct : '') + (!x.pend && !x.err && x.on !== null && !x.conf ? ' · ' + kiT_(p, '? sin confirmar') : '');
  p.t(X0 + 104, y0 + 96, p.corta(est, 'semi', 21, X1 - X0 - 330), x.pend ? 'negra' : 'semi', 21, osc ? 187 : tono === 'gris' ? 17 : 102, 'ls');
  var lx0 = X1 - 196, lx1 = X1 - 20, ly0 = y0 + 18, ly1 = y0 + 108;
  p.caja(lx0, ly0, lx1, ly1, 20, 255); p.borde(lx0, ly0, lx1, ly1, 20, 3, 17);
  kmCasaCheck_(p, lx0 + 42, (ly0 + ly1) / 2, 15, 17); p.t(lx0 + 66, (ly0 + ly1) / 2, kiT_(p, 'Listo'), 'negra', 24, 17, 'lm');
  p.zona('col' + x.i, lx0 - 6, ly0 - 6, lx1 + 6, ly1 + 6);
  var tz = kmCasaZonaToggle_(x); if (tz) p.zona(tz, X0, y0, lx0 - 12, y0 + 118);
  var yc = y0 + 128, hc = Math.min(136, y1 - yc - (mm ? 120 : 16));
  kmCasaColores_(p, x, paleta, X0 + 20, yc, X1 - 20, yc + hc, 1);
  if (mm) kmCasaMM_(p, x, X0 + 20, yc + hc + 16, X0 + 20 + 480, yc + hc + 106, tono, 112);
}

/* C · cuarto grande: dos tarjetas grandes por página. */
function kmCasaC_(p, l, X0, X1, y0, y1, paleta) {
  var g = 18, n = l.length, w = n > 1 ? (X1 - X0 - g) / 2 : X1 - X0;
  l.forEach(function (x, k) {
    var x0 = X0 + k * (w + g), x1 = x0 + w, tono = kmCasaTono_(x), osc = tono === 'oscuro', tinta = osc ? 255 : 17, gris = osc ? 187 : tono === 'gris' ? 51 : 102;
    var mm = /[ms]/.test(x.controles), ctl = mm ? y1 - 130 : y1;
    if (kmCasaTieneColor_(x, paleta)) return kmCasaCColor_(p, x, paleta, x0, x1, y0, y1);
    kmCasaTarjetaFondo_(p, x0, y0, x1, y1, 26, tono);
    kmIcoCasaC_(p, kmCasaIcoDe_(x), x0 + 62, y0 + 64, 34, tinta, osc ? 17 : tono === 'gris' ? 187 : 255);
    if (!x.pend && !x.err && x.on !== null && !x.conf) kmSinConfirmar_(p, x1 - 20, y0 + 22, osc);
    p.t(x0 + 28, y0 + 150, p.corta(x.etiqueta, 'negra', 32, w - 56), 'negra', 32, tinta, 'ls');
    var est = kmCasaEstado_(x, p);
    if (x.pend) { kmIcoCasaC_(p, 'reloj', x0 + 40, y0 + 186, 13, 17); p.t(x0 + 62, y0 + 196, est, 'negra', 26, 17, 'ls'); }
    else p.t(x0 + 28, y0 + 196, est, 'semi', 26, x.err ? 17 : gris, 'ls');
    var nota = x.pend ? kiT_(p, 'Mandé la orden; espero a que Google Home confirme (unos segundos).') : x.err ? kiT_(p, 'Toca la tarjeta para intentar otra vez.')
      : x.on ? kiT_(p, 'Toca la tarjeta para apagar.') : kiT_(p, 'Toca la tarjeta para prender.');
    p.partir(nota, 'medio', 18, w - 56).slice(0, 2).forEach(function (t, j) { p.t(x0 + 28, y0 + 232 + j * 24, t, 'medio', 18, osc ? 221 : tono === 'gris' ? 34 : 102, 'ls'); });
    if (mm) {
      p.t(x0 + 28, ctl + 4, ktMay_(kmCasaValor_(x, p).nombre), 'semi', 18, osc ? 238 : 34, 'ls');
      kmCasaMM_(p, x, x0 + 24, ctl + 18, Math.min(x1 - 24, x0 + 24 + 400), y1 - 22, tono, 112, true);
    }
    var tz = kmCasaZonaToggle_(x); if (tz) p.zona(tz, x0, y0, x1, mm ? ctl - 22 : y1);
  });
}
/* C · la tarjeta de una luz con color: arriba el nombre y cómo está (tocar = prender o apagar), luego el brillo y abajo
   los 8 colores en dos filas de 4. */
function kmCasaCColor_(p, x, paleta, x0, x1, y0, y1) {
  var tono = kmCasaTono_(x), osc = tono === 'oscuro', tinta = osc ? 255 : 17, gris = osc ? 187 : tono === 'gris' ? 51 : 102, mm = /[ms]/.test(x.controles), w = x1 - x0;
  kmCasaTarjetaFondo_(p, x0, y0, x1, y1, 26, tono);
  kmIcoCasaC_(p, kmCasaIcoDe_(x), x0 + 50, y0 + 52, 28, tinta, osc ? 17 : tono === 'gris' ? 187 : 255);
  p.t(x0 + 96, y0 + 54, p.corta(x.etiqueta, 'negra', 28, w - 116), 'negra', 28, tinta, 'ls');
  var ct = kmCasaColorTexto_(x, paleta, p), est = kmCasaEstado_(x, p) + (ct && !x.pend && !x.err ? ' · ' + ct : '') + (!x.pend && !x.err && x.on !== null && !x.conf ? ' · ' + kiT_(p, '? sin confirmar') : '');
  p.t(x0 + 96, y0 + 90, p.corta(est, x.pend ? 'negra' : 'semi', 19, w - 116), x.pend ? 'negra' : 'semi', 19, x.err ? tinta : gris, 'ls');
  var yc = y1 - 16 - (2 * 92 + 8), ym = yc - 12 - 90;
  if (mm) kmCasaMM_(p, x, x0 + 20, ym, x1 - 20, ym + 90, tono, 112);
  var tz = kmCasaZonaToggle_(x); if (tz) p.zona(tz, x0, y0, x1, (mm ? ym : yc) - 8);
  kmCasaColores_(p, x, paleta, x0 + 18, yc, x1 - 18, y1 - 16, 2);
}
/* A · tarjetas: hasta seis por página (3 × 2). */
function kmCasaA_(p, l, X0, X1, y0, y1, paleta) {
  var g = 16, cw = (X1 - X0 - 2 * g) / 3, ch = l.length > 3 ? (y1 - y0 - g) / 2 : Math.min(260, y1 - y0);
  l.forEach(function (x, k) {
    var x0 = X0 + (k % 3) * (cw + g), yy = y0 + Math.floor(k / 3) * (ch + g), x1 = x0 + cw, yb = yy + ch, tono = kmCasaTono_(x), osc = tono === 'oscuro', tinta = osc ? 255 : 17;
    var mm = /[ms]/.test(x.controles), cc = kmCasaTieneColor_(x, paleta), dudo = !x.pend && !x.err && x.on !== null && !x.conf;
    kmCasaTarjetaFondo_(p, x0, yy, x1, yb, 22, tono);
    kmIcoCasaC_(p, kmCasaIcoDe_(x), x0 + 38, yy + 40, 22, tinta, osc ? 17 : tono === 'gris' ? 187 : 255);
    /* Con color, arriba a la derecha va «Color» (abre sus 8 colores) y «sin confirmar» pasa a la línea del estado. */
    if (cc) { kmCasaBotonColor_(p, x, paleta, x1 - 112, yy + 10, x1 - 10, yy + 66); p.zona('col' + x.i, x1 - 120, yy, x1, yy + 92); }
    else if (dudo) kmSinConfirmar_(p, x1 - 14, yy + 16, osc, true);
    p.t(x0 + 22, yy + 94, p.corta(x.etiqueta, 'negra', 22, cw - 40), 'negra', 22, tinta, 'ls');
    var ct = cc ? kmCasaColorTexto_(x, paleta, p) : '', est = kmCasaEstado_(x, p) + (ct && !x.pend && !x.err ? ' · ' + ct : '') + (cc && dudo ? ' · ' + kiT_(p, 'sin confirmar') : ''), fe = x.pend ? 'negra' : 'semi', te = 18;
    while (te > 14 && p.w(est, fe, te) > cw - 40) te--;
    p.t(x0 + 22, yy + 120, p.corta(est, fe, te, cw - 40), fe, te, osc ? 187 : tono === 'gris' ? 17 : 102, 'ls');
    if (mm) kmCasaMM_(p, x, x0 + 12, yb - 78, x1 - 12, yb - 10, tono, 84);
    else p.t(x0 + 22, yb - 22, x.on ? kiT_(p, 'toca para apagar') : kiT_(p, 'toca para prender'), 'medio', 16, osc ? 187 : 102, 'ls');
    var tz = kmCasaZonaToggle_(x); if (tz) p.zona(tz, x0, yy, x1, mm ? yb - 86 : yb);
  });
}
/* B · lista: hasta cuatro filas por página, con su interruptor. */
function kmCasaB_(p, l, X0, X1, y0, y1, paleta) {
  var rh = Math.min(108, (y1 - y0) / 4);
  p.caja(X0, y0, X1, y0 + rh * Math.max(1, l.length), 22, 255);
  l.forEach(function (x, k) {
    var yy = y0 + k * rh, cy = yy + rh / 2, tono = kmCasaTono_(x), mm = /[ms]/.test(x.controles), cc = kmCasaTieneColor_(x, paleta);
    if (k) p.caja(X0 + 96, yy, X1, yy + 2, 0, 204);
    p.circ(X0 + 50, cy, 30, x.pend ? 187 : 17); kmIcoCasaC_(p, kmCasaIcoDe_(x), X0 + 50, cy, 18, x.pend ? 17 : 255, x.pend ? 187 : 17);
    /* Con color, el botón «Color» va antes de − y + (abre sus 8 colores). */
    var bx1 = (mm ? X1 - 470 : X1 - 166), bx0 = bx1 - 96;
    if (cc) { kmCasaBotonColor_(p, x, paleta, bx0, cy - 38, bx1, cy + 38, true); p.zona('col' + x.i, bx0 - 4, yy + 4, bx1 + 4, yy + rh - 4); }
    var xt = X0 + 98, wt = (cc ? bx0 - 14 : mm ? X1 - 470 : X1 - 200) - xt, tam = 24;
    while (cc && tam > 19 && p.w(x.etiqueta, 'negra', tam) > wt) tam--;
    p.t(xt, cy - 6, p.corta(x.etiqueta, 'negra', tam, wt), 'negra', tam, 17, 'ls');
    var ct = cc ? kmCasaColorTexto_(x, paleta, p) : '';
    var est = kmCasaEstado_(x, p) + (x.valor !== null && !x.pend && x.on && mm && !cc ? ' · ' + kmCasaValor_(x, p).t : '') + (ct && !x.pend && !x.err ? ' · ' + ct : '') + (!x.pend && !x.err && x.on !== null && !x.conf ? ' · ' + kiT_(p, 'sin confirmar') : '');
    var fe = x.pend || x.err ? 'negra' : 'medio', te = 17; while (cc && te > 14 && p.w(est, fe, te) > wt) te--;
    p.t(xt, cy + 24, p.corta(est, fe, te, wt), fe, te, x.pend || x.err ? 17 : 102, 'ls');
    if (mm) kmCasaMM_(p, x, X1 - 456, cy - 40, X1 - 176, cy + 40, 'claro', 84);
    /* El interruptor: negro con «sí» = prendido; blanco con «NO» = apagado; gris con el reloj = en camino. */
    var sx0 = X1 - 152, sx1 = X1 - 20, sy0 = cy - 32, sy1 = cy + 32;
    if (x.pend) { p.caja(sx0, sy0, sx1, sy1, 32, 187); p.borde(sx0, sy0, sx1, sy1, 32, 3, 85); p.circ((sx0 + sx1) / 2, cy, 26, 255); kmIcoCasaC_(p, 'reloj', (sx0 + sx1) / 2, cy, 14, 17); }
    else if (x.on === true) { p.caja(sx0, sy0, sx1, sy1, 32, 17); p.circ(sx1 - 32, cy, 25, 255); p.t(sx0 + 28, cy, kiT_(p, 'sí'), 'negra', 20, 255, 'lm'); }
    else { p.caja(sx0, sy0, sx1, sy1, 32, 255); p.borde(sx0, sy0, sx1, sy1, 32, 3, 17); p.circ(sx0 + 32, cy, 22, 17); p.t(sx1 - 22, cy, x.on === false ? kiT_(p, 'NO') : '?', 'negra', 18, 17, 'rm'); }
    var tz = kmCasaZonaToggle_(x);
    if (tz) { p.zona(tz, sx0 - 10, yy + 4, X1, yy + rh - 4); p.zona(tz, X0, yy + 4, cc ? bx0 - 6 : mm ? X1 - 466 : sx0 - 12, yy + rh - 4); }
  });
}
/* La música, abajo en todas las vistas: ⏯, − volumen + y «Parar toda la casa». */
function kmCasaMusica_(p, m, toda, X0, X1, y0, y1) {
  p.caja(X0, y0, X1, y1, 24, 34);
  var cy = (y0 + y1) / 2, xd = X1 - 20;
  if (toda) {
    var tw = 150; p.borde(xd - tw, y0 + 14, xd, y1 - 14, 18, 3, 255);
    kmIcoCasaC_(p, 'parar', xd - tw + 30, cy, 13, 255); p.t(xd - tw + 52, cy - 10, kiT_(p, 'Parar'), 'negra', 18, 255, 'lm'); p.t(xd - tw + 52, cy + 14, kiT_(p, 'toda la casa'), 'medio', 14, 221, 'lm');
    p.zona('d' + toda.i + 'x', xd - tw, y0 + 8, xd, y1 - 8);
    xd -= tw + 18;
  }
  if (m) {
    kmCasaMM_(p, m, xd - 290, y0 + 14, xd, y1 - 14, 'oscuro', 84);
    var px = xd - 290 - 74, suena = m.pend === 'r' || (m.on === true && m.pend !== 'z');
    p.circ(px, cy, 44, m.pend ? 187 : 255);
    if (m.pend) kmIcoCasaC_(p, 'reloj', px, cy, 20, 17); else if (suena) ktIco_(p, 'pausa', px, cy, 24, 17, 255); else kmPlay_(p, px + 4, cy, 28, 17);
    p.zona('d' + m.i + (suena ? 'z' : 'r'), px - 54, y0 + 4, px + 54, y1 - 4);
    xd = px - 64;
  }
  kmIcoCasaC_(p, 'musica', X0 + 42, cy, 22, 255, 34);
  var ancho = xd - (X0 + 80);
  var est = !m ? kiT_(p, 'Para la música en toda la casa') : m.pend ? kiT_(p, KM_CASA_PEND_[m.pend]) : m.err ? kiT_(p, 'No respondió') : m.on === true ? kiT_(p, 'Sonando') : m.on === false ? kiT_(p, 'En pausa') : kiT_(p, 'Sin estado');
  var dudo = m && !m.pend && !m.err && m.on !== null && !m.conf;
  p.esp(X0 + 80, cy - (dudo ? 22 : 14), (kiT_(p, 'Música') + (m ? ' · ' + m.etiqueta : '')).toUpperCase(), 'semi', 13, 187, 2, 'ls');
  p.t(X0 + 80, cy + (dudo ? 10 : 18), p.corta(est, 'negra', 24, ancho), 'negra', 24, 255, 'ls');
  if (dudo) p.t(X0 + 80, cy + 34, kiT_(p, '? sin confirmar'), 'medio', 15, 187, 'ls');
}
function kmCasa_dibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'casa', d.menu, null, d.idioma), p = L.p, X0 = L.X0, X1 = L.X1, c = d.casa || { lista: [], salas: [] }, l = c.lista || [], salas = c.salas || [];
  if (!l.length) {
    kmTitulo_(p, X0 + 8, 46, kiT_(p, 'CASA'));
    p.caja(X0, 70, X1, 330, 26, 255);
    p.t((X0 + X1) / 2, 170, kiT_(p, 'Todavía no hay dispositivos.'), 'negra', 30, 17, 'mm');
    p.t((X0 + X1) / 2, 220, kiT_(p, 'Se arman solos con la lista de comandos de la app de Alma: Ajustes → Casa.'), 'medio', 20, 102, 'mm');
    if (!c.listo) p.t((X0 + X1) / 2, 260, kiT_(p, 'El puente de la casa tampoco está listo todavía.'), 'medio', 20, 102, 'mm');
    return L.lz;
  }
  var vista = /^[abc]$/.test(c.vista) ? c.vista : 'c', ty0 = 12, ty1 = 106, bw = 96, g = 10;
  /* Las pestañas (lo único que no cambia entre vistas) */
  var xr = X1 - 2 * bw - g, n = Math.max(1, salas.length), tw = (xr - g - X0 - (n - 1) * g) / n;
  salas.forEach(function (s, k) {
    var x0 = X0 + k * (tw + g), x1 = x0 + tw, cx = (x0 + x1) / 2, sel = k === c.sala, tinta = sel ? 255 : 17, gris = sel ? 221 : 85;
    if (sel) p.caja(x0, ty0, x1, ty1, 20, 17); else { p.caja(x0, ty0, x1, ty1, 20, 255); p.borde(x0, ty0, x1, ty1, 20, 3, 17); }
    kmIcoCasaC_(p, kmCasaIcono_(s.nombre), cx, ty0 + 25, 15, tinta, sel ? 17 : 255);
    var nom = kiT_(p, s.nombre), tam = 19;   // «Casa» y «Música» (los cuartos de fábrica) en el idioma del Kindle; los demás, como se llaman
    while (tam > 14 && p.w(nom, 'negra', tam) > tw - 14) tam--;
    p.t(cx, ty0 + 62, p.corta(nom, 'negra', tam, tw - 14), 'negra', tam, tinta, 'ms');
    var et = kmCasaPestanaEstado_(s, p), ew = p.w(et, 'medio', 15) + (s.prendidos ? 16 : 0), ex = cx - ew / 2;
    if (s.prendidos) p.circ(ex + 5, ty0 + 80, 5, tinta);
    p.t(ex + (s.prendidos ? 16 : 0), ty0 + 85, et, 'medio', 15, gris, 'ls');
    p.zona('p' + k, x0, ty0, x1, ty1);
  });
  /* La vista (cambia en orden C → A → B) y Actualizar */
  var vx0 = xr, vx1 = xr + bw, ax0 = vx1 + g, ax1 = X1;
  p.caja(vx0, ty0, vx1, ty1, 20, 255); p.borde(vx0, ty0, vx1, ty1, 20, 3, 17);
  kmIcoCasaC_(p, 'vista_' + vista, (vx0 + vx1) / 2, ty0 + 32, 18, 17, 255);
  p.t((vx0 + vx1) / 2, ty0 + 68, kiT_(p, KM_CASA_NOMBRE_VISTA_[vista]), 'negra', 15, 17, 'ms');
  p.t((vx0 + vx1) / 2, ty0 + 86, kiT_(p, 'cambiar'), 'medio', 13, 102, 'ms');
  p.zona('vista', vx0, ty0, vx1, ty1);
  var sel = salas[c.sala] || salas[0], todos = l.filter(function (x) { return x.tipo !== 'musica' && sel && x.sala === sel.nombre; });
  var conf = todos.filter(function (x) { return x.conf && x.hace !== null; }).map(function (x) { return x.hace; });
  var hace = !conf.length ? kiT_(p, 'sin confirmar') : Math.max.apply(null, conf) < 1 ? kiT_(p, 'ahora') : kiT_(p, 'hace {n} min', { n: Math.max.apply(null, conf) });
  p.caja(ax0, ty0, ax1, ty1, 20, 255); p.borde(ax0, ty0, ax1, ty1, 20, 3, 17);
  kmIcoCasaC_(p, 'actualizar', (ax0 + ax1) / 2, ty0 + 34, 18, 17, 255);
  p.t((ax0 + ax1) / 2, ty0 + 76, hace, 'semi', 13, 17, 'ms');
  p.zona('actualizar', ax0, ty0, ax1, ty1);
  /* La música abajo (si hay) */
  var mus = l.filter(function (x) { return x.tipo === 'musica' && !x.toda; })[0], toda = l.filter(function (x) { return x.tipo === 'musica' && x.toda; })[0];
  var yb = KT_H_ - 12, ym = yb;
  if (mus || toda) { ym = yb - 104; kmCasaMusica_(p, mus, toda, X0, X1, ym, yb); ym -= 12; }
  /* Los dispositivos de la pestaña, en su vista y su página */
  var por = KM_CASA_POR_PAG_[vista], paginas = Math.max(1, Math.ceil(todos.length / por)), pag = Math.min(Math.max(0, c.pagina || 0), paginas - 1);
  var pie = 56, cy0 = ty1 + 14, cy1 = ym - pie - 6, enPag = todos.slice(pag * por, pag * por + por), paleta = c.paleta || [];
  /* A y B con los colores de una luz abiertos (col<i>): esa luz en grande, sin páginas. */
  var ab = vista !== 'c' && c.abierto >= 0 ? todos.filter(function (x) { return x.i === c.abierto && kmCasaTieneColor_(x, paleta); })[0] : null;
  if (ab) kmCasaPanelColor_(p, ab, paleta, X0, X1, cy0, cy1);
  else if (!enPag.length) { p.caja(X0, cy0, X1, cy1, 26, 255); p.t((X0 + X1) / 2, (cy0 + cy1) / 2, kiT_(p, 'Aquí no hay nada que prender.'), 'semi', 24, 102, 'mm'); }
  else if (vista === 'a') kmCasaA_(p, enPag, X0, X1, cy0, cy1, paleta);
  else if (vista === 'b') kmCasaB_(p, enPag, X0, X1, cy0, cy1, paleta);
  else kmCasaC_(p, enPag, X0, X1, cy0, cy1, paleta);
  /* El pie: qué hace cada toque (o que falta el puente) y las páginas */
  var py0 = cy1 + 6, py1 = ym, pcy = (py0 + py1) / 2, px1 = X1;
  if (paginas > 1 && !ab) {
    var b0 = X1 - 92, a1 = X1 - 92 - 74 - 92;
    kmBotonPag_(p, a1, py0, a1 + 92, py1, false, pag > 0); kmBotonPag_(p, b0, py0, X1, py1, true, pag < paginas - 1);
    p.t(a1 + 92 + 37, pcy, (pag + 1) + ' / ' + paginas, 'negra', 22, 17, 'mm');
    if (pag > 0) p.zona('pgant', a1, py0 - 10, a1 + 92, py1 + 6);
    if (pag < paginas - 1) p.zona('pgsig', b0, py0 - 10, X1, py1 + 6);
    px1 = a1 - 12;
  }
  if (!c.listo) { var t0 = kiT_(p, 'El puente de la casa no está listo: se termina en la app de Alma, Ajustes → Casa.'); p.caja(X0, py0 + 4, px1, py1 - 4, 16, 34); p.t(X0 + 18, pcy, p.corta(t0, 'semi', 17, px1 - X0 - 36), 'semi', 17, 255, 'lm'); }
  else p.t(X0 + 6, pcy, p.corta(ab ? (vista === 'a' ? kiT_(p, 'Toca un color para cambiarlo; «Listo» vuelve a las tarjetas.') : kiT_(p, 'Toca un color para cambiarlo; «Listo» vuelve a la lista.'))
    : { a: kiT_(p, 'Toca la tarjeta para prender o apagar; – y + cambian brillo o temperatura.'), b: kiT_(p, 'Toca el interruptor para prender o apagar; – y + cambian brillo o temperatura.'),
    c: kiT_(p, 'Toca la tarjeta para prender o apagar; los botones de abajo cambian brillo o temperatura.') }[vista], 'medio', 17, px1 - X0 - 12), 'medio', 17, 51, 'lm');
  return L.lz;
}
function kmBotonPag_(p, x0, y0, x1, y1, sig, activo) {
  var t = activo ? 17 : 170; p.caja(x0, y0, x1, y1, 16, 255); p.borde(x0, y0, x1, y1, 16, 3, t);
  var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = 12, s = sig ? 1 : -1;
  p.linea(cx - s * r * 0.5, cy - r, cx + s * r * 0.5, cy, 5, t); p.linea(cx + s * r * 0.5, cy, cx - s * r * 0.5, cy + r, 5, t);
}

/* ── Música: lo que suena y ⏮ ⏯ ⏭ ── */
function kmPlay_(p, cx, cy, r, c) { p.poli([cx - r * 0.4, cy - r * 0.6, cx - r * 0.4, cy + r * 0.6, cx + r * 0.6, cy], c); }
/* El título de lo que falta en Música (la pantalla y el Inicio): «Spotify no está conectado», «Spotify pide Premium»… */
function kmMusicaTitulo_(p, m) {
  if (!m.conectado) return kiT_(p, 'Spotify no está conectado');
  return { reconectar: kiT_(p, 'Spotify pide volver a conectar'), permiso: kiT_(p, 'Spotify no dejó entrar'), premium: kiT_(p, 'Spotify pide Premium'), cupo: kiT_(p, 'El Hub está en pausa') }[m.motivo] || kiT_(p, 'Spotify no respondió');
}
function kmMusica_dibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'musica', d.menu, null, d.idioma), p = L.p, X0 = L.X0, X1 = L.X1, m = d.musica || {};
  p.caja(X0, 14, X1, KT_H_ - 14, 26, 34);
  kmTitulo_(p, X0 + 32, 56, m.suena ? kiT_(p, 'SONANDO') : kiT_(p, 'MÚSICA'), 187);
  if (m.donde) p.t(X1 - 32, 56, p.corta(m.donde, 'medio', 18, 360), 'medio', 18, 187, 'rs');
  if (!m.conectado || m.error) {
    /* Qué falta y dónde se arregla (kmMusica_: motivo y aviso), en vez de una pantalla que «no funciona». */
    var tit = kmMusicaTitulo_(p, m);
    p.t(X0 + 32, 200, tit, 'negra', 40, 255, 'ls');
    p.partir(m.aviso ? kiT_(p, m.aviso) : kiT_(p, 'Se conecta en hub.spacioam.com/alma/conexiones.html'), 'medio', 24, X1 - X0 - 64).slice(0, 3).forEach(function (l, k) { p.t(X0 + 32, 256 + k * 36, l, 'medio', 24, 187, 'ls'); });
    if (m.conectado) p.t(X0 + 32, KT_H_ - 50, kiT_(p, 'Tocar Música en el menú lo vuelve a probar.'), 'medio', 18, 153, 'ls');
    return L.lz;
  }
  var cs = 220, cy0 = 96;
  p.caja(X0 + 32, cy0, X0 + 32 + cs, cy0 + cs, 18, 68);
  for (var i = 0; i < 4; i++) p.aro(X0 + 32 + cs / 2, cy0 + cs / 2, 24 + i * 22, 4, i % 2 ? 102 : 153);
  var tx = X0 + 32 + cs + 36, ancho = X1 - 32 - tx;
  if (m.hay && m.titulo) {
    p.partir(m.titulo, 'negra', 42, ancho).slice(0, 2).forEach(function (l, k) { p.t(tx, cy0 + 50 + k * 50, p.corta(l, 'negra', 42, ancho), 'negra', 42, 255, 'ls'); });
    p.t(tx, cy0 + 160, p.corta(m.artista || '–', 'medio', 26, ancho), 'medio', 26, 187, 'ls');
    if (m.avance != null) { p.caja(tx, cy0 + 196, X1 - 32, cy0 + 204, 4, 85); p.caja(tx, cy0 + 196, tx + Math.max(8, (X1 - 32 - tx) * m.avance), cy0 + 204, 4, 255); }
    if (!m.suena) p.t(tx, cy0 + 236, kiT_(p, 'En pausa'), 'semi', 20, 187, 'ls');
  } else {
    p.t(tx, cy0 + 80, kiT_(p, 'Nada sonando'), 'negra', 44, 255, 'ls');
    p.t(tx, cy0 + 126, m.ultimo ? kiT_(p, 'Último dispositivo: {d}', { d: p.corta(m.ultimo, 'medio', 24, ancho - 220) }) : kiT_(p, 'Toca el botón del centro para seguir donde sonó.'), 'medio', 22, 187, 'ls');
  }
  var by = 520, bcx = (X0 + X1) / 2, br = 70;
  [['anterior', -1], [m.suena ? 'pausa' : 'play', 0], ['siguiente', 1]].forEach(function (b) {
    var cx = bcx + b[1] * (br * 2 + 60);
    if (b[1] === 0) { p.circ(cx, by, br + 8, 255); if (b[0] === 'pausa') ktIco_(p, 'pausa', cx, by, 34, 17, 255); else kmPlay_(p, cx, by, 40, 17); }
    else { p.aro(cx, by, br, 5, 255); ktIco_(p, b[1] < 0 ? 'ant' : 'sig', cx, by, 28, 255, 34); }
    p.zona(b[0], cx - br - 10, by - br - 10, cx + br + 10, by + br + 10);
  });
  p.t(bcx, KT_H_ - 50, m.suena ? kiT_(p, 'Anterior · Pausa · Siguiente') : kiT_(p, 'Anterior · Seguir · Siguiente'), 'medio', 18, 153, 'ms');
  return L.lz;
}

/* ── Lectura: desde la Ronda 8 es una revista (índice, páginas A y B, archivo y búsqueda) y vive en kindlerevista.js
   (kmLectura_dibujo_). ── */

/* ── Familia: «Nuestro ritmo», AHORA y LUEGO grandes y el resto del día ── */
var KM_RITMO_AVISOS_ = {
  sin: ['Falta elegir el calendario «Nuestro ritmo».', 'Ponlo en la app de Alma: Ajustes → Kindle → Nuestro ritmo. Ahí dice con qué cuenta compartirlo (solo ver).'],
  no_ve: ['El Hub ya no ve «Nuestro ritmo».', 'Vuelve a compartirlo con la cuenta del Hub (la dice Ajustes → Kindle → Nuestro ritmo), con «Ver todos los detalles».'],
  trabajo: ['Ese es tu calendario de trabajo.', 'Aquí va solo «Nuestro ritmo»: elígelo en la app de Alma, Ajustes → Kindle → Nuestro ritmo.'],
  permiso: ['El Hub no tiene permiso de leer calendarios.', 'Hay que darle el permiso una vez en Apps Script (pídeselo a Claude).'],
  error: ['No pude leer «Nuestro ritmo» ahora.', 'Se vuelve a probar solo en unos minutos; tocar Familia en el menú lo prueba ya.']
};
function kmFamilia_dibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'familia', d.menu, null, d.idioma), p = L.p, X0 = L.X0, X1 = L.X1, R = d.ritmo || {};
  p.t(X0 + 8, 52, kiT_(p, 'Nuestro ritmo'), 'serif', 38, 17, 'ls');
  p.t(X1 - 8, 52, ktMay_(kivDia_(p, d.hoy.dow)) + ' ' + d.hoy.dia, 'negra', 24, 17, 'rs');
  if (R.estado !== 'ok') {
    /* Qué falta y dónde se pone, según por qué no está (kpCalRitmoBuscar_). */
    var av = KM_RITMO_AVISOS_[R.estado] || KM_RITMO_AVISOS_.error;
    p.caja(X0, 80, X1, 360, 26, 255);
    p.t(X0 + 32, 150, kiT_(p, av[0]), 'negra', 30, 17, 'ls');
    p.partir(kiT_(p, av[1]), 'medio', 22, X1 - X0 - 64).slice(0, 4).forEach(function (l, k) { p.t(X0 + 32, 200 + k * 34, l, 'medio', 22, 102, 'ls'); });
    return L.lz;
  }
  var hoy = (R.hoy || []).filter(function (x) { return !x.todo; }), ahora = hoy.filter(function (x) { return x.ahora; })[0];
  var luego = hoy.filter(function (x) { return !x.paso && !x.ahora && (!ahora || x.t0 >= ahora.t0); })[0];
  var mx = X0 + 560;
  p.caja(X0, 76, mx, 448, 30, 17);
  var pill = function (x, y, t, osc) { var tw = p.w(t, 'negra', 20) + 40; p.caja(x, y, x + tw, y + 40, 20, osc ? 17 : 255); p.t(x + tw / 2, y + 20, t, 'negra', 20, osc ? 255 : 17, 'mm'); };
  pill(X0 + 30, 100, ahora ? kiT_(p, 'AHORA') : kiT_(p, 'SIGUE'), false);
  var foco = ahora || luego;
  if (foco) {
    p.partir(foco.t, 'negra', 54, mx - X0 - 60).slice(0, 2).forEach(function (l, k) { p.t(X0 + 30, 220 + k * 62, l, 'negra', 54, 255, 'ls'); });
    p.t(X0 + 30, 372, ahora ? (foco.fin ? kiT_(p, 'hasta las {h}', { h: kivHoraTexto_(p, foco.fin) }) : kiT_(p, 'hasta la noche')) : kiT_(p, 'a las {h}', { h: kivHoraTexto_(p, foco.ini) }), 'semi', 26, 187, 'ls');
    if (ahora && foco.t1) { var q = Math.round((foco.t1 - d.ahora) / 60000); if (q > 0 && q < 600) p.t(mx - 30, 420, q >= 60 ? kiT_(p, 'quedan {h} h {m} min', { h: Math.floor(q / 60), m: q % 60 }) : kiT_(p, 'quedan {m} min', { m: q }), 'semi', 22, 238, 'rs'); }
  } else p.t(X0 + 30, 240, kiT_(p, 'Nada más hoy.'), 'negra', 54, 255, 'ls');
  p.caja(mx + 16, 76, X1, 448, 30, 255); p.borde(mx + 16, 76, X1, 448, 30, 4, 17);
  pill(mx + 44, 100, kiT_(p, 'LUEGO'), true);
  var luego2 = ahora ? luego : hoy.filter(function (x) { return !x.paso && foco && x.t0 > foco.t0; })[0];
  if (luego2) {
    p.partir(luego2.t, 'negra', 36, X1 - mx - 70).slice(0, 3).forEach(function (l, k) { p.t(mx + 44, 200 + k * 44, l, 'negra', 36, 17, 'ls'); });
    p.t(mx + 44, 400, kiT_(p, 'a las {h}', { h: kivHoraTexto_(p, luego2.ini) }), 'semi', 24, 102, 'ls');
  } else p.t(mx + 44, 220, kiT_(p, 'A descansar.'), 'negra', 36, 17, 'ls');
  p.caja(X0, 464, X1, KT_H_ - 14, 26, 255);
  kmTitulo_(p, X0 + 28, 500, kiT_(p, 'EL RESTO DEL DÍA'));
  var resto = hoy.filter(function (x) { return !x.paso && x !== ahora && x !== luego2; }).slice(0, 4);
  if (!resto.length) p.t(X0 + 28, 560, kiT_(p, 'Nada más en el calendario.'), 'medio', 22, 102, 'ls');
  resto.forEach(function (x, i) {
    var y = 548 + i * 50; p.t(X0 + 28, y, kivHoraTexto_(p, x.ini), 'negra', 18, 17, 'ls'); p.t(X0 + 140, y, p.corta(x.t, 'semi', 24, X1 - X0 - 180), 'semi', 24, 17, 'ls');
  });
  return L.lz;
}

/* ── Ciudades: Guatemala (claro) y Valencia (oscuro) lado a lado ── */
function kmCiudad_(p, x0, x1, nombre, f, clima, claro, tz, ahora) {
  var tinta = claro ? 17 : 250, gris = claro ? 102 : 170, fondo = claro ? 250 : 17;
  p.caja(x0, 14, x1, KT_H_ - 14, 26, fondo);
  p.esp(x0 + 28, 66, nombre.toUpperCase(), 'negra', 22, tinta, 5, 'ls');
  p.t(x1 - 28, 66, kivDia_(p, f.dow) + ' ' + f.dia + ' · ' + kivMomento_(p, f.h), 'medio', 22, gris, 'rs');
  var hm = kpHhmm_(f), th = Math.min(170, (x1 - x0 - 56) / Math.max(1, p.w(hm, 'reloj', 1)));
  p.t((x0 + x1) / 2, 290, hm, 'reloj', th, tinta, 'ms');
  var c = clima || { error: true };
  if (c.error || !isFinite(c.temp)) p.t(x0 + 28, 380, kiT_(p, 'Sin clima por ahora'), 'semi', 24, gris, 'ls');
  else {
    ktIco_(p, c.icono === 'sol' && c.dia === 0 ? 'luna' : c.icono || 'nube', x0 + 70, 362, 38, tinta, fondo);
    p.t(x0 + 130, 382, c.temp + '°', 'negra', 50, tinta, 'ls');
    p.t(x0 + 130, 414, p.corta(kiT_(p, c.cielo || ''), 'medio', 22, x1 - x0 - 160), 'medio', 22, gris, 'ls');
  }
  /* La franja de 24 h: la luz del día en gris y la hora de ahora. */
  var bx0 = x0 + 28, bx1 = x1 - 28, by = 470, bh = 46, min = f.h * 60 + f.m;
  kmTitulo_(p, bx0, by - 12, kiT_(p, 'SU DÍA'), gris);
  p.borde(bx0, by, bx1, by + bh, 12, 2, gris);
  if (isFinite(c.amanece) && isFinite(c.anochece) && c.anochece > c.amanece) p.caja(bx0 + 8 + (bx1 - bx0 - 16) * c.amanece / 1440, by + 8, bx0 + 8 + (bx1 - bx0 - 16) * c.anochece / 1440, by + bh - 8, 6, claro ? 187 : 85);
  var mx = bx0 + (bx1 - bx0) * min / 1440; p.caja(mx - 2, by - 6, mx + 2, by + bh + 6, 0, tinta);
  [0, 6, 12, 18, 24].forEach(function (hh) { p.t(bx0 + (bx1 - bx0) * hh / 24, by + bh + 26, kivHm_(p, hh, 0).replace(':00', ''), 'medio', 13, gris, hh === 0 ? 'ls' : hh === 24 ? 'rs' : 'ms'); });
  if (isFinite(c.amanece) && isFinite(c.anochece)) {
    p.t(bx0, 610, kiT_(p, 'amanece {h}', { h: kivHoraTexto_(p, kmHm_(c.amanece)) }), 'negra', 18, tinta, 'ls');
    p.t(bx1, 610, kiT_(p, 'anochece {h}', { h: kivHoraTexto_(p, kmHm_(c.anochece)) }), 'negra', 18, tinta, 'rs');
    var resta = c.anochece - min, falta = c.amanece - min;
    var frase = resta > 0 && falta <= 0 ? kiT_(p, 'Quedan {h} h {m} min de luz', { h: Math.floor(resta / 60), m: resta % 60 }) : falta > 0 ? kiT_(p, 'Amanece en {h} h {m} min', { h: Math.floor(falta / 60), m: falta % 60 }) : kiT_(p, 'Ya es de noche');
    p.t(bx0, 650, frase, 'medio', 21, gris, 'ls');
  }
}
function kmCiudades_dibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'ciudades', d.menu, null, d.idioma), p = L.p, X0 = L.X0, X1 = L.X1, mid = (X0 + X1) / 2;
  kmCiudad_(p, X0, mid - 6, 'Guatemala', d.gc, d.climaGC, true, KP_ZONAS_.gc, d.ahora);
  kmCiudad_(p, mid + 6, X1, 'Valencia', d.mad, d.climaMAD, false, KP_ZONAS_.mad, d.ahora);
  var dif = kpDifHoras_(d) + ' h', tw = p.w(dif, 'negra', 22) + 30;
  p.caja(mid - tw / 2, 200, mid + tw / 2, 244, 22, 119); p.t(mid, 222, dif, 'negra', 22, 255, 'mm');
  return L.lz;
}

/* La pantalla pedida → el lienzo horizontal (w > h), con lz.zonas. Spacio solo si el perfil lo ve (d.ve_spacio); si no,
   Mi tablero (kindlemitablero.js, #1170 T6: sus bloques o el QR de la asesoría; kpDibujar_ ni leyó los datos de Spacio). */
function kmDibujar_(vista, w, h, d) {
  if (vista === 'spacio') return d.ve_spacio ? kmSpacio_dibujo_(w, h, d) : kmtDibujo_(w, h, d);
  if (vista === 'casa') return kmCasa_dibujo_(w, h, d);
  if (vista === 'musica') return kmMusica_dibujo_(w, h, d);
  if (vista === 'lectura') return kmLectura_dibujo_(w, h, d);
  if (vista === 'familia') return kmFamilia_dibujo_(w, h, d);
  if (vista === 'configurar') return kbDibujo_(w, h, d);   // #1170 T4: el QR de la configuración en el celular (kindlebienvenida.js)
  return kmCiudades_dibujo_(w, h, d);
}

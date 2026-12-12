/* ═══ KINDLE · LA LECTURA COMO REVISTA (Ronda 8, Juan 30-nov-2026) ══════════════════════════════════════════════════
   Juan: «que las noticias tuvieran fotografías, como leer una revista con diseño editorial fino, elegante, minimalista,
   buenos márgenes» y «poder leer newsletters anteriores: ir hacia atrás y buscar información». Eligió (30-nov): el índice
   C (con la nota destacada que ROTA), las páginas A y B y el archivo A; «Abrir en KOReader» chico y discreto.
   · Índice (C): «LECTURA» grande, el número y la semana; a la izquierda la nota destacada (foto, tema, titular y bajada;
     cambia cada 3 h: lecturaDestacada_), a la derecha «En este número» (un renglón por tema) y abajo «Ediciones
     anteriores» (3 con su miniatura) y «Archivos ›». Con más de 5 temas, los 5 primeros y, abajo, «N temas más ›» (2
     ediciones en vez de 3) y, separado por una raya, «Archivos ›»: abre «Todos los temas» (nav «n», a 2 columnas). «Abrir en KOReader ›» es un enlace chico arriba a la derecha.
   · Página de una pieza, según su foto: horizontal → A (la foto a lo ancho dentro del margen, el pie en cursiva, titular
     serif grande y el texto a 2 columnas con capitular; si las columnas quedan de menos de 45 letras, una sola ancha);
     vertical o cuadrada → B (la foto a media página a la izquierda y el texto a una columna a la derecha); sin foto → una
     columna centrada con márgenes amplios y titular grande. Lo que no cabe sigue en la página siguiente (una columna).
   · Archivo (A): buscador arriba, las ediciones con su miniatura, fecha, número, piezas y 3 titulares; la búsqueda lista
     piezas de todas las ediciones y tocar una abre esa pieza.
   · Leer completo (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto de los artículos.
     Todo debería quedar interno»): cada página de una pieza lleva al pie «Leer completo ›» (zona de 90 px; en B, bajo la
     foto) que abre el artículo entero (nav t<n>k<m>c<p>): la primera página con la misma maqueta (A, B o sin foto) y el
     texto completo en vez del resumen, y las siguientes a 2 columnas; ‹ › y «n / N», y «‹ Volver» al resumen. Los
     párrafos empiezan con sangría. Si la pieza no trae su texto completo, el pie lo dice en una línea y queda el resumen.
   · Lectura sin internet (Ronda 9, Juan 30-nov-2026: «que esté todo precargado»): el índice deja libre, a la derecha de
     «LECTURA», la zona «guardada» (de 90 px de alto): ahí el Kindle escribe en letra chica «Guardada para leer sin
     internet» o «Bajando 34 de 120…» (tablero_guardada.lua). El Hub no dibuja nada en ella.
   · Mis temas (Ronda 10, Juan 30-nov-2026: «démosle opciones al usuario para elegir sus temas favoritos: deben estar todos
     visibles y se pueden seleccionar múltiples»): «Mis temas ›» chico junto a «Abrir en KOReader ›» abre una pantalla con
     TODOS los temas del catálogo como tarjetas de 90 px o más (nombre y una línea de lo que trae); las marcadas con ✓ en
     un círculo negro y borde grueso. Tocar una alterna (zona «mt<hex>»: la selección nueva, sin guardar); «Listo» (zona
     «mg<hex>») la guarda por el Worker (POST /accion, kxAccion_ lectura_temas). Más de LECTURA_MAX_ACTIVOS_ (o ninguna):
     lo dice abajo y «Listo» queda apagado. krMisTemas_.
   Las fotos NO se pintan aquí: se deja su hueco (gris claro) y se anota en lz.lectura_fotos («versión.tema.pieza:x,y,w,h»);
   el Kindle la baja por el Worker y la pinta encima (tablero_lectura.lua). Letras: Instrument Serif (titulares), Lora
   (texto e itálica) e Inter (etiquetas). Toda zona mide 90 px o más. Este archivo NO lee nada: dibuja lo que arma
   kmLectura_ (lectura.js). Nombres con km (las pantallas del menú) y kr (piezas de la revista). */

var KR_M0_ = 136, KR_M1_ = 976, KR_PIE_ = 705, KR_LETRAS_MIN_ = 44;   // «~45 letras» por renglón: menos, una sola columna
var KR_INDICE_TEMAS_ = 5;   // renglones de «En este número» en el índice (lecturaMapa_ sabe con esto si hay «n»)
var KR_ARCHIVO_POR_ = 3;   // ediciones por página del archivo (lecturaMapa_ cuenta sus páginas con esto)
/* Cuántas letras caben en un renglón de ese ancho con Lora de ese tamaño (con un texto típico en español). */
function krLetras_(p, ancho, s) { var m = 'Una reseña dura duele, pero la respuesta no es para quien la escribió'; return ancho / (p.w(m, 'lora', s) / m.length); }
function kmChevron_(p, cx, cy, r, c, sig) { var s = sig ? 1 : -1; p.linea(cx - s * r * 0.5, cy - r, cx + s * r * 0.5, cy, r * 0.42, c); p.linea(cx + s * r * 0.5, cy, cx - s * r * 0.5, cy + r, r * 0.42, c); }
function kmLecturaFecha_(t, corta, x) {   // x: el pincel (su idioma): «9 dic» / «9 de diciembre» o «Dec 9» / «December 9»
  if (!t) return ''; var f = kpEn_(t, 'Europe/Madrid'), mes = kivMes_(x, f.mes);
  if (kivEn_(x)) return (corta ? mes.slice(0, 3) : mes) + ' ' + f.dia;
  return f.dia + (corta ? ' ' + mes.slice(0, 3) : ' de ' + mes);
}

/* ── Piezas ── */
/* Las palabras de un texto (ya con las letras que la fuente tiene). */
function krPalabras_(t) { return ktLetras_(t, 'lora').split(' ').filter(Boolean); }
/* Las palabras de un texto con párrafos (separados por una línea en blanco): entre párrafo y párrafo va KR_PARRAFO_. */
var KR_PARRAFO_ = '¶';
function krTokens_(t) {
  var out = [];
  String(t || '').split(/\n\s*\n/).forEach(function (par) { var w = krPalabras_(par); if (!w.length) return; if (out.length) out.push(KR_PARRAFO_); out = out.concat(w); });
  return out;
}
function krSangria_(s) { return Math.round(s * 1.3); }
/* Llena renglones de palabras: ancho(i) es el ancho del renglón i; hasta max renglones. { lineas, resto }. Un
   KR_PARRAFO_ corta el renglón y el que empieza el párrafo va con sangría (su texto lleva un «\t» delante). */
function krFluir_(p, palabras, f, s, ancho, max) {
  var l = [], a = '', ind = false, IND = krSangria_(s);
  var cierra = function () { l.push((ind ? '\t' : '') + a); a = ''; ind = false; };
  for (var i = 0; i < palabras.length; i++) {
    var w = palabras[i];
    if (w === KR_PARRAFO_) {
      if (a) { cierra(); if (l.length >= max) return { lineas: l, resto: palabras.slice(i) }; }
      ind = true; continue;
    }
    var x = a ? a + ' ' + w : w;
    if (a && p.w(x, f, s) > ancho(l.length) - (ind ? IND : 0)) {
      cierra();
      if (l.length >= max) return { lineas: l, resto: palabras.slice(i) };
      a = w;
    } else a = x;
  }
  if (a) cierra();
  return { lineas: l, resto: [] };
}
/* Un renglón de krFluir_ (con su sangría si empieza párrafo). */
function krRenglon_(P, x, y, l, f, s, c) { var ind = l.charAt(0) === '\t'; P.t(x + (ind ? krSangria_(s) : 0), y, ind ? l.slice(1) : l, f, s, c, 'ls'); }
/* Un texto en hasta max renglones de ancho fijo; el último lleva «…» si no cupo todo. */
function krLineas_(p, t, f, s, ancho, max) {
  var r = krFluir_(p, krPalabras_(t), f, s, function () { return ancho; }, max);
  if (r.resto.length && r.lineas.length) r.lineas[r.lineas.length - 1] = p.corta(r.lineas[r.lineas.length - 1] + ' ' + r.resto.join(' '), f, s, ancho);
  return r.lineas;
}
/* Etiqueta en mayúsculas espaciadas, recortada a un ancho. */
function krEtiqueta_(p, x, y, t, s, c, ancla, ancho) {
  t = String(t || '').toUpperCase();
  var medir = function (x2) { var w = 0; x2.split('').forEach(function (ch, j) { w += p.w(ch, 'semi', s) + (j ? 3 : 0); }); return w; };
  while (ancho && t.length > 4 && medir(t) > ancho) t = t.slice(0, -2).replace(/\s+$/, '') + '…';
  p.esp(x, y, t, 'semi', s, c, 3, ancla || 'ls');
}
/* El hueco de una foto: gris claro (si no llega, se ve un marco tranquilo) y su clave para el Kindle. */
function krFoto_(L, clave, x0, y0, x1, y1) {
  var p = L.p;
  p.caja(x0, y0, x1, y1, 0, 230);
  if (!clave || L.fotos.length >= 8) return;
  L.fotos.push([clave.join('.'), Math.round(p.X(x0)), Math.round(p.Y(y0)), Math.round(p.S(x1 - x0)), Math.round(p.S(y1 - y0))]);
}
function krLupa_(p, cx, cy, r, c) { p.aro(cx - r * 0.15, cy - r * 0.15, r * 0.62, r * 0.2, c); p.linea(cx + r * 0.3, cy + r * 0.3, cx + r * 0.8, cy + r * 0.8, r * 0.22, c); }
/* «‹ Temas» (o lo que se vuelve): chevrón, texto y su zona de 100 px de alto. */
function krVolver_(L, x, texto, zona) {
  var p = L.p;
  kmChevron_(p, x + 8, 45, 10, 17, false);
  var w = p.t(x + 26, 45, texto, 'semi', 20, 17, 'lm');
  p.zona(zona, x - 24, 0, x + 26 + w + 30, 100);
}
/* Los botones ‹ › redondos y el número de página al pie. sig: zona o ''; fin: texto si no hay siguiente. */
function krPie_(L, x0, x1, txt, ant, sig, sigTexto, cursiva) {
  var p = L.p, cy = KR_PIE_, r = 45, w = sigTexto ? p.w(sigTexto, 'semi', 16) + 16 : 0;
  [[x0 + r, ant, false], [x1 - r, sig, true]].forEach(function (b) {
    if (!b[1] && b[2] && sigTexto) return;   // sin siguiente: solo «Fin de la Lectura»
    p.aro(b[0], cy, r, 2.5, b[1] ? 17 : 204); kmChevron_(p, b[0] + (b[2] ? 2 : -2), cy, 11, b[1] ? 17 : 204, b[2]);
    if (b[1]) p.zona(b[1], b[0] - r - 20 - (b[2] ? w : 0), cy - r - 18, b[0] + r + 20, KT_H_);
  });
  var angosto = sigTexto && x1 - x0 < 600, cx = angosto ? x0 + 2 * r + 18 : (x0 + x1) / 2, an = angosto ? 'lm' : 'mm';   // B: el número a la izquierda para que quepa «Siguiente tema»
  if (cursiva) p.t(cx, cy, txt, 'lorai', 23, 17, an); else p.t(cx, cy, txt, 'negra', 22, 17, an);
  if (sigTexto) p.t(sig ? x1 - 2 * r - 14 : x1, cy, sigTexto, 'semi', 16, sig ? 68 : 119, 'rm');
}
/* Un enlace chico con su flecha (› no está en las letras): alineado a la derecha en x. Devuelve su ancho. */
function krEnlace_(p, x, y, t, s, c) { var w = p.t(x - s * 0.75, y, t, 'semi', s, c, 'rm'); kmChevron_(p, x - s * 0.22, y, s * 0.3, c, true); return w + s * 0.75; }
/* La capitular: la primera letra en serif de 3 renglones. Devuelve su ancho (o 0 si el texto no empieza con letra). */
function krCapitular_(p, palabras) {
  var c = (palabras[0] || '').charAt(0);
  if (!/[A-Za-zÁÉÍÓÚÑ]/.test(c)) return 0;
  return p.w(c, 'serif', 94) + 10;
}

/* El pie de la foto: «Foto: la fuente» o «Imagen del video: la fuente» (en el idioma del pincel). */
function krPieFoto_(p, q) { return q.video ? kiT_(p, 'Imagen del video: {f}', { f: q.fuente || kiT_(p, 'de la fuente') }) : kiT_(p, 'Foto: {f}', { f: q.fuente || kiT_(p, 'de la fuente') }); }
/* Las páginas de un tema: cada pieza empieza en página nueva con su maqueta (A, B o sin foto) y lo que no cabe sigue.
   Cada página es { j (la pieza), dibujar(L) }. Primero se reparte todo (para saber cuántas son) y se dibuja solo una. */
function krPaginas_(p, v) {
  var t = v.tema, pags = [], kicker = (v.completo ? kiT_(p, 'Texto completo · ') : '') + t.nombre + (v.pre ? ' · ' + kiT_(p, 'Nº {n}', { n: v.ed.n }) : '');
  var vol = v.volver || [kiT_(p, 'Temas'), v.pre || 'temas'];   // «‹ Temas» o, en el texto completo, «‹ Volver» al resumen
  var fotoDe = function (q) { return q.fw ? [v.ed.version, q.t, q.p] : null; };
  var arriba = function (L, x0, x1) { krVolver_(L, x0, vol[0], vol[1]); krEtiqueta_(L.p, x1, 45, kicker, 13, 34, 'rm', x1 - x0 - 200); L.p.caja(x0, 86, x1, 87.5, 0, 17); };
  /* Una columna de texto que sigue: renglones ya cortados, desde y. */
  var columna = function (L, lineas, x, y, f, s, lh, c) { lineas.forEach(function (l, i) { krRenglon_(L.p, x, y + i * lh, l, f, s, c == null ? 17 : c); }); };
  var seguir1 = function (q, resto) {   // lo que no cupo del resumen: una columna cómoda, página tras página
    var X = 260, W = 600, y0 = 172, lh = 30, max = Math.floor((636 - y0) / lh) + 1;
    while (resto.length) {
      var r = krFluir_(p, resto, 'lora', 20, function () { return W; }, max);
      if (!r.lineas.length) break;
      (function (lineas) { pags.push({ j: q.p, dibujar: function (L) { arriba(L, KR_M0_, KR_M1_); L.p.t(X, 128, L.p.corta(kiT_(L.p, 'Sigue · {t}', { t: q.titulo }), 'lorai', 16, W), 'lorai', 16, 68, 'ls'); columna(L, lineas, X, y0, 'lora', 20, lh); } }); })(r.lineas);
      resto = r.resto;
    }
  };
  var seguir2 = function (q, resto) {   // lo que sigue del texto completo: a 2 columnas (como A), página tras página
    var y0 = 172, lh = 28, s = 19, colW = 402, max = Math.floor((636 - y0) / lh) + 1, ancho = function () { return colW; };
    while (resto.length) {
      var c1 = krFluir_(p, resto, 'lora', s, ancho, max), c2 = krFluir_(p, c1.resto, 'lora', s, ancho, max);
      if (!c1.lineas.length) break;
      (function (l1, l2) { pags.push({ j: q.p, dibujar: function (L) { arriba(L, KR_M0_, KR_M1_); L.p.t(KR_M0_, 128, L.p.corta(kiT_(L.p, 'Sigue · {t}', { t: q.titulo }), 'lorai', 16, 840), 'lorai', 16, 68, 'ls'); columna(L, l1, KR_M0_, y0, 'lora', s, lh); columna(L, l2, KR_M1_ - colW, y0, 'lora', s, lh); } }); })(c1.lineas, c2.lineas);
      resto = c2.resto;
    }
  };
  var seguir = v.completo ? seguir2 : seguir1;
  /* Cada maqueta se arma con un grado de apretado c (0, 1, 2): si sobran pocas palabras (una o dos líneas que quedarían
     solas en la página siguiente), se prueba más apretado (A: la foto más baja; B y sin foto: el texto un poco más chico). */
  var maquetaA = function (q, palabras, meta, c) {
    var hF = [198, 170, 142][c], tit = krLineas_(p, q.titulo, 'serif', 38, 840, 2), yT = 366 - (198 - hF), yM = yT + (tit.length - 1) * 40 + 28;
    var dek = q.bajada ? krLineas_(p, q.bajada, 'lorai', 19, 840, 2) : [], yD = yM + 32, yb = (dek.length ? yD + (dek.length - 1) * 26 : yM) + 36;
    var lh = 28, max = Math.floor((636 - yb) / lh) + 1, colW = 402, dos = krLetras_(p, colW, 19) >= KR_LETRAS_MIN_;
    var cap = krCapitular_(p, palabras), letra = cap ? palabras[0].charAt(0) : '', pal = cap ? [palabras[0].slice(1)].concat(palabras.slice(1)).filter(Boolean) : palabras;
    if (cap && !pal.length) { cap = 0; pal = palabras; letra = ''; }
    var ancho = dos ? colW : 840, c1 = krFluir_(p, pal, 'lora', 19, function (i) { return i < 3 && cap ? ancho - cap : ancho; }, max);
    var c2 = dos ? krFluir_(p, c1.resto, 'lora', 19, function () { return colW; }, max) : { lineas: [], resto: c1.resto };
    return { resto: c2.resto, pag: { j: q.p, dibujar: function (L) {
      var P = L.p; arriba(L, KR_M0_, KR_M1_);
      krFoto_(L, fotoDe(q), KR_M0_, 102, KR_M1_, 102 + hF);
      P.t(KR_M0_, 122 + hF, P.corta(krPieFoto_(P, q), 'lorai', 13, 840), 'lorai', 13, 68, 'ls');
      columna(L, tit, KR_M0_, yT, 'serif', 38, 40);
      P.t(KR_M0_, yM, P.corta(meta, 'medio', 14, 840), 'medio', 14, 68, 'ls');
      columna(L, dek, KR_M0_, yD, 'lorai', 19, 26, 34);
      if (cap) P.t(KR_M0_ - 2, yb + 2 * lh, letra, 'serif', 94, 17, 'ls');
      c1.lineas.forEach(function (l, i) { krRenglon_(P, KR_M0_ + (i < 3 && cap ? cap : 0), yb + i * lh, l, 'lora', 19, 17); });
      columna(L, c2.lineas, KR_M1_ - colW, yb, 'lora', 19, lh);
    } } };
  };
  var maquetaB = function (q, palabras, meta, c, ratio) {
    var hf = Math.max(380, Math.min(560, Math.round(380 / ratio))), XR = 556, WR = 420, cs = [20, 19, 19][c], cl = [29, 28, 27][c];
    var pie = krLineas_(p, krPieFoto_(p, q), 'lorai', 13, 380, 2);
    var titB = krLineas_(p, q.titulo, 'serif', 40, WR, 3), yTB = 160, yDB = yTB + (titB.length - 1) * 44 + 40;
    var dekB = q.bajada ? krLineas_(p, q.bajada, 'lorai', 20, WR, 3) : [], yR = (dekB.length ? yDB + (dekB.length - 1) * 28 : yTB + (titB.length - 1) * 44) + 24;
    var ybB = yR + 38, maxB = Math.max(1, Math.floor((620 - ybB) / cl) + 1), cB = krFluir_(p, palabras, 'lora', cs, function () { return WR; }, maxB);
    return { resto: cB.resto, pag: { j: q.p, b: true, dibujar: function (L) {
      var P = L.p;
      krFoto_(L, fotoDe(q), KR_M0_, 60, KR_M0_ + 380, 60 + hf);
      columna(L, pie, KR_M0_, 60 + hf + 22, 'lorai', 13, 18, 68);
      krVolver_(L, XR, vol[0], vol[1]);
      krEtiqueta_(P, XR, 110, kicker, 13, 34, 'ls', WR);
      columna(L, titB, XR, yTB, 'serif', 40, 44);
      columna(L, dekB, XR, yDB, 'lorai', 20, 28, 34);
      P.caja(XR, yR, XR + 40, yR + 1.5, 0, 17);
      columna(L, cB.lineas, XR, ybB, 'lora', cs, cl);
      P.t(XR, 650, P.corta([q.fuente, q.video ? kiT_(P, 'Video en YouTube') : '', kmLecturaFecha_(q.fecha, true, P)].filter(Boolean).join(' · '), 'medio', 13, WR), 'medio', 13, 68, 'ls');
    } } };
  };
  var maquetaN = function (q, palabras, meta, c) {
    var X = 260, W = 600, cs = [20, 20, 19][c], cl = [30, 28, 27][c], titN = krLineas_(p, q.titulo, 'serif', 48, W, 3), yTN = 166, yMN = yTN + (titN.length - 1) * 50 + 32;
    var dekN = q.bajada ? krLineas_(p, q.bajada, 'lorai', 21, W, 3) : [], yDN = yMN + 38, yRN = (dekN.length ? yDN + (dekN.length - 1) * 29 : yMN) + 24;
    var ybN = yRN + 40, maxN = Math.max(1, Math.floor((636 - ybN) / cl) + 1), cN = krFluir_(p, palabras, 'lora', cs, function () { return W; }, maxN);
    return { resto: cN.resto, pag: { j: q.p, dibujar: function (L) {
      var P = L.p; arriba(L, KR_M0_, KR_M1_);
      columna(L, titN, X, yTN, 'serif', 48, 50);
      P.t(X, yMN, P.corta(meta, 'medio', 14, W), 'medio', 14, 68, 'ls');
      columna(L, dekN, X, yDN, 'lorai', 21, 29, 34);
      P.caja(X, yRN, X + 40, yRN + 1.5, 0, 17);
      columna(L, cN.lineas, X, ybN, 'lora', cs, cl);
    } } };
  };
  t.piezas.forEach(function (q) {
    var palabras = !v.completo ? krPalabras_(q.resumen) : q.texto ? krTokens_(q.texto) : krPalabras_(kiT_(p, 'No se pudo traer el texto completo de esta pieza. Con «‹ Volver» sigues en su resumen.'));
    var meta = [q.fuente, q.video ? kiT_(p, 'Video en YouTube') : '', kmLecturaFecha_(q.fecha, false, p)].filter(Boolean).join(' · ');   // Ronda 10: un video (sin enlace)
    var ratio = q.fw && q.fh ? q.fw / q.fh : 0, maqueta = ratio >= 1.15 ? maquetaA : ratio > 0 ? maquetaB : maquetaN;   // A horizontal, B vertical o cuadrada, sin foto
    var m = maqueta(q, palabras, meta, 0, ratio);
    for (var c = 1; c <= 2 && m.resto.length && m.resto.length <= 30; c++) { var m2 = maqueta(q, palabras, meta, c, ratio); if (!m2.resto.length) { m = m2; break; } }
    pags.push(m.pag);
    seguir(q, m.resto);
  });
  if (!pags.length) pags.push({ j: -1, dibujar: function (L) { arriba(L, KR_M0_, KR_M1_); L.p.t(260, 240, kiT_(L.p, 'Esta semana no hubo nada nuevo en sus fuentes.'), 'serif', 34, 68, 'ls'); } });
  return pags;
}
function kmLecturaTema_(L, v) {
  var p = L.p, t = v.tema, pags = krPaginas_(p, v), n = pags.length, pag = Math.min(Math.max(0, t.pagina || 0), n - 1);
  if (t.k >= 0) for (var i = 0; i < n; i++) if (pags[i].j === t.k) { pag = i; break; }
  pags[pag].dibujar(L);
  var z = v.pre + 't' + t.i + 'p', b = pags[pag].b, x0 = b ? 556 : KR_M0_, ult = pag >= n - 1;
  var sig = !ult ? z + (pag + 1) : t.siguiente >= 0 ? v.pre + 't' + t.siguiente : '';
  krPie_(L, x0, KR_M1_, b ? kiT_(p, '{a} de {n}', { a: pag + 1, n: n }) : (pag + 1) + ' / ' + n, pag > 0 ? z + (pag - 1) : '', sig, ult ? (t.siguiente >= 0 ? kiT_(p, 'Siguiente tema') : kiT_(p, 'Fin de la Lectura')) : '', b);
  var q = t.piezas.filter(function (x) { return x.p === pags[pag].j; })[0];
  if (q) krLeerCompleto_(L, q, v.pre + 't' + t.i + 'k' + q.p + 'c0', b);
  return L;
}
/* «Leer completo ›» al pie (en B, bajo la foto), con su zona de 90 px o más; sin texto completo, una línea que lo dice. */
function krLeerCompleto_(L, q, zona, b) {
  var p = L.p, x = b ? KR_M0_ : KR_M0_ + 120, y = b ? 718 : KR_PIE_;
  if (!q.completo) { p.t(x, y, p.corta(kiT_(p, 'Sin texto completo: queda el resumen'), 'lorai', 15, 260), 'lorai', 15, 119, 'lm'); return; }
  var leer = kiT_(p, 'Leer completo'), w = p.w(leer, 'semi', 18) + 18 * 0.75;
  krEnlace_(p, x + w, y, leer, 18, 17);
  p.caja(x, y + 14, x + w - 16, y + 15.5, 0, 119);
  p.zona(zona, x - 10, b ? 668 : 650, x + w + 24, KT_H_);
}
/* El texto completo de una pieza (nav t<n>k<m>c<p>): la misma maqueta que su página y, después, a 2 columnas. */
function kmLecturaCompleto_(L, v) {
  var q = v.pieza, i = v.tema.i, vuelve = v.pre + 't' + i + 'k' + q.p;
  var pags = krPaginas_(L.p, { tema: { nombre: v.tema.nombre, piezas: [q] }, ed: v.ed, pre: v.pre, completo: true, volver: [kiT_(L.p, 'Volver'), vuelve] });
  var n = pags.length, pag = Math.min(Math.max(0, v.pagina || 0), n - 1), b = pags[pag].b, z = vuelve + 'c', ult = pag >= n - 1;
  pags[pag].dibujar(L);
  krPie_(L, b ? 556 : KR_M0_, KR_M1_, b ? kiT_(L.p, '{a} de {n}', { a: pag + 1, n: n }) : (pag + 1) + ' / ' + n, pag > 0 ? z + (pag - 1) : '', !ult ? z + (pag + 1) : '', ult ? kiT_(L.p, 'Fin del artículo') : '', b);
  return L;
}

/* ── El índice (C) ── */
function kmLecturaIndice_(L, v) {
  var p = L.p, ed = v.ed, M0 = 128, M1 = 984;
  var titulo = kiT_(p, 'LECTURA'), cuenta = kiT_(p, 'Nº {n}', { n: ed.n }) + ' · ' + (ed.piezas === 1 ? kiT_(p, '{n} pieza', { n: ed.piezas }) : kiT_(p, '{n} piezas', { n: ed.piezas }));
  p.t(M0, 84, titulo, 'serif', 76, 17, 'ls');
  p.t(M1, 38, cuenta, 'negra', 15, 17, 'rs');
  p.t(M1, 63, ed.rangoLargo, 'medio', 15, 51, 'rs');
  var wl = krEnlace_(p, M1, 85, kiT_(p, 'Abrir en KOReader'), 15, 17);
  p.caja(M1 - wl, 94, M1 - 16, 95, 0, 119);
  p.zona('abrir', M1 - wl - 24, 14, KT_W_, 104);
  /* Ronda 10: «Mis temas ›», igual de chico, a su izquierda (su zona no toca la de «Abrir»). */
  var xm = M1 - wl - 40, wm = krEnlace_(p, xm, 85, kiT_(p, 'Mis temas'), 15, 17);
  p.caja(xm - wm, 94, xm - 16, 95, 0, 119);
  p.zona('mt', xm - wm - 20, 14, xm + 14, 104);
  /* Ronda 9 · Lectura sin internet: el hueco del aviso del Kindle («Guardada para leer sin internet» o «Bajando 34 de
     120…»), entre «LECTURA» y lo de la derecha; el Kindle lo escribe ahí (tablero_guardada.lua). */
  var gx0 = M0 + p.w(titulo, 'serif', 76) + 28, gx1 = Math.min(xm - wm - 20, M1 - Math.max(p.w(kiT_(p, 'Nº {n}', { n: ed.n }) + ' · ' + kiT_(p, '{n} piezas', { n: ed.piezas }), 'negra', 15), p.w(ed.rangoLargo, 'medio', 15))) - 16;
  if (gx1 - gx0 >= 160) p.zona('guardada', gx0, 14, gx1, 104);
  p.caja(M0, 102, M1, 104, 0, 17); p.caja(M0, 107, M1, 108, 0, 17);
  /* La nota destacada (rota cada 3 h) */
  var d = v.destacada, LW = 540;
  if (d) {
    var conFoto = d.fw > 0, yk = conFoto ? 410 : 150;
    if (conFoto) krFoto_(L, [ed.version, d.t, d.p], M0, 124, M0 + LW, 384);
    krEtiqueta_(p, M0, yk, d.tema, 12, 51, 'ls', LW);
    var ts = conFoto ? 40 : 56, tl = conFoto ? 42 : 56, tit = krLineas_(p, d.titulo, 'serif', ts, LW, conFoto ? 2 : 3), yt = yk + (conFoto ? 42 : 58);
    tit.forEach(function (l, i) { p.t(M0, yt + i * tl, l, 'serif', ts, 17, 'ls'); });
    var bs = conFoto ? 19 : 21, bl = conFoto ? 26 : 30, yb = yt + (tit.length - 1) * tl + (conFoto ? 34 : 44);
    krLineas_(p, d.bajada || d.resumen, 'lora', bs, LW, conFoto ? Math.max(1, Math.min(3, Math.floor((596 - yb) / bl) + 1)) : 5).forEach(function (l, i) { p.t(M0, yb + i * bl, l, 'lora', bs, 34, 'ls'); });
    p.zona(v.pre + 't' + d.t + 'k' + d.p, M0 - 8, 116, M0 + LW + 12, 600);
  } else p.t(M0, 200, kiT_(p, 'Esta semana ninguna fuente trajo nada nuevo.'), 'serif', 36, 68, 'ls');
  /* En este número */
  var RX = 700, y0 = 142, temas = v.temas, mas = temas.length > KR_INDICE_TEMAS_, muestra = Math.min(temas.length, KR_INDICE_TEMAS_);
  krEtiqueta_(p, RX, 130, kiT_(p, 'En este número'), 12, 51, 'ls');
  for (var i = 0; i < muestra; i++) {
    var t = temas[i], ya = y0 + i * 90, cy = ya + 45, vacio = !t.n, ls = krLineas_(p, t.nombre, 'semi', 19, M1 - RX - 50, 2), y1 = cy - (ls.length - 1) * 11 - 8;
    p.caja(RX, ya, M1, ya + 1, 0, 17);
    ls.forEach(function (l, k) { p.t(RX, y1 + k * 22, l, 'semi', 19, vacio ? 136 : 17, 'lm'); });
    p.t(RX, y1 + (ls.length - 1) * 22 + 25, vacio ? kiT_(p, 'nada nuevo esta semana') : t.n === 1 ? kiT_(p, '{n} pieza', { n: t.n }) : kiT_(p, '{n} piezas', { n: t.n }), 'medio', 14, vacio ? 136 : 68, 'lm');
    if (!vacio) { kmChevron_(p, M1 - 14, cy, 10, 17, true); p.zona(v.pre + 't' + i, RX - 12, ya, KT_W_, ya + 90); }
  }
  p.caja(RX, y0 + muestra * 90, M1, y0 + muestra * 90 + 1, 0, 17);
  /* Ediciones anteriores */
  p.caja(M0, 614, M1, 615, 0, 17);
  krEtiqueta_(p, M0, 638, kiT_(p, 'Ediciones anteriores'), 12, 51, 'ls');
  var items = (v.pre ? [{ volver: true }] : []).concat(v.anteriores || []);
  if (!items.length) p.t(M0, 704, kiT_(p, 'Cada sábado se guarda aquí una edición.'), 'lorai', 18, 68, 'ls');
  items.slice(0, mas ? 2 : 3).forEach(function (e, k) {
    var x = M0 + k * 214;
    if (e.volver) {
      kmChevron_(p, x + 10, 700, 11, 17, false);
      p.t(x + 30, 692, kiT_(p, 'Esta semana'), 'lora', 21, 17, 'ls'); p.t(x + 30, 718, kiT_(p, 'Nº {n}', { n: v.actual }), 'medio', 13, 68, 'ls');
      p.zona('temas', x - 8, 622, x + 206, KT_H_);
      return;
    }
    if (e.foto) krFoto_(L, e.foto, x, 656, x + 64, 740); else { p.caja(x, 656, x + 64, 740, 0, 230); p.t(x + 32, 698, String(e.n), 'serif', 30, 102, 'mm'); }
    p.t(x + 80, 690, p.corta(e.rango, 'lora', 21, 126), 'lora', 21, 17, 'ls');
    p.t(x + 80, 716, kiT_(p, 'Nº {n}', { n: e.n }) + ' · ' + kiT_(p, '{n} piezas', { n: e.piezas }), 'medio', 13, 68, 'ls');
    p.zona('e' + e.n, x - 8, 622, x + 206, KT_H_);
  });
  /* Juan (1-dic-2026): «N temas más» abajo, al lado de «Archivos» y separado (una raya entre los dos). */
  var XS = 778, wt = krEnlace_(p, M1, 706, kiT_(p, 'Archivos'), 18, 17);
  krLupa_(p, M1 - wt - 20, 706, 13, 17);
  if (mas) {
    krEnlace_(p, XS - 24, 706, kiT_(p, '{n} temas más', { n: temas.length - muestra }), 18, 17);
    p.caja(XS, 660, XS + 1, 750, 0, 187);
    p.zona(v.pre + 'n', M0 + 2 * 214 - 6, 622, XS, KT_H_);
    p.zona('a0', XS + 1, 622, KT_W_, KT_H_);
  } else p.zona('a0', Math.min(M1 - wt - 50, M0 + 3 * 214 - 6), 622, KT_W_, KT_H_);
  return L;
}

/* ── Todos los temas de la edición (nav «n» o «e47n»): hasta 10, a 2 columnas si son más de 5 ── */
function kmLecturaTodos_(L, v) {
  var p = L.p, ed = v.ed, temas = v.temas || [], cols = temas.length > KR_INDICE_TEMAS_ ? 2 : 1, filas = Math.max(1, Math.ceil(temas.length / cols));
  var Y0 = 128, alto = Math.min(110, Math.floor((KT_H_ - 24 - Y0) / filas)), GAP = 40, cw = (KR_M1_ - KR_M0_ - (cols - 1) * GAP) / cols;
  krVolver_(L, KR_M0_, v.pre ? kiT_(p, 'Nº {n}', { n: ed.n }) : kiT_(p, 'Índice'), v.pre || 'temas');
  p.t(KR_M1_, 56, kiT_(p, 'Todos los temas'), 'serif', 42, 17, 'rs');
  p.t(KR_M1_, 88, kiT_(p, 'Nº {n}', { n: ed.n }) + ' · ' + ed.rangoLargo, 'medio', 15, 51, 'rs');
  p.caja(KR_M0_, 104, KR_M1_, 106, 0, 17);
  temas.forEach(function (t, i) {
    var c = Math.floor(i / filas), f = i % filas, x0 = KR_M0_ + c * (cw + GAP), x1 = x0 + cw, ya = Y0 + f * alto, cy = ya + alto / 2, vacio = !t.n;
    var ls = krLineas_(p, t.nombre, 'semi', 21, cw - 44, 2), y1 = cy - (ls.length - 1) * 12 - 10;
    if (f) p.caja(x0, ya, x1, ya + 1, 0, 187);
    ls.forEach(function (l, k) { p.t(x0, y1 + k * 24, l, 'semi', 21, vacio ? 136 : 17, 'lm'); });
    p.t(x0, y1 + (ls.length - 1) * 24 + 27, vacio ? kiT_(p, 'nada nuevo esta semana') : t.n === 1 ? kiT_(p, '{n} pieza', { n: t.n }) : kiT_(p, '{n} piezas', { n: t.n }), 'medio', 15, vacio ? 136 : 68, 'lm');
    if (!vacio) { kmChevron_(p, x1 - 14, cy, 10, 17, true); p.zona(v.pre + 't' + i, x0 - 12, ya, c < cols - 1 ? x1 + GAP / 2 : KT_W_, ya + Math.max(90, alto)); }
  });
  return L;
}

/* ── El archivo (A) y la búsqueda ── */
function krBuscador_(L, texto, y0, y1) {
  var p = L.p;
  p.borde(KR_M0_, y0, KR_M1_, y1, 16, 2, 17);
  krLupa_(p, KR_M0_ + 38, (y0 + y1) / 2, 14, 17);
  if (texto) p.t(KR_M0_ + 66, (y0 + y1) / 2, p.corta(texto, 'semi', 21, 600), 'semi', 21, 17, 'lm');
  else p.t(KR_M0_ + 66, (y0 + y1) / 2, kiT_(p, 'Buscar una palabra en todas las ediciones…'), 'medio', 20, 51, 'lm');
  if (texto) p.t(KR_M1_ - 24, (y0 + y1) / 2, kiT_(p, 'Cambiar'), 'medio', 16, 68, 'rm');
  p.zona('buscar', KR_M0_ - 8, y0 - 4, KR_M1_ + 8, Math.max(y1 + 4, y0 + 92));
}
function kmLecturaArchivo_(L, v) {
  var p = L.p, eds = v.ediciones || [], POR = KR_ARCHIVO_POR_, n = Math.max(1, Math.ceil(eds.length / POR)), pag = Math.min(Math.max(0, v.pagina || 0), n - 1);
  krVolver_(L, KR_M0_, kiT_(p, 'Esta semana'), 'temas');
  p.t(KR_M1_, 62, kiT_(p, 'Ediciones anteriores'), 'serif', 42, 17, 'rs');
  krBuscador_(L, '', 96, 184);
  if (!eds.length) p.t(KR_M0_, 280, kiT_(p, 'Todavía no hay ediciones anteriores: cada sábado se guarda una.'), 'lorai', 22, 68, 'ls');
  eds.slice(pag * POR, pag * POR + POR).forEach(function (e, k) {
    var y = 196 + k * 148;
    if (e.foto) krFoto_(L, e.foto, KR_M0_, y + 10, KR_M0_ + 150, y + 136); else { p.caja(KR_M0_, y + 10, KR_M0_ + 150, y + 136, 0, 230); p.t(KR_M0_ + 75, y + 73, kiT_(p, 'Nº {n}', { n: e.n }), 'serif', 34, 102, 'mm'); }
    p.t(308, y + 40, p.corta(e.rango, 'lora', 25, 180), 'lora', 25, 17, 'ls');
    p.t(308, y + 66, kiT_(p, 'Nº {n}', { n: e.n }) + ' · ' + kiT_(p, '{n} piezas', { n: e.piezas }), 'medio', 14, 68, 'ls');
    e.titulares.slice(0, 3).forEach(function (h, i) { p.t(500, y + 34 + i * 32, p.corta(h, 'lora', 18, 420), 'lora', 18, 17, 'ls'); });
    kmChevron_(p, KR_M1_ - 14, y + 72, 10, 17, true);
    p.caja(KR_M0_, y + 146, KR_M1_, y + 147, 0, 187);
    p.zona('e' + e.n, KR_M0_ - 8, y + 2, KT_W_, y + 146);
  });
  krPie_(L, KR_M0_, KR_M1_, (pag + 1) + ' / ' + n, pag > 0 ? 'a' + (pag - 1) : '', pag < n - 1 ? 'a' + (pag + 1) : '', '', false);
  return L;
}
function kmLecturaBusqueda_(L, v) {
  var p = L.p, res = v.resultados || [], POR = 4, n = Math.max(1, Math.ceil(res.length / POR)), pag = Math.min(Math.max(0, v.pagina || 0), n - 1);
  krVolver_(L, KR_M0_, kiT_(p, 'Ediciones'), 'a0');
  p.t(KR_M1_, 62, kiT_(p, 'Buscar'), 'serif', 42, 17, 'rs');
  krBuscador_(L, v.texto, 96, 184);
  p.t(KR_M0_, 222, !v.total ? (v.ediciones === 1 ? kiT_(p, 'Nada con «{q}» en la edición guardada.', { q: v.texto }) : kiT_(p, 'Nada con «{q}» en las {n} ediciones.', { q: v.texto, n: v.ediciones }))
    : (v.total === 1 ? kiT_(p, '{n} pieza con «{q}»', { n: v.total, q: v.texto }) : kiT_(p, '{n} piezas con «{q}»', { n: v.total, q: v.texto })) + (v.total > res.length ? kiT_(p, ' (las {n} más nuevas)', { n: res.length }) : ''), 'medio', 16, 68, 'ls');
  if (!v.total) p.t(KR_M0_, 290, kiT_(p, 'Prueba con otra palabra, más corta o sin tildes.'), 'lorai', 21, 68, 'ls');
  res.slice(pag * POR, pag * POR + POR).forEach(function (r, k) {
    var y = 236 + k * 104, tl = krLineas_(p, r.titulo, 'lora', 21, 760, 2);
    tl.forEach(function (l, i) { p.t(KR_M0_, y + 34 + i * 27 - (tl.length - 1) * 8, l, 'lora', 21, 17, 'ls'); });
    p.t(KR_M0_, y + 34 + (tl.length - 1) * 19 + 28, p.corta(kiT_(p, 'Nº {n}', { n: r.n }) + ' · ' + r.rango + (r.tema ? ' · ' + r.tema : ''), 'medio', 14, 760), 'medio', 14, 68, 'ls');
    kmChevron_(p, KR_M1_ - 14, y + 50, 10, 17, true);
    p.caja(KR_M0_, y + 102, KR_M1_, y + 103, 0, 187);
    p.zona('e' + r.n + 't' + r.t + 'k' + r.p, KR_M0_ - 8, y + 2, KT_W_, y + 102);
  });
  krPie_(L, KR_M0_, KR_M1_, (pag + 1) + ' / ' + n, pag > 0 ? 'qp' + (pag - 1) : '', pag < n - 1 ? 'qp' + (pag + 1) : '', '', false);
  return L;
}

/* ── Mis temas (Ronda 10) ── todos los temas del catálogo a la vista: 3 columnas (hasta 15) o 4 (hasta 20), tarjetas de
   90 px o más. v = kmLecturaMisTemas_ (lectura.js): { max, mascara, cambio, temas: [{ nombre, linea, marcado }] }. */
function krCuenta_(m) { var n = 0; while (m) { n += m & 1; m = Math.floor(m / 2); } return n; }
function krMisTemas_(L, v) {
  var p = L.p, X0 = 128, X1 = 984, temas = (v.temas || []).slice(0, 20), n = temas.length, m = Number(v.mascara) || 0, cuenta = krCuenta_(m), max = Number(v.max) || 10;
  krVolver_(L, X0, kiT_(p, 'Lectura'), 'temas');
  p.t(X1, 62, kiT_(p, 'Mis temas'), 'serif', 42, 17, 'rs');
  p.caja(X0, 86, X1, 87.5, 0, 17);
  p.t(X0, 118, kiT_(p, 'Toca los temas que quieres leer cada sábado. Puedes marcar hasta {n}.', { n: max }), 'lorai', 17, 68, 'ls');
  /* Hasta 15: 3 columnas, el ✓ a la izquierda y el texto al lado. Más: 4 columnas más altas, el ✓ junto al nombre y la
     línea debajo a todo el ancho de la tarjeta (así nada queda cortado). */
  var cols = n > 15 ? 4 : 3, filas = Math.max(1, Math.ceil(n / cols)), gap = 12, y0 = 136, alto = Math.min(cols === 4 ? 128 : 112, Math.floor((640 - y0 + gap) / filas)), ancho = (X1 - X0 + gap) / cols;
  var marca = function (cx, cy, r, si) {
    if (si) { p.circ(cx, cy, r, 17); p.linea(cx - r * 0.47, cy + r * 0.03, cx - r * 0.13, cy + r * 0.37, r * 0.21, 255); p.linea(cx - r * 0.13, cy + r * 0.37, cx + r * 0.47, cy - r * 0.4, r * 0.21, 255); }
    else p.aro(cx, cy, r, 2, 153);
  };
  temas.forEach(function (t, i) {
    var x0 = X0 + (i % cols) * ancho, ya = y0 + Math.floor(i / cols) * alto, x1 = x0 + ancho - gap, yb = ya + alto - gap, cy = (ya + yb) / 2, si = t.marcado;
    if (si) p.borde(x0, ya, x1, yb, 14, 4, 17); else p.borde(x0, ya, x1, yb, 14, 1.5, 153);
    if (cols === 3) {
      marca(x0 + 30, cy, 15, si);
      var tw = x1 - x0 - 68, nom = krLineas_(p, t.nombre, 'semi', 18, tw, 2), lin = t.linea ? krLineas_(p, t.linea, 'medio', 13, tw, 3 - nom.length) : [];
      var hT = nom.length * 21 + lin.length * 17 + (lin.length ? 3 : 0), yt = cy - hT / 2 + 15;
      nom.forEach(function (l, k) { p.t(x0 + 56, yt + k * 21, l, 'semi', 18, si ? 17 : 51, 'ls'); });
      lin.forEach(function (l, k) { p.t(x0 + 56, yt + nom.length * 21 + 3 + k * 17, l, 'medio', 13, si ? 68 : 102, 'ls'); });
    } else {
      var nom4 = krLineas_(p, t.nombre, 'semi', 17, x1 - x0 - 58, 3), lin4 = t.linea ? krLineas_(p, t.linea, 'medio', 13, x1 - x0 - 30, Math.min(2, 4 - nom4.length)) : [];
      var hT4 = nom4.length * 20 + (lin4.length ? 7 + lin4.length * 16 : 0), yt4 = cy - hT4 / 2 + 14;
      marca(x0 + 27, yt4 - 6, 12, si);
      nom4.forEach(function (l, k) { p.t(x0 + 46, yt4 + k * 20, l, 'semi', 17, si ? 17 : 51, 'ls'); });
      lin4.forEach(function (l, k) { p.t(x0 + 15, yt4 + nom4.length * 20 + 7 + k * 16, l, 'medio', 13, si ? 68 : 102, 'ls'); });
    }
    p.zona('mt' + (m ^ (1 << i)).toString(16), x0, ya, x1, Math.max(yb, ya + 90));
  });
  /* Abajo: cuántos y «Listo» (apagado con ninguno o con más del máximo: cada tema es un resumen más del modelo). */
  p.caja(X0, 650, X1, 651, 0, 187);
  var vale = cuenta >= 1 && cuenta <= max;
  if (cuenta > max) { p.t(X0, 692, kiT_(p, 'Son {n}: el máximo es {max} por semana.', { n: cuenta, max: max }), 'semi', 19, 17, 'ls'); p.t(X0, 720, kiT_(p, 'Cada tema marcado es un resumen más del modelo cada sábado. Desmarca uno.'), 'lorai', 15, 51, 'ls'); }
  else if (!cuenta) { p.t(X0, 692, kiT_(p, 'Marca al menos un tema.'), 'semi', 19, 17, 'ls'); p.t(X0, 720, kiT_(p, 'La Lectura del sábado se arma solo con los temas marcados.'), 'lorai', 15, 51, 'ls'); }
  else { p.t(X0, 692, cuenta === 1 ? kiT_(p, '{n} de {max} marcado', { n: cuenta, max: max }) : kiT_(p, '{n} de {max} marcados', { n: cuenta, max: max }), 'negra', 19, 17, 'ls'); p.t(X0, 720, v.cambio ? kiT_(p, 'Toca «Listo» para guardar: entran desde el próximo sábado.') : kiT_(p, 'Estos entran en la Lectura de cada sábado.'), 'lorai', 15, 68, 'ls'); }
  if (vale) { p.caja(820, 672, X1, 732, 30, 17); p.t(902, 702, kiT_(p, 'Listo'), 'semi', 22, 255, 'mm'); p.zona(v.cambio ? 'mg' + m.toString(16) : 'temas', 796, 654, KT_W_, KT_H_); }
  else { p.borde(820, 672, X1, 732, 30, 2, 187); p.t(902, 702, kiT_(p, 'Listo'), 'semi', 22, 153, 'mm'); }
  return L;
}

/* La pantalla Lectura (kmDibujar_ de kindlemenu.js la pide): índice, tema, archivo o búsqueda; sin Lectura, lo dice. */
function kmLectura_dibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'lectura', d.menu, 255, d.idioma), l = d.lectura || {}, v = l.ver;
  L.fotos = [];
  if (v && v.que === 'mistemas') { krMisTemas_(L, v); return L.lz; }   // Ronda 10: también sin Lectura guardada
  if (!l.doc || !v) {
    var p = L.p;
    p.t(128, 84, kiT_(p, 'LECTURA'), 'serif', 76, 17, 'ls'); p.caja(128, 102, 984, 104, 0, 17); p.caja(128, 107, 984, 108, 0, 17);
    var wm0 = krEnlace_(p, 984, 85, kiT_(p, 'Mis temas'), 15, 17); p.caja(984 - wm0, 94, 984 - 16, 95, 0, 119); p.zona('mt', 984 - wm0 - 24, 14, KT_W_, 104);
    p.t(128, 200, kiT_(p, 'Todavía no hay Lectura para leer aquí'), 'serif', 44, 17, 'ls');
    p.t(128, 250, l.elegir ? kiT_(p, 'Elige tus temas en «Mis temas ›» o desde el celular (Ajustes).') : kiT_(p, 'Llega sola cada sábado a las 7 de Valencia.'), 'lora', 22, 51, 'ls');   // elegir: un Kindle de familia sin temas (#1170 T5)
    if (l.ultima && l.ultima.estado === 'sin enviar') p.t(128, 290, kiT_(p, 'La última semana ninguna fuente trajo nada nuevo.'), 'lorai', 19, 68, 'ls');
    if ((l.temas || []).length) { krEtiqueta_(p, 128, 360, kiT_(p, 'Los temas'), 12, 51, 'ls'); l.temas.slice(0, 8).forEach(function (t, i) { p.t(128 + (i % 2) * 420, 402 + Math.floor(i / 2) * 40, p.corta(t, 'semi', 19, 400), 'semi', 19, 68, 'ls'); }); }
    return L.lz;
  }
  if (v.que === 'tema') kmLecturaTema_(L, v);
  else if (v.que === 'completo') kmLecturaCompleto_(L, v);
  else if (v.que === 'todos') kmLecturaTodos_(L, v);
  else if (v.que === 'archivo') kmLecturaArchivo_(L, v);
  else if (v.que === 'busqueda') kmLecturaBusqueda_(L, v);
  else { v.actual = l.doc.n; kmLecturaIndice_(L, v); }
  if (L.fotos.length) L.lz.lectura_fotos = L.fotos.map(function (f) { return f[0] + ':' + [Math.max(0, f[1]), Math.max(0, f[2]), Math.max(1, f[3]), Math.max(1, f[4])].join(','); }).join(';');
  return L.lz;
}

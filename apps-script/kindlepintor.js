/* ═══ KINDLE · EL PINTOR DE LA PANTALLA DE BLOQUEO (Juan, 28-nov-2026, #1128 T4) ═══════════════════════════════════
   Dibuja una imagen en escala de grises y la entrega como PNG de 8 bits, sin nada de afuera: Apps Script no tiene un
   lienzo ni sabe pasar un SVG a PNG, y un Worker gratis de Cloudflare solo da 10 ms de CPU por pedido. Por eso el
   dibujo es JavaScript simple que corre igual en Apps Script y en Node (las pruebas y las capturas usan este mismo código):
   · Figuras: polígonos rellenos con la regla «distinto de cero», con 5 sublíneas por fila de píxeles y el borde horizontal
     exacto, así los bordes y las letras salen suaves (el Kindle tiene 16 grises).
   · Letras: los contornos de kindleletras.js (Inter, Bebas Neue, Instrument Serif), con sus curvas partidas en rectas.
     Cada texto que se dibuja queda anotado en lienzo.textos: la prueba revisa que nunca salga un monto ni un dato de
     huésped (.github/kindle-pantalla.js).
   · PNG: filtro «arriba» por fila y deflate propio (códigos fijos y repeticiones), con su CRC y su Adler: sin
     Utilities.gzip, para no pasar 800 000 números a Java. Un fondo liso se comprime casi a nada.
   Nombres con kp (kindlepantalla.js arma cada modo con estas piezas). */

var KP_SUB_ = 5;   // sublíneas por fila: 5 alcanzan para 16 grises

/* Un lienzo de w × h con su color de fondo (0 negro … 255 blanco). */
function kpLienzo_(w, h, fondo) {
  var px = new Uint8Array(w * h);
  if (fondo) px.fill(fondo);
  return { w: w, h: h, px: px, acc: new Float32Array(w + 2), textos: [] };
}
/* Rellena los contornos (cada uno [x0, y0, x1, y1, …], cerrado solo) con un color. */
function kpRellenar_(lz, contornos, color) {
  var lados = [], ymin = Infinity, ymax = -Infinity, i, j;
  for (i = 0; i < contornos.length; i++) {
    var c = contornos[i], n = c.length >> 1;
    for (j = 0; j < n; j++) {
      var xa = c[2 * j], ya = c[2 * j + 1], k = (j + 1) % n, xb = c[2 * k], yb = c[2 * k + 1];
      if (ya === yb) continue;
      var d = 1;
      if (ya > yb) { var t = xa; xa = xb; xb = t; t = ya; ya = yb; yb = t; d = -1; }
      lados.push({ x0: xa, y0: ya, y1: yb, m: (xb - xa) / (yb - ya), d: d });
      if (ya < ymin) ymin = ya; if (yb > ymax) ymax = yb;
    }
  }
  if (!lados.length) return;
  lados.sort(function (a, b) { return a.y0 - b.y0; });
  var W = lz.w, S = KP_SUB_, acc = lz.acc, px = lz.px, activos = [], sig = 0, cruces = [];
  var y0 = Math.max(0, Math.floor(ymin)), y1 = Math.min(lz.h - 1, Math.ceil(ymax));
  for (var y = y0; y <= y1; y++) {
    var xmin = W, xmax = -1;
    for (var s = 0; s < S; s++) {
      var sy = y + (s + 0.5) / S;
      while (sig < lados.length && lados[sig].y0 <= sy) activos.push(lados[sig++]);
      cruces.length = 0;
      for (j = activos.length - 1; j >= 0; j--) {
        var e = activos[j];
        if (e.y1 <= sy) { activos.splice(j, 1); continue; }
        cruces.push({ x: e.x0 + (sy - e.y0) * e.m, d: e.d });
      }
      if (cruces.length < 2) continue;
      cruces.sort(function (a, b) { return a.x - b.x; });
      var vuelta = 0, desde = 0;
      for (j = 0; j < cruces.length; j++) {
        var antes = vuelta; vuelta += cruces[j].d;
        if (antes === 0 && vuelta !== 0) desde = cruces[j].x;
        else if (antes !== 0 && vuelta === 0) {
          var xa2 = Math.max(0, desde), xb2 = Math.min(W, cruces[j].x);
          if (xb2 <= xa2) continue;
          var ia = Math.floor(xa2), ib = Math.floor(xb2);
          if (ia === ib) acc[ia] += xb2 - xa2;
          else {
            acc[ia] += ia + 1 - xa2;
            for (var q = ia + 1; q < ib; q++) acc[q] += 1;
            if (ib < W) acc[ib] += xb2 - ib;
          }
          if (ia < xmin) xmin = ia; if (ib > xmax) xmax = ib;
        }
      }
    }
    if (xmax < 0) continue;
    var fila = y * W, hasta = Math.min(xmax, W - 1);
    for (var x = xmin; x <= hasta; x++) {
      var a = acc[x] / S; acc[x] = 0;
      if (a <= 0.002) continue;
      var p = fila + x;
      px[p] = a >= 0.998 ? color : Math.round(px[p] + (color - px[p]) * a);
    }
    acc[W] = 0; acc[W + 1] = 0;
  }
}
/* Un arco de (cx, cy) con radio r de a0 a a1 (radianes), agregado a la lista de puntos. */
function kpArco_(pts, cx, cy, rx, ry, a0, a1) {
  var n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 3));
  for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
}
/* Rectángulo con esquinas redondas (r = 0: recto). */
function kpCaja_(lz, x0, y0, x1, y1, r, color) {
  r = Math.max(0, Math.min(r || 0, (x1 - x0) / 2, (y1 - y0) / 2));
  if (!r) { kpRellenar_(lz, [[x0, y0, x1, y0, x1, y1, x0, y1]], color); return; }
  var p = [], H = Math.PI / 2;
  kpArco_(p, x1 - r, y0 + r, r, r, -H, 0); kpArco_(p, x1 - r, y1 - r, r, r, 0, H);
  kpArco_(p, x0 + r, y1 - r, r, r, H, 2 * H); kpArco_(p, x0 + r, y0 + r, r, r, 2 * H, 3 * H);
  kpRellenar_(lz, [p], color);
}
/* Solo el borde de un rectángulo redondo, de grosor g (el hueco va al revés para la regla «distinto de cero»). */
function kpBorde_(lz, x0, y0, x1, y1, r, g, color) {
  var H = Math.PI / 2, a = [], b = [];
  r = Math.max(g, Math.min(r || g, (x1 - x0) / 2, (y1 - y0) / 2));
  kpArco_(a, x1 - r, y0 + r, r, r, -H, 0); kpArco_(a, x1 - r, y1 - r, r, r, 0, H); kpArco_(a, x0 + r, y1 - r, r, r, H, 2 * H); kpArco_(a, x0 + r, y0 + r, r, r, 2 * H, 3 * H);
  var ri = r - g;
  kpArco_(b, x0 + r, y0 + r, ri, ri, 3 * H, 2 * H); kpArco_(b, x0 + r, y1 - r, ri, ri, 2 * H, H); kpArco_(b, x1 - r, y1 - r, ri, ri, H, 0); kpArco_(b, x1 - r, y0 + r, ri, ri, 0, -H);
  kpRellenar_(lz, [a, b], color);
}
function kpCirculo_(lz, cx, cy, r, color) { var p = []; kpArco_(p, cx, cy, r, r, 0, 2 * Math.PI); p.length -= 2; kpRellenar_(lz, [p], color); }
/* Una raya recta de grosor g (puntas planas). */
function kpRaya_(lz, xa, ya, xb, yb, g, color) {
  var dx = xb - xa, dy = yb - ya, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * g / 2, ny = dx / l * g / 2;
  kpRellenar_(lz, [[xa + nx, ya + ny, xb + nx, yb + ny, xb - nx, yb - ny, xa - nx, ya - ny]], color);
}

/* ── Letras ── */
var kpGlifosMemo_ = {};
/* «avance|M…L…Q…C…Z» → { a: avance, c: [[orden, números…], …] } (una vez por letra). */
function kpGlifo_(fuente, ch) {
  var f = kpLetras_()[fuente], k = fuente + '\u0000' + ch;
  if (kpGlifosMemo_[k]) return kpGlifosMemo_[k];
  var s = f.g[ch];
  if (s === undefined) s = f.g['?'] || f.g[' '];
  var i = s.indexOf('|'), cmds = [], re = /([MLQCZ])([^MLQCZ]*)/g, m, cuerpo = s.slice(i + 1);
  while ((m = re.exec(cuerpo))) {
    var nums = m[2].match(/-?\d+/g) || [];
    cmds.push([m[1]].concat(nums.map(Number)));
  }
  return (kpGlifosMemo_[k] = { a: Number(s.slice(0, i)), c: cmds });
}
function kpMedir_(texto, fuente, tam) {
  var w = 0, t = String(texto);
  for (var i = 0; i < t.length; i++) w += kpGlifo_(fuente, t.charAt(i)).a;
  return w * tam / 1000;
}
/* Dibuja un texto. ancla: horizontal l | m | r, vertical m (centro de la letra) | s (línea base); como «mm» o «ls». */
function kpTexto_(lz, x, y, texto, fuente, tam, color, ancla) {
  var t = String(texto == null ? '' : texto); if (!t) return 0;
  lz.textos.push(t);
  var f = kpLetras_()[fuente], esc = tam / 1000, w = kpMedir_(t, fuente, tam);
  ancla = ancla || 'ls';
  var h = ancla.charAt(0), v = ancla.charAt(1);
  var cx = h === 'm' ? x - w / 2 : h === 'r' ? x - w : x;
  var base = v === 'm' ? y + (f.asc + f.desc) / 2 * esc : y;
  var contornos = [], X = function (v) { return cx + v * esc; }, Y = function (v) { return base - v * esc; };
  for (var i = 0; i < t.length; i++) {
    var g = kpGlifo_(fuente, t.charAt(i)), act = null, px0 = 0, py0 = 0;
    for (var j = 0; j < g.c.length; j++) {
      var c = g.c[j], o = c[0];
      if (o === 'M') { act = [X(c[1]), Y(c[2])]; contornos.push(act); px0 = c[1]; py0 = c[2]; }
      else if (o === 'L') { for (var q = 1; q < c.length; q += 2) { act.push(X(c[q]), Y(c[q + 1])); px0 = c[q]; py0 = c[q + 1]; } }
      else if (o === 'Q') {
        var n = Math.max(2, Math.min(14, Math.ceil(Math.abs(c[3] - px0) * esc / 3 + Math.abs(c[4] - py0) * esc / 3)));
        for (var u = 1; u <= n; u++) { var tt = u / n, a1 = (1 - tt) * (1 - tt), b1 = 2 * (1 - tt) * tt, c1 = tt * tt;
          act.push(X(a1 * px0 + b1 * c[1] + c1 * c[3]), Y(a1 * py0 + b1 * c[2] + c1 * c[4])); }
        px0 = c[3]; py0 = c[4];
      } else if (o === 'C') {
        var n2 = Math.max(2, Math.min(18, Math.ceil(Math.abs(c[5] - px0) * esc / 3 + Math.abs(c[6] - py0) * esc / 3)));
        for (var u2 = 1; u2 <= n2; u2++) { var t2 = u2 / n2, m2 = 1 - t2;
          act.push(X(m2 * m2 * m2 * px0 + 3 * m2 * m2 * t2 * c[1] + 3 * m2 * t2 * t2 * c[3] + t2 * t2 * t2 * c[5]),
            Y(m2 * m2 * m2 * py0 + 3 * m2 * m2 * t2 * c[2] + 3 * m2 * t2 * t2 * c[4] + t2 * t2 * t2 * c[6])); }
        px0 = c[5]; py0 = c[6];
      }
    }
    cx += g.a * esc;
  }
  kpRellenar_(lz, contornos.filter(function (p) { return p.length >= 6; }), color);
  return w;
}
/* El texto más grande (hasta tam) que cabe en ancho. */
function kpCabe_(texto, fuente, tam, ancho) { var w = kpMedir_(texto, fuente, tam); return w > ancho ? tam * ancho / w : tam; }
/* Corta un texto con «…» para que quepa en ancho. */
function kpRecortar_(texto, fuente, tam, ancho) {
  var t = String(texto || '');
  if (kpMedir_(t, fuente, tam) <= ancho) return t;
  while (t.length > 1 && kpMedir_(t + '…', fuente, tam) > ancho) t = t.slice(0, -1);
  return t.replace(/\s+$/, '') + '…';
}

/* ── PNG ── */
var kpCrcTabla_ = null;
function kpCrc_(b, desde, hasta) {
  if (!kpCrcTabla_) { kpCrcTabla_ = new Int32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; kpCrcTabla_[n] = c; } }
  var r = -1; for (var i = desde; i < hasta; i++) r = kpCrcTabla_[(r ^ b[i]) & 255] ^ (r >>> 8);
  return (r ^ -1) >>> 0;
}
/* Deflate con los códigos fijos (RFC 1951, bloque tipo 1): cada byte va como literal y lo que se repite del byte anterior
   como «largo, distancia 1». Con el filtro «arriba», una fila igual a la de encima son puros ceros. */
function kpDeflate_(d) {
  var out = new Uint8Array(Math.max(1024, Math.ceil(d.length * 1.2) + 64)), o = 0, buf = 0, nb = 0;
  var poner = function (v, n) { buf |= v << nb; nb += n; while (nb >= 8) { out[o++] = buf & 255; buf >>>= 8; nb -= 8; } };
  var alReves = function (v, n) { var r = 0; for (var i = 0; i < n; i++) { r = (r << 1) | (v & 1); v >>= 1; } return r; };
  var lit = function (v) {
    if (v <= 143) poner(alReves(0x30 + v, 8), 8);
    else if (v <= 255) poner(alReves(0x190 + v - 144, 9), 9);
    else if (v <= 279) poner(alReves(v - 256, 7), 7);
    else poner(alReves(0xC0 + v - 280, 8), 8);
  };
  var BASES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var largo = function (L) {
    var i = 28; while (BASES[i] > L) i--;
    lit(257 + i); if (EXTRA[i]) poner(L - BASES[i], EXTRA[i]);
    poner(0, 5);   // distancia 1 = código 0, sin bits extra
  };
  poner(1, 1); poner(1, 2);   // último bloque, códigos fijos
  var i = 0, n = d.length;
  while (i < n) {
    var v = d[i]; lit(v); i++;
    var r = 0; while (i + r < n && d[i + r] === v && r < 258 * 64) r++;
    while (r >= 3) { var L = Math.min(258, r); if (r - L > 0 && r - L < 3) L = r - 3; largo(L); r -= L; i += L; }
    while (r > 0) { lit(v); r--; i++; }
    if (o > out.length - 64) { var mas = new Uint8Array(out.length * 2); mas.set(out); out = mas; }
  }
  lit(256);
  if (nb > 0) out[o++] = buf & 255;
  return out.subarray(0, o);
}
/* El lienzo → bytes de un PNG en escala de grises de 8 bits (tipo de color 0). */
function kpPng_(lz) {
  var w = lz.w, h = lz.h, px = lz.px, crudo = new Uint8Array(h * (w + 1));
  for (var y = 0; y < h; y++) {
    var o = y * (w + 1), f = y * w; crudo[o] = 2;   // filtro «arriba»
    if (y === 0) for (var x = 0; x < w; x++) crudo[o + 1 + x] = px[x];
    else for (var x2 = 0; x2 < w; x2++) crudo[o + 1 + x2] = (px[f + x2] - px[f - w + x2]) & 255;
  }
  var a = 1, b = 0;
  for (var i = 0; i < crudo.length; i++) { a = (a + crudo[i]) % 65521; b = (b + a) % 65521; }
  var def = kpDeflate_(crudo), z = new Uint8Array(def.length + 6);
  z[0] = 0x78; z[1] = 0x01; z.set(def, 2);
  var ad = ((b << 16) | a) >>> 0; z[z.length - 4] = ad >>> 24; z[z.length - 3] = (ad >>> 16) & 255; z[z.length - 2] = (ad >>> 8) & 255; z[z.length - 1] = ad & 255;
  var ihdr = [w >>> 24, (w >>> 16) & 255, (w >>> 8) & 255, w & 255, h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255, 8, 0, 0, 0, 0];
  var total = 8 + (12 + 13) + (12 + z.length) + 12, png = new Uint8Array(total), p = 0;
  [137, 80, 78, 71, 13, 10, 26, 10].forEach(function (v) { png[p++] = v; });
  var trozo = function (tipo, datos) {
    var L = datos.length; png[p++] = L >>> 24; png[p++] = (L >>> 16) & 255; png[p++] = (L >>> 8) & 255; png[p++] = L & 255;
    var ini = p; for (var k = 0; k < 4; k++) png[p++] = tipo.charCodeAt(k);
    png.set(datos, p); p += L;
    var c = kpCrc_(png, ini, p); png[p++] = c >>> 24; png[p++] = (c >>> 16) & 255; png[p++] = (c >>> 8) & 255; png[p++] = c & 255;
  };
  trozo('IHDR', ihdr); trozo('IDAT', z); trozo('IEND', []);
  return png;
}
var KP_B64_ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function kpBase64_(b) {
  var s = [], i;
  for (i = 0; i + 2 < b.length; i += 3) { var n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2]; s.push(KP_B64_[n >> 18] + KP_B64_[(n >> 12) & 63] + KP_B64_[(n >> 6) & 63] + KP_B64_[n & 63]); }
  var r = b.length - i;
  if (r === 1) { var n1 = b[i] << 16; s.push(KP_B64_[n1 >> 18] + KP_B64_[(n1 >> 12) & 63] + '=='); }
  else if (r === 2) { var n2 = (b[i] << 16) | (b[i + 1] << 8); s.push(KP_B64_[n2 >> 18] + KP_B64_[(n2 >> 12) & 63] + KP_B64_[(n2 >> 6) & 63] + '='); }
  return s.join('');
}

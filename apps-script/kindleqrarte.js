/* ═══ KINDLE · EL QR CON ARTE (Juan, 16-dic-2026; Decisión 066 (docs/decisiones/066-qr-con-arte.md)) ═══════════════════
   Juan: «todos nuestros QR codes… que sea con arte… que no tenga nada de derechos de autor», «que siempre sean artes
   distintos» y «asegurarnos que el código QR funcione con la imagen». En la web lo dibuja SAQR (js/sa-qr.js); en el
   Kindle, kbQr_ (kindlebienvenida.js) con esto. La matriz es la de kqrMatriz_ (kindleqr.js, corrección H).
   · Las obras: dominio público (CC0) del Art Institute of Chicago, las mismas de arte/qr/ (créditos: arte/qr/CREDITOS.md),
     en gris, de 64 × 64 y 16 tonos, comprimidas en KQA_Z_ (el proyecto de Apps Script está cerca de su tope: van chicas).
     Solo las que a tamaño Kindle se leen con margen (.github/qr-arte.js las lee con decodificadores de verdad).
   · El dibujo (kqaPintar_): el arte debajo, a toda la resolución de la pantalla; cada módulo de datos lleva un punto al
     centro (negro o blanco) y el arte de ese módulo se topa lo justo para que el módulo entero quede del lado correcto del
     umbral de un lector (la misma regla de SAQR, en cuadros: la tinta electrónica no tiene medios píxeles). Buscadores,
     alineación, tiempo y formato van firmes, en blanco y negro.
   · Nunca un QR que no se leyó (kqaLeer_): lee lo que pintó (el centro de cada módulo contra el promedio de alrededor, y
     que los puntos no formen un falso buscador); lo que falla se vuelve firme y se pinta otra vez; si aun así no, pasa a la
     obra siguiente y, al final, al QR liso de siempre.
   · La obra cambia por día y por boleto (kqaTurno_).
   Sin red ni Google: solo cuentas. Nombres con kqa. */

/* KQA-OBRAS-INICIO */
var KQA_Z_ = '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';
/* KQA-OBRAS-FIN */
var KQA_LADO_ = 64, KQA_MG_ = 22, KQA_TLO_ = 80, KQA_THI_ = 176, KQA_ORILLA_ = 0.29;   // lado de la obra · margen contra el umbral · topes del umbral · arte a cada lado del punto (del módulo)

/* Las obras ya abiertas: [{ id, artista, anio, px: Uint8Array(64 × 64) de 0 a 255 }] */
function kqaObras_() {
  if (!kqaObras_.v) {
    var l = [];
    try { l = JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(KQA_Z_), 'application/x-gzip')).getDataAsString('UTF-8')); } catch (e) { console.error('kqaObras_: ' + e); }
    kqaObras_.v = l.map(function (o) {
      var px = new Uint8Array(KQA_LADO_ * KQA_LADO_);
      for (var i = 0; i < px.length; i++) px[i] = parseInt(o.px.charAt(i), 16) * 17;
      return { id: o.id, artista: o.artista, anio: o.anio, px: px };
    });
  }
  return kqaObras_.v;
}
/* Qué obra toca: cambia cada día y con cada boleto (la suma de la matriz). */
function kqaTurno_(mz, cuantas) {
  var s = Math.floor(Date.now() / 86400000);
  for (var y = 0; y < mz.length; y++) for (var x = 0; x < mz.length; x++) if (mz[y][x]) s += (x * 31 + y * 17) % 97;
  return cuantas ? s % cuantas : 0;
}
/* El tipo de cada módulo de un QR de n × n (lo fija la versión): 0 datos · 1 buscador y separador · 2 alineación ·
   3 tiempo · 4 formato o versión. Igual que SAQR.matriz(…).tipo (el check las compara). */
function kqaTipos_(n) {
  var v = (n - 17) / 4, t = [], x, y, i;
  for (y = 0; y < n; y++) t.push(new Array(n).fill(0));
  for (i = 0; i < n; i++) { t[i][6] = 3; t[6][i] = 3; }
  [[0, 0], [n - 8, 0], [0, n - 8]].forEach(function (b) { for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) t[b[1] + y][b[0] + x] = 1; });
  var al = KQR_ALINEAR_[v] || [];
  al.forEach(function (a, ia) { al.forEach(function (b, ib) {
    if ((ia === 0 && ib === 0) || (ia === 0 && ib === al.length - 1) || (ia === al.length - 1 && ib === 0)) return;
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) t[b + dy][a + dx] = 2;
  }); });
  for (i = 0; i <= 8; i++) { if (i !== 6) { t[i][8] = 4; t[8][i] = 4; } }
  for (i = 0; i < 8; i++) { t[8][n - 1 - i] = 4; t[n - 1 - i][8] = 4; }
  if (v >= 7) for (i = 0; i < 18; i++) { t[Math.floor(i / 3)][n - 11 + i % 3] = 4; t[n - 11 + i % 3][Math.floor(i / 3)] = 4; }
  return t;
}
/* Pinta el QR en el lienzo desde (x0, y0): m píxeles por módulo, 4 módulos de margen blanco. px = la obra (o null: liso);
   firmes = Uint8Array(n × n) con los módulos que van enteros. */
function kqaPintar_(lz, x0, y0, m, mz, tipos, px, firmes) {
  var n = mz.length, W = lz.w, out = lz.px, lado = n * m, A = KQA_LADO_, x, y, i, j;
  var d0 = px ? Math.round(m * KQA_ORILLA_) : 0, c = m - 2 * d0;   // el punto al centro: 2 px (m = 4 o 6), 3 px (m = 5 o 7), 4 px (m = 8)…
  if (c < 2) { c = m; d0 = 0; }
  var fr = (m * m - c * c) / (m * m);
  kpCaja_(lz, x0, y0, x0 + (n + 8) * m, y0 + (n + 8) * m, 0, 255);
  var ox = x0 + 4 * m, oy = y0 + 4 * m, arte = null, a = null;
  if (px) {
    arte = new Uint8Array(lado * lado); a = new Float32Array(n * n);
    for (y = 0; y < lado; y++) {
      var fy = Math.max(0, Math.min(A - 1.001, (y + 0.5) * A / lado - 0.5)), iy = Math.floor(fy), ty = fy - iy;
      for (x = 0; x < lado; x++) {
        var fx = Math.max(0, Math.min(A - 1.001, (x + 0.5) * A / lado - 0.5)), ix = Math.floor(fx), tx = fx - ix, p = iy * A + ix;
        var g = (px[p] * (1 - tx) + px[p + 1] * tx) * (1 - ty) + (px[p + A] * (1 - tx) + px[p + A + 1] * tx) * ty;
        arte[y * lado + x] = g; a[Math.floor(y / m) * n + Math.floor(x / m)] += g / (m * m);
      }
    }
  }
  for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
    var osc = mz[y][x], t = tipos[y][x], bx = ox + x * m, by = oy + y * m, firme = !px || t !== 0 || (firmes && firmes[y * n + x]);
    if (firme) { for (j = 0; j < m; j++) for (i = 0; i < m; i++) out[(by + j) * W + bx + i] = osc ? 0 : 255; continue; }
    /* el arte de alrededor (7 × 7 módulos) fija el umbral; el arte del módulo se topa para quedar del lado correcto */
    var s = 0, k = 0;
    for (j = -3; j <= 3; j++) for (i = -3; i <= 3; i++) { var ax = x + i, ay = y + j; s += ax >= 0 && ay >= 0 && ax < n && ay < n ? a[ay * n + ax] : 245; k++; }
    var T = Math.max(KQA_TLO_, Math.min(KQA_THI_, s / k));
    /* TODO el módulo queda del lado correcto del umbral, píxel por píxel (así un lector que parte la imagen en claro y
       oscuro ve la misma figura que en el QR liso: el arte no puede armar un falso buscador). Si el arte del módulo ya
       está de su lado, queda intacto; si no, se oscurece (o se aclara) en proporción, lo justo para que su píxel más
       claro (o más oscuro) llegue al tope: el dibujo de adentro se conserva. */
    var tope = osc ? T - KQA_MG_ : T + KQA_MG_, ext = osc ? 0 : 255, val;
    for (j = 0; j < m; j++) for (i = 0; i < m; i++) { val = arte[(y * m + j) * lado + x * m + i]; if (osc ? val > ext : val < ext) ext = val; }
    var k0 = osc ? (ext > tope ? tope / ext : 1) : (ext < tope ? (255 - tope) / (255 - ext) : 1);
    for (j = 0; j < m; j++) for (i = 0; i < m; i++) {
      if (i >= d0 && i < d0 + c && j >= d0 && j < d0 + c) val = osc ? 0 : 255;
      else { val = arte[(y * m + j) * lado + x * m + i]; val = osc ? val * k0 : 255 - (255 - val) * k0; }
      val = Math.round(val / 17) * 17;   // los 16 grises del Kindle
      if (osc ? val > tope : val < tope) val += osc ? -17 : 17;   // el redondeo nunca cruza el tope
      out[(by + j) * W + bx + i] = val;
    }
  }
}
/* Lee lo pintado: el centro de cada módulo contra el promedio de alrededor (dos ventanas) y los falsos buscadores que el
   ARTE agrega (los que ya trae el QR liso no cuentan: kqrMatriz_ elige la máscara que no los deja).
   → { ok, malos: [índices], falsos: [[mx, my, ancho]] } */
function kqaLeer_(lz, x0, y0, m, mz, tipos) {
  var n = mz.length, W = (n + 8) * m, I = new Float32Array((W + 1) * (W + 1)), x, y, malos = [], falsos = [];
  var L = function (xx, yy) { return lz.px[(y0 + yy) * lz.w + x0 + xx]; };
  for (y = 0; y < W; y++) { var fila = 0; for (x = 0; x < W; x++) { fila += L(x, y); I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + fila; } }
  var media = function (xa, ya, xb, yb) { xa = Math.max(0, xa); ya = Math.max(0, ya); xb = Math.min(W, xb); yb = Math.min(W, yb); return (I[yb * (W + 1) + xb] - I[ya * (W + 1) + xb] - I[yb * (W + 1) + xa] + I[ya * (W + 1) + xa]) / Math.max(1, (xb - xa) * (yb - ya)); };
  var umbral = function (cx, cy, v) { return Math.max(51, Math.min(204, media(cx - v, cy - v, cx + v + 1, cy + v + 1))); };
  var v1 = Math.max(12, Math.round(2.5 * m)), v2 = Math.max(20, 6 * m), par = m % 2 === 0 ? 1 : 0;
  for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
    if (tipos[y][x] === 1) continue;
    var cx = (x + 4) * m + (m >> 1), cy = (y + 4) * m + (m >> 1), val = media(cx - par, cy - par, cx + 1, cy + 1), osc = !!mz[y][x];
    if ((val < umbral(cx, cy, v1)) !== osc || (val < umbral(cx, cy, v2)) !== osc) malos.push(y * n + x);
  }
  var liso = new Uint8Array(W * W), B = new Uint8Array(W * W);
  for (y = 0; y < n * m; y++) for (x = 0; x < n * m; x++) liso[(y + 4 * m) * W + x + 4 * m] = mz[Math.floor(y / m)][Math.floor(x / m)];
  var propios = kqaFalsos_(liso, W, m, n);
  [v1, v2].forEach(function (v) {
    for (y = 0; y < W; y++) for (x = 0; x < W; x++) B[y * W + x] = L(x, y) < umbral(x, y, v) ? 1 : 0;
    kqaFalsos_(B, W, m, n).forEach(function (f) {
      if (!propios.some(function (q) { return Math.abs(q[0] - f[0]) < 1.5 && Math.abs(q[1] - f[1]) < 1.5; })) falsos.push(f);
    });
  });
  if (W >= 40) {   // y como parte la imagen el lector de código abierto más usado
    var Y8 = new Uint8Array(W * W); for (y = 0; y < W; y++) for (x = 0; x < W; x++) Y8[y * W + x] = L(x, y);
    kqaFalsos_(kqaHibrido_(Y8, W), W, m, n).forEach(function (f) {
      if (!propios.some(function (q) { return Math.abs(q[0] - f[0]) < 1.5 && Math.abs(q[1] - f[1]) < 1.5; })) falsos.push(f);
    });
  }
  return { ok: !malos.length && !falsos.length, malos: malos, falsos: falsos };
}
/* Parte una imagen de W × W (0 a 255) en claro (0) y oscuro (1) como el lector de código abierto más usado (ZXing,
   «HybridBinarizer»): el punto negro de cada bloque de 8 × 8 px y el promedio de 5 × 5 bloques. Igual que saHibrido_ de
   js/sa-qr.js. */
function kqaHibrido_(Y, W) {
  var sub = (W >> 3) + (W & 7 ? 1 : 0), tope = W - 8, pn = new Int32Array(sub * sub), B = new Uint8Array(W * W), x, y, i, j;
  var capa = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  for (y = 0; y < sub; y++) for (x = 0; x < sub; x++) {
    var yo = Math.min(y << 3, tope), xo = Math.min(x << 3, tope), suma = 0, mn = 255, mx = 0;
    for (j = 0; j < 8; j++) for (i = 0; i < 8; i++) { var v = Y[(yo + j) * W + xo + i]; suma += v; if (v < mn) mn = v; if (v > mx) mx = v; }
    var med = suma >> 6;
    if (mx - mn <= 24) {   // un bloque parejo: se guía por los vecinos
      med = mn >> 1;
      if (y > 0 && x > 0) { var vec = (pn[(y - 1) * sub + x] + 2 * pn[y * sub + x - 1] + pn[(y - 1) * sub + x - 1]) >> 2; if (mn < vec) med = vec; }
    }
    pn[y * sub + x] = med;
  }
  for (y = 0; y < sub; y++) for (x = 0; x < sub; x++) {
    var yo2 = Math.min(y << 3, tope), xo2 = Math.min(x << 3, tope), cx = capa(x, 2, sub - 3), cy = capa(y, 2, sub - 3), s5 = 0;
    for (j = -2; j <= 2; j++) for (i = -2; i <= 2; i++) s5 += pn[(cy + j) * sub + cx + i];
    var um = (s5 / 25) | 0;
    for (j = 0; j < 8; j++) for (i = 0; i < 8; i++) if (Y[(yo2 + j) * W + xo2 + i] <= um) B[(yo2 + j) * W + xo2 + i] = 1;
  }
  return B;
}
/* Los falsos buscadores de una imagen ya partida en claro (0) y oscuro (1), de W × W con módulos de m px: oscuro-claro-
   oscuro-claro-oscuro en 1:1:3:1:1 a lo ancho (con la holgura de los lectores), confirmado a lo alto por su centro, otra vez a lo ancho, y visto
   en dos filas o más; fuera de los tres de verdad. → [[mx, my, ancho en módulos]] */
function kqaFalsos_(B, W, m, n) {
  var vistos = [], out = [], i, x, y;
  var cumple = function (c) {
    var t = c[0] + c[1] + c[2] + c[3] + c[4]; if (t < 7) return 0;
    var u = t / 7, h = u / 2;
    return Math.abs(u - c[0]) < h && Math.abs(u - c[1]) < h && Math.abs(3 * u - c[2]) < 3 * h && Math.abs(u - c[3]) < h && Math.abs(u - c[4]) < h ? t : 0;
  };
  var alto = function (cx, yy, tope, total) {
    var c = [0, 0, 0, 0, 0]; i = yy;
    while (i >= 0 && B[i * W + cx]) { c[2]++; i--; } if (i < 0) return -1;
    while (i >= 0 && !B[i * W + cx] && c[1] <= tope) { c[1]++; i--; } if (i < 0 || c[1] > tope) return -1;
    while (i >= 0 && B[i * W + cx] && c[0] <= tope) { c[0]++; i--; } if (c[0] > tope) return -1;
    i = yy + 1;
    while (i < W && B[i * W + cx]) { c[2]++; i++; } if (i === W) return -1;
    while (i < W && !B[i * W + cx] && c[3] < tope) { c[3]++; i++; } if (i === W || c[3] >= tope) return -1;
    while (i < W && B[i * W + cx] && c[4] < tope) { c[4]++; i++; } if (c[4] >= tope) return -1;
    var t = c[0] + c[1] + c[2] + c[3] + c[4];
    return 5 * Math.abs(t - total) >= 2 * total || !cumple(c) ? -1 : i - c[4] - c[3] - c[2] / 2;
  };
  var ancho = function (xx, cy, tope, total) {   // otra vez a lo ancho, por la fila del centro que dio la columna (como los lectores)
    var c = [0, 0, 0, 0, 0], f = cy * W; i = xx;
    while (i >= 0 && B[f + i]) { c[2]++; i--; } if (i < 0) return false;
    while (i >= 0 && !B[f + i] && c[1] <= tope) { c[1]++; i--; } if (i < 0 || c[1] > tope) return false;
    while (i >= 0 && B[f + i] && c[0] <= tope) { c[0]++; i--; } if (c[0] > tope) return false;
    i = xx + 1;
    while (i < W && B[f + i]) { c[2]++; i++; } if (i === W) return false;
    while (i < W && !B[f + i] && c[3] < tope) { c[3]++; i++; } if (i === W || c[3] >= tope) return false;
    while (i < W && B[f + i] && c[4] < tope) { c[4]++; i++; } if (c[4] >= tope) return false;
    var t = c[0] + c[1] + c[2] + c[3] + c[4];
    return 5 * Math.abs(t - total) < total && !!cumple(c);
  };
  for (y = 0; y < W; y++) {
    var c = [0, 0, 0, 0, 0], st = 0; x = 0;
    while (x < W && !B[y * W + x]) x++;
    for (; x <= W; x++) {
      var negro = x < W && B[y * W + x] ? 1 : 0;
      if (x < W && negro === (st % 2 === 0 ? 1 : 0)) { c[st]++; continue; }
      if (st < 4) { st++; c[st] = 1; continue; }
      var t = cumple(c);
      if (t) {
        var ccx = Math.round(x - c[4] - c[3] - c[2] / 2), ccy = alto(Math.max(0, Math.min(W - 1, ccx)), y, c[2], t);
        if (ccy >= 0 && ancho(Math.max(0, Math.min(W - 1, ccx)), Math.max(0, Math.min(W - 1, Math.floor(ccy))), c[2], t)) {
          var mx = ccx / m - 4, my = ccy / m - 4;
          if (!(Math.abs(mx - 3.5) < 2.5 && Math.abs(my - 3.5) < 2.5) && !(Math.abs(mx - n + 3.5) < 2.5 && Math.abs(my - 3.5) < 2.5) && !(Math.abs(mx - 3.5) < 2.5 && Math.abs(my - n + 3.5) < 2.5)) {
            var ya = null; for (i = 0; i < vistos.length; i++) if (Math.abs(vistos[i][0] - ccx) <= t / 7 && Math.abs(vistos[i][1] - ccy) <= t / 7) ya = vistos[i];
            if (ya) ya[3] = y; else vistos.push([ccx, ccy, y, y, t]);
          }
        }
      }
      c[0] = c[2]; c[1] = c[3]; c[2] = c[4]; c[3] = 1; c[4] = 0; st = 3;
      if (x >= W) break;
    }
  }
  vistos.forEach(function (p) { if (p[3] - p[2] >= Math.max(1, Math.round(0.25 * m) - 1)) out.push([p[0] / m - 4, p[1] / m - 4, p[4] / m]); });
  return out;
}
/* Dibuja el QR con arte y lo deja LEÍDO: hasta 3 obras (desde la que toca), 4 vueltas cada una afirmando lo que falla;
   si ninguna se lee, el QR liso. Devuelve la obra usada ({ id, artista, anio }) o null (liso). */
function kqaDibujar_(lz, x0, y0, m, mz) {
  var n = mz.length, tipos = kqaTipos_(n), obras = m >= 4 ? kqaObras_() : [], turno = kqaTurno_(mz, obras.length);
  for (var k = 0; k < Math.min(3, obras.length); k++) {
    var o = obras[(turno + k) % obras.length], firmes = new Uint8Array(n * n), cuantos = 0;
    for (var vuelta = 0; vuelta < 4; vuelta++) {
      kqaPintar_(lz, x0, y0, m, mz, tipos, o.px, firmes);
      var r = kqaLeer_(lz, x0, y0, m, mz, tipos);
      if (r.ok) return { id: o.id, artista: o.artista, anio: o.anio, firmes: cuantos };
      var antes = cuantos, marcar = function (x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < n && y < n && tipos[y][x] === 0 && !firmes[y * n + x]) { firmes[y * n + x] = 1; cuantos++; } };
      r.malos.forEach(function (i) { marcar(i % n, Math.floor(i / n)); });
      r.falsos.forEach(function (f) { var h = Math.ceil(f[2] / 2); for (var d = -h; d <= h; d++) { marcar(f[0] - 0.5 + d, f[1] - 0.5); marcar(f[0] - 0.5, f[1] - 0.5 + d); if (vuelta) for (var e = -h; e <= h; e++) marcar(f[0] - 0.5 + d, f[1] - 0.5 + e); } });
      if (cuantos === antes || cuantos > n * n * 0.3) break;
    }
  }
  kqaPintar_(lz, x0, y0, m, mz, tipos, null, null);
  return null;
}

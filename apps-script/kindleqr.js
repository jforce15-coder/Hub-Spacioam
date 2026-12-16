/* ═══ KINDLE · UN CÓDIGO QR DIBUJADO POR EL HUB (Juan, 2-dic-2026, #1170 T4) ═════════════════════════════════════════
   El Kindle no tiene (ni recibe) librerías de QR: el Hub arma la matriz (kqrMatriz_) y kbQr_ (kindlebienvenida.js) la
   dibuja en la imagen de la pantalla, con arte (kindleqrarte.js: todos nuestros QR llevan arte). Como pide la norma
   (ISO/IEC 18004): modo byte (UTF-8), corrección H (≈30 %, desde el 16-dic-2026: el arte necesita ese margen),
   versiones 1 a 10 (hasta 119 bytes), Reed-Solomon en GF(256) y, de las 8 máscaras, la que no deja un falso buscador
   entre los datos y tiene menos penalidad. Sin red ni Google: solo cuentas. Nombres con kqr. La misma matriz que
   SAQR.matriz de js/sa-qr.js (.github/qr-arte.js las compara y las lee con decodificadores de verdad);
   .github/kindle-pantalla.js, sección 13, guarda su huella.
   Decisión 066 (docs/decisiones/066-qr-con-arte.md) */

var KQR_DATOS_ = [0, 9, 16, 26, 36, 46, 60, 66, 86, 100, 122];      // bytes de datos por versión (corrección H)
var KQR_EC_ = [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28];          // bytes de corrección por bloque
var KQR_BLOQUES_ = [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8];              // bloques por versión
var KQR_ALINEAR_ = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

/* GF(256) con el polinomio 0x11D: tablas de exponente y logaritmo. */
var KQR_EXP_ = null, KQR_LOG_ = null;
function kqrTablas_() {
  if (KQR_EXP_) return;
  KQR_EXP_ = []; KQR_LOG_ = [];
  var x = 1;
  for (var i = 0; i < 255; i++) { KQR_EXP_[i] = x; KQR_LOG_[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (var j = 255; j < 512; j++) KQR_EXP_[j] = KQR_EXP_[j - 255];
}
function kqrMul_(a, b) { return a && b ? KQR_EXP_[KQR_LOG_[a] + KQR_LOG_[b]] : 0; }
/* Los n bytes de corrección de un bloque (el resto de datos · x^n entre el polinomio generador). */
function kqrCorreccion_(datos, n) {
  kqrTablas_();
  var gen = [1];
  for (var i = 0; i < n; i++) {   // (x - α^0)(x - α^1)…(x - α^(n-1))
    var sig = new Array(gen.length + 1).fill(0);
    for (var j = 0; j < gen.length; j++) { sig[j] ^= gen[j]; sig[j + 1] ^= kqrMul_(gen[j], KQR_EXP_[i]); }
    gen = sig;
  }
  var r = new Array(n).fill(0);
  datos.forEach(function (b) {
    var f = b ^ r[0]; r.shift(); r.push(0);
    for (var k = 0; k < n; k++) r[k] ^= kqrMul_(gen[k + 1], f);
  });
  return r;
}
/* Texto → bytes UTF-8. */
function kqrUtf8_(s) {
  var b = [], t = unescape(encodeURIComponent(String(s)));
  for (var i = 0; i < t.length; i++) b.push(t.charCodeAt(i));
  return b;
}
/* Los bytes ya listos para poner (datos y corrección intercalados por bloque) y la versión. */
function kqrCodigos_(bytes) {
  var v = 1;
  while (v <= 10 && 4 + (v <= 9 ? 8 : 16) + 8 * bytes.length > KQR_DATOS_[v] * 8) v++;
  if (v > 10) throw new Error('El texto del QR es muy largo (más de 119 bytes con corrección H).');
  var bits = [], pon = function (x, n) { for (var i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
  pon(4, 4); pon(bytes.length, v <= 9 ? 8 : 16); bytes.forEach(function (b) { pon(b, 8); });
  var cap = KQR_DATOS_[v] * 8;
  pon(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  var datos = [];
  for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var k = 0; k < 8; k++) x = (x << 1) | bits[i + k]; datos.push(x); }
  for (var p = 0; datos.length < KQR_DATOS_[v]; p++) datos.push(p % 2 ? 0x11 : 0xEC);
  /* Bloques: los primeros con floor(datos / bloques) bytes y los últimos con uno más. */
  var nb = KQR_BLOQUES_[v], corto = Math.floor(KQR_DATOS_[v] / nb), largos = KQR_DATOS_[v] % nb, bloques = [], pos = 0;
  for (var b = 0; b < nb; b++) { var tam = corto + (b >= nb - largos ? 1 : 0); bloques.push(datos.slice(pos, pos + tam)); pos += tam; }
  var ec = bloques.map(function (bl) { return kqrCorreccion_(bl, KQR_EC_[v]); }), out = [];
  for (var c = 0; c <= corto; c++) bloques.forEach(function (bl) { if (c < bl.length) out.push(bl[c]); });
  for (var e = 0; e < KQR_EC_[v]; e++) ec.forEach(function (x) { out.push(x[e]); });
  return { v: v, codigos: out };
}
/* La matriz del QR de un texto: filas de 0 (claro) y 1 (oscuro), sin el margen blanco (que pone quien dibuja: 4 módulos). */
function kqrMatriz_(texto) {
  var cod = kqrCodigos_(kqrUtf8_(texto)), v = cod.v, n = 17 + 4 * v, m = [], fn = [];
  for (var y = 0; y < n; y++) { m.push(new Array(n).fill(0)); fn.push(new Array(n).fill(false)); }
  var poner = function (x, y, osc) { m[y][x] = osc ? 1 : 0; fn[y][x] = true; };
  /* Patrones fijos: tiempo, buscadores (con su separador), alineación, formato y versión. */
  for (var i = 0; i < n; i++) { poner(6, i, i % 2 === 0); poner(i, 6, i % 2 === 0); }
  var buscador = function (cx, cy) {
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
      var d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
      if (x >= 0 && x < n && y >= 0 && y < n) poner(x, y, d !== 2 && d !== 4);
    }
  };
  buscador(3, 3); buscador(n - 4, 3); buscador(3, n - 4);
  var al = KQR_ALINEAR_[v];
  al.forEach(function (a, ia) { al.forEach(function (b, ib) {
    if ((ia === 0 && ib === 0) || (ia === 0 && ib === al.length - 1) || (ia === al.length - 1 && ib === 0)) return;
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) poner(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }); });
  var formato = function (mascara) {
    var dat = (2 << 3) | mascara, r = dat;   // corrección H = 10
    for (var k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    var bits = ((dat << 10) | r) ^ 0x5412, bit = function (j) { return (bits >>> j) & 1; };
    for (var j = 0; j <= 5; j++) poner(8, j, bit(j));
    poner(8, 7, bit(6)); poner(8, 8, bit(7)); poner(7, 8, bit(8));
    for (var j2 = 9; j2 < 15; j2++) poner(14 - j2, 8, bit(j2));
    for (var j3 = 0; j3 < 8; j3++) poner(n - 1 - j3, 8, bit(j3));
    for (var j4 = 8; j4 < 15; j4++) poner(8, n - 15 + j4, bit(j4));
    poner(8, n - 8, 1);   // el módulo oscuro de siempre
  };
  formato(0);
  if (v >= 7) {
    var rv = v; for (var k = 0; k < 12; k++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
    var bv = (v << 12) | rv;
    for (var q = 0; q < 18; q++) { var bb = (bv >>> q) & 1, a1 = n - 11 + q % 3, b1 = Math.floor(q / 3); poner(a1, b1, bb); poner(b1, a1, bb); }
  }
  /* Los datos en zigzag, de abajo a la derecha, de a dos columnas (saltando la 6). */
  var datos = cod.codigos, ib2 = 0;
  for (var der = n - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (var vert = 0; vert < n; vert++) for (var jj = 0; jj < 2; jj++) {
      var x = der - jj, sube = ((der + 1) & 2) === 0, yy = sube ? n - 1 - vert : vert;
      if (!fn[yy][x]) { m[yy][x] = ib2 < datos.length * 8 ? (datos[ib2 >>> 3] >>> (7 - (ib2 & 7))) & 1 : 0; ib2++; }
    }
  }
  /* La máscara: primero las que no dejan un falso buscador entre los datos (kqrFalsos_); entre esas, la de menos penalidad. */
  var invierte = function (mk, x, y) {
    switch (mk) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return (x * y) % 2 + (x * y) % 3 === 0;
      case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
      default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
    }
  };
  var aplicar = function (mk) { for (var y2 = 0; y2 < n; y2++) for (var x2 = 0; x2 < n; x2++) if (!fn[y2][x2] && invierte(mk, x2, y2)) m[y2][x2] ^= 1; };
  var mejor = 0, menor = Infinity, menosFalsos = Infinity;
  for (var mk = 0; mk < 8; mk++) {
    aplicar(mk); formato(mk);
    var fal = kqrFalsos_(m), pen = kqrPenalidad_(m);
    if (fal < menosFalsos || (fal === menosFalsos && pen < menor)) { menosFalsos = fal; menor = pen; mejor = mk; }
    aplicar(mk);   // se deshace (XOR)
  }
  aplicar(mejor); formato(mejor);
  return m;
}
/* Los falsos buscadores que traen los datos de una matriz: oscuro-claro-oscuro-claro-oscuro en proporción 1:1:3:1:1 (con
   la holgura de los lectores) en una fila, confirmado en su columna y otra vez en su fila, fuera de los tres de verdad.
   Con uno de esos, un lector viejo (ZXing) elige mal los tres buscadores y no lee ni el QR liso. → cuántos.
   Igual que falsosPropios de js/sa-qr.js (el check compara las dos matrices). */
function kqrFalsos_(m) {
  var n = m.length, g = function (x, y) { return x >= 0 && y >= 0 && x < n && y < n && m[y][x] ? 1 : 0; };
  var cumple = function (c) { var t = c[0] + c[1] + c[2] + c[3] + c[4], u = t / 7, h = u / 2; return Math.abs(u - c[0]) < h && Math.abs(u - c[1]) < h && Math.abs(3 * u - c[2]) < 3 * h && Math.abs(u - c[3]) < h && Math.abs(u - c[4]) < h ? t : 0; };
  var cruza = function (x, y, dx, dy, tope, total) {   // desde (x, y) oscuro, a lo largo de (dx, dy): los cinco tramos → su centro, o -1
    var c = [0, 0, 0, 0, 0], i = 0, j = 1, lim = n + 2;
    while (g(x - i * dx, y - i * dy)) { c[2]++; i++; }
    while (!g(x - i * dx, y - i * dy) && c[1] <= tope && i < lim) { c[1]++; i++; } if (c[1] > tope || i >= lim) return -1;
    while (g(x - i * dx, y - i * dy) && c[0] <= tope) { c[0]++; i++; } if (c[0] > tope) return -1;
    while (g(x + j * dx, y + j * dy)) { c[2]++; j++; }
    while (!g(x + j * dx, y + j * dy) && c[3] < tope && j < lim) { c[3]++; j++; } if (c[3] >= tope || j >= lim) return -1;
    while (g(x + j * dx, y + j * dy) && c[4] < tope) { c[4]++; j++; } if (c[4] >= tope) return -1;
    var t = c[0] + c[1] + c[2] + c[3] + c[4];
    return 5 * Math.abs(t - total) >= 2 * total || !cumple(c) ? -1 : (dx ? x : y) + j - c[4] - c[3] - c[2] / 2;
  };
  var cuantos = 0;
  for (var y = 0; y < n; y++) {
    var x = 0;
    while (x < n) {
      if (!g(x, y)) { x++; continue; }
      var c = [0, 0, 0, 0, 0], k = x, st = 0, ini = x;
      for (; st < 5; st++) { var osc = st % 2 === 0 ? 1 : 0; while (k < n && g(k, y) === osc) { c[st]++; k++; } if (!c[st]) break; }
      while (x < n && g(x, y)) x++;   // el próximo intento empieza en el oscuro siguiente
      var t = st === 5 ? cumple(c) : 0; if (!t) continue;
      var cx = Math.floor(ini + c[0] + c[1] + c[2] / 2), cy = cruza(cx, y, 0, 1, c[2], t); if (cy < 0) continue;
      var cx2 = cruza(cx, Math.floor(cy), 1, 0, c[2], t); if (cx2 < 0) continue;
      if ((Math.abs(cx2 - 3.5) < 3 || Math.abs(cx2 - n + 3.5) < 3) && (Math.abs(cy - 3.5) < 3 || Math.abs(cy - n + 3.5) < 3) && !(cx2 > n / 2 && cy > n / 2)) continue;   // los tres de verdad
      cuantos++;
    }
  }
  return cuantos;
}
/* La penalidad de la norma: rachas de 5 o más, cuadros de 2 × 2, el patrón 1011101 con 4 claros al lado y el
   equilibrio entre oscuros y claros. */
function kqrPenalidad_(m) {
  var n = m.length, p = 0, oscuros = 0;
  var linea = function (get) {
    var racha = 1, s = '';
    for (var i = 0; i < n; i++) {
      s += get(i);
      if (i && get(i) === get(i - 1)) racha++; else { if (racha >= 5) p += racha - 2; racha = 1; }
    }
    if (racha >= 5) p += racha - 2;
    var a = s.indexOf('10111010000'), b = s.indexOf('00001011101');
    while (a >= 0) { p += 40; a = s.indexOf('10111010000', a + 1); }
    while (b >= 0) { p += 40; b = s.indexOf('00001011101', b + 1); }
  };
  for (var y = 0; y < n; y++) { (function (yy) { linea(function (i) { return m[yy][i]; }); })(y); }
  for (var x = 0; x < n; x++) { (function (xx) { linea(function (i) { return m[i][xx]; }); })(x); }
  for (var y2 = 0; y2 < n; y2++) for (var x2 = 0; x2 < n; x2++) {
    oscuros += m[y2][x2];
    if (y2 < n - 1 && x2 < n - 1 && m[y2][x2] === m[y2][x2 + 1] && m[y2][x2] === m[y2 + 1][x2] && m[y2][x2] === m[y2 + 1][x2 + 1]) p += 3;
  }
  return p + 10 * Math.floor(Math.abs(oscuros * 100 / (n * n) - 50) / 5);
}

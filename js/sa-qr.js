/* SAQR · TODOS NUESTROS QR LLEVAN ARTE (Juan, 16-dic-2026; Decisión 066 (docs/decisiones/066-qr-con-arte.md))
   Juan: «todos nuestros QR codes, cuando necesitemos usar uno, que sea con arte… que no tenga nada de derechos de autor».
   Eligió la obra en medios tonos y pidió: «que siempre sean artes distintos», que el arte se aprecie más y «asegurarnos
   que el código QR funcione con la imagen».
   La ÚNICA función de la web para dibujar un QR nuestro (el Kindle tiene la suya: kbQr_ en apps-script). No carga nada
   de afuera: arma la matriz (ISO/IEC 18004, modo byte, corrección H ≈ 30 %, versiones 1 a 10) y la pinta píxel a píxel.
   · El arte: una obra de dominio público (CC0) del Art Institute of Chicago, de arte/qr/ (su lista y sus créditos:
     arte/qr/obras.json y arte/qr/CREDITOS.md). Va ENTERA y a toda resolución debajo; cada módulo de datos es un punto
     chico (oscuro o claro según el bit). Los tres buscadores, los de alineación, las líneas de tiempo y el formato van firmes.
   · Garantía de lectura, en tres capas:
       1. diseño (saContraste_): por módulo se mide el arte de alrededor contra el umbral con que un lector separa claro de
          oscuro; si el punto solo no alcanza el margen, se le pone un halo (el arte se tiñe hacia el tono del punto) con la
          fuerza justa. Donde el arte ya da el contraste, no hay halo. Si los módulos quedan chicos en pantalla, el punto
          crece solo hasta el módulo entero (la «fuerza»): un QR chico nunca es frágil.
       2. revisión (.github/qr-arte.js, en GitHub): cada obra, con textos de varias versiones, leída con dos decodificadores
          de verdad a 120, 200 y 360 px, en color, en 16 grises, con desenfoque y girada.
       3. al dibujar (SAQR.dibujar): lee lo que pintó (saLeer_: umbral local y el centro de cada módulo, nítido y
          desenfocado; y el lector del navegador, BarcodeDetector, si existe). Si no se lee, pasa a la obra siguiente y, al
          final, al estilo de más contraste. Nunca muestra un QR que no leyó.
   · Rotación: cada QR sale con una obra distinta a la anterior (una bolsa barajada que se gasta entera antes de repetir).
   Los códigos que NO son nuestros (boletos, pases de abordar, tarjetas) no pasan por aquí: se muestran exactos.
   Uso:  SAQR.dibujar(elemento, texto, { lado: 280 }).then(function (r) { r.credito, r.obra, r.estilo }) */
(function (G) {
  'use strict';

  /* ══ 1 · La matriz (igual que kqrMatriz_ de apps-script/kindleqr.js: el check compara las dos) ══ */
  /* Corrección H (≈ 30 %): la de todos nuestros QR, hasta 119 bytes. Un texto más largo (hasta 213 bytes) va con
     corrección M y SIN arte (estilo de más contraste): el arte solo va donde sobra corrección. */
  var NIVEL = {
    H: { bits: 2, datos: [0, 9, 16, 26, 36, 46, 60, 66, 86, 100, 122], ec: [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28], bloques: [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8] },
    M: { bits: 0, datos: [0, 16, 28, 44, 64, 86, 108, 124, 154, 182, 216], ec: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], bloques: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5] }
  };
  var ALINEAR = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var EXP = [], LOG = [];
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; } for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255]; })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function correccion(datos, n) {
    var gen = [1], i, j;
    for (i = 0; i < n; i++) { var sig = new Array(gen.length + 1).fill(0); for (j = 0; j < gen.length; j++) { sig[j] ^= gen[j]; sig[j + 1] ^= mul(gen[j], EXP[i]); } gen = sig; }
    var r = new Array(n).fill(0);
    datos.forEach(function (b) { var f = b ^ r[0]; r.shift(); r.push(0); for (var k = 0; k < n; k++) r[k] ^= mul(gen[k + 1], f); });
    return r;
  }
  function utf8(s) { var b = [], t = unescape(encodeURIComponent(String(s))); for (var i = 0; i < t.length; i++) b.push(t.charCodeAt(i)); return b; }
  function codigos(bytes) {
    var v = 1, nv = 'H', cabe = function (t) { v = 1; while (v <= 10 && 4 + (v <= 9 ? 8 : 16) + 8 * bytes.length > t.datos[v] * 8) v++; return v <= 10; };
    if (!cabe(NIVEL.H)) { nv = 'M'; if (!cabe(NIVEL.M)) throw new Error('El texto del QR es muy largo (más de 213 bytes).'); }
    var DATOS = NIVEL[nv].datos, EC = NIVEL[nv].ec, BLOQUES = NIVEL[nv].bloques;
    var bits = [], pon = function (x, n) { for (var i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
    pon(4, 4); pon(bytes.length, v <= 9 ? 8 : 16); bytes.forEach(function (b) { pon(b, 8); });
    pon(0, Math.min(4, DATOS[v] * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var datos = [];
    for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var k = 0; k < 8; k++) x = (x << 1) | bits[i + k]; datos.push(x); }
    for (var p = 0; datos.length < DATOS[v]; p++) datos.push(p % 2 ? 0x11 : 0xEC);
    var nb = BLOQUES[v], corto = Math.floor(DATOS[v] / nb), largos = DATOS[v] % nb, bl = [], pos = 0;
    for (var b = 0; b < nb; b++) { var tam = corto + (b >= nb - largos ? 1 : 0); bl.push(datos.slice(pos, pos + tam)); pos += tam; }
    var ec = bl.map(function (x) { return correccion(x, EC[v]); }), out = [];
    for (var c = 0; c <= corto; c++) bl.forEach(function (x) { if (c < x.length) out.push(x[c]); });
    for (var e = 0; e < EC[v]; e++) ec.forEach(function (x) { out.push(x[e]); });
    return { v: v, codigos: out, nivel: nv };
  }
  /* tipo de cada módulo: 0 datos · 1 buscador (con su separador) · 2 alineación · 3 tiempo · 4 formato o versión.
     La máscara (las 8 son válidas para cualquier lector): primero las que NO dejan un falso buscador entre los datos
     (falsosPropios) y, entre esas, la de menos penalidad de la norma. puesto = 0 (o nada): la mejor (la misma que
     kqrMatriz_). puesto = 1, 2…: la siguiente (SAQR cambia de máscara si con el arte aparece un falso buscador). */
  function matriz(texto, puesto) {
    var cod = codigos(utf8(texto)), v = cod.v, n = 17 + 4 * v, m = [], tipo = [], y, x;
    for (y = 0; y < n; y++) { m.push(new Array(n).fill(0)); tipo.push(new Array(n).fill(-1)); }
    var poner = function (px, py, osc, t) { m[py][px] = osc ? 1 : 0; tipo[py][px] = t; };
    for (var i = 0; i < n; i++) { poner(6, i, i % 2 === 0, 3); poner(i, 6, i % 2 === 0, 3); }
    var buscador = function (cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), bx = cx + dx, by = cy + dy;
        if (bx >= 0 && bx < n && by >= 0 && by < n) poner(bx, by, d !== 2 && d !== 4, 1);
      }
    };
    buscador(3, 3); buscador(n - 4, 3); buscador(3, n - 4);
    alineaciones(v, function (a, b) { for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) poner(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1, 2); });
    var formato = function (mascara) {
      var dat = (NIVEL[cod.nivel].bits << 3) | mascara, r = dat;   // corrección H = 10 · M = 00
      for (var k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bits = ((dat << 10) | r) ^ 0x5412, bit = function (j) { return (bits >>> j) & 1; };
      for (var j = 0; j <= 5; j++) poner(8, j, bit(j), 4);
      poner(8, 7, bit(6), 4); poner(8, 8, bit(7), 4); poner(7, 8, bit(8), 4);
      for (var j2 = 9; j2 < 15; j2++) poner(14 - j2, 8, bit(j2), 4);
      for (var j3 = 0; j3 < 8; j3++) poner(n - 1 - j3, 8, bit(j3), 4);
      for (var j4 = 8; j4 < 15; j4++) poner(8, n - 15 + j4, bit(j4), 4);
      poner(8, n - 8, 1, 4);
    };
    formato(0);
    if (v >= 7) {
      var rv = v; for (var k = 0; k < 12; k++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
      var bv = (v << 12) | rv;
      for (var q = 0; q < 18; q++) { var bb = (bv >>> q) & 1, a1 = n - 11 + q % 3, b1 = Math.floor(q / 3); poner(a1, b1, bb, 4); poner(b1, a1, bb, 4); }
    }
    var datos = cod.codigos, ib = 0;
    for (var der = n - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (var vert = 0; vert < n; vert++) for (var jj = 0; jj < 2; jj++) {
        var xx = der - jj, sube = ((der + 1) & 2) === 0, yy = sube ? n - 1 - vert : vert;
        if (tipo[yy][xx] < 0) { m[yy][xx] = ib < datos.length * 8 ? (datos[ib >>> 3] >>> (7 - (ib & 7))) & 1 : 0; ib++; }
      }
    }
    var invierte = function (mk, ax, ay) {
      switch (mk) {
        case 0: return (ax + ay) % 2 === 0; case 1: return ay % 2 === 0; case 2: return ax % 3 === 0; case 3: return (ax + ay) % 3 === 0;
        case 4: return (Math.floor(ax / 3) + Math.floor(ay / 2)) % 2 === 0; case 5: return (ax * ay) % 2 + (ax * ay) % 3 === 0;
        case 6: return ((ax * ay) % 2 + (ax * ay) % 3) % 2 === 0; default: return ((ax + ay) % 2 + (ax * ay) % 3) % 2 === 0;
      }
    };
    var aplicar = function (mk) { for (var y2 = 0; y2 < n; y2++) for (var x2 = 0; x2 < n; x2++) if (tipo[y2][x2] < 0 && invierte(mk, x2, y2)) m[y2][x2] ^= 1; };
    var orden = [];
    for (var mk = 0; mk < 8; mk++) { aplicar(mk); formato(mk); orden.push([falsosPropios(m), penalidad(m), mk]); aplicar(mk); }
    orden.sort(function (p1, p2) { return p1[0] - p2[0] || p1[1] - p2[1] || p1[2] - p2[2]; });
    var mejor = orden[Math.max(0, Math.min(7, puesto || 0))][2];
    aplicar(mejor); formato(mejor);
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (tipo[y][x] < 0) tipo[y][x] = 0;
    return { m: m, tipo: tipo, n: n, v: v, mascara: mejor, texto: String(texto), correccion: cod.nivel };
  }
  /* Los falsos buscadores que traen los datos de una matriz: oscuro-claro-oscuro-claro-oscuro en proporción 1:1:3:1:1
     (con la holgura de los lectores) en una fila, confirmado en su columna y otra vez en su fila, fuera de los tres de
     verdad. Con uno de esos, un lector viejo (ZXing) elige mal los tres buscadores y no lee ni el QR liso. → cuántos */
  function falsosPropios(m) {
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
  function alineaciones(v, f) {
    var al = ALINEAR[v];
    al.forEach(function (a, ia) { al.forEach(function (b, ib) {
      if ((ia === 0 && ib === 0) || (ia === 0 && ib === al.length - 1) || (ia === al.length - 1 && ib === 0)) return;
      f(a, b);
    }); });
  }
  function penalidad(m) {
    var n = m.length, p = 0, osc = 0;
    var linea = function (get) {
      var racha = 1, s = '';
      for (var i = 0; i < n; i++) { s += get(i); if (i && get(i) === get(i - 1)) racha++; else { if (racha >= 5) p += racha - 2; racha = 1; } }
      if (racha >= 5) p += racha - 2;
      var a = s.indexOf('10111010000'), b = s.indexOf('00001011101');
      while (a >= 0) { p += 40; a = s.indexOf('10111010000', a + 1); }
      while (b >= 0) { p += 40; b = s.indexOf('00001011101', b + 1); }
    };
    for (var y = 0; y < n; y++) (function (yy) { linea(function (i) { return m[yy][i]; }); })(y);
    for (var x = 0; x < n; x++) (function (xx) { linea(function (i) { return m[i][xx]; }); })(x);
    for (var y2 = 0; y2 < n; y2++) for (var x2 = 0; x2 < n; x2++) {
      osc += m[y2][x2];
      if (y2 < n - 1 && x2 < n - 1 && m[y2][x2] === m[y2][x2 + 1] && m[y2][x2] === m[y2 + 1][x2] && m[y2][x2] === m[y2 + 1][x2 + 1]) p += 3;
    }
    return p + 10 * Math.floor(Math.abs(osc * 100 / (n * n) - 50) / 5);
  }

  /* ══ 2 · Las obras (copia de arte/qr/obras.json: el check revisa que sean iguales) ══
     Todas con is_public_domain: true en api.artic.edu (CC0). «nivel» es el escalón de PASOS que dejó ver más arte y todavía
     se leyó en todas las pruebas, más uno de margen. tinta y luz: el tono más oscuro y el más claro de la propia obra. */
  /* OBRAS-INICIO */
  var OBRAS = [
    {"id":"ola","titulo":"La gran ola de Kanagawa","artista":"Katsushika Hokusai","anio":"1830/33","archivo":"ola.jpg","tinta":[12,19,27],"luz":[251,248,244],"nivel":1,"kindle":true},
    {"id":"grande-jatte","titulo":"Tarde de domingo en la isla de la Grande Jatte","artista":"Georges Seurat","anio":"1884–86","archivo":"grande-jatte.jpg","tinta":[17,18,18],"luz":[249,249,247],"nivel":1,"kindle":false},
    {"id":"dormitorio","titulo":"El dormitorio","artista":"Vincent van Gogh","anio":"1889","archivo":"dormitorio.jpg","tinta":[21,18,12],"luz":[249,249,248],"nivel":1,"kindle":true},
    {"id":"autorretrato","titulo":"Autorretrato","artista":"Vincent van Gogh","anio":"1887","archivo":"autorretrato.jpg","tinta":[20,17,17],"luz":[250,248,246],"nivel":3,"kindle":false},
    {"id":"nenufares","titulo":"Nenúfares","artista":"Claude Monet","anio":"1906","archivo":"nenufares.jpg","tinta":[11,20,23],"luz":[248,249,249],"nivel":1,"kindle":false},
    {"id":"almiares","titulo":"Almiares (fin del verano)","artista":"Claude Monet","anio":"1890–91","archivo":"almiares.jpg","tinta":[19,18,15],"luz":[249,249,247],"nivel":1,"kindle":false},
    {"id":"paris-lluvia","titulo":"Calle de París, día lluvioso","artista":"Gustave Caillebotte","anio":"1877","archivo":"paris-lluvia.jpg","tinta":[14,19,23],"luz":[249,249,247],"nivel":2,"kindle":false},
    {"id":"dos-hermanas","titulo":"Dos hermanas (En la terraza)","artista":"Pierre-Auguste Renoir","anio":"1881","archivo":"dos-hermanas.jpg","tinta":[15,17,26],"luz":[249,249,248],"nivel":2,"kindle":false},
    {"id":"manzanas","titulo":"La canasta de manzanas","artista":"Paul Cézanne","anio":"c. 1893","archivo":"manzanas.jpg","tinta":[18,18,16],"luz":[249,249,247],"nivel":1,"kindle":true},
    {"id":"bano","titulo":"El baño de la niña","artista":"Mary Cassatt","anio":"1893","archivo":"bano.jpg","tinta":[20,16,19],"luz":[249,249,249],"nivel":1,"kindle":false},
    {"id":"dia-del-dios","titulo":"Mahana no atua (Día del dios)","artista":"Paul Gauguin","anio":"1894","archivo":"dia-del-dios.jpg","tinta":[9,21,26],"luz":[249,249,247],"nivel":1,"kindle":false},
    {"id":"improvisacion","titulo":"Improvisación n.º 30 (Cañones)","artista":"Vasili Kandinsky","anio":"1913","archivo":"improvisacion.jpg","tinta":[16,18,22],"luz":[250,248,247],"nivel":1,"kindle":false},
    {"id":"playa","titulo":"La playa de Sainte-Adresse","artista":"Claude Monet","anio":"1867","archivo":"playa.jpg","tinta":[17,18,19],"luz":[249,249,248],"nivel":1,"kindle":false},
    {"id":"marsella","titulo":"La bahía de Marsella vista desde L’Estaque","artista":"Paul Cézanne","anio":"c. 1885","archivo":"marsella.jpg","tinta":[14,19,21],"luz":[248,249,248],"nivel":1,"kindle":false},
    {"id":"fuji","titulo":"Tormenta bajo la cumbre","artista":"Katsushika Hokusai","anio":"c. 1830/33","archivo":"fuji.jpg","tinta":[19,18,16],"luz":[249,249,247],"nivel":3,"kindle":false},
    {"id":"aguacero","titulo":"Aguacero repentino sobre el puente Shin-Ohashi","artista":"Utagawa Hiroshige","anio":"1857","archivo":"aguacero.jpg","tinta":[18,18,18],"luz":[251,248,246],"nivel":1,"kindle":true},
    {"id":"ciruelos","titulo":"Jardín de ciruelos en Kameido","artista":"Utagawa Hiroshige","anio":"1857","archivo":"ciruelos.jpg","tinta":[19,18,16],"luz":[252,248,244],"nivel":1,"kindle":true},
    {"id":"acrobatas","titulo":"Acróbatas en el Circo Fernando","artista":"Pierre-Auguste Renoir","anio":"1879","archivo":"acrobatas.jpg","tinta":[19,18,15],"luz":[250,249,246],"nivel":1,"kindle":true}
  ];
  /* OBRAS-FIN */
  /* Los escalones, de más arte (0) a más firme: r = radio del punto (en módulos) · mg = margen contra el umbral ·
     des = cuánto puede correrse la mirada del lector del centro del módulo (en módulos) */
  var PASOS = [{ r: 0.15, mg: 0.04, des: 0 }, { r: 0.16, mg: 0.06, des: 0.06 }, { r: 0.17, mg: 0.08, des: 0.10 }, { r: 0.18, mg: 0.10, des: 0.14 }, { r: 0.20, mg: 0.12, des: 0.18 },
    { r: 0.22, mg: 0.14, des: 0.22 }, { r: 0.24, mg: 0.17, des: 0.26 }, { r: 0.27, mg: 0.20, des: 0.30 }, { r: 0.30, mg: 0.24, des: 0.34 }, { r: 0.34, mg: 0.28, des: 0.38 }];
  var MARGEN = 4;                     // módulos de zona silenciosa, siempre clara
  var PAPEL = [250, 248, 246];        // #FAF8F6
  var FIJO = { sig: 0.34, tlo: 0.30, thi: 0.70, zlo: 0.34, zhi: 0.66, yd: 0.07, yl: 0.97, velo: 0.84, s0: 4.4, s1: 2.0, minimo: 2.5, rf: 0.47 };
  var SOBRIA = { id: 'sobrio', titulo: 'Más contraste', tinta: [38, 38, 42], luz: [255, 255, 255], nivel: PASOS.length - 1 };

  function lum(r, g, b) { return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function suave(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  /* El arte, llevado a lado × lado px: promedio de área al achicar, bilineal al agrandar. Devuelve Float32 RGB. */
  function saEscalar_(arte, lado) {
    var out = new Float32Array(lado * lado * 3), w = arte.w, h = arte.h, d = arte.d, c = Math.min(w, h), x0 = (w - c) / 2, y0 = (h - c) / 2, k = c / lado;
    var x, y, o = 0;
    if (k > 1) {
      for (y = 0; y < lado; y++) {
        var ya = y0 + y * k, yb = y0 + (y + 1) * k;
        for (x = 0; x < lado; x++) {
          var xa = x0 + x * k, xb = x0 + (x + 1) * k, r = 0, g = 0, b = 0, t = 0;
          for (var sy = Math.floor(ya); sy < yb; sy++) {
            var py = Math.min(sy + 1, yb) - Math.max(sy, ya); if (py <= 0) continue;
            for (var sx = Math.floor(xa); sx < xb; sx++) {
              var pe = (Math.min(sx + 1, xb) - Math.max(sx, xa)) * py; if (pe <= 0) continue;
              var i = (Math.min(sy, h - 1) * w + Math.min(sx, w - 1)) * 4; r += d[i] * pe; g += d[i + 1] * pe; b += d[i + 2] * pe; t += pe;
            }
          }
          out[o++] = r / t; out[o++] = g / t; out[o++] = b / t;
        }
      }
    } else {
      for (y = 0; y < lado; y++) {
        var fy = Math.max(0, Math.min(h - 1, y0 + (y + 0.5) * k - 0.5)), iy = Math.min(h - 2, Math.floor(fy)), ty = fy - iy; if (iy < 0) { iy = 0; ty = 0; }
        for (x = 0; x < lado; x++) {
          var fx = Math.max(0, Math.min(w - 1, x0 + (x + 0.5) * k - 0.5)), ix = Math.min(w - 2, Math.floor(fx)), tx = fx - ix; if (ix < 0) { ix = 0; tx = 0; }
          var a = (iy * w + ix) * 4, a2 = a + 4, a3 = a + w * 4, a4 = a3 + 4;
          for (var ch = 0; ch < 3; ch++) out[o++] = (d[a + ch] * (1 - tx) + d[a2 + ch] * tx) * (1 - ty) + (d[a3 + ch] * (1 - tx) + d[a4 + ch] * tx) * ty;
        }
      }
    }
    return out;
  }

  /* El promedio del arte en cada módulo (luminancia 0 a 1) */
  function saModulos_(M, art, lado, s) {
    var n = M.n, a = new Float32Array(n * n), i;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var t = 0;
      for (var py = y * s; py < (y + 1) * s; py++) for (var px = x * s; px < (x + 1) * s; px++) { i = (py * lado + px) * 3; t += lum(art[i], art[i + 1], art[i + 2]); }
      a[y * n + x] = t / (s * s);
    }
    return a;
  }
  /* Lo que un lector ve en cada módulo, con MARGEN + 6 módulos de papel alrededor: el arte con sus puntos (tira un poco al
     medio), los patrones firmes y, afuera, la zona silenciosa. Devuelve la tabla sumada (para promediar ventanas rápido). */
  function saVista_(M, a) {
    var n = M.n, Q = MARGEN + 6, N2 = n + 2 * Q, papel = lum(PAPEL[0], PAPEL[1], PAPEL[2]), I = new Float64Array((N2 + 1) * (N2 + 1));
    for (var y = 0; y < N2; y++) {
      var fila = 0;
      for (var x = 0; x < N2; x++) {
        var mx = x - Q, my = y - Q, val = papel;
        if (mx >= 0 && my >= 0 && mx < n && my < n) { var tp = M.tipo[my][mx], av = a[my * n + mx]; val = tp === 0 ? 0.8 * av + 0.1 : M.m[my][mx] ? FIJO.yd : av + (1 - av) * FIJO.velo; }
        fila += val; I[(y + 1) * (N2 + 1) + x + 1] = I[y * (N2 + 1) + x + 1] + fila;
      }
    }
    return function (cx, cy, h) { cx += Q; cy += Q; var x0 = Math.max(0, cx - h), y0 = Math.max(0, cy - h), x1 = Math.min(N2, cx + h + 1), y1 = Math.min(N2, cy + h + 1); return (I[y1 * (N2 + 1) + x1] - I[y0 * (N2 + 1) + x1] - I[y1 * (N2 + 1) + x0] + I[y0 * (N2 + 1) + x0]) / ((x1 - x0) * (y1 - y0)); };
  }
  /* Tono por zonas: un lector separa claro de oscuro con el promedio de la zona; si la zona entera es muy clara o muy
     oscura, ese promedio se va a un extremo y los claros (o los oscuros) se le adelgazan con el menor desenfoque: los
     buscadores dejan de verse. Por eso el arte se oscurece o se aclara SUAVE y por zonas (nunca el detalle) hasta que el
     promedio de cada zona de 7 × 7 módulos quede entre FIJO.zlo y FIJO.zhi. Cambia art en su lugar. */
  function saTono_(M, art, lado, s) {
    var n = M.n, a = saModulos_(M, art, lado, s), kd = new Float32Array(n * n).fill(1), kl = new Float32Array(n * n).fill(1), i, x, y, vez;
    for (vez = 0; vez < 3; vez++) {
      var b = new Float32Array(n * n);
      for (i = 0; i < n * n; i++) b[i] = 1 - (1 - a[i] * kd[i]) * kl[i];
      var caja = saVista_(M, b), cambio = false;
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        var z = caja(x, y, 3); i = y * n + x;
        if (z > FIJO.zhi) { kd[i] *= Math.max(0.5, 1 - (z - FIJO.zhi) / Math.max(0.05, 0.8 * b[i])); cambio = true; }
        else if (z < FIJO.zlo) { kl[i] *= Math.max(0.5, 1 - (FIJO.zlo - z) / Math.max(0.05, 0.8 * (1 - b[i]))); cambio = true; }
      }
      if (!cambio) break;
    }
    /* suaviza las ganancias (3 × 3) y las aplica interpoladas entre centros de módulo */
    var sua = function (k) { var o = new Float32Array(n * n); for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) { var t = 0, c = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var ax = xx + dx, ay = yy + dy; if (ax >= 0 && ay >= 0 && ax < n && ay < n) { t += k[ay * n + ax]; c++; } } o[yy * n + xx] = t / c; } return o; };
    kd = sua(kd); kl = sua(kl);
    var toca = false; for (i = 0; i < n * n; i++) if (kd[i] < 0.995 || kl[i] < 0.995) { toca = true; break; }
    if (!toca) return;
    for (var py = 0; py < lado; py++) {
      var fy = Math.max(0, Math.min(n - 1, (py + 0.5) / s - 0.5)), iy = Math.min(n - 2, Math.floor(fy)), ty = fy - iy;
      for (var px = 0; px < lado; px++) {
        var fx = Math.max(0, Math.min(n - 1, (px + 0.5) / s - 0.5)), ix = Math.min(n - 2, Math.floor(fx)), tx = fx - ix, p = iy * n + ix;
        var d = (kd[p] * (1 - tx) + kd[p + 1] * tx) * (1 - ty) + (kd[p + n] * (1 - tx) + kd[p + n + 1] * tx) * ty;
        var l = (kl[p] * (1 - tx) + kl[p + 1] * tx) * (1 - ty) + (kl[p + n] * (1 - tx) + kl[p + n + 1] * tx) * ty, o = (py * lado + px) * 3;
        art[o] = 255 - (255 - art[o] * d) * l; art[o + 1] = 255 - (255 - art[o + 1] * d) * l; art[o + 2] = 255 - (255 - art[o + 2] * d) * l;
      }
    }
  }

  /* La regla de contraste: la fuerza del halo de cada módulo de datos (0 = sin halo, el arte intacto).
     art = Float32 RGB de lado px (lado = n · s) · devuelve { alfa: Float32(n·n), r, R } */
  function saContraste_(M, art, lado, s, P, fuerza, firmes) {
    var n = M.n, a = saModulos_(M, art, lado, s), reg = new Float32Array(n * n), x, y, i;
    /* El umbral de un lector sale del promedio de una ventana que no conocemos (depende de a qué distancia está la cámara):
       se mide con tres (5, 9 y 13 módulos) y se usa el peor caso de cada lado. */
    var caja = saVista_(M, a);
    var tmin = new Float32Array(n * n), tmax = new Float32Array(n * n);
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var t5 = caja(x, y, 2), t9 = caja(x, y, 4), t13 = caja(x, y, 6);
      reg[y * n + x] = t5; tmin[y * n + x] = Math.min(t5, t9, t13); tmax[y * n + x] = Math.max(t5, t9, t13);
    }
    var r = P.r + fuerza * (0.76 - P.r), R = Math.max(0.56, r + 0.06), mg = P.mg + fuerza * 0.2, minimo = fuerza * fuerza;
    /* Cuánto pesa cada parte del módulo para un lector que lo mira desenfocado (sig, en módulos) y un poco corrido del
       centro (des, en módulos: la rejilla de un lector nunca cae exacta). Se exige el margen en el centro Y corrido. */
    var pesos = function (des) {
      var Kin = 0, Kd = 0, Kg = 0, N = 14, tot = 0, u, v;
      for (v = -1.5 + 0.5 / N; v < 1.5; v += 1 / N) for (u = -1.5 + 0.5 / N; u < 1.5; u += 1 / N) {
        var w = Math.exp(-((u - des) * (u - des) + v * v) / (2 * FIJO.sig * FIJO.sig)); tot += w;
        if (Math.abs(u) > 0.5 || Math.abs(v) > 0.5) continue;
        var d = Math.sqrt(u * u + v * v), cd = d <= r ? 1 : 0, g = d <= r ? 0 : 1 - suave((d - r) / (R - r));
        Kin += w; Kd += w * cd; Kg += w * (1 - cd) * g;
      }
      return { Kin: Kin / tot, Kd: Kd / tot, Kg: Kg / tot, Ka: (Kin - Kd) / tot };
    };
    var des = Math.min(0.42, (P.des || 0) + fuerza * 0.2), K = [pesos(0)].concat(des > 0 ? [pesos(des)] : []), alfa = new Float32Array(n * n);
    for (i = 0; i < n * n; i++) {
      var Tb = Math.max(FIJO.tlo, Math.min(FIJO.thi, tmin[i])), Ta = Math.max(FIJO.tlo, Math.min(FIJO.thi, tmax[i])), osc = M.m[(i / n) | 0][i % n], al = 0;
      for (var kk = 0; kk < K.length; kk++) {
        var k = K[kk], base = k.Ka * a[i] + (1 - k.Kin) * reg[i], x1;
        if (osc) x1 = a[i] > FIJO.yd + 0.01 && k.Kg > 0 ? (k.Kd * FIJO.yd + base - (Tb - mg)) / (k.Kg * (a[i] - FIJO.yd)) : 0;   // oscuro: por debajo del umbral más bajo
        else x1 = a[i] < FIJO.yl - 0.01 && k.Kg > 0 ? ((Ta + mg) - (k.Kd * FIJO.yl + base)) / (k.Kg * (FIJO.yl - a[i])) : 0;       // claro: por encima del más alto
        if (x1 > al) al = x1;
      }
      alfa[i] = firmes && firmes[i] ? 1 : Math.max(minimo, Math.min(1, al));
    }
    return { alfa: alfa, r: r, R: R };
  }

  /* Distancia con signo a un cuadro redondeado de medio lado h y radio rad, centrado en 0 */
  function cuadro(u, v, h, rad) { var qx = Math.abs(u) - h + rad, qy = Math.abs(v) - h + rad; return Math.min(Math.max(qx, qy), 0) + Math.sqrt(Math.max(qx, 0) * Math.max(qx, 0) + Math.max(qy, 0) * Math.max(qy, 0)) - rad; }

  /* Pinta el QR: arte = { d: RGBA, w, h } o null (estilo de más contraste) · s = píxeles ENTEROS por módulo (los bordes caen
     en píxeles enteros: nítido, y los lectores no se confunden al medir el módulo). El lienzo mide s · (n + 8).
     op: { obra, grises, escala (píxeles por px de pantalla), nivel, fuerza, firmes (Uint8Array n·n: módulos que van enteros) }
     → { d: Uint8ClampedArray RGBA, W, s, q, fuerza } */
  function pintar(arte, M, s, op) {
    op = op || {};
    s = Math.max(1, Math.round(s));
    var obra = op.obra || SOBRIA, n = M.n, W = s * (n + 2 * MARGEN), q = MARGEN * s, lado = n * s;
    var sPant = s / (op.escala || 1);
    var fuerza = op.fuerza != null ? op.fuerza : !arte ? 1 : Math.max(0, Math.min(1, (FIJO.s0 - sPant) / (FIJO.s0 - FIJO.s1)));
    var P = PASOS[Math.max(0, Math.min(PASOS.length - 1, op.nivel != null ? op.nivel : obra.nivel != null ? obra.nivel : PASOS.length - 1))];
    var art;
    if (arte) art = saEscalar_(arte, lado);
    else { art = new Float32Array(lado * lado * 3); for (var z = 0; z < art.length; z += 3) { art[z] = PAPEL[0]; art[z + 1] = PAPEL[1]; art[z + 2] = PAPEL[2]; } }
    if (arte) saTono_(M, art, lado, s);
    var firmes = op.firmes || null, C = saContraste_(M, art, lado, s, P, fuerza, firmes), r0 = C.r, R0 = C.R, alfa = C.alfa, r, R;
    var ti = obra.tinta, lu = obra.luz, out = new Uint8ClampedArray(W * W * 4), aa = 1 / s;   // un píxel, en módulos
    var cubre = function (dist) { var c = 0.5 - dist / aa; return c < 0 ? 0 : c > 1 ? 1 : c; };   // dist < 0 = adentro
    var busc = [[3.5, 3.5], [n - 3.5, 3.5], [3.5, n - 3.5]], alin = [];
    alineaciones(M.v, function (ax, ay) { alin.push([ax + 0.5, ay + 0.5]); });
    for (var py = 0; py < W; py++) for (var px = 0; px < W; px++) {
      var o = (py * W + px) * 4, fx = (px + 0.5 - q) / s, fy = (py + 0.5 - q) / s, cr, cg, cb;
      out[o + 3] = 255;
      if (fx < 0 || fy < 0 || fx >= n || fy >= n) { out[o] = PAPEL[0]; out[o + 1] = PAPEL[1]; out[o + 2] = PAPEL[2]; continue; }
      var axp = Math.min(lado - 1, Math.max(0, Math.floor(px + 0.5 - q))), ayp = Math.min(lado - 1, Math.max(0, Math.floor(py + 0.5 - q))), ai = (ayp * lado + axp) * 3;
      cr = art[ai]; cg = art[ai + 1]; cb = art[ai + 2];
      var mx = Math.floor(fx), my = Math.floor(fy), t = M.tipo[my][mx], osc, k, w;
      if (t === 0) {
        var u = fx - mx - 0.5, v = fy - my - 0.5, d = Math.sqrt(u * u + v * v), al = alfa[my * n + mx], col = M.m[my][mx] ? ti : lu;
        if (firmes && firmes[my * n + mx]) { r = FIJO.rf; R = FIJO.rf + 0.14; } else { r = r0; R = R0; }   // firme: un punto grande, casi el módulo entero
        if (al > 0 && d < R) { w = al * (d <= r ? 1 : 1 - suave((d - r) / (R - r))); cr += (col[0] - cr) * w; cg += (col[1] - cg) * w; cb += (col[2] - cb) * w; }
        k = cubre(d - r);
        if (k > 0) { cr += (col[0] - cr) * k; cg += (col[1] - cg) * k; cb += (col[2] - cb) * k; }
      } else if (t === 1) {
        var bu = null; for (k = 0; k < 3; k++) if (Math.abs(fx - busc[k][0]) <= 4.5 && Math.abs(fy - busc[k][1]) <= 4.5) bu = busc[k];
        var bx = fx - bu[0], by = fy - bu[1];
        osc = Math.max(Math.min(cubre(cuadro(bx, by, 3.5, 1.15)), 1 - cubre(cuadro(bx, by, 2.5, 0.75))), cubre(cuadro(bx, by, 1.5, 0.55)));
        w = FIJO.velo + (1 - FIJO.velo) * fuerza; cr += (255 - cr) * w; cg += (255 - cg) * w; cb += (255 - cb) * w;   // el separador y los claros: el arte, velado
        cr += (ti[0] - cr) * osc; cg += (ti[1] - cg) * osc; cb += (ti[2] - cb) * osc;
      } else if (t === 2) {
        var al2 = null; for (k = 0; k < alin.length; k++) if (Math.abs(fx - alin[k][0]) <= 2.5 && Math.abs(fy - alin[k][1]) <= 2.5) al2 = alin[k];
        var ex = fx - al2[0], ey = fy - al2[1];
        osc = Math.max(Math.min(cubre(cuadro(ex, ey, 2.5, 0.5)), 1 - cubre(cuadro(ex, ey, 1.5, 0.3))), cubre(cuadro(ex, ey, 0.5, 0.15)));
        w = FIJO.velo + (1 - FIJO.velo) * fuerza; cr += (255 - cr) * w; cg += (255 - cg) * w; cb += (255 - cb) * w;
        cr += (ti[0] - cr) * osc; cg += (ti[1] - cg) * osc; cb += (ti[2] - cb) * osc;
      } else {   // tiempo, formato y versión: firmes, el módulo entero
        if (M.m[my][mx]) { cr = ti[0]; cg = ti[1]; cb = ti[2]; }
        else { w = FIJO.velo + (1 - FIJO.velo) * fuerza; cr += (255 - cr) * w; cg += (255 - cg) * w; cb += (255 - cb) * w; }
      }
      if (op.grises) { var g16 = Math.round(lum(cr, cg, cb) * 15) * 17; cr = cg = cb = g16; }   // la tinta electrónica: 16 grises
      out[o] = cr; out[o + 1] = cg; out[o + 2] = cb;
    }
    return { d: out, W: W, s: s, q: q, fuerza: fuerza };
  }

  /* Lee lo pintado como lo haría un lector: luminancia, umbral local (el promedio de alrededor, con dos ventanas) y
       · el centro de cada módulo tiene que salir del lado correcto, nítido y desenfocado;
       · no puede haber un FALSO BUSCADOR: en una zona oscura del arte, los puntos claros a veces forman por casualidad la
         figura 1:1:3:1:1 de un buscador (a lo ancho y a lo alto) y un lector se queda con ese en vez del verdadero.
     Devuelve { ok, nitido, borroso, falsos, total, malos (módulos que salieron mal), dondeFalsos ([mx, my, ancho en módulos]) }. */
  function saLeer_(img, M) {
    var W = img.W, n = M.n, s = img.s, q = img.q, d = img.d, L = new Float32Array(W * W), i;
    for (i = 0; i < W * W; i++) L[i] = lum(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
    var v1 = Math.max(12, Math.round(2.5 * s)), v2 = Math.max(20, Math.round(6 * s)), par = s % 2 === 0 ? 1 : 0, falsos = [], malos = [];
    /* Los datos de un QR traen a veces, por casualidad, esa misma figura (también en un QR liso, y los lectores la descartan
       por floja): esas no cuentan. Solo las que el ARTE agrega. */
    var liso = new Uint8Array(W * W), lx, ly;
    for (ly = 0; ly < n * s; ly++) for (lx = 0; lx < n * s; lx++) liso[(ly + q) * W + lx + q] = M.m[(ly / s) | 0][(lx / s) | 0];
    var propios = saFalsos_(liso, W, M, s, q), nueva = function (f) { return !propios.some(function (p) { return Math.abs(p[0] - f[0]) < 1.5 && Math.abs(p[1] - f[1]) < 1.5; }); };
    var pasada = function (Y) {
      var I = new Float64Array((W + 1) * (W + 1)), x, y;
      for (y = 0; y < W; y++) { var fila = 0; for (x = 0; x < W; x++) { fila += Y[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + fila; } }
      var media = function (x0, y0, x1, y1) { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(W, y1); return (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / Math.max(1, (x1 - x0) * (y1 - y0)); };
      var mal = 0;
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        if (M.tipo[y][x] === 1) continue;   // los buscadores van firmes y con las esquinas redondas: no se miden por módulo
        var cx = Math.floor(q + (x + 0.5) * s), cy = Math.floor(q + (y + 0.5) * s), val = media(cx - par, cy - par, cx + 1, cy + 1), osc = !!M.m[y][x];
        var T = Math.max(0.2, Math.min(0.8, media(cx - v1, cy - v1, cx + v1 + 1, cy + v1 + 1))), T2 = Math.max(0.2, Math.min(0.8, media(cx - v2, cy - v2, cx + v2 + 1, cy + v2 + 1)));   // una zona toda oscura o toda clara no parte en dos
        if ((val < T) !== osc || (val < T2) !== osc) { mal++; malos.push(y * n + x); }
      }
      /* falsos buscadores, con cada ventana y con la manera de partir en claro y oscuro del lector más usado (saHibrido_) */
      [v1, v2].forEach(function (v) {
        var B = new Uint8Array(W * W);
        for (y = 0; y < W; y++) for (x = 0; x < W; x++) B[y * W + x] = Y[y * W + x] < Math.max(0.2, Math.min(0.8, media(x - v, y - v, x + v + 1, y + v + 1))) ? 1 : 0;
        falsos = falsos.concat(saFalsos_(B, W, M, s, q).filter(nueva));
      });
      if (W >= 40) { var Y8 = new Uint8Array(W * W); for (x = 0; x < W * W; x++) Y8[x] = Math.round(Y[x] * 255); falsos = falsos.concat(saFalsos_(saHibrido_(Y8, W), W, M, s, q).filter(nueva)); }
      return mal;
    };
    var nitido = pasada(L);
    /* desenfoque gaussiano de 0,22 módulos (una foto un poco movida) */
    var sg = 0.22 * s, rad = Math.max(1, Math.ceil(sg * 2.5)), nucleo = [], suma = 0, k, x2, y2, a;
    for (k = -rad; k <= rad; k++) { var gk = Math.exp(-k * k / (2 * sg * sg)); nucleo.push(gk); suma += gk; }
    var H = new Float32Array(W * W), B2 = new Float32Array(W * W);
    for (y2 = 0; y2 < W; y2++) for (x2 = 0; x2 < W; x2++) { a = 0; for (k = -rad; k <= rad; k++) a += nucleo[k + rad] * L[y2 * W + Math.max(0, Math.min(W - 1, x2 + k))]; H[y2 * W + x2] = a / suma; }
    for (y2 = 0; y2 < W; y2++) for (x2 = 0; x2 < W; x2++) { a = 0; for (k = -rad; k <= rad; k++) a += nucleo[k + rad] * H[Math.max(0, Math.min(W - 1, y2 + k)) * W + x2]; B2[y2 * W + x2] = a / suma; }
    var borroso = pasada(B2), total = n * n;
    /* nítido: ni un módulo mal · desenfocado: muy por debajo de lo que la corrección H repone (30 % de las palabras) */
    return { ok: nitido === 0 && borroso <= total * 0.04 && !falsos.length, nitido: nitido, borroso: borroso, falsos: falsos.length, total: total, malos: malos, dondeFalsos: falsos };
  }
  /* Parte una imagen de W × W (luminancia de 0 a 255) en claro (0) y oscuro (1) como el lector de código abierto más usado
     (ZXing, «HybridBinarizer»): el punto negro de cada bloque de 8 × 8 px y el promedio de 5 × 5 bloques. Con el arte debajo,
     esa manera de partir puede ver un falso buscador que el promedio simple no ve. */
  function saHibrido_(Y, W) {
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
  /* Los falsos buscadores de una imagen ya partida en claro (0) y oscuro (1): recorre las filas buscando
     oscuro-claro-oscuro-claro-oscuro en proporción 1:1:3:1:1 (con la mitad de holgura, como los lectores) y lo confirma
     a lo alto por su centro y otra vez a lo ancho, como hace un lector. No cuenta los tres de verdad. */
  function saFalsos_(B, W, M, s, q) {
    var n = M.n, cumple = function (c) {
      var t = c[0] + c[1] + c[2] + c[3] + c[4]; if (t < 7) return 0;
      var m = t / 7, h = m / 2;
      return Math.abs(m - c[0]) < h && Math.abs(m - c[1]) < h && Math.abs(3 * m - c[2]) < 3 * h && Math.abs(m - c[3]) < h && Math.abs(m - c[4]) < h ? t : 0;
    };
    var alto = function (cx, y, tope, total) {   // a lo alto, desde (cx, y) que es oscuro: los cinco tramos
      var c = [0, 0, 0, 0, 0], i = y;
      while (i >= 0 && B[i * W + cx]) { c[2]++; i--; } if (i < 0) return -1;
      while (i >= 0 && !B[i * W + cx] && c[1] <= tope) { c[1]++; i--; } if (i < 0 || c[1] > tope) return -1;
      while (i >= 0 && B[i * W + cx] && c[0] <= tope) { c[0]++; i--; } if (c[0] > tope) return -1;
      i = y + 1;
      while (i < W && B[i * W + cx]) { c[2]++; i++; } if (i === W) return -1;
      while (i < W && !B[i * W + cx] && c[3] < tope) { c[3]++; i++; } if (i === W || c[3] >= tope) return -1;
      while (i < W && B[i * W + cx] && c[4] < tope) { c[4]++; i++; } if (c[4] >= tope) return -1;
      var t = c[0] + c[1] + c[2] + c[3] + c[4];
      if (5 * Math.abs(t - total) >= 2 * total || !cumple(c)) return -1;
      return i - c[4] - c[3] - c[2] / 2;
    };
    var ancho = function (x, cy, tope, total) {   // otra vez a lo ancho, por la fila del centro que dio la columna (como los lectores)
      var c = [0, 0, 0, 0, 0], i = x, f = cy * W;
      while (i >= 0 && B[f + i]) { c[2]++; i--; } if (i < 0) return false;
      while (i >= 0 && !B[f + i] && c[1] <= tope) { c[1]++; i--; } if (i < 0 || c[1] > tope) return false;
      while (i >= 0 && B[f + i] && c[0] <= tope) { c[0]++; i--; } if (c[0] > tope) return false;
      i = x + 1;
      while (i < W && B[f + i]) { c[2]++; i++; } if (i === W) return false;
      while (i < W && !B[f + i] && c[3] < tope) { c[3]++; i++; } if (i === W || c[3] >= tope) return false;
      while (i < W && B[f + i] && c[4] < tope) { c[4]++; i++; } if (c[4] >= tope) return false;
      var t = c[0] + c[1] + c[2] + c[3] + c[4];
      return 5 * Math.abs(t - total) < total && !!cumple(c);
    };
    var vistos = [], verdad = [[3.5, 3.5], [n - 3.5, 3.5], [3.5, n - 3.5]];
    for (var y = 0; y < W; y++) {
      var c = [0, 0, 0, 0, 0], st = 0, x = 0;
      while (x < W && !B[y * W + x]) x++;
      for (; x <= W; x++) {
        var negro = x < W && B[y * W + x];
        if (x < W && negro === (st % 2 === 0 ? 1 : 0)) { c[st]++; continue; }
        if (st < 4) { st++; c[st] = 1; continue; }
        var t = cumple(c);   // terminó el quinto tramo (oscuro) con un claro o con el borde
        if (t) {
          var cx = Math.round(x - c[4] - c[3] - c[2] / 2), cy = alto(Math.max(0, Math.min(W - 1, cx)), y, c[2], t);
          if (cy >= 0 && ancho(Math.max(0, Math.min(W - 1, cx)), Math.max(0, Math.min(W - 1, Math.floor(cy))), c[2], t)) {
            var mx = (cx - q) / s, my = (cy - q) / s, real = verdad.some(function (p) { return Math.abs(mx - p[0]) < 2.5 && Math.abs(my - p[1]) < 2.5; });
            if (!real) { var ya = null; for (var k = 0; k < vistos.length; k++) if (Math.abs(vistos[k][0] - cx) <= t / 7 && Math.abs(vistos[k][1] - cy) <= t / 7) ya = vistos[k]; if (ya) { if (ya[3] !== y) { ya[2]++; ya[3] = y; } } else vistos.push([cx, cy, 1, y, t, y]); }
          }
        }
        c[0] = c[2]; c[1] = c[3]; c[2] = c[4]; c[3] = 1; c[4] = 0; st = 3;
        if (x >= W) break;
      }
    }
    var alto2 = Math.max(1, Math.round(0.25 * s) - 1);   // tiene que verse a lo largo de un cuarto de módulo (2 filas o más)
    return vistos.filter(function (p) { return p[3] - p[5] >= alto2; }).map(function (p) { return [(p[0] - q) / s, (p[1] - q) / s, p[4] / s]; });
  }

  /* Compone un QR que se lee. Pinta, lo lee (saLeer_) y, donde no se lee, vuelve FIRME lo que falla (el módulo entero, como
     en un QR liso) y pinta otra vez: los módulos que salieron mal y la cruz de cada falso buscador. Las vueltas se hacen con
     módulos de hasta 8 px (lo que ve una cámara; rápido) y al final se pinta y se lee al tamaño pedido. Hasta 3 máscaras
     (primero la de la norma). → { ok, img, M, lectura, puesto, firmes (cuántos módulos quedaron enteros) } */
  function componer(arte, texto, s, op) {
    op = op || {};
    s = Math.max(1, Math.round(s));
    var ultimo = null, sv = Math.min(s, 8), o2 = {}, k;
    for (k in op) o2[k] = op[k];
    if (o2.fuerza == null) o2.fuerza = !arte ? 1 : Math.max(0, Math.min(1, (FIJO.s0 - s / (op.escala || 1)) / (FIJO.s0 - FIJO.s1)));
    for (var puesto = 0; puesto < 3; puesto++) {
      var M = matriz(texto, puesto), n = M.n, firmes = new Uint8Array(n * n), cuantos = 0, lado = sv, vuelta = 0, final = 0;
      var marcar = function (x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < n && y < n && M.tipo[y][x] === 0 && !firmes[y * n + x]) { firmes[y * n + x] = 1; cuantos++; } };
      while (vuelta < 5 && final < 3) {
        o2.firmes = cuantos ? firmes : null;
        var img = pintar(arte, M, lado, o2), lec = saLeer_(img, M);
        ultimo = { ok: lec.ok && lado === s, img: img, M: M, lectura: lec, puesto: puesto, firmes: cuantos };
        if (lec.ok) { if (lado === s) return ultimo; lado = s; continue; }   // leído en chico: ahora al tamaño pedido
        if (lado === s) final++; else vuelta++;
        var antes = cuantos;
        lec.malos.forEach(function (i) { marcar(i % n, (i / n) | 0); });
        lec.dondeFalsos.forEach(function (f) {
          var cx = f[0] - 0.5, cy = f[1] - 0.5, h = Math.ceil(f[2] / 2);
          for (var dd = -h; dd <= h; dd++) { marcar(cx + dd, cy); marcar(cx, cy + dd); if (vuelta > 1 || final > 1) for (var e = -h; e <= h; e++) marcar(cx + dd, cy + e); }
        });
        if (cuantos === antes) break;   // nada más que afirmar con esta máscara
      }
    }
    return ultimo;
  }
  /* Las medidas de un QR que quepa en «lado» px de pantalla: s = píxeles enteros del lienzo por módulo, nunca menos de
     FIJO.minimo px de pantalla (si no cabe, el QR crece: un módulo más chico no se lee). → { s, W (lienzo), lado (pantalla) } */
  function medidas(M, lado, escala) {
    escala = escala || 1;
    var mod = M.n + 2 * MARGEN, s = Math.max(Math.ceil(FIJO.minimo * escala), Math.floor(lado * escala / mod));
    return { s: s, W: s * mod, lado: s * mod / escala };
  }

  /* ══ 3 · En el navegador ══ */
  var CFG = { base: null, fuentes: {} }, CACHE = {}, MEM = { orden: [], i: 0, ultima: '' };
  function base() {
    if (CFG.base != null) return CFG.base;
    var sc = typeof document !== 'undefined' && document.querySelector && document.querySelector('script[src*="sa-qr.js"]');
    CFG.base = sc ? sc.src.replace(/js\/sa-qr\.js.*$/, 'arte/qr/') : 'arte/qr/';
    return CFG.base;
  }
  function configurar(o) { o = o || {}; if (o.base != null) CFG.base = o.base; if (o.fuentes) CFG.fuentes = o.fuentes; if (o.obras) { OBRAS.length = 0; o.obras.forEach(function (x) { OBRAS.push(x); }); } }
  function credito(obra) { return obra && obra.artista ? obra.artista + ' · ' + obra.titulo + ' (' + obra.anio + ') · dominio público (CC0) · Art Institute of Chicago' : ''; }
  /* La obra que toca: una bolsa barajada que se gasta entera; al volver a barajar, la primera nunca es la última vista. */
  function siguiente(soloKindle) {
    var lista = OBRAS.filter(function (o) { return !soloKindle || o.kindle; }).map(function (o) { return o.id; }), st = MEM;
    try { var g = JSON.parse(G.localStorage.getItem('saqr.bolsa') || 'null'); if (g && Array.isArray(g.orden)) st = g; } catch (e) {}
    st.orden = (st.orden || []).filter(function (id) { return lista.indexOf(id) >= 0; });
    if (!(st.i < st.orden.length) || st.orden.length !== lista.length) {
      var b = lista.slice();
      for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; }
      if (b.length > 1 && b[0] === st.ultima) { b.push(b.shift()); }
      st.orden = b; st.i = 0;
    }
    var id = st.orden[st.i++]; st.ultima = id; MEM = st;
    try { G.localStorage.setItem('saqr.bolsa', JSON.stringify(st)); } catch (e) {}
    return OBRAS.filter(function (o) { return o.id === id; })[0] || null;
  }
  function cargar(obra) {
    if (CACHE[obra.id]) return CACHE[obra.id];
    CACHE[obra.id] = new Promise(function (ok, mal) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
          var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
          ok({ d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
        } catch (e) { mal(e); }
      };
      im.onerror = function () { mal(new Error('no cargó ' + obra.id)); };
      im.src = CFG.fuentes[obra.id] || base() + obra.archivo;
    });
    CACHE[obra.id].catch(function () { delete CACHE[obra.id]; });
    return CACHE[obra.id];
  }
  /* El lector del navegador, si existe: null = no hay (decide saLeer_) · true o false = lo que leyó */
  function lector(cv, texto) {
    try {
      if (!G.BarcodeDetector) return Promise.resolve(null);
      return new G.BarcodeDetector({ formats: ['qr_code'] }).detect(cv).then(function (r) { return !!(r && r.some(function (x) { return x.rawValue === texto; })); }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  /* Dibuja el QR de «texto» dentro de «destino» (lo vacía). op: { lado (px de pantalla, 240), grises, obra (id fijo),
     kindle (solo las obras del Kindle), sinCredito }. Resuelve { canvas, obra, credito, estilo: 'arte' | 'contraste', lado }.
     Nunca deja a la vista un QR que no leyó: prueba hasta 3 obras y cierra con el estilo de más contraste. */
  function dibujar(destino, texto, op) {
    op = op || {};
    var M = matriz(texto), esc = Math.max(1, Math.min(3, Math.round(G.devicePixelRatio || 1))), md = medidas(M, op.lado || 240, esc), W = md.W, lado = md.lado;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = W; cv.style.width = cv.style.height = lado + 'px'; cv.className = 'saqr';
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Código QR');
    var ctx = cv.getContext('2d');
    var poner = function (img) { var id = ctx.createImageData(W, W); id.data.set(img.d); ctx.putImageData(id, 0, 0); };
    var listo = function (obra, estilo) {
      if (destino) {
        destino.textContent = ''; destino.appendChild(cv);
        if (!op.sinCredito && obra && obra.artista) { var p = document.createElement('small'); p.className = 'saqr-credito'; p.textContent = credito(obra); destino.appendChild(p); }
      }
      return { canvas: cv, obra: obra, credito: credito(obra), estilo: estilo, lado: lado, version: M.v };
    };
    var sobrio = function () {
      var c = componer(null, texto, md.s, { escala: esc, grises: op.grises });
      if (!c.ok) throw new Error('El QR no se pudo leer ni en el estilo de más contraste.');
      M = c.M; poner(c.img); return listo(null, 'contraste');
    };
    var usadas = [], probar = function (vez) {
      if (vez >= 3 || !OBRAS.length || M.correccion !== 'H') return sobrio();
      var obra = vez === 0 && op.obra ? OBRAS.filter(function (o) { return o.id === op.obra; })[0] : null;
      if (!obra) { obra = siguiente(op.kindle); if (!obra || usadas.indexOf(obra.id) >= 0) return sobrio(); }
      usadas.push(obra.id);
      return cargar(obra).then(function (arte) {
        var c = componer(arte, texto, md.s, { obra: obra, escala: esc, grises: op.grises });
        if (!c.ok) return probar(vez + 1);
        M = c.M; poner(c.img);
        return lector(cv, M.texto).then(function (leyo) { return leyo === false ? probar(vez + 1) : listo(obra, 'arte'); });
      }, function () { return probar(vez + 1); });
    };
    return Promise.resolve().then(function () { return probar(0); });
  }

  var SAQR = { dibujar: dibujar, configurar: configurar, siguiente: siguiente, credito: credito, obras: function () { return OBRAS.slice(); },
    matriz: matriz, pintar: pintar, componer: componer, leer: saLeer_, medidas: medidas, PASOS: PASOS, FIJO: FIJO, MARGEN: MARGEN };
  G.SAQR = SAQR;
  if (typeof module !== 'undefined' && module.exports) module.exports = SAQR;
})(typeof window !== 'undefined' ? window : globalThis);

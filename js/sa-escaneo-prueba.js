/* ESCANEO DE PRUEBA · las reglas (Juan, 29-dic-2026: «Quiero que armemos un escaneo, por lo menos en un prototipo, rápido […]
   Quiero hacer un scan yo»). La página es alma/escaneo-prueba.html; lo que toca la pantalla, la cámara y lo guardado vive en
   js/sa-escaneo-prueba-pagina.js. Aquí solo hay cuentas, sin pantalla ni red, para que se prueben solas (.github/escaneo-prueba.js):
   · la silueta: la foto menos el fondo vacío (diferencia por píxel con umbral, sin la sombra, suavizada, sin huecos);
   · el encuadre: de la caja de la silueta sale qué decirle a la persona («Aléjate un paso», «Muévete al centro»…);
   · la vuelta: cuántas fotos, cada cuánto y qué se avisa en voz alta (de espaldas no se ve la pantalla);
   · el giro: del dedo a la vista, con inercia corta;
   · el .zip sin compresión que la persona guarda en Archivos.
   Nada de aquí manda ni guarda: las fotos del cuerpo se quedan en el teléfono. */
(function (raiz, arma) {
  if (typeof module === 'object' && module.exports) module.exports = arma();
  else raiz.SAEscaneo = arma();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PARTES = {
    cuerpo: { nombre: 'Cuerpo', fotos: 48, cadaMs: 1000 },
    cara: { nombre: 'Cara', fotos: 24, cadaMs: 1000 }
  };
  var LADO = 320;        // la silueta se saca en chico (180 × 320 en un teléfono de pie): rápido y sin tumbar Safari
  var UMBRAL = 60;       // diferencia mínima (rojo + verde + azul, de 0 a 765) para que un píxel sea «persona»
  var UMBRAL_MIN = 25, UMBRAL_MAX = 150;

  function entre(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* El tamaño chico de un cuadro de video: el lado largo queda en LADO. */
  function tamano(ancho, alto) {
    var k = LADO / Math.max(ancho, alto, 1);
    return { w: Math.max(2, Math.round(ancho * k)), h: Math.max(2, Math.round(alto * k)) };
  }

  /* El fondo vacío: el promedio de varios cuadros (quita el grano de la cámara). */
  function promedio(cuadros) {
    var n = cuadros.length, largo = cuadros[0].length, suma = new Float32Array(largo), sale = new Uint8ClampedArray(largo), i, j;
    for (i = 0; i < n; i++) for (j = 0; j < largo; j++) suma[j] += cuadros[i][j];
    for (j = 0; j < largo; j++) sale[j] = suma[j] / n;
    return sale;
  }

  /* Cuánto cambió un cuadro frente a otro, por canal (0 a 255). Sirve para saber si algo se movió mientras se veía el fondo. */
  function cambio(a, b) {
    var s = 0, n = 0, p;
    for (p = 0; p < a.length; p += 16) { s += Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]); n += 3; }
    return n ? s / n : 0;
  }

  /* La cámara del teléfono sube o baja la luz sola cuando alguien entra al cuadro. La corrección sale de las orillas
     (izquierda y derecha), donde casi nunca está la persona: la mediana de cuánto cambió su luz. */
  function ganancia(cuadro, fondo, w, h) {
    var orilla = Math.max(2, Math.round(w * 0.06)), r = [], x, y, p, lf;
    for (y = 0; y < h; y += 2) for (x = 0; x < w; x++) {
      if (x === orilla) x = w - orilla;
      p = (y * w + x) * 4; lf = fondo[p] + fondo[p + 1] + fondo[p + 2];
      if (lf < 45) continue;
      r.push((cuadro[p] + cuadro[p + 1] + cuadro[p + 2]) / lf);
    }
    if (r.length < 20) return 1;
    r = Float32Array.from(r).sort();
    return entre(r[r.length >> 1], 0.75, 1.35);
  }

  /* Suaviza: un píxel queda si 5 de los 9 de su cuadrito lo son. */
  function mayoria(m, w, h) {
    var s = new Uint8Array(w * h), x, y, c, i;
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
      i = y * w + x;
      c = m[i - w - 1] + m[i - w] + m[i - w + 1] + m[i - 1] + m[i] + m[i + 1] + m[i + w - 1] + m[i + w] + m[i + w + 1];
      if (c >= 5) s[i] = 1;
    }
    return s;
  }

  /* Se queda con la mancha más grande y las que le llegan a un 15 % (un pie o una mano que quedó suelta): lo demás es ruido. */
  function mayores(m, w, h) {
    var n = w * h, marca = new Int32Array(n), pila = new Int32Array(n), areas = [0], k = 0, i, t, q, x, mayor = 0;
    for (i = 0; i < n; i++) {
      if (!m[i] || marca[i]) continue;
      k++; t = 0; pila[t++] = i; marca[i] = k; var a = 0;
      while (t) {
        q = pila[--t]; a++; x = q % w;
        if (x > 0 && m[q - 1] && !marca[q - 1]) { marca[q - 1] = k; pila[t++] = q - 1; }
        if (x < w - 1 && m[q + 1] && !marca[q + 1]) { marca[q + 1] = k; pila[t++] = q + 1; }
        if (q >= w && m[q - w] && !marca[q - w]) { marca[q - w] = k; pila[t++] = q - w; }
        if (q < n - w && m[q + w] && !marca[q + w]) { marca[q + w] = k; pila[t++] = q + w; }
      }
      areas.push(a); if (a > mayor) mayor = a;
    }
    var piso = Math.max(mayor * 0.15, n * 0.004);
    for (i = 0; i < n; i++) m[i] = marca[i] && areas[marca[i]] >= piso ? 1 : 0;
    return m;
  }

  /* Tapa los huecos de adentro: lo que no se alcanza desde la orilla es parte de la persona. */
  function rellenar(m, w, h) {
    var n = w * h, visto = new Uint8Array(n), pila = new Int32Array(n), t = 0, i, q, x;
    function mete(j) { if (!m[j] && !visto[j]) { visto[j] = 1; pila[t++] = j; } }
    for (i = 0; i < w; i++) { mete(i); mete(n - w + i); }
    for (i = 0; i < h; i++) { mete(i * w); mete(i * w + w - 1); }
    while (t) {
      q = pila[--t]; x = q % w;
      if (x > 0) mete(q - 1);
      if (x < w - 1) mete(q + 1);
      if (q >= w) mete(q - w);
      if (q < n - w) mete(q + w);
    }
    for (i = 0; i < n; i++) if (!m[i] && !visto[i]) m[i] = 1;
    return m;
  }

  /* LA SILUETA: cuadro y fondo son RGBA del mismo tamaño (w × h). Devuelve un byte por píxel: 1 = persona. */
  function mascara(cuadro, fondo, w, h, op) {
    var umbral = entre((op && op.umbral) || UMBRAL, UMBRAL_MIN, UMBRAL_MAX), n = w * h, m = new Uint8Array(n);
    var g = ganancia(cuadro, fondo, w, h), i, p, r, v, a, fr, fv, fa, lc, lf, k;
    for (i = 0, p = 0; i < n; i++, p += 4) {
      r = cuadro[p]; v = cuadro[p + 1]; a = cuadro[p + 2];
      fr = fondo[p] * g; fv = fondo[p + 1] * g; fa = fondo[p + 2] * g;
      if (Math.abs(r - fr) + Math.abs(v - fv) + Math.abs(a - fa) <= umbral) continue;
      /* La sombra de la persona en la pared: más oscuro pero del mismo color. No cuenta. */
      lc = r + v + a; lf = fr + fv + fa;
      if (lf > 60 && lc < lf) {
        k = lc / lf;
        if (k > 0.6 && Math.abs(r - fr * k) + Math.abs(v - fv * k) + Math.abs(a - fa * k) < umbral * 0.35) continue;
      }
      m[i] = 1;
    }
    return rellenar(mayores(mayoria(m, w, h), w, h), w, h);
  }

  /* La caja de la silueta, en partes de 0 a 1 del cuadro. null si no hay nadie (menos del 1,5 % del cuadro). */
  function caja(m, w, h) {
    var x0 = w, y0 = h, x1 = -1, y1 = -1, area = 0, sx = 0, x, y, i;
    for (y = 0, i = 0; y < h; y++) for (x = 0; x < w; x++, i++) {
      if (!m[i]) continue;
      area++; sx += x;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (area < w * h * 0.015) return null;
    /* El ancho de la cabeza: cuánto mide la mancha un poco abajo de su punto más alto (a un 10 % del alto del cuadro). */
    var fila = Math.min(h - 1, y0 + Math.round(h * 0.1)) * w, cabeza = 0;
    for (x = 0; x < w; x++) cabeza += m[fila + x];
    return { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h, cx: (sx / area + 0.5) / w, area: area / (w * h), cabeza: cabeza / w };
  }

  /* La misma caja vista en espejo (como la persona se ve en la pantalla). */
  function espejo(c) {
    return c ? { x0: 1 - c.x1, y0: c.y0, x1: 1 - c.x0, y1: c.y1, cx: 1 - c.cx, area: c.area, cabeza: c.cabeza } : null;
  }

  /* EL ENCUADRE: qué decirle, con la caja EN ESPEJO (como se ve en la pantalla). En el espejo, si la persona sale a la
     izquierda de la pantalla está a su propia izquierda: tiene que ir a su derecha. */
  var GUIA = {
    nadie: { texto: 'Entra al cuadro', voz: 'Párate frente al teléfono, donde yo te vea.' },
    cerca: { texto: 'Aléjate un paso', voz: 'Aléjate un paso.' },
    lejos: { texto: 'Acércate un poco', voz: 'Acércate un poco.' },
    derecha: { texto: 'Muévete al centro', voz: 'Muévete un poco a tu derecha.', flecha: '→' },
    izquierda: { texto: 'Muévete al centro', voz: 'Muévete un poco a tu izquierda.', flecha: '←' },
    bien: { texto: 'Ya te veo completo', voz: 'Ya te veo completo.' }
  };
  function encuadre(c, parte) {
    var estado = 'bien', alto;
    if (!c) estado = 'nadie';
    else {
      alto = c.y1 - c.y0;
      if (parte === 'cara') {
        /* La cara con los hombros (que pueden llenar el ancho y llegar hasta abajo): manda la cabeza. No toca arriba y
           mide entre una quinta parte y algo más de la mitad del ancho del cuadro. */
        if (c.y0 <= 0.03 || c.cabeza > 0.6) estado = 'cerca';
        else if (c.cabeza < 0.2) estado = 'lejos';
      } else {
        /* El cuerpo entero: ni la cabeza ni los pies tocan la orilla, y llena más de la mitad del alto. */
        if (c.y0 <= 0.02 || c.y1 >= 0.98 || alto > 0.93) estado = 'cerca';
        else if (alto < 0.5) estado = 'lejos';
      }
      if (estado === 'bien' && Math.abs(c.cx - 0.5) > 0.12) estado = c.cx < 0.5 ? 'derecha' : 'izquierda';
    }
    var g = GUIA[estado];
    var texto = estado === 'bien' && parte === 'cara' ? 'Ya te veo bien' : g.texto;
    return { estado: estado, bien: estado === 'bien', texto: texto, voz: estado === 'bien' && parte === 'cara' ? 'Ya te veo bien.' : g.voz, flecha: g.flecha || '' };
  }

  /* Empieza solo cuando lleva «seguidas» miradas bien (que no arranque porque pasó caminando). */
  function firme(estados, seguidas) {
    seguidas = seguidas || 6;
    if (estados.length < seguidas) return false;
    for (var i = estados.length - seguidas; i < estados.length; i++) if (estados[i] !== 'bien') return false;
    return true;
  }

  /* LA VUELTA: qué se dice en voz alta después de la foto número «hechas» (de 1 a total). */
  function avisoVuelta(hechas, total) {
    if (hechas >= total) return 'Listo, ya puedes acercarte.';
    if (hechas === Math.round(total / 4)) return 'Ya vas de lado. Sigue girando.';
    if (hechas === Math.round(total / 2)) return 'Ya estás de espaldas. Vas a la mitad.';
    if (hechas === Math.round(total * 3 / 4)) return 'Ya casi. Falta un cuarto de vuelta.';
    return '';
  }
  /* El ángulo que se supone para cada foto: la vuelta pareja. */
  function angulo(i, total) { return 360 * i / total; }

  /* EL GIRO: «pos» es la vista con decimales; la que se dibuja es la más cercana, dando la vuelta sin fin. */
  function vista(pos, total) { return ((Math.round(pos) % total) + total) % total; }
  /* Cuántas vistas avanza el dedo: cruzar la pantalla de lado a lado es casi toda la vuelta. */
  function arrastre(dx, ancho, total) { return dx / Math.max(1, ancho) * total * 0.85; }
  /* Inercia corta: la velocidad (vistas por segundo) cae a la mitad cada 150 ms y se apaga sola. */
  function inercia(vel, ms) {
    var v = vel * Math.pow(0.5, ms / 150);
    return Math.abs(v) < 1.2 ? 0 : v;
  }

  /* La caja que cubre todas las siluetas de un escaneo (en píxeles), para que la figura no baile al girar. */
  function cajaDeTodas(siluetas, w, h) {
    var x0 = w, y0 = h, x1 = 0, y1 = 0, k, c;
    for (k = 0; k < siluetas.length; k++) {
      c = caja(siluetas[k], w, h); if (!c) continue;
      x0 = Math.min(x0, Math.floor(c.x0 * w)); y0 = Math.min(y0, Math.floor(c.y0 * h));
      x1 = Math.max(x1, Math.ceil(c.x1 * w)); y1 = Math.max(y1, Math.ceil(c.y1 * h));
    }
    if (x1 <= x0 || y1 <= y0) return { x: 0, y: 0, w: w, h: h };
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /* Las siluetas se guardan apretadas: un bit por píxel. */
  function apretar(siluetas, w, h) {
    var n = w * h, por = Math.ceil(n / 8), sale = new Uint8Array(por * siluetas.length), k, i, m, base;
    for (k = 0; k < siluetas.length; k++) {
      m = siluetas[k]; base = k * por;
      for (i = 0; i < n; i++) if (m[i]) sale[base + (i >> 3)] |= 1 << (i & 7);
    }
    return sale;
  }
  function soltar(bytes, w, h, total) {
    var n = w * h, por = Math.ceil(n / 8), sale = [], k, i, m, base;
    for (k = 0; k < total; k++) {
      m = new Uint8Array(n); base = k * por;
      for (i = 0; i < n; i++) m[i] = (bytes[base + (i >> 3)] >> (i & 7)) & 1;
      sale.push(m);
    }
    return sale;
  }

  /* EL .ZIP, sin compresión (las fotos JPEG ya vienen apretadas): partes listas para new Blob(partes). */
  var TABLA = null;
  function crc32(b) {
    var i, j, c;
    if (!TABLA) {
      TABLA = new Uint32Array(256);
      for (i = 0; i < 256; i++) { c = i; for (j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TABLA[i] = c >>> 0; }
    }
    c = 0xFFFFFFFF;
    for (i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function utf8(t) {
    var s = unescape(encodeURIComponent(String(t))), b = new Uint8Array(s.length), i;
    for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  function zipPartes(archivos, fecha) {
    var f = fecha || new Date(), partes = [], indice = [], pos = 0, largoIndice = 0;
    var hora = (f.getHours() << 11) | (f.getMinutes() << 5) | (f.getSeconds() >> 1);
    var dia = ((Math.max(1980, f.getFullYear()) - 1980) << 9) | ((f.getMonth() + 1) << 5) | f.getDate();
    archivos.forEach(function (a) {
      var nombre = utf8(a.nombre), datos = a.datos, crc = crc32(datos);
      var c = new DataView(new ArrayBuffer(30));
      c.setUint32(0, 0x04034b50, true); c.setUint16(4, 20, true); c.setUint16(6, 0x0800, true); c.setUint16(8, 0, true);
      c.setUint16(10, hora, true); c.setUint16(12, dia, true); c.setUint32(14, crc, true);
      c.setUint32(18, datos.length, true); c.setUint32(22, datos.length, true); c.setUint16(26, nombre.length, true); c.setUint16(28, 0, true);
      partes.push(new Uint8Array(c.buffer), nombre, datos);
      var e = new DataView(new ArrayBuffer(46));
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(10, 0, true);
      e.setUint16(12, hora, true); e.setUint16(14, dia, true); e.setUint32(16, crc, true);
      e.setUint32(20, datos.length, true); e.setUint32(24, datos.length, true); e.setUint16(28, nombre.length, true);
      e.setUint32(42, pos, true);
      indice.push(new Uint8Array(e.buffer), nombre);
      largoIndice += 46 + nombre.length;
      pos += 30 + nombre.length + datos.length;
    });
    var fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, largoIndice, true); fin.setUint32(16, pos, true);
    return partes.concat(indice, [new Uint8Array(fin.buffer)]);
  }
  function zip(archivos, fecha) {
    var partes = zipPartes(archivos, fecha), total = 0, pos = 0, sale;
    partes.forEach(function (p) { total += p.length; });
    sale = new Uint8Array(total);
    partes.forEach(function (p) { sale.set(p, pos); pos += p.length; });
    return sale;
  }

  /* La silueta como imagen PNG en blanco y negro (un bit por píxel, sin compresión): la persona en blanco. Se arma a mano
     para no depender del navegador, y cualquier programa la abre. */
  function png(m, w, h) {
    var fila = 1 + Math.ceil(w / 8), crudo = new Uint8Array(fila * h), x, y, i, a = 1, b = 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (m[y * w + x]) crudo[y * fila + 1 + (x >> 3)] |= 0x80 >> (x & 7);
    for (i = 0; i < crudo.length; i++) { a = (a + crudo[i]) % 65521; b = (b + a) % 65521; }
    var bloques = Math.max(1, Math.ceil(crudo.length / 65535)), z = new Uint8Array(2 + crudo.length + bloques * 5 + 4), p = 2, n, resto;
    z[0] = 0x78; z[1] = 0x01;
    for (i = 0; i < bloques; i++) {
      resto = crudo.length - i * 65535; n = Math.min(65535, resto);
      z[p++] = resto <= 65535 ? 1 : 0; z[p++] = n & 255; z[p++] = n >> 8; z[p++] = ~n & 255; z[p++] = (~n >> 8) & 255;
      z.set(crudo.subarray(i * 65535, i * 65535 + n), p); p += n;
    }
    z[p++] = b >> 8; z[p++] = b & 255; z[p++] = a >> 8; z[p++] = a & 255;
    var cab = new Uint8Array(13), vc = new DataView(cab.buffer);
    vc.setUint32(0, w); vc.setUint32(4, h); cab[8] = 1;   /* un bit por píxel, en grises */
    var trozos = [['IHDR', cab], ['IDAT', z], ['IEND', new Uint8Array(0)]], largo = 8, sale, v;
    trozos.forEach(function (t) { largo += 12 + t[1].length; });
    sale = new Uint8Array(largo); v = new DataView(sale.buffer);
    sale.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); p = 8;
    trozos.forEach(function (t) {
      v.setUint32(p, t[1].length);
      for (i = 0; i < 4; i++) sale[p + 4 + i] = t[0].charCodeAt(i);
      sale.set(t[1], p + 8);
      v.setUint32(p + 8 + t[1].length, crc32(sale.subarray(p + 4, p + 8 + t[1].length)));
      p += 12 + t[1].length;
    });
    return sale;
  }

  function dos(n) { return (n < 10 ? '0' : '') + n; }
  /* El nombre del archivo que se guarda: escaneo-cuerpo-2026-12-29-1530.zip (hora del teléfono). */
  function nombreZip(parte, fecha) {
    var f = fecha || new Date();
    return 'escaneo-' + (parte === 'cara' ? 'cara' : 'cuerpo') + '-' + f.getFullYear() + '-' + dos(f.getMonth() + 1) + '-' + dos(f.getDate()) + '-' + dos(f.getHours()) + dos(f.getMinutes()) + '.zip';
  }
  function nombreFoto(i) { return 'foto-' + dos(i + 1) + '.jpg'; }
  /* El aparato por su nombre: en un iPad no se dice «teléfono» (el iPad se presenta como una Mac, pero con pantalla que se toca). */
  function aparato(texto, ua, toques) {
    var ipad = /iPad/.test(ua || '') || (/Macintosh/.test(ua || '') && toques > 1);
    return ipad ? String(texto).replace(/teléfono/g, 'iPad') : texto;
  }

  /* VER VOLUMEN (experimental): un casco tallado con las siluetas, suponiendo que la vuelta fue pareja y sobre su lugar.
     Cada silueta se centra en su propio eje (el centro de su mancha) y se le quita a un bloque de cubitos todo lo que
     alguna vista ve vacío. Devuelve los cubitos que quedan (lado × alto × lado, 1 = lleno). */
  function tallar(siluetas, w, h, op) {
    var total = siluetas.length, lado = (op && op.lado) || 56, c = cajaDeTodas(siluetas, w, h);
    var paso = Math.max(c.w, 1) / lado, alto = Math.max(2, Math.round(c.h / paso)), vox = new Uint8Array(lado * alto * lado).fill(1);
    var medio = (lado - 1) / 2, k, x, y, z, u, fila, m, cx, cs, sn, i, sentido = (op && op.sentido) || 1;
    for (k = 0; k < total; k++) {
      m = siluetas[k];
      var cj = caja(m, w, h); if (!cj) continue;
      cx = cj.cx * w - 0.5;
      var ang = sentido * 2 * Math.PI * k / total; cs = Math.cos(ang); sn = Math.sin(ang);
      for (y = 0; y < alto; y++) {
        fila = Math.min(h - 1, Math.round(c.y + (y + 0.5) * paso)) * w;
        for (z = 0; z < lado; z++) for (x = 0; x < lado; x++) {
          i = (y * lado + z) * lado + x;
          if (!vox[i]) continue;
          u = Math.round(cx + ((x - medio) * cs + (z - medio) * sn) * paso);
          if (u < 0 || u >= w || !m[fila + u]) vox[i] = 0;
        }
      }
    }
    var llenos = 0; for (i = 0; i < vox.length; i++) llenos += vox[i];
    return { vox: vox, lado: lado, alto: alto, llenos: llenos };
  }
  /* El casco visto desde un ángulo (radianes): para cada punto de la imagen (lado × alto), qué tan hondo está la piel
     (0 = no hay nada; de 1 a 255, más alto = más cerca). */
  function vistaCasco(casco, ang) {
    var lado = casco.lado, alto = casco.alto, vox = casco.vox, sale = new Uint8Array(lado * alto), medio = (lado - 1) / 2;
    var cs = Math.cos(ang), sn = Math.sin(ang), x, y, d, vx, vz, i;
    for (y = 0; y < alto; y++) for (x = 0; x < lado; x++) {
      for (d = 0; d < lado; d++) {
        vx = Math.round(medio + (x - medio) * cs - (d - medio) * sn);
        vz = Math.round(medio + (x - medio) * sn + (d - medio) * cs);
        if (vx < 0 || vx >= lado || vz < 0 || vz >= lado) continue;
        i = (y * lado + vz) * lado + vx;
        if (vox[i]) { sale[y * lado + x] = 255 - Math.round(d / lado * 200); break; }
      }
    }
    return sale;
  }

  return {
    PARTES: PARTES, LADO: LADO, UMBRAL: UMBRAL, UMBRAL_MIN: UMBRAL_MIN, UMBRAL_MAX: UMBRAL_MAX,
    tamano: tamano, promedio: promedio, cambio: cambio, ganancia: ganancia, mascara: mascara, caja: caja, espejo: espejo,
    encuadre: encuadre, firme: firme, avisoVuelta: avisoVuelta, angulo: angulo,
    vista: vista, arrastre: arrastre, inercia: inercia, cajaDeTodas: cajaDeTodas, apretar: apretar, soltar: soltar,
    crc32: crc32, zipPartes: zipPartes, zip: zip, png: png, nombreZip: nombreZip, nombreFoto: nombreFoto, aparato: aparato,
    tallar: tallar, vistaCasco: vistaCasco
  };
});

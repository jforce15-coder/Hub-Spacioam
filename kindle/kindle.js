/* La entrada de las Pantallas del Kindle (#1128). ES5 de 2010, sin librerías: el navegador del Paperwhite 2 (firmware
   5.12) es un WebKit viejo, lento y con poca memoria, y no puede leer al Apps Script con XHR (CORS con redirección).
   Cada toque:
     1. arma un boleto de un solo uso y manda la llave del dispositivo en el CUERPO de un formulario POST al Hub, hacia
        el marco escondido k-envio (la respuesta no se lee);
     2. recoge la respuesta con <script src="…/exec?kt=boleto">, que llama a kindleRecibir: la pantalla ya armada (HTML,
        solo con la llave viva) o una marca corta (el código para emparejar o un aviso) que esta página pinta con sus
        propios textos. Si el Hub todavía no la tiene, vuelve a pedir unas pocas veces y, si no llega, lo dice (nunca se
        queda recargando).
   La llave (revisión de seguridad de #1129 y #1130):
     · se arma con dos partes: 32 hexadecimales de este Kindle y una SAL de 128 bits que el Hub entrega una sola vez,
       dentro de la marca del código. Así, aunque este navegador no tenga crypto.getRandomValues (y su azar salga de
       Math.random), la llave tiene el azar del Hub. Se manda en el formulario si el azar de aquí es «crypto» o «debil»;
       Ajustes → Kindle muestra «azar débil»;
     · nunca va en la URL (ni en un enlace, ni en el hash, ni en el historial, ni en el script): solo en f-llave;
     · se guarda en localStorage; si este navegador no lo guarda, en una cookie de solo /kindle/ y solo por https (último
       recurso: viaja cifrada al servidor de la página, nunca a la URL). La revisa .github/kindle.js.
   El boleto sale de OTRA fuente que la llave: la huella SHA-256 de la llave (o de la parte de este Kindle mientras se
   empareja), un contador y la hora. Nunca de azar() ni de Math.random: quien vea un boleto no aprende nada del azar.
   ?nuevo=1 y ?olvidar=1 con una llave guardada preguntan antes de borrarla (un enlace no puede dejar al Kindle sin llave).
   La dirección de esta página solo trae qué pantalla ver (?ver=alma&p=2), nunca un secreto. Los botones de Música traen
   además m (el control), i (el número) y t (el boleto de botones de un solo uso que armó el Hub): después de mandarlos, la
   dirección vuelve a ?ver=musica para que «atrás» o volver a abrir la página no repita el toque. */
(function () {
  var CLAVE = 'kindle_llave', FORMATO = /^kdl_[a-f0-9]{64}$/, HUB = document.getElementById('k-form').action;
  var INTENTOS = 8, ESPERA_MS = 1500, boleto = '', intento = 0, scriptVivo = null, pendiente = '', contador = 0;
  /* Los avisos los escribe esta página: sin llave viva, el Hub solo manda la clave corta (nunca HTML). */
  var AVISOS = {
    no: 'Este Kindle todavía no está emparejado.',
    revocado: 'Este Kindle ya no tiene permiso: se revocó en la app de Alma.',
    vencido: 'La llave de este Kindle venció. Emparéjalo otra vez.',
    codigo: 'El código venció o este Kindle no tiene permiso.',
    muchos: 'Hay muchos códigos esperando. Prueba otra vez en 10 minutos.',
    fallo: 'No pude crear el código. Intenta de nuevo.',
    error: 'Algo falló en el Hub. Intenta otra vez en un momento.'
  };
  function $(id) { return document.getElementById(id); }
  function q(nombre) { var m = new RegExp('[?&]' + nombre + '=([a-z0-9]{1,8})(&|$)').exec(location.search || ''); return m ? m[1] : ''; }
  function texto(el, t) { if (!el) return; el.innerHTML = ''; if (t) el.appendChild(document.createTextNode(t)); }
  function deCookie() { var m = /(?:^|;\s*)kindle_llave=(kdl_[a-f0-9]{64})/.exec(document.cookie || ''); return m ? m[1] : null; }
  function leer() {
    var v = null;
    try { v = window.localStorage.getItem(CLAVE); } catch (e) { v = null; }
    if (!v || !FORMATO.test(v)) v = deCookie();
    return v && FORMATO.test(v) ? v : null;
  }
  function borrar() {
    try { window.localStorage.removeItem(CLAVE); } catch (e) {}
    document.cookie = CLAVE + '=; path=/kindle/; max-age=0; secure';
  }
  function guardar(v) {
    var ok = false;
    try { window.localStorage.setItem(CLAVE, v); ok = window.localStorage.getItem(CLAVE) === v; } catch (e) { ok = false; }
    if (ok) { document.cookie = CLAVE + '=; path=/kindle/; max-age=0; secure'; return; }
    document.cookie = CLAVE + '=' + v + '; path=/kindle/; max-age=7776000; secure';   // último recurso (glosario: Llave del dispositivo)
  }
  /* ¿Este navegador tiene azar de verdad? «crypto» o «debil» (se manda al pedir el código; Ajustes lo muestra). */
  function fuenteAzar() {
    try { if (window.crypto && window.crypto.getRandomValues && window.Uint8Array) { window.crypto.getRandomValues(new window.Uint8Array(1)); return 'crypto'; } } catch (e) {}
    return 'debil';
  }
  /* n letras hexadecimales para la parte de este Kindle: el azar del navegador si lo tiene, mezclado con Math.random y la
     hora. Solo para la llave: el boleto nunca sale de aquí. */
  function azar(n) {
    var a = null, s = '', i, b;
    try { if (fuenteAzar() === 'crypto') { a = new window.Uint8Array(n / 2); window.crypto.getRandomValues(a); } } catch (e) { a = null; }
    for (i = 0; i < n / 2; i++) {
      b = ((a ? a[i] : 0) ^ Math.floor(Math.random() * 256) ^ ((new Date().getTime() >> (i % 8)) & 255)) & 255;
      s += (b < 16 ? '0' : '') + b.toString(16);
    }
    return s;
  }
  /* SHA-256 en ES5 (solo texto ASCII: hexadecimales, números y «|»). La revisa .github/kindle.js contra node:crypto. */
  var SHA_K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function rotar(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256(s) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = s.length, w = [], m = [], i, j, a, b, c, d, e, f, g, h, t1, t2, x, y, out = '';
    for (i = 0; i < l; i++) m[i >> 2] |= (s.charCodeAt(i) & 255) << (24 - (i % 4) * 8);
    m[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    m[((l + 8) >> 6) * 16 + 15] = l * 8;
    for (i = 0; i < m.length; i += 16) {
      a = H[0]; b = H[1]; c = H[2]; d = H[3]; e = H[4]; f = H[5]; g = H[6]; h = H[7];
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = m[i + j] | 0;
        else { x = w[j - 15]; y = w[j - 2]; w[j] = (rotar(x, 7) ^ rotar(x, 18) ^ (x >>> 3)) + w[j - 16] + (rotar(y, 17) ^ rotar(y, 19) ^ (y >>> 10)) + w[j - 7] | 0; }
        t1 = h + (rotar(e, 6) ^ rotar(e, 11) ^ rotar(e, 25)) + ((e & f) ^ (~e & g)) + SHA_K[j] + w[j] | 0;
        t2 = (rotar(a, 2) ^ rotar(a, 13) ^ rotar(a, 22)) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
        h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      H[0] = H[0] + a | 0; H[1] = H[1] + b | 0; H[2] = H[2] + c | 0; H[3] = H[3] + d | 0;
      H[4] = H[4] + e | 0; H[5] = H[5] + f | 0; H[6] = H[6] + g | 0; H[7] = H[7] + h | 0;
    }
    for (i = 0; i < 8; i++) for (j = 28; j >= 0; j -= 4) out += ((H[i] >>> j) & 15).toString(16);
    return out;
  }
  /* El boleto de este toque: la huella de la llave (o de la parte de este Kindle), un contador y la hora. */
  function nuevoBoleto(base) { contador++; return sha256(String(base) + '|' + contador + '|' + new Date().getTime()).slice(0, 32); }
  function poner(id, v) { $(id).value = v == null ? '' : String(v); }
  function mostrar(id) {
    var ids = ['k-abriendo', 'k-par', 'k-cod', 'k-seguro'], i;
    for (i = 0; i < ids.length; i++) $(ids[i]).style.display = ids[i] === id ? 'block' : 'none';
  }
  function aviso(t) {
    mostrar('k-abriendo');
    texto($('k-abriendo'), t);
    var b = document.createElement('a'); b.className = 'btn'; b.href = location.href; b.appendChild(document.createTextNode('Intentar otra vez'));
    $('k-abriendo').appendChild(b);
  }
  function mostrarEmparejar(t) {
    mostrar('k-par'); texto($('k-titulo'), 'Pantallas');
    texto($('k-aviso'), t); $('k-aviso').style.display = t ? 'block' : 'none';
  }
  /* El código para escribir en la app de Alma (la marca del Hub: codigo, vence y, una sola vez, la sal). */
  function pintarCodigo(m) {
    mostrar('k-cod'); texto($('k-titulo'), 'Emparejar'); document.title = 'Emparejar · Kindle';
    texto($('k-codigo'), m.codigo.slice(0, 3) + ' ' + m.codigo.slice(3));
    texto($('k-vence'), /^\d{1,2}:\d\d$/.test(String(m.vence || '')) ? 'El código vence a las ' + m.vence + '.' : '');
    $('k-todavia').style.display = m.todavia ? 'block' : 'none';
  }
  /* Antes de borrar la llave: lo pregunta (un enlace con ?nuevo=1 u ?olvidar=1 no la borra solo). */
  function confirmar(t, si, hacer) {
    mostrar('k-seguro');
    texto($('k-seguro-t'), t); texto($('k-seguro-si'), si);
    $('k-seguro-si').onclick = function () { hacer(); return false; };
  }
  /* El Hub contesta aquí (el script del boleto): HTML (pantalla con la llave viva), una marca o null (todavía no). */
  window.kindleRecibir = function (x) {
    if (scriptVivo && scriptVivo.parentNode) scriptVivo.parentNode.removeChild(scriptVivo);
    scriptVivo = null;
    if (!x) { recoger(); return; }
    if (typeof x === 'string') {
      var cab = $('k-cab'), roca = $('k-roca'); if (roca && roca.parentNode) roca.parentNode.removeChild(roca);
      if (cab) cab.parentNode.removeChild(cab);
      $('k-cuerpo').style.display = 'none';
      $('k-pantalla').innerHTML = x;
      ponerRoca(roca);
      var t = /data-titulo="([^"]*)"/.exec(x); document.title = (t ? t[1] : 'Pantallas') + ' · Kindle';
      return;
    }
    if (/^\d{6}$/.test(String(x.codigo || ''))) {
      if (pendiente && /^[a-f0-9]{32}$/.test(String(x.sal || ''))) guardar('kdl_' + pendiente + x.sal);
      pendiente = '';
      pintarCodigo(x);
      return;
    }
    pendiente = '';
    mostrarEmparejar(AVISOS[x.aviso] || AVISOS.error);
  };
  /* La roca siempre visible (Juan, 4-dic-2026): la roca quieta de la entrada pasa a la cabecera de la pantalla del Hub, en
     una celda propia a la derecha (si la pantalla no trae cabecera, queda arriba a la derecha de la página). */
  function ponerRoca(roca) {
    if (!roca) return;
    var fila = null, cabs = $('k-pantalla').getElementsByTagName('div');
    for (var i = 0; i < cabs.length; i++) if (/(^|\s)cab(\s|$)/.test(cabs[i].className)) { var tr = cabs[i].getElementsByTagName('tr'); fila = tr.length ? tr[0] : null; break; }
    if (!fila) { $('k-pantalla').insertBefore(roca, $('k-pantalla').firstChild); return; }
    var td = document.createElement('td'); td.className = 'k-roca-td'; td.appendChild(roca); fila.appendChild(td);
  }
  function recoger() {
    if (intento >= INTENTOS) { aviso('No pude traer la pantalla del Hub. Revisa el wifi del Kindle o espera un minuto.'); return; }
    intento++;
    setTimeout(function () {
      var s = document.createElement('script');
      s.src = HUB + '?kt=' + boleto + '&n=' + intento;
      s.onerror = function () { window.kindleRecibir(null); };
      scriptVivo = s; document.getElementsByTagName('head')[0].appendChild(s);
    }, intento === 1 ? 1200 : ESPERA_MS);
  }
  /* op «pedir»: base es la parte de este Kindle (va en f-parte). op «ver»: base es la llave (va en f-llave). */
  function enviar(op, base) {
    boleto = nuevoBoleto(base); intento = 0;
    poner('f-op', op);
    poner('f-llave', op === 'ver' ? base : ''); poner('f-parte', op === 'pedir' ? base : ''); poner('f-azar', op === 'pedir' ? fuenteAzar() : '');
    poner('f-boleto', boleto);
    poner('f-ver', q('ver') || 'menu'); poner('f-p', q('p')); poner('f-fresco', q('fresco')); poner('f-ya', q('ya'));
    poner('f-m', q('m')); poner('f-i', q('i')); poner('f-t', q('t'));
    poner('f-alto', window.innerHeight || document.documentElement.clientHeight || 1024);
    poner('f-ancho', window.innerWidth || document.documentElement.clientWidth || 758);
    poner('f-equipo', String(navigator.userAgent || '').slice(0, 200));
    limpiarDireccion();
    /* Que «atrás» no repita un botón de Música. */
    try { if (window.history && history.replaceState && q('m')) history.replaceState(null, '', './?ver=musica'); } catch (e) {}
    /* Ni uno de Casa (casa.js): su boleto ya se gastó y la dirección queda en la pantalla Casa. */
    try { if (window.history && history.replaceState && q('t') && q('ver') === 'casa') history.replaceState(null, '', './?ver=casa'); } catch (e) {}
    $('k-form').submit();
    recoger();
  }
  /* Que «atrás» no vuelva a pedir otro código ni a olvidar: la dirección queda en el menú. */
  function limpiarDireccion() { try { if (window.history && history.replaceState && (q('nuevo') || q('olvidar'))) history.replaceState(null, '', './?ver=menu'); } catch (e) {} }
  function pedirCodigo() { borrar(); pendiente = azar(32); enviar('pedir', pendiente); }
  function olvidar() { borrar(); limpiarDireccion(); mostrarEmparejar('Listo: este Kindle ya no guarda la llave. Para revocarla del todo, hazlo en la app de Alma.'); }
  function arrancar() {
    var guardada = leer();
    if (q('olvidar') === '1') {
      if (!guardada) { limpiarDireccion(); mostrarEmparejar('Este Kindle no guarda ninguna llave.'); return; }
      confirmar('¿Olvidar este Kindle? Deja de ver tus pantallas aquí y, para volver, tendrás que emparejarlo otra vez.', 'Sí, olvidar este Kindle', olvidar);
      return;
    }
    if (q('nuevo') === '1') {
      if (guardada) { confirmar('Este Kindle ya tiene una llave guardada. Si pides otro código, se borra y tendrás que aprobarlo otra vez en la app de Alma.', 'Sí, pedir otro código', pedirCodigo); return; }
      pedirCodigo(); return;
    }
    if (guardada) enviar('ver', guardada); else mostrarEmparejar('');
  }
  if (typeof window.KINDLE_PRUEBA === 'function') {   // pruebas con datos inventados (.github/kindle.js)
    window.KINDLE_PRUEBA({ leer: leer, guardar: guardar, borrar: borrar, azar: azar, fuenteAzar: fuenteAzar, sha256: sha256, nuevoBoleto: nuevoBoleto, arrancar: arrancar });
    return;
  }
  arrancar();
})();

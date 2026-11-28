/* La entrada de las Pantallas del Kindle (#1128). ES5 de 2010, sin librerías: el navegador del Paperwhite 2 (firmware
   5.12) es un WebKit viejo, lento y con poca memoria, y no puede leer al Apps Script con XHR (CORS con redirección).
   Cada toque:
     1. inventa un boleto de un solo uso y manda la llave del dispositivo en el CUERPO de un formulario POST al Hub, hacia
        el marco escondido k-envio (la respuesta no se lee);
     2. recoge la pantalla ya armada con <script src="…/exec?kt=boleto">, que llama a kindleRecibir; si el Hub todavía no
        la tiene, vuelve a pedir unas pocas veces y, si no llega, lo dice (nunca se queda recargando).
   La llave:
     · nunca va en la URL (ni en un enlace, ni en el hash, ni en el historial, ni en el script): solo en f-llave;
     · se guarda en localStorage; si este navegador no lo guarda, en una cookie de solo /kindle/ y solo por https (viaja
       cifrada al servidor de la página, nunca a la URL). La revisa .github/kindle.js.
   La dirección de esta página solo trae qué pantalla ver (?ver=alma&p=2), nunca un secreto. Los botones de Música traen
   además m (el control), i (el número) y t (el boleto de botones de un solo uso que armó el Hub): después de mandarlos, la
   dirección vuelve a ?ver=musica para que «atrás» o volver a abrir la página no repita el toque. */
(function () {
  var CLAVE = 'kindle_llave', FORMATO = /^kdl_[a-f0-9]{64}$/, HUB = document.getElementById('k-form').action;
  var INTENTOS = 8, ESPERA_MS = 1500, boleto = '', intento = 0, scriptVivo = null;
  function $(id) { return document.getElementById(id); }
  function q(nombre) { var m = new RegExp('[?&]' + nombre + '=([a-z0-9]{1,8})(&|$)').exec(location.search || ''); return m ? m[1] : ''; }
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
    document.cookie = CLAVE + '=' + v + '; path=/kindle/; max-age=7776000; secure';
  }
  /* n letras hexadecimales: el azar del navegador si lo tiene, mezclado con Math.random y la hora. */
  function azar(n) {
    var a = null, s = '', i, b;
    try { if (window.crypto && window.crypto.getRandomValues && window.Uint8Array) { a = new window.Uint8Array(n / 2); window.crypto.getRandomValues(a); } } catch (e) { a = null; }
    for (i = 0; i < n / 2; i++) {
      b = ((a ? a[i] : 0) ^ Math.floor(Math.random() * 256) ^ ((new Date().getTime() >> (i % 8)) & 255)) & 255;
      s += (b < 16 ? '0' : '') + b.toString(16);
    }
    return s;
  }
  function poner(id, v) { $(id).value = v == null ? '' : String(v); }
  function aviso(texto) {
    $('k-abriendo').style.display = 'block';
    $('k-abriendo').innerHTML = '';
    $('k-abriendo').appendChild(document.createTextNode(texto));
    var b = document.createElement('a'); b.className = 'btn'; b.href = location.href; b.appendChild(document.createTextNode('Intentar otra vez'));
    $('k-abriendo').appendChild(b);
  }
  /* El Hub contesta aquí (el script del boleto). null = todavía no la tiene. */
  window.kindleRecibir = function (html) {
    if (scriptVivo && scriptVivo.parentNode) scriptVivo.parentNode.removeChild(scriptVivo);
    scriptVivo = null;
    if (!html) { recoger(); return; }
    var cab = $('k-cab'); if (cab) cab.parentNode.removeChild(cab);
    $('k-cuerpo').style.display = 'none';
    $('k-pantalla').innerHTML = html;
    var t = /data-titulo="([^"]*)"/.exec(html); document.title = (t ? t[1] : 'Pantallas') + ' · Kindle';
  };
  function recoger() {
    if (intento >= INTENTOS) { aviso('No pude traer la pantalla del Hub. Revisa el wifi del Kindle.'); return; }
    intento++;
    setTimeout(function () {
      var s = document.createElement('script');
      s.src = HUB + '?kt=' + boleto + '&n=' + intento;
      s.onerror = function () { window.kindleRecibir(null); };
      scriptVivo = s; document.getElementsByTagName('head')[0].appendChild(s);
    }, intento === 1 ? 1200 : ESPERA_MS);
  }
  function enviar(op, llave) {
    boleto = azar(32); intento = 0;
    poner('f-op', op); poner('f-llave', llave); poner('f-boleto', boleto);
    poner('f-ver', q('ver') || 'menu'); poner('f-p', q('p')); poner('f-fresco', q('fresco')); poner('f-ya', q('ya'));
    poner('f-m', q('m')); poner('f-i', q('i')); poner('f-t', q('t'));
    poner('f-alto', window.innerHeight || document.documentElement.clientHeight || 1024);
    poner('f-ancho', window.innerWidth || document.documentElement.clientWidth || 758);
    poner('f-equipo', String(navigator.userAgent || '').slice(0, 200));
    /* Que «atrás» no vuelva a pedir otro código: la dirección queda en el menú. */
    try { if (window.history && history.replaceState && q('nuevo')) history.replaceState(null, '', './?ver=menu'); } catch (e) {}
    /* Que «atrás» no repita un botón de Música. */
    try { if (window.history && history.replaceState && q('m')) history.replaceState(null, '', './?ver=musica'); } catch (e) {}
    $('k-form').submit();
    recoger();
  }
  function mostrarEmparejar(texto) {
    $('k-abriendo').style.display = 'none'; $('k-par').style.display = 'block';
    if (texto) { $('k-aviso').appendChild(document.createTextNode(texto)); $('k-aviso').style.display = 'block'; }
  }
  if (typeof window.KINDLE_PRUEBA === 'function') { window.KINDLE_PRUEBA({ leer: leer, guardar: guardar, borrar: borrar, azar: azar }); return; }   // pruebas con datos inventados
  if (q('olvidar') === '1') { borrar(); mostrarEmparejar('Listo: este Kindle ya no guarda la llave. Para revocarla del todo, hazlo en la app de Alma.'); return; }
  if (q('nuevo') === '1') { borrar(); var l = 'kdl_' + azar(64); guardar(l); enviar('pedir', l); return; }
  var llave = leer();
  if (llave) enviar('ver', llave); else mostrarEmparejar('');
})();

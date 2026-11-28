/* La entrada de las Pantallas del Kindle (#1128). ES5 de 2010, sin librerías: el navegador del Paperwhite 2 (firmware
   5.12) es un WebKit viejo, lento y con poca memoria. Esta página hace una sola cosa: lee la llave del dispositivo del
   navegador y la manda en el CUERPO de un formulario POST al Hub, que responde la pantalla ya armada. La llave:
     · nunca va en la URL (ni en un enlace, ni en el hash, ni en el historial): solo en el campo f-llave del formulario;
     · se guarda en localStorage; si este navegador no lo guarda, en una cookie de solo /kindle/ y solo por https (viaja
       cifrada al servidor de la página, nunca a la URL). La revisa .github/kindle.js.
   La dirección de esta página solo trae qué pantalla ver (?ver=alma&p=2), nunca un secreto. */
(function () {
  var CLAVE = 'kindle_llave', FORMATO = /^kdl_[a-f0-9]{64}$/;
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
  /* 64 letras hexadecimales: el azar del navegador si lo tiene, mezclado con Math.random y la hora. */
  function nuevaLlave() {
    var a = null, s = '', i, b;
    try { if (window.crypto && window.crypto.getRandomValues && window.Uint8Array) { a = new window.Uint8Array(32); window.crypto.getRandomValues(a); } } catch (e) { a = null; }
    for (i = 0; i < 32; i++) {
      b = ((a ? a[i] : 0) ^ Math.floor(Math.random() * 256) ^ ((new Date().getTime() >> (i % 8)) & 255)) & 255;
      s += (b < 16 ? '0' : '') + b.toString(16);
    }
    return 'kdl_' + s;
  }
  function poner(id, v) { $(id).value = v == null ? '' : String(v); }
  function enviar(op, llave) {
    poner('f-op', op); poner('f-llave', llave);
    poner('f-ver', q('ver') || 'menu'); poner('f-p', q('p')); poner('f-fresco', q('fresco')); poner('f-ya', q('ya'));
    poner('f-alto', window.innerHeight || document.documentElement.clientHeight || 1024);
    poner('f-ancho', window.innerWidth || document.documentElement.clientWidth || 758);
    poner('f-equipo', String(navigator.userAgent || '').slice(0, 200));
    /* Que «atrás» no vuelva a pedir otro código: la dirección queda en el menú. */
    try { if (window.history && history.replaceState && q('nuevo')) history.replaceState(null, '', './?ver=menu'); } catch (e) {}
    $('k-form').submit();
  }
  function mostrarEmparejar(aviso) {
    $('k-abriendo').style.display = 'none'; $('k-par').style.display = 'block';
    if (aviso) { $('k-aviso').appendChild(document.createTextNode(aviso)); $('k-aviso').style.display = 'block'; }
  }
  if (typeof window.KINDLE_PRUEBA === 'function') { window.KINDLE_PRUEBA({ leer: leer, guardar: guardar, borrar: borrar, nuevaLlave: nuevaLlave }); return; }   // capturas y pruebas con datos inventados
  if (q('olvidar') === '1') { borrar(); mostrarEmparejar('Listo: este Kindle ya no guarda la llave. Para revocarla del todo, hazlo en la app de Alma.'); return; }
  if (q('nuevo') === '1') { borrar(); var l = nuevaLlave(); guardar(l); enviar('pedir', l); return; }
  var llave = leer();
  if (llave) enviar('ver', llave); else mostrarEmparejar('');
})();

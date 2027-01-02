/* Spacio AM · Sesión firmada compartida (fase 1b, oct 2026)
   ---------------------------------------------------------------------------
   UN solo archivo para todas las apps. Se carga desde el Hub:
       <script src="https://hub.spacioam.com/js/sa-sesion.js"></script>
   (en <head>, antes de los demás scripts). Lo mantiene GitHub (repo del Hub);
   no forma parte de los proyectos de Claude Design.

   Qué hace, sin tocar el código de cada app:
   · Cuando el login (Apps Script de «Control de usuarios») responde ok con
     "session", la guarda: cookie sa_auth en .spacioam.com (compartida por todas
     las apps) + localStorage.
   · A toda llamada POST con cuerpo JSON a un Apps Script (script.google.com/macros)
     le añade "session" si no la trae ya.
   · Si un Apps Script responde { ok:false, error:"session" }, borra la sesión y
     recarga para volver al login.
   · Al cerrar sesión (SA.logout / SAAuth.clearSession) la borra, con las copias de la última vez (sa_foto:*).
   · Dentro de la app de Alma, todo cierre (tocado, vencido o hecho en otra pestaña o marco) y abrir el inicio sin sesión se lo dicen a la app (avisarApp).
   · SASesion.verificar() → perfil vigente para la sesión única entre apps.
   · Lecturas de hojas (docs.google.com/…/gviz/tq) → lector seguro del login (hojas privadas).
   --------------------------------------------------------------------------- */
(function (w) {
  if (w.__saSesion) return; w.__saSesion = true;
  var KEY = 'sa_auth', MAX = 30 * 86400;
  var LOGIN = 'AKfycbyX_ON7wF0Logs2EfL-K13MJXPDAGADWizVxJt_DP2ZAvSscS1qirYeZYOP5n-zfhnO';

  function dominio() { return /(^|\.)spacioam\.com$/i.test(location.hostname) ? '; domain=.spacioam.com' : ''; }
  function leer() {
    var v = null;
    try { var m = document.cookie.match(/(?:^|;\s*)sa_auth=([^;]*)/); if (m && m[1]) v = decodeURIComponent(m[1]); } catch (e) {}
    if (!v) { try { v = localStorage.getItem(KEY); } catch (e) {} }
    return v || null;
  }
  function guardar(s) {
    if (!s || typeof s !== 'string') return;
    try { document.cookie = KEY + '=' + encodeURIComponent(s) + dominio() + '; path=/; max-age=' + MAX + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch (e) {}
    try { localStorage.setItem(KEY, s); } catch (e) {}
  }
  /* Rastro de salidas: cada vez que este archivo saca a alguien, apunta por qué (las 5 últimas, en este teléfono).
     Las apps lo muestran en su login (SASesion.salidas()) para saber qué pasó sin adivinar. */
  function anotar(motivo, extra) {
    try {
      var l = JSON.parse(localStorage.getItem('sa_salidas') || '[]');
      l.unshift({ t: Date.now(), m: String(motivo || ''), x: String(extra || '').slice(0, 160), h: location.host });
      localStorage.setItem('sa_salidas', JSON.stringify(l.slice(0, 5)));
    } catch (e) {}
  }
  function salidas() { try { return JSON.parse(localStorage.getItem('sa_salidas') || '[]'); } catch (e) { return []; } }
  /* La app de Alma (alma-app Puente.swift, voz › salir): la sesión terminó, y la app cierra y borra lo que es de esa persona (Lo de hoy,
     Health, el Progreso). El ÚNICO aviso de salida del Hub: sale de borrar(), de un servidor que pide sesión cuando aquí no hay, de
     la página principal al enterarse de que otra pestaña o un marco la borró y de abrir el inicio sin sesión; ninguna
     página lo manda por su cuenta (.github/sesion-app.js). Fuera de la app no hace nada; repetirlo tampoco. */
  function avisarApp() { try { w.webkit.messageHandlers.alma.postMessage({ accion: 'voz', que: 'salir' }); } catch (e) {} }
  function borrar() {
    [dominio(), ''].forEach(function (d) { try { document.cookie = KEY + '=' + d + '; path=/; max-age=0'; } catch (e) {} });
    try { localStorage.removeItem(KEY); } catch (e) {}
    borrarCopias();
    avisarApp();
  }
  /* Las copias de la última vez de TODAS las apps (sa_foto:<app>:…, js/sa-copia.js) y la de Hoy y la bandeja del Hub (IndexedDB
     «sa_hub»), y las conversaciones, reviews y borradores del Hub (una por correo) se van con la sesión: la única función de cierre, la misma para el Hub y la app de Alma (cerrar en una borra también la otra). */
  function borrarCopias() {
    try { Object.keys(localStorage).forEach(function (k) { if (/^(sa_foto:|(sa_alma_hilos|sa_rv2|sa_borradores|sa_alma_cache|sa_hoy_v1)(:|$))/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
    try { w.indexedDB.deleteDatabase('sa_hub'); } catch (e) {}
  }
  /* Sesión única: comprueba la sesión firmada con el login y devuelve el perfil vigente (o null).
     Cada app la llama al arrancar, antes de mostrar su pantalla de login. Resultado en memoria 5 min. */
  var verif = null, DEFINITIVOS = { session: 1, no_user: 1, suspended: 1 };
  function verificar() {
    var s = leer(); if (!s) return Promise.resolve(null);
    if (verif && verif.s === s && Date.now() - verif.t < 300000) return verif.p;
    var estado = '';
    var p = (origFetch || w.fetch)('https://script.google.com/macros/s/' + LOGIN + '/exec', {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'verify', token: 'SpacioAM2026!', session: s })
    }).then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.profile) { estado = 'ok'; if (j.session) guardar(j.session); return j.profile; }
        /* Solo es «inválida» si el login lo dice claro (firma mala, usuario borrado o suspendido). Un error del
           login (cupo, hoja ocupada) no saca a nadie: se queda como «red». */
        estado = j && j.ok === false && DEFINITIVOS[j.error] ? 'invalida' : 'red';
        if (j && j.ok === false && j.error === 'session') { anotar('login: firma no válida', 'verify'); borrar(); }
        return null;
      })
      .catch(function () { estado = 'red'; return null; });
    verif = { s: s, t: Date.now(), p: p, estado: function () { return estado; } };
    return p;
  }
  /* Perfil incluido en la sesión (sin comprobar la firma): permite entrar AL INSTANTE y llamar a
     verificar() en segundo plano; si la firma no vale, la app cierra la sesión. Igual de seguro que el
     inicio de sesión recordado que ya usa cada app, y la seguridad real la ponen los backends. */
  function perfilRapido() {
    var d = dentro(leer());
    return !d || !d.p || !d.p.email || !d.exp || d.exp < Date.now() ? null : d.p;
  }
  /* Lo que dice la sesión por dentro, sin comprobar la firma; null si no hay o no se entiende. */
  function dentro(s) {
    try {
      var c = s.slice(0, s.lastIndexOf('.')).replace(/-/g, '+').replace(/_/g, '/');
      while (c.length % 4) c += '=';
      return JSON.parse(decodeURIComponent(escape(atob(c))));
    } catch (e) { return null; }
  }
  /* El inicio (del Hub o de Alma) se abrió sin sesión, o con una que ya pasó su fecha: la app se entera aunque nadie tocara «salir».
     Una que no se entiende no cuenta: esa la decide el login. */
  function inicioSinSesion() {
    if (w.top !== w || !/^hub\.spacioam\.com$/i.test(location.hostname) || !/^\/(index\.html|alma\/(index\.html|inicio\.html)?)?$/.test(location.pathname)) return;
    var s = leer(), d = dentro(s);
    if (!s || (d && d.exp && d.exp < Date.now())) avisarApp();
  }
  document.addEventListener('DOMContentLoaded', inicioSinSesion);
  /* La borró otra pestaña o un marco de esta página, en la página que sea: la principal también se lo dice a la app. */
  w.addEventListener('storage', function (e) {
    if (w.top === w && e && (e.key === KEY || e.key === null) && !e.newValue && !leer()) avisarApp();
  });
  /* Comprueba en segundo plano un ingreso instantáneo. Si la firma no vale o el perfil perdió el
     acceso a appKey, borra la sesión y llama a alFallar (por ejemplo, cerrar sesión y recargar). */
  function confirmar(appKey, alFallar) {
    verificar().then(function (p) {
      if (p && p.apps && (!appKey || p.apps[appKey])) return;
      if (!p && !(verif && verif.estado() === 'invalida')) return;   // sin red: no se cierra la sesión
      anotar(p ? 'sin permiso en ' + appKey : 'login: sesión no válida al abrir', appKey);
      borrar();
      try { alFallar && alFallar(); } catch (e) {}
    });
  }
  w.SASesion = { salidas: salidas, leer: leer, guardar: guardar, borrar: borrar, borrarCopias: borrarCopias, verificar: verificar, perfilRapido: perfilRapido, confirmar: confirmar };

  var esAppsScript = function (u) { return /script\.google(usercontent)?\.com\/macros\//.test(String(u || '')); };
  /* Lector seguro de hojas (fase 2): las descargas gviz de las hojas de Spacio AM pasan por el login, que
     comprueba la sesión y lee la hoja aunque sea privada. Sin sesión, o si el lector falla, se intenta la
     descarga directa de siempre (funciona mientras la hoja siga pública). Si dice que esa hoja no es para esta persona
     («hoja_no_permitida»), ahí termina: ni se repite ni va directo. */
  var RX_GVIZ = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{30,60}\/gviz\/tq(?:\?[^#]*)?)/;
  function leerHoja(q) {
    return origFetch('https://script.google.com/macros/s/' + LOGIN + '/exec', {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'hoja', token: 'SpacioAM2026!', session: leer(), q: q })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.error === 'session') { var es = new Error('session'); es.sesion = true; throw es; }
      if (!j || !j.ok || typeof j.csv !== 'string') { var el = new Error((j && j.error) || 'lector'); el.fin = !!j && j.error === 'hoja_no_permitida'; throw el; }
      return new Response(new Blob([j.csv], { type: 'text/csv;charset=utf-8' }), { status: 200, headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
    });
  }
  w.SASesion.leerHoja = leerHoja;
  /* Fase 1c: quien entró a una app ANTES de las sesiones firmadas tiene su sesión vieja guardada pero no la
     pulsera (sa_auth). El backend lo rechaza con error "session" y la app se quedaba vacía, sin pedir login.
     Si este navegador guarda la sesión vieja de alguna app, se borra y se recarga: la app muestra su login y
     al entrar recibe la pulsera. Huéspedes, firmantes y propietarios no tienen sesión vieja: no les pasa nada.
     Como mucho una vez cada 10 minutos, para no entrar en un ciclo. */
  var VIEJAS = ['sam_sess', 'sa-session', 'SPACIO_GROW_SESION', 'spacio_admin_user', 'spacio_admin_sesion_v1',
                'spacioam_admin_session', 'spacioam_admin_profile', 'sa_session'];
  function sinPulsera(accion) {
    try {
      if (/[?&](firmar|datos)=/.test(location.search)) return;   // enlace de firma (Docs) o de datos del cliente (Grow)
      var hay = VIEJAS.filter(function (k) { return localStorage.getItem(k) != null; });
      if (/(?:^|;\s*)sa_session=/.test(document.cookie)) hay.push('cookie');
      if (!hay.length) return;
      var t = +sessionStorage.getItem('sa_sin_pulsera') || 0;
      if (Date.now() - t < 600000) return;
      sessionStorage.setItem('sa_sin_pulsera', String(Date.now()));
      anotar('sin pulsera: el servidor pidió sesión y este teléfono no la tenía', String(accion || '') + ' · ' + (hay || []).join(','));
      VIEJAS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      [dominio(), ''].forEach(function (d) { try { document.cookie = 'sa_session=' + d + '; path=/; max-age=0'; } catch (e) {} });
      try { w.dispatchEvent(new Event('sa-sesion-vencida')); } catch (e) {}
      setTimeout(function () { w.SARecarga.recargar('sesion: sin pulsera'); }, 50);
    } catch (e) {}
  }
  var origFetch = w.fetch && w.fetch.bind(w);
  if (origFetch) {
    w.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var g = RX_GVIZ.exec(url);
      if (g && leer() && (!init || !init.method || String(init.method).toUpperCase() === 'GET')) {
        return leerHoja(g[1]).catch(function (e0) {   // un reintento antes de ir directo (la hoja privada no se puede leer directo)
          if (e0 && (e0.sesion || e0.fin)) throw e0;
          return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return leerHoja(g[1]); });
        }).catch(function (e) {
          /* Sesión vencida o inválida: no tiene sentido leer directo (la hoja es privada). Se borra para que la app pida entrar de nuevo. */
          if (e && e.sesion) { anotar('lector de hojas: sesión vencida', ''); borrar(); try { w.dispatchEvent(new Event('sa-sesion-vencida')); } catch (x) {} throw e; }
          if (e && e.fin) throw e;
          try { console.warn('[sa-sesion] lector de hojas: ' + (e && e.message) + ' · se intenta directo'); } catch (x) {}
          return origFetch(input, init);
        });
      }
      if (!esAppsScript(url)) return origFetch(input, init);
      var accion = '', mandada = null;
      try {
        if (init && typeof init.body === 'string' && /^\s*\{/.test(init.body)) {
          var b = JSON.parse(init.body); accion = String(b.action || '');
          var s = leer();
          if (s && !b.session) { b.session = s; init = Object.assign({}, init, { body: JSON.stringify(b) }); }
          mandada = b.session || null;
        }
      } catch (e) {}
      /* Se lee la respuesta UNA vez y se devuelve una copia nueva. Antes se usaba res.clone(): en Safari
         (iPad) la respuesta clonada de Apps Script a veces no terminaba de llegar y la app se quedaba
         esperando aunque el servidor ya había respondido. */
      var dbg = function (m) { try { w.saDbg && w.saDbg('  [sesión] ' + accion + ' · ' + m); } catch (e) {} };
      dbg('enviada');
      return origFetch(input, init).then(function (res) {
        dbg('respuesta ' + res.status + ' ' + res.type);
        if (res.type === 'opaque' || res.status < 200 || [204, 205, 304].indexOf(res.status) >= 0) return res;
        return res.text().then(function (txt) {
          dbg('leída ' + txt.length + ' bytes');
          try {
            var j = JSON.parse(txt);
            if (j && typeof j === 'object') {
              if (j.ok && j.session && url.indexOf(LOGIN) >= 0 && (accion === 'login' || accion === 'setInitialPassword' || (accion === 'setEmail' && mandada && mandada === leer()))) guardar(j.session);   // setEmail: cambió su propio correo, y sigue siendo su sesión la de este navegador
              else if (j.ok === false && j.error === 'session' && leer()) {
                /* Un backend dice «session»: antes de sacar a la persona se le pregunta al login. Solo si el login
                   confirma que la sesión ya no vale se cierra; si el login dice que vale o no contesta, se queda. */
                verif = null;
                verificar().then(function (p) { if (!p && verif && verif.estado() === 'invalida') { anotar('el servidor dijo «session» y el login lo confirmó', accion); borrar(); w.SARecarga.recargar('sesion: el login la confirmó vencida'); } });
              }
              else if (j.ok === false && j.error === 'session') { avisarApp(); sinPulsera(accion); }   // avisa aunque sinPulsera no tenga nada que borrar
            }
          } catch (e) {}
          var h = { 'Content-Type': res.headers.get('Content-Type') || 'application/json; charset=utf-8' };   // solo el tipo: copiar longitud/compresión del original confunde a Safari
          var nueva = new Response(txt, { status: res.status, statusText: res.statusText, headers: h });
          dbg('entregada');
          return nueva;
        });
      });
    };
  }

  /* Cerrar sesión: envuelve SA.logout y SAAuth.clearSession en cuanto existan. */
  function envolver() {
    try {
      if (w.SA && w.SA.logout && !w.SA.logout.__ses) {
        var lo = w.SA.logout; w.SA.logout = function () { borrar(); return lo.apply(this, arguments); }; w.SA.logout.__ses = true;
      }
      if (w.SAAuth && !w.SAAuth.session) { w.SAAuth.session = leer; w.SAAuth.clearSession = borrar; }
    } catch (e) {}
  }
  envolver();
  document.addEventListener('DOMContentLoaded', envolver);

  /* Hub: quien tenga la sesión antigua del Hub (sa_session) pero no la firmada, vuelve a iniciar sesión una
     vez. Sin la firmada no puede leer las hojas privadas (ALMA, usuarios) y vería el Hub vacío. */
  if (/^hub\.spacioam\.com$/i.test(location.hostname)) {
    w.addEventListener('load', function () {
      try {
        if (leer() || sessionStorage.getItem('sa_relogin')) return;
        if (w.SA && w.SA.isValidSession && w.SA.isValidSession()) {
          sessionStorage.setItem('sa_relogin', '1');
          if (w.SA.logout) w.SA.logout();
          w.SARecarga.recargar('sesion: la del Hub era la antigua');
        }
      } catch (e) {}
    });
  }
  /* Epi: los técnicos con la sesión antigua guardada (sam_sess) pero sin la firmada vuelven una vez al login.
     Sin la firmada no pueden leer la hoja de Guest app (wi-fi de las propiedades) cuando sea privada. */
  if (/^epi\.spacioam\.com$/i.test(location.hostname)) {
    try {
      if (!leer() && !sessionStorage.getItem('sa_relogin') && localStorage.getItem('sam_sess')) {
        sessionStorage.setItem('sa_relogin', '1');
        localStorage.removeItem('sam_sess');
      }
    } catch (e) {}
  }
  w.addEventListener('load', envolver);

  /* ── Recarga y Caja negra (Juan, 5-dic-2026: «crashes» del Hub; abre una notificación, la conversación se cierra, se
     actualiza y vuelve al inicio) ──
     Recarga: SARecarga.recargar(motivo) y SARecarga.ir(url, motivo) son la ÚNICA forma de volver a cargar una página.
     Antes de irse anotan quién la pidió; nadie más recarga por su cuenta (lo revisa .github/recarga-unica.js).
     Caja negra: en cada carga anota en este teléfono la página (solo la ruta, sin ?, # ni ids), la hora y la causa:
       · navegacion / atras / arranque: lo normal (tocar un enlace, volver, abrir la app limpia);
       · recarga: la pidió el código, con quién (version, sesion, tirar, salir…);
       · recarga_sin_dueno: el navegador recargó sin que el código lo pidiera (botón de recargar o WebKit tras caerse);
       · proceso_muerto: la página anterior de esta pestaña no se cerró (sin pagehide): iOS la mató; primer_plano dice
         si estaba a la vista (un «crash») o en segundo plano;
       · app_reabierta: la app se abrió de nuevo y la vez anterior no se cerró bien (iOS la cerró);
       · bfcache: volvió de la memoria del navegador sin cargar.
     Junto va lo que ayuda a entender la memoria: nodos de la página, intervalos vivos, memoria (si el navegador la da),
     cuánto vivió la anterior y los últimos errores (solo el mensaje, recortado). Nada de huéspedes, textos ni ids.
     Se manda al Hub en lotes chicos (acción cajaNegra, apps-script/cajanegra.js); el robot lo lee con recargas_listar.
     Una página dice dónde está con SACaja.lugar("alma:conversacion") (sin ids). */
  (function () {
    var cerrar = function () {};   // la caja negra lo llena: marca esta página como cerrada a propósito
    function anotarMotivo(motivo) {
      try { w.sessionStorage.setItem('sa_caja_motivo', JSON.stringify({ m: String(motivo || 'sin motivo').slice(0, 80), t: Date.now(), r: location.host.replace(/\.spacioam\.com$/, '') + String(location.pathname || '/').split(/[?#]/)[0] })); } catch (e) {}
      try { cerrar(); } catch (e) {}
    }
    function recargar(motivo) { anotarMotivo(motivo); location.reload(); }
    function ir(url, motivo) { anotarMotivo(motivo); location.replace(url); }
    w.SARecarga = { recargar: recargar, ir: ir };
    try { caja(); } catch (e) {}   // la caja negra nunca tumba la página
    function caja() {
    var EXEC = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
    var K_LOG = 'sa_caja', K_VIVA = 'sa_caja_viva', K_MOT = 'sa_caja_motivo', K_TAB = 'sa_caja_tab', K_ENV = 'sa_caja_envio';
    var ls = null, ss = null; try { ls = w.localStorage; ss = w.sessionStorage; } catch (e) {}
    var jl = function (st, k, def) { try { var v = st && st.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
    var js = function (st, k, v) { try { if (st) st.setItem(k, JSON.stringify(v)); } catch (e) {} };
    var ahora = function () { return Date.now(); };
    /* La ruta sin datos: sin ? ni #, y cualquier tramo largo con números (un id) se vuelve «:id». */
    function ruta(p) { return String(p || '/').split(/[?#]/)[0].split('/').map(function (x) { return /\d{4,}|[A-Za-z0-9_-]{20,}/.test(x) ? ':id' : x; }).join('/').slice(0, 80); }
    function aqui() { return location.host.replace(/\.spacioam\.com$/, '') + ruta(location.pathname); }
    var lugar = '';
    function version() {
      try { var s = document.querySelector('script[src*="sa-nav.js?v="]'); if (s) return (s.getAttribute('src').match(/[?&]v=([^&]+)/) || [])[1] || ''; } catch (e) {}
      return '';
    }
    /* Intervalos vivos: un contador (setInterval sin su clearInterval se acumula al navegar dentro de una página). */
    var ivs = {}, ivN = 0;
    try {
      var si = w.setInterval, ci = w.clearInterval;
      if (typeof si === 'function' && typeof ci === 'function') w.setInterval = function () { var id = si.apply(w, arguments); if (!ivs[id]) { ivs[id] = 1; ivN++; } return id; };
      if (typeof si === 'function' && typeof ci === 'function') w.clearInterval = function (id) { if (ivs[id]) { delete ivs[id]; ivN--; } return ci.apply(w, arguments); };
    } catch (e) {}
    var errores = [];
    function limpiarTxt(t) { return String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '@').replace(/\+?\d[\d\s-]{6,}\d/g, '#').replace(/"[^"]{25,}"/g, '"…"').slice(0, 140); }
    w.addEventListener('error', function (e) { if (errores.length < 3 && e && e.message) errores.push(limpiarTxt(e.message) + ' @' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + (e.lineno || 0)); });
    w.addEventListener('unhandledrejection', function (e) { if (errores.length < 3) errores.push('promesa: ' + limpiarTxt(e && e.reason && (e.reason.message || e.reason))); });
    function medidas() {
      var m = {};
      try { m.dom = document.getElementsByTagName('*').length; } catch (e) {}
      m.iv = ivN;
      try { if (performance.memory) m.mb = Math.round(performance.memory.usedJSHeapSize / 1048576); } catch (e) {}
      return m;
    }
    function anotarEv(ev) {
      var l = jl(ls, K_LOG, []); if (!Array.isArray(l)) l = [];
      l.push(ev); js(ls, K_LOG, l.slice(-60));
    }

    /* 1 · ¿Por qué se cargó esta página? */
    var tab = jl(ss, K_TAB, null), nueva = !tab;
    if (nueva) { tab = String(ahora()) + Math.random().toString(36).slice(2, 6); js(ss, K_TAB, tab); }
    var vivas = jl(ls, K_VIVA, {}); if (!vivas || typeof vivas !== 'object') vivas = {};
    var previa = vivas[tab] || null;
    var app = false; try { app = !!(navigator.standalone || w.matchMedia('(display-mode: standalone)').matches || (w.webkit && w.webkit.messageHandlers)); } catch (e) {}
    if (nueva && app) {   // la app (pantalla de inicio o la de iPhone) se abrió de cero: ¿la vez anterior quedó sin cerrar? (en la computadora, otra pestaña viva confundiría)
      /* Otra vista viva de la app (la app de iPhone abre la roca en su propia vista) late cada 5 s: solo cuenta una callada hace 15 s o más. */
      Object.keys(vivas).forEach(function (k) { var v = vivas[k], h = ahora() - (v && v.b || 0); if (v && !v.fin && h >= 15000 && h < 86400000 && (!previa || v.b > previa.b)) previa = v; });
    }
    var mot = jl(ss, K_MOT, null); try { ss && ss.removeItem(K_MOT); } catch (e) {}
    if (mot && ahora() - (mot.t || 0) > 60000) mot = null;
    var tipo = ''; try { var n = performance.getEntriesByType('navigation')[0]; tipo = n ? n.type : ''; } catch (e) {}
    if (!tipo) { try { tipo = ['navigate', 'reload', 'back_forward'][performance.navigation.type] || ''; } catch (e) {} }
    /* La app de iPhone cambió por la vista liviana una página que iOS mató (alma-app ProcesoMuertoReglas, 6-dic-2026): la
       dirección trae muerto=1&desde=<ruta sin ids>. La página que murió ya no pudo escribir: se anota aquí y la marca se
       borra de la dirección (recargar no la vuelve a anotar). */
    var muerta = null;
    try {
      var qm = new URLSearchParams(location.search);
      if (qm.get('muerto') === '1') {
        muerta = String(qm.get('desde') || '').replace(/[^A-Za-z0-9_./:-]/g, '').slice(0, 80);
        qm.delete('muerto'); qm.delete('desde');
        history.replaceState(history.state, '', location.pathname + (String(qm) ? '?' + qm : '') + (location.hash || ''));
      }
    } catch (e) {}
    var causa, det = { nav: tipo };
    if (muerta !== null) { causa = 'proceso_muerto'; det.desde = muerta; det.app = 1; det.primer_plano = true; }
    else if (mot) { causa = 'recarga'; det.quien = String(mot.m || '').slice(0, 60); det.desde = mot.r; }
    else if (previa && !previa.fin) {
      causa = nueva ? 'app_reabierta' : 'proceso_muerto';
      det.desde = previa.r; det.lugar_antes = previa.l || ''; det.vis_antes = previa.v || '';
      det.primer_plano = previa.v === 'visible' && ahora() - (previa.b || 0) < 30000;
      det.hace_s = Math.round((ahora() - (previa.b || 0)) / 1000); det.vivio_s = Math.round(((previa.b || 0) - (previa.t || 0)) / 1000);
      if (previa.m) det.medidas_antes = previa.m; if (previa.e && previa.e.length) det.errores_antes = previa.e;
    }
    else if (tipo === 'reload') causa = 'recarga_sin_dueno';
    else if (tipo === 'back_forward') causa = 'atras';
    else causa = nueva ? 'arranque' : 'navegacion';
    if (previa && previa.fin && causa !== 'recarga') { det.desde = det.desde || previa.r; }
    var t0 = ahora();
    anotarEv({ t: t0, a: aqui(), c: causa, d: det, v: version() });
    /* La versión sale de los scripts de la página, que todavía no existen (este archivo va primero): se completa al cargar. */
    document.addEventListener('DOMContentLoaded', function () {
      var l = jl(ls, K_LOG, []), v = version(); if (!v || !Array.isArray(l)) return;
      l.forEach(function (x) { if (x.t === t0 && !x.v) x.v = v; }); js(ls, K_LOG, l);
    });

    /* 2 · Latido: esta pestaña está viva (y si está a la vista). Si la próxima carga no ve su «fin», murió sin cerrarse. */
    var cerrada = false;   // después de pagehide la página ya se fue: ningún latido la vuelve a marcar viva
    function latir(fin) {
      if (fin) cerrada = true;
      var vv = jl(ls, K_VIVA, {}); if (!vv || typeof vv !== 'object') vv = {};
      Object.keys(vv).forEach(function (k) { if (k !== tab && (vv[k].fin || ahora() - (vv[k].b || 0) > 86400000)) delete vv[k]; });
      vv[tab] = { t: t0, b: ahora(), r: aqui(), l: lugar, v: document.visibilityState, m: medidas(), e: errores.slice(), fin: cerrada ? 1 : 0 };
      js(ls, K_VIVA, vv);
    }
    latir(false);
    if (typeof w.setInterval === 'function') w.setInterval(function () { if (document.visibilityState === 'visible') latir(false); }, 5000);
    document.addEventListener('visibilitychange', function () { latir(false); });
    w.addEventListener('pagehide', function () { latir(true); });
    w.addEventListener('pageshow', function (e) { if (e && e.persisted) { cerrada = false; latir(false); anotarEv({ t: ahora(), a: aqui(), c: 'bfcache', d: {}, v: version() }); } });

    /* 3 · Al Hub, en lotes chicos: lo raro a los 6 s; lo normal, como mucho cada 15 min. Solo con sesión. */
    var NORMAL = { navegacion: 1, atras: 1, arranque: 1, bfcache: 1 };
    function mandar() {
      try {
        var s = leer(); if (!s || !origFetch) return;
        var l = jl(ls, K_LOG, []); if (!Array.isArray(l) || !l.length) return;
        var raro = l.some(function (x) { return !NORMAL[x.c]; }), ult = +(jl(ls, K_ENV, 0)) || 0;
        if (!raro && ahora() - ult < 900000) return;
        var lote = l.slice(0, 30);
        js(ls, K_ENV, ahora());
        origFetch(EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store',
          body: JSON.stringify({ hub: 1, action: 'cajaNegra', token: 'SpacioAM2026!', session: s, eventos: lote }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j || !j.ok) return;
            var resto = jl(ls, K_LOG, []).filter(function (x) { return !lote.some(function (y) { return y.t === x.t && y.c === x.c && y.a === x.a; }); });
            js(ls, K_LOG, resto);
          }).catch(function () {});
      } catch (e) {}
    }
    if (typeof w.setTimeout === 'function') w.setTimeout(mandar, 6000); else if (typeof setTimeout === 'function') setTimeout(mandar, 6000);

    cerrar = function () { latir(true); };
    w.SACaja = { lugar: function (l) { if (l != null) { lugar = String(l).slice(0, 40); latir(false); } return lugar; }, leer: function () { return jl(ls, K_LOG, []); }, mandar: mandar, causa: causa };
    }
  })();

  /* Desliza para actualizar (Juan, 16-nov-2026): el estándar de todas las páginas viaja con este archivo,
     que ya cargan todas las apps. Ver js/sa-tirar.js. */
  try {
    if (!w.SATirar && !document.getElementById('sa-tirar-js')) {
      var st = document.createElement('script');
      st.id = 'sa-tirar-js'; st.async = true;
      st.src = 'https://hub.spacioam.com/js/sa-tirar.js?v=2026-12-05-recarga';
      (document.head || document.documentElement).appendChild(st);
    }
  } catch (e) {}
})(window);

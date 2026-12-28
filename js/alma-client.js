/* Spacio AM · Cliente del hub para ALMA (asistente nocturno de huéspedes).
   Hoja de ALMA: ALMA_CONTROL · ALMA_COLA · ALMA_LOG · ALMA_INSTRUCCIONES
   Lectura: gviz CSV directo de la hoja. Escritura y IA: el Apps Script de ALMA
   (alma-hub-api.gs) vía POST text/plain {hub:1, action, token, ...}.        */
(function (global) {
  var CFG = {
    sheetId: '1K8_MUCmJ4_Ks4DMKLSCbua1qC7X6QuilRaMvCquZ7kk',
    url: 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec',   // URL /exec del Apps Script de ALMA
    webappSheetId: '12TF-FO6vld2VkzDr9YlUnHlNjh4d1u9Ss6qWz3F3KeQ',   // hoja de hola.spacioam.com (solo lectura: Reservas)
    token: 'SpacioAM2026!'
  };
  function parseCsv(text) {
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  /* ALMA_CONTROL se lee por POSICIÓN (A = clave, B = valor): una cabecera dañada no puede "apagar" nada.
     Celdas con varias líneas (filas fusionadas) se desarman línea por línea. */
  function readControl() {
    var u = 'https://docs.google.com/spreadsheets/d/' + CFG.sheetId + '/gviz/tq?tqx=out:csv&sheet=ALMA_CONTROL&_=' + Date.now();
    return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
      var out = [], vistos = {};
      parseCsv(t).forEach(function (r, fi) {
        /* Celda fusionada: gviz entrega "CLAVE TOGGLE MODO HORARIO" / "valor ON AUTO OFF" (separado por espacios o saltos). Las claves nunca llevan espacios. */
        var ka = String(r[0] || '').trim().split(/\s+/), vb = String(r[1] || '').trim().split(/\s+/);
        ka.forEach(function (k, i) {
          var K = k.trim().toUpperCase(); if (!K || K === 'CLAVE') return;
          var v = ka.length === 1 ? String(r[1] || '').trim() : (vb[i] != null ? vb[i] : '').trim();
          if (/^VALOR$/i.test(v)) v = '';
          if (vistos[K] && !v) return;
          vistos[K] = 1; out.push({ _fila: fi + 1, clave: K, valor: v });
        });
      });
      return out;
    });
  }
  function readTab(name, sheetId) {
    var u = 'https://docs.google.com/spreadsheets/d/' + (sheetId || CFG.sheetId) + '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(name) + '&_=' + Date.now();
    return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
      var rows = parseCsv(t).filter(function (r) { return r.some(function (c) { return c && c.trim(); }); });
      if (!rows.length) return [];
      var head = rows[0].map(function (h) { return String(h || '').trim().toLowerCase(); });
      return rows.slice(1).map(function (r, i) {
        var o = { _fila: i + 2 };
        head.forEach(function (k, j) { o[k] = r[j] == null ? '' : r[j]; });
        return o;
      });
    });
  }
  /* Cada llamada tiene tiempo máximo: en iPhone una petición cortada al pasar a segundo plano nunca responde
     y dejaba el hub sin actualizar hasta cerrarlo. */
  var LENTAS = { chats: 1, claudioEscribir: 1, notas: 1, mapasImplementar: 1, inicio: 1, pruebaTerminar: 1, pruebaNota: 1, bandeja: 1, cola: 1, redactarHub: 1, ajustarBorrador: 1, apelacionReview: 1, respuestaReview: 1, reviewHuesped: 1, guestReview: 1, enviarReview: 1, publicarRespuesta: 1, proponerMejora: 1, responder: 1, hilo: 1, reservaInfo: 1, probarPush: 1, opEnviar: 1, uiAccion: 1, opHilo: 1, opLista: 1, almaFoto: 1, almaArchivo: 1, areas: 1, fotosContacto: 1, agentes: 1, dictar: 1, mejorarCampo: 1, adjunto: 1 };
  var SALEN = { responder: 1, responderWa: 1 };
  /* Google a veces no logra leer el código del Hub y responde su página de error («reading from storage», DEADLINE_EXCEEDED)
     sin correr nada (8-dic-2026: 1 de cada 6 pedidos). Como el pedido no llegó a correr, se repite una sola vez, también si
     envía un mensaje. Cualquier otra falla no se repite: pudo haber corrido. */
  var GOOGLE_NO_CARGO = /DEADLINE_EXCEEDED|error occurred while reading from storage/;
  function call(action, payload, intento) {
    if (!CFG.url) return Promise.resolve({ ok: false, error: 'no_url' });
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    /* Rehacer un mapa entero (mapasAjustar) escribe todo el mapa de nuevo: puede pasar del minuto. Una nota de voz larga
       (pruebaNota: hasta 10 min de audio) sube, se guarda en Drive y se pasa a texto: también (Juan, 7-dic-2026). */
    var reloj = setTimeout(function () { if (ctl) ctl.abort(); }, action === 'mapasAjustar' || action === 'pruebaNota' || action === 'notas' ? 150000 : LENTAS[action] ? 60000 : 25000);
    /* Enviar un mensaje: keepalive hace que el pedido termine de salir aunque se cierre la pestaña o se cambie de app;
       el servidor lo envía igual y avisa a quien lo escribió si no salió (apps-script/envio.js). */
    var seguir = SALEN[action] === 1 || COLA_SI[action] === 1;   // lo de la cola sin pérdidas también termina de salir al cerrar
    return fetch(CFG.url, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', keepalive: seguir, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: CFG.token, session: global.SAAuth && SAAuth.session ? SAAuth.session() : null }, payload || {}))
    }).then(function (r) {
      return r.text().then(function (t) {
        if (GOOGLE_NO_CARGO.test(t)) return { ok: false, error: 'google_no_cargo' };
        if (!r.ok) return { ok: false, error: 'HTTP ' + r.status };
        try { return JSON.parse(t); } catch (x) { return { ok: false, error: 'respuesta inválida del Apps Script' }; }
      });
    })
      .then(function (j) {
        clearTimeout(reloj);
        if (j && j.error === 'google_no_cargo' && !intento) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return call(action, payload, 1); });
        if (global.SAAuth && SAAuth.checkResponse) SAAuth.checkResponse(j); return j;
      })
      .catch(function (e) { clearTimeout(reloj); return { ok: false, error: e && e.name === 'AbortError' ? 'timeout' : 'red', detail: String(e) }; });
  }

  /* ── COLA SIN PÉRDIDAS (Juan, 18-dic-2026: «al seleccionar ya quisiera salir de esa pantalla… se queda guardando en el
     background. Si no pudo guardar… seguimos intentando y se queda guardado en el dispositivo. Esa elección nunca la
     perdemos»). UNA sola función para lo que la persona decide con un toque: colaMandar(action, body, o) lo guarda PRIMERO
     en el aparato (localStorage «alma-cola-envios», el mismo origen en el navegador y en la app) y responde en el acto; el
     envío al Hub va atrás y se borra del aparato solo cuando el Hub dice ok. Cada envío lleva su cid: el Hub no guarda dos
     veces lo mismo (pruebaElegir_, apps-script/pruebaguiada.js). Solo acciones que el Hub repite sin duplicar (COLA_SI).
     Las reglas (Consejo de #1922):
       · ORDEN: la misma clave (una prueba y su pregunta) vale lo último. Lo que no salió se reemplaza; lo que va en camino y
         falla se suelta si ya hay algo más nuevo de su clave, y nunca sale algo si hay uno más viejo de su clave pendiente.
       · REINTENTOS: 2 s, 8 s, 30 s, 1 min y luego cada 5 min, SIN TOPE (red, candado ocupado, cuota, respuesta rara…). Solo
         se suelta lo que el Hub marca definitivo (definitivo: true: la prueba ya no existe, la opción o la pregunta no
         existen); «Solo el administrador principal.» espera una sesión nueva. Sin sesión, espera.
       · DE QUIÉN: cada envío guarda el usuario de su sesión y solo sale con esa sesión. Vence a los 7 días (COLA_VENCE).
       · LO QUE SE SUELTA (definitivo, vencido o sin lugar en COLA_MAX) va a «no llegó» (alma-cola-nollego) y se avisa por
         colaOir: el inicio lo dice con «Elegir otra vez».
       · UNA PESTAÑA A LA VEZ: la tanda se toma con navigator.locks («alma-cola», ifAvailable) y, de respaldo, una marca
         «yendo» con hora en el aparato que vence a los 30 s.
       · Sin localStorage (lsMalo): vive en memoria y en_aparato es false; la prueba pide esperar al ok.
     La vacía cualquier página que cargue este archivo: al cargar, al volver la red (online) y al volver a la app. El envío
     va con keepalive: termina de salir aunque se cierre la página.
     Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md): la elección se guarda primero en el aparato. ── */
  var COLA_LS = 'alma-cola-envios', COLA_NO_LS = 'alma-cola-nollego', COLA_YENDO_LS = 'alma-cola-yendo', COLA_SI = { pruebaElegir: 1, pendienteHecho: 1, pendienteResolver: 1 };
  var COLA_ESPERAS = [2e3, 8e3, 30e3, 60e3], COLA_CADA = 300e3, COLA_MAX = 60, COLA_VENCE = 7 * 864e5, COLA_YENDO_MS = 30e3, COLA_HORA = 3600e3;
  var COLA = { mem: [], no: [], lsMalo: false, yendo: '', timer: 0, oyen: [], tanda: false };
  var COLA_SOLO_PRINCIPAL = 'Solo el administrador principal.';
  function colaLs(k, def) { if (COLA.lsMalo) return null; try { var v = JSON.parse(global.localStorage.getItem(k) || def); return v; } catch (e) { return null; } }
  function colaLsPoner(k, v) { if (COLA.lsMalo) return false; try { global.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { COLA.lsMalo = true; return false; } }
  function colaLeer() { var l = colaLs(COLA_LS, '[]'); if (Array.isArray(l)) { COLA.mem = l; return l.slice(); } return COLA.mem.slice(); }   // sin localStorage: en memoria
  function colaEscribir(l) {
    var sobra = l.length > COLA_MAX ? l.slice(0, l.length - COLA_MAX) : [];
    COLA.mem = l.slice(-COLA_MAX); colaLsPoner(COLA_LS, COLA.mem);
    sobra.forEach(function (x) { colaSoltar(x, 'No cupo en el aparato (más de ' + COLA_MAX + ' envíos esperando).', true); });   // nada se bota en silencio
    return !COLA.lsMalo;
  }
  function colaCid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function colaAvisar(x) { COLA.oyen.slice().forEach(function (fn) { try { fn(x); } catch (e) {} }); }
  /* La sesión: el texto (para «espera una sesión nueva») y su usuario (el correo; para que salga solo con su dueño) */
  function colaSesion() { var s = null; try { s = global.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {} return s ? (typeof s === 'string' ? s : JSON.stringify(s)) : ''; }
  function colaUsuario() {
    var s = null; try { s = global.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {}
    if (!s) return '';
    if (typeof s === 'object') return String(s.e || s.email || '').toLowerCase();
    try { var b = String(s).split('.')[0].replace(/-/g, '+').replace(/_/g, '/'); var j = JSON.parse(global.atob(b)); return String(j.e || j.email || '').toLowerCase(); } catch (e) {}
    return String(s).slice(0, 24);
  }
  function colaYendoAjeno() { var y = colaLs(COLA_YENDO_LS, 'null'); return !!(y && y.hasta > Date.now() && y.cid !== COLA.yendo); }
  function colaMandar(action, body, o) {
    if (COLA_SI[action] !== 1) return { ok: false, error: 'Esa acción no va por la cola.' };
    o = typeof o === 'string' ? { clave: o } : (o || {});
    var clave = String(o.clave || ''), l = colaLeer(), mismo = JSON.stringify(body || {});
    var ya = clave ? l.filter(function (x) { return x.clave === clave; }).pop() : null;
    var sinId = function (b) { return JSON.stringify(Object.assign({}, b, { cid: undefined, creada: undefined })); };
    if (ya && sinId(ya.body) === sinId(JSON.parse(mismo))) return { ok: true, cid: ya.cid, en_aparato: !COLA.lsMalo, repetido: true };   // doble toque
    var x = { cid: colaCid(), action: action, body: JSON.parse(mismo), clave: clave, titulo: String(o.titulo || '').slice(0, 80), enlace: String(o.enlace || '').slice(0, 200), completa: !!o.completa, usuario: colaUsuario(), creada: Date.now(), intentos: 0, proximo: 0 };
    x.body.cid = x.cid; x.body.creada = x.creada;   // el Hub no deja que una vieja pise a una más nueva
    var yendo = COLA.yendo || ((colaLs(COLA_YENDO_LS, 'null') || {}).cid || '');
    l = l.filter(function (y) { return !(clave && y.clave === clave && y.cid !== yendo); });   // lo que no salió se reemplaza
    l.push(x); var guardada = colaEscribir(l);
    setTimeout(colaAgenda, 0);
    return { ok: true, cid: x.cid, en_aparato: guardada };
  }
  function colaQuitar(cid) { colaEscribir(colaLeer().filter(function (x) { return x.cid !== cid; })); }
  /* Se suelta: a «no llegó» (con su prueba y su enlace) y se avisa. reemplazada = había algo más nuevo: sin aviso. */
  function colaSoltar(x, error, ya) {
    if (!ya) { COLA.mem = colaLeer().filter(function (y) { return y.cid !== x.cid; }); colaLsPoner(COLA_LS, COLA.mem); }
    var no = colaNoLlego(); no.push({ cid: x.cid, action: x.action, clave: x.clave, titulo: x.titulo || '', enlace: x.enlace || '', opcion: (x.body || {}).opcion || '', error: String(error || '').slice(0, 160), ts: Date.now() });
    COLA.no = no.slice(-20); colaLsPoner(COLA_NO_LS, COLA.no);
    colaAvisar({ cid: x.cid, action: x.action, body: x.body, clave: x.clave, ok: false, error: String(error || '') });
  }
  /* ── TOCAR SIN ESPERAR: la ÚNICA función para un toque que se puede deshacer (Juan, 24-dic-2026;
     Decisión 195 (docs/decisiones/195-al-instante.md)). La pantalla ya cambió cuando se llama; aquí se manda, y si no quedó, volver(error)
     la deja como estaba y lo dice.
       · TOQUE_COLA: va por la cola sin pérdidas (sin señal se guarda en el aparato y sale al volver, con su cid: el Hub no lo
         hace dos veces, toqueUnaVez_ en apps-script/toque.js).
       · TOQUE_DIRECTO: toques sobre la conversación de un huésped. Nunca se guardan en el aparato (su clave puede llevar el
         teléfono, y marcarla «Resuelta» horas después taparía un mensaje nuevo): sin señal, el botón vuelve enseguida.
     Cualquier otra acción (mensajes, pagos, borrar, permisos, códigos, unir un cambio) se niega: esa espera al servidor.
     o = { clave, titulo, volver(error) (false = no lo dijo: sale el aviso del inicio), listo(respuesta) } → true si lo tomó. */
  var TOQUE_COLA = { pendienteHecho: 1, pendienteResolver: 1 }, TOQUE_DIRECTO = { 'bandeja:resolver': 1, 'bandeja:posponer': 1, 'bandeja:carpeta': 1 };
  var TOQUES = {}, toqueOye = false;
  function toque(action, body, o) {
    o = o || {};
    var volver = function (e) { if (o.volver) { try { return o.volver(e || 'No se pudo guardar.'); } catch (x) {} } return false; }, listo = function (r) { if (o.listo) { try { o.listo(r); } catch (x) {} } };
    if (TOQUE_COLA[action] === 1) {
      if (!toqueOye) { toqueOye = true; colaOir(function (x) {
        var t = TOQUES[x.cid]; if (!t) return; delete TOQUES[x.cid];
        if (x.ok) t.listo(x.r); else if (t.volver(x.error) !== false) colaNoLlegoVisto(x.cid);   // esta pantalla ya lo dijo; con false, lo dice el aviso del inicio (noLlegoAvisar, js/sa-prueba.js)
      }); }
      var r = colaMandar(action, body, { clave: o.clave || action + '|' + String((body || {}).id || ''), titulo: o.titulo });
      if (r.cid && !TOQUES[r.cid]) TOQUES[r.cid] = { volver: volver, listo: listo };
      return r.ok;
    }
    if (TOQUE_DIRECTO[action + ':' + String((body || {}).op || '')] === 1) {
      call(action, body).then(function (r) { if (r && r.ok) listo(r); else volver(r && /^(red|timeout)$/.test(r.error || '') ? 'Sin conexión: quedó como estaba.' : r && r.error); });
      return true;
    }
    volver('Esa acción espera al servidor.'); return false;
  }
  function colaNoLlego() { var l = colaLs(COLA_NO_LS, '[]'); return Array.isArray(l) ? l : COLA.no.slice(); }
  function colaNoLlegoVisto(cid) { COLA.no = colaNoLlego().filter(function (x) { return x.cid !== cid; }); colaLsPoner(COLA_NO_LS, COLA.no); }
  function colaEspera(n) { return COLA_ESPERAS[n - 1] || COLA_CADA; }
  /* El que toca: el primero de su clave (nunca uno más nuevo antes que uno más viejo), ya a tiempo y de esta sesión */
  function colaQuien(l) {
    var ya = Date.now(), visto = {}, u = colaUsuario(), s = colaSesion(), r = { o: null, prox: Infinity, vencidas: [] };
    l.forEach(function (x) {
      if (ya - (x.creada || ya) > COLA_VENCE) { r.vencidas.push(x); return; }
      var primero = !x.clave || !visto[x.clave]; if (x.clave) visto[x.clave] = 1;
      if (!primero || r.o) return;
      if (x.usuario && u && x.usuario !== u) return;   // es de otra persona: espera a su sesión
      if (x.esperaSesion && x.esperaSesion !== s) { r.o = x; return; }   // el Hub dijo que la sesión de antes no podía: con una nueva, ya
      if ((x.proximo || 0) <= ya) r.o = x; else r.prox = Math.min(r.prox, x.proximo);   // con la misma sesión, cada hora (colaReintentar)
    });
    return r;
  }
  function colaAgenda() {
    clearTimeout(COLA.timer);
    if (COLA.tanda) return;
    var q = colaQuien(colaLeer());
    q.vencidas.forEach(function (x) { colaSoltar(x, 'Pasaron 7 días sin poder guardarla.'); });
    if (!q.o) { if (q.prox < Infinity) COLA.timer = setTimeout(colaAgenda, Math.max(1000, q.prox - Date.now())); return; }
    if (!colaSesion()) { colaReintentar(q.o, 'sin_sesion'); return; }   // sin sesión espera: al entrar, sale
    if (global.navigator && navigator.onLine === false) { colaReintentar(q.o, 'red'); return; }
    var o = q.o, correr = function () {
      if (colaYendoAjeno()) { COLA.timer = setTimeout(colaAgenda, 5000); return Promise.resolve(); }   // otra pestaña la está mandando
      COLA.tanda = true; COLA.yendo = o.cid; colaLsPoner(COLA_YENDO_LS, { cid: o.cid, hasta: Date.now() + COLA_YENDO_MS });
      if (!o.usuario) { o.usuario = colaUsuario(); }
      return call(o.action, o.body).then(function (r) {
        COLA.tanda = false; COLA.yendo = ''; colaLsPoner(COLA_YENDO_LS, null);
        if (r && r.ok) { colaQuitar(o.cid); colaAvisar({ cid: o.cid, action: o.action, body: o.body, clave: o.clave, ok: true, r: r }); }
        else if (r && r.definitivo) colaSoltar(o, r.error || 'El Hub no la aceptó.');
        else colaReintentar(o, (r && r.error) || 'red');
        setTimeout(colaAgenda, 0);
      });
    };
    try {
      if (global.navigator && navigator.locks && navigator.locks.request) {
        COLA.tanda = true;   // mientras se pide el candado, nadie más en esta pestaña
        navigator.locks.request('alma-cola', { ifAvailable: true }, function (lk) {
          COLA.tanda = false;
          if (!lk) { COLA.timer = setTimeout(colaAgenda, 5000); return null; }   // otra pestaña tiene la tanda
          return correr();
        }).catch(function () { COLA.tanda = false; });
        return;
      }
    } catch (e) { COLA.tanda = false; }
    correr();
  }
  function colaReintentar(o, error) {
    var l = colaLeer(), x = l.filter(function (y) { return y.cid === o.cid; })[0];
    if (!x) return;
    var i = l.indexOf(x);
    if (x.clave && l.slice(i + 1).some(function (y) { return y.clave === x.clave; })) {   // ya hay algo más nuevo: esta se suelta en silencio
      colaEscribir(l.filter(function (y) { return y.cid !== x.cid; })); setTimeout(colaAgenda, 0); return;
    }
    x.intentos = (x.intentos || 0) + 1; x.ultimo = String(error).slice(0, 160); x.proximo = Date.now() + colaEspera(x.intentos);
    if (error === COLA_SOLO_PRINCIPAL) { x.esperaSesion = colaSesion(); x.proximo = Date.now() + COLA_HORA; } else delete x.esperaSesion;   // con la misma sesión, una vez por hora
    colaEscribir(l);
    COLA.timer = setTimeout(colaAgenda, Math.max(1000, x.proximo - Date.now()));
  }
  function colaPendientes(action) { var u = colaUsuario(); return colaLeer().filter(function (x) { return (!action || x.action === action) && (!x.usuario || x.usuario === u); }).map(function (x) { return { cid: x.cid, action: x.action, body: x.body, clave: x.clave, titulo: x.titulo, completa: !!x.completa, creada: x.creada, intentos: x.intentos || 0 }; }); }
  function colaOir(fn) { COLA.oyen.push(fn); return function () { COLA.oyen = COLA.oyen.filter(function (f) { return f !== fn; }); }; }
  /* Volvió la red o la app: lo que esperaba sale ya (sin esperar sus 5 min) */
  function colaFallas0() {   // lo que espera otra sesión sigue con su hora (una vez por hora)
    var l = colaLeer(), cambio = false; l.forEach(function (x) { if (x.proximo && !x.esperaSesion) { x.proximo = 0; cambio = true; } }); if (cambio) colaEscribir(l);
  }
  if (global.addEventListener) {
    global.addEventListener('online', function () { colaFallas0(); colaAgenda(); });
    global.addEventListener('pageshow', function () { setTimeout(function () { colaFallas0(); colaAgenda(); }, 1500); });
    if (global.document) document.addEventListener('visibilitychange', function () { if (!document.hidden) { colaFallas0(); colaAgenda(); } });
    setTimeout(function () { colaFallas0(); colaAgenda(); }, 1500);   // al cargar, lo que esperaba sale ya
  }

  global.ALMA = {
    SHEET: CFG.sheetId,
    configure: function (url, token) { CFG.url = url; if (token) CFG.token = token; },
    hasApi: function () { return !!CFG.url; },
    /* Para la voz nativa de la app (Alma con el teléfono bloqueado): a dónde y con qué llave pedir la ficha. */
    destino: function () { return { url: CFG.url, token: CFG.token }; },
    /* Solo lo vivo (cola, log reciente, bandeja) desde el Apps Script: lo que cambia minuto a minuto. */
    probarPush: function (email) { return call('probarPush', { email: email }); },
    pushLog: function (horas) { return call('pushLog', { horas: horas || 48 }); },
    readLive: function (horas, hash) { return CFG.url ? call('cola', { horas: horas || 48, hash: hash || '' }) : Promise.resolve(null); },
    readAll: function () {
      /* gviz devuelve la PRIMERA pestaña si el nombre no existe: se valida una columna esperada. */
      var opc = function (t, id, col) { return readTab(t, id).then(function (rows) { return rows.length && !(col in rows[0]) ? [] : rows; }).catch(function () { return []; }); };
      return Promise.all([readControl()].concat(['ALMA_COLA', 'ALMA_LOG', 'ALMA_INSTRUCCIONES'].map(function (t) { return readTab(t); }))
        .concat([opc('Reservas', CFG.webappSheetId, 'code'), opc('ALMA_AUTOMEJORA', null, 'borrador_ia'), opc('ALMA_CONOCIMIENTO', null, 'tema'), opc('PropiedadesInfo', CFG.webappSheetId, 'property_name'), opc('ALMA_CORREOS', null, 'asunto'), opc('ALMA_RESUELTAS', null, 'res_key'), opc('ALMA_ESCALAMIENTO', null, 'email')])
        )
        /* Lo vivo (cola/log/bandeja) lo trae readLive en paralelo: el hub no espera al Apps Script para pintar. */
        .then(function (r) { return { control: r[0], cola: r[1], log: r[2], instrucciones: r[3], reservas: r[4], automejora: r[5], conocimiento: r[6], propiedades: r[7], correos: r[8], resueltas: r[9], escalamiento: r[10] }; });
    },
    setControl: function (valores) { return call('setControl', { valores: valores }); },
    /* claudio: esta voz sabe pasar a Claudio (alma-voz.js): el Hub se lo permite a Alma solo con el principal (#550). */
    vozWeb: function (ligero) { return call('vozWeb', ligero ? { ligero: 1, claudio: 1 } : { claudio: 1 }); },
    /* Hablar con Claudio: su conversación (URL firmada y ficha), solo el administrador principal (claudio.js). */
    vozClaudio: function (motivo) { return call('vozClaudio', { motivo: motivo || '' }); },
    /* Panel de Claudio: la lista de trabajos o el del que se habla en esta conversación de Claudio (claudiopanel.js). */
    vozClaudioPanel: function (convId) { return call('vozClaudioPanel', { conv_id: convId || '' }); },
    /* Solo la URL firmada de la voz (el agente pide autenticación): la app web la pide por adelantado (alma-voz.js). */
    vozFirma: function () { return call('vozFirma', {}); },
    vozWebVincular: function (convId) { return call('vozWebVincular', { conv_id: convId }); },
    setEscalamiento: function (lista) { return call('setEscalamiento', { lista: lista }); },
    setPrompt: function (clave, prompt, nota, meta) { return call('setPrompt', { clave: clave, prompt: prompt, nota: nota, meta: meta || null }); },
    mejoras: function () { return call('mejoras', {}); },
    acciones: function () { return call('acciones', {}); },
    accionHecha: function (id) { return call('accionHecha', { id: id }); },
    /* app de Alma: las 6 áreas de vida (Propósito, Relaciones…) con sus proyectos y conversaciones */
    areas: function () { return call('areas', {}); },
    /* El inicio en UNA llamada (apps-script/inicio.js): { pend, noti, areas }. o = { areas: 'resumen' | 'todo', vp, vn, va } (las huellas que ya tiene) */
    inicio: function (o) { return call('inicio', o || {}); },
    areaMover: function (clave, area) { return call('areaMover', { clave: clave, area: area }); },
    /* La foto del contacto sin reserva (#567 T4, fotoscontacto.js): { que: 'ver', claves } · { que: 'faltan' } · { que: 'subir', origen, fotos } · { que: 'quitar', tel } */
    fotosContacto: function (b) { return call('fotosContacto', b || {}); },
    /* app de Alma: el equipo de agentes detrás de Alma (agentes.js) */
    agentes: function (b) { return call('agentes', b || {}); },
    correos: function (b) { return call('correos', b || {}); },
    /* Bandeja unificada (#888, bandejaunica.js): { op: 'lista' | 'hilo' | 'responder' | 'decision' | 'unir' | 'separar' | 'carpeta' | 'posponer' | 'resolver' | 'nota', … } */
    bandeja: function (b) { return call('bandeja', b || {}); },
    /* Chats (js/sa-chats.js, apps-script/chats.js; Decisión 226): { op: lista | ultima | tema | casa | callado | posponer, … } */
    chats: function (b) { return call('chats', b || {}); },
    claudioEscribir: function (texto, tema) { return call('claudioEscribir', { texto: texto, tema: tema || '' }); },
    usoIA: function (dias) { return call('usoIA', { dias: dias || 30 }); },
    usoMensual: function (mes) { return call('usoMensual', { mes: mes || '' }); },
    mejoraEditar: function (id, cambios, resumen) { return call('mejoraEditar', { id: id, cambios: cambios, resumen: resumen }); },
    mejoraEliminar: function (id) { return call('mejoraEliminar', { id: id }); },
    mejoraVerificar: function (id) { return call('mejoraVerificar', { id: id }); },
    prompts: function () { return call('prompts', {}); },
    programar: function (resId, texto, envio, quien) { return call('programar', { resId: resId, texto: texto, envio: envio, quien: quien }); },
    setAuto: function (resId, on, quien) { return call('setAuto', { resId: resId, on: !!on, quien: quien }); },
    setBorrador: function (fila, borrador) { return call('setBorrador', { fila: fila, borrador: borrador }); },
    enviarAhora: function (fila) { return call('enviarAhora', { fila: fila }); },
    retener: function (fila) { return call('retener', { fila: fila }); },
    resolver: function (key, estado, quien, ts) { return call('resolver', { key: key, estado: estado, quien: quien || '', ts: ts || 0 }); },
    reservaInfo: function (resId) { return call('reservaInfo', { resId: resId }); },
    programados: function (resId) { return call('programados', { resId: resId }); },
    adelantar: function (resId, id, texto) { return call('adelantar', { resId: resId, id: id, texto: texto || '' }); },
    foto: function (url) { return call('foto', { url: url }); },
    cancelarProg: function (resId, id) { return call('cancelarProg', { resId: resId, id: id }); },
    editarProg: function (resId, id, texto, quien) { return call('editarProg', { resId: resId, id: id, texto: texto, quien: quien || '' }); },
    proponerMejora: function (clave, prompt, pedido) { return call('proponerMejora', { clave: clave, prompt: prompt, pedido: pedido }); },
    guestReview: function (resId) { return call('guestReview', { resId: resId }); },
    enviarReview: function (resId, texto, recomendar, privado, delay) { return call('enviarReview', { resId: resId, texto: texto, recomendar: recomendar, privado: privado || '', delay: !!delay }); },
    reviewHuesped: function (resId, recomendar, contexto, ajuste, previo) { return call('reviewHuesped', { resId: resId, recomendar: recomendar, contexto: contexto || '', ajuste: ajuste || '', previo: previo || '' }); },
    respuestaReview: function (review, contexto, ajuste, previo) { return call('respuestaReview', { review: review, contexto: contexto || '', ajuste: ajuste || '', previo: previo || '' }); },
    publicarRespuesta: function (uuid, texto) { return call('publicarRespuesta', { uuid: uuid, texto: texto }); },
    apelacion: function (review, contexto, ajuste, previo) { return call('apelacionReview', { review: review, contexto: contexto || '', ajuste: ajuste || '', previo: previo || '' }); },
    ajustarBorrador: function (borrador, ajuste, contexto) { return call('ajustarBorrador', { borrador: borrador, ajuste: ajuste, contexto: contexto }); },
    automejora: function (fila, estado, cambios, nota, fecha) { return call('automejora', { fila: fila, estado: estado, cambios: cambios, nota: nota, fecha: fecha }); },
    setConocimiento: function (fila, tema, contenido, aplica, activo, meta) { return call('setConocimiento', { fila: fila, tema: tema, contenido: contenido, aplica: aplica, activo: activo, meta: meta || null }); },
    setPropiedadDato: function (propiedad, campo, valor, meta) { return call('setPropiedadDato', { propiedad: propiedad, campo: campo, valor: valor, meta: meta || null }); },
    hilo: function (resId) { return call('hilo', { resId: resId }); },
    redactarHub: function (resId, texto, hilo) { return call('redactarHub', { resId: resId, texto: texto, hilo: hilo || [] }); },
    responder: function (resId, texto, quien, canal, adj) { return call('responder', { resId: resId, texto: texto, quien: quien || '', canal: canal || '', adj: adj || [] }); },
    responderWa: function (resId, texto, quien, wa, adj) { return call('responderWa', { resId: resId, texto: texto, quien: quien || '', wa: wa || '', adj: adj || [] }); },
    /* El «+» del nuevo chat: sube una foto o un PDF para el huésped → { ok, id, nombre, mime, tipo } (adjuntos.js). */
    adjunto: function (o) { return call('adjunto', { data: o.data, mime: o.mime, nombre: o.nombre || '' }); },
    waNumeros: function (resId) { return call('waNumeros', { resId: resId }); },
    limpiezas: function (codigo) { return call('limpiezas', { codigo: codigo }); },
    pasos: function (ids) { return call('pasos', { ids: ids }); },
    promesas: function (todas) { return call('promesas', { todas: !!todas }); },
    promesaCerrar: function (id, quien) { return call('promesaCerrar', { id: id, quien: quien || '' }); },
    votar: function (fila, voto) { return call('votar', { fila: fila, voto: voto }); },
    /* Chat único con Alma (#334): la persona sale de la sesión; nunca se manda el correo.
       opHilo({ antes?, n?, esfera?, subcategoria?, tema?, temas?, de? }) → { ok, mensajes, conteo, hayMas, antes, temas? }
       (tema: solo el hilo de ese tema; temas: 1 trae los temas por esfera, #1102 T2). La forma vieja
       opHilo(correo, de) del Hub sigue sirviendo (solo pasa «de», que el servidor respeta solo para el principal). */
    opHilo: function (a, de) {
      var o = a && typeof a === 'object' ? a : { de: de || '' }, b = {};
      ['de', 'antes', 'n', 'esfera', 'subcategoria', 'tema', 'temas'].forEach(function (k) { if (o[k] != null && o[k] !== '') b[k] = o[k]; });
      return call('opHilo', b);
    },
    /* Buscador de Alma (escritorio): reservas, propiedades y contactos que coinciden con q (apps-script/buscador.js). */
    buscar: function (q) { return call('buscarEscritorio', { q: String(q || '').slice(0, 80) }); },
    /* El Dock del escritorio de esta persona, guardado en el Hub (apps-script/dock.js): igual en todas sus computadoras. */
    dockLeer: function () { return call('dockLeer', {}); },
    dockGuardar: function (lista) { return call('dockGuardar', { lista: lista }); },
    /* foto del chat de Alma: el Hub la describe (IA con visión) para que Alma sepa qué se ve */
    almaFoto: function (dataUrl, captura) { return call('almaFoto', { foto: dataUrl, captura: !!captura }); },
    /* Un archivo para Alma (PDF, Word, Excel, CSV, audio): el Hub lo guarda privado y le pasa lo que dice (adjuntos.js, #544). */
    almaArchivo: function (o) { return call('almaArchivo', { data: o.data, mime: o.mime, nombre: o.nombre || '' }); },
    /* app de Alma: lo que Claude dejó pendiente para el admin principal (botón «Pendientes») */
    pendientesClaude: function () { return call('pendientesClaude', {}); },
    pendienteHecho: function (id) { return call('pendienteHecho', { id: id }); },
    unirPr: function (ref) { return call('unirPr', { ref: ref }); },
    /* v: la huella de lo último que llegó; si nada cambió, el Hub contesta { ok, igual: true, v } (apps-script/pendcache.js) */
    pendientes: function (v) { return call('pendientes', v ? { v: String(v) } : {}); },
    pendientesUltima: function () { return call('pendientes_ultima'); },   // la última lista entera, al instante (pcUltima_)
    notificaciones: function (v) { return call('notificaciones', v ? { v: String(v) } : {}); },
    pendienteResolver: function (id) { return call('pendienteResolver', { id: id }); },
    reporteLlamadas: function (b) { return call('reporteLlamadas', b || {}); },
    pendienteResponder: function (id, texto, huella) { return call('pendienteResponder', huella ? { id: id, texto: texto, huella: huella } : { id: id, texto: texto }); },
    pendienteNota: function (o) { return call('pendienteNota', { audio: o.audio, mime: o.mime }); },
    /* Pruebas guiadas (#1063, apps-script/pruebaguiada.js): «Probar» en la pestaña Pruebas de Pendientes (js/sa-prueba.js). */
    pruebaEmpezar: function (id) { return call('pruebaEmpezar', { id: id, aparato: /iPad/.test(navigator.userAgent) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'computadora' }); },
    pruebaPaso: function (b) { return call('pruebaPaso', b || {}); },
    pruebaTerminar: function (b) { return call('pruebaTerminar', b || {}); },
    pruebaVisual: function (id) { return call('pruebaVisual', { id: id }); },
    /* Pruebas v2 (#1220): la barra de chat de la prueba (texto, foto o nota de voz) y elegir A · B · C ahí mismo → ajustes del proyecto */
    pruebaNota: function (b) { return call('pruebaNota', b || {}); },
    pruebaElegir: function (b) { return call('pruebaElegir', b || {}); },
    /* La cola sin pérdidas (arriba): mandar(action, body, { clave, titulo, enlace }) → { ok, cid, en_aparato } en el acto;
       pendientes(action?) lo que aún no llega; oir(fn) → fn({ cid, action, body, clave, ok, r | error }) cuando llega o se
       suelta (devuelve cómo dejar de oír); noLlego() lo soltado, para avisarlo; noLlegoVisto(cid) ya se avisó. */
    toque: toque,   // tocar sin esperar (arriba): { clave, titulo, volver(error), listo(r) }
    /* La ✕ antes de mandar: el Hub bota SOLO esa subida, y solo si es tuya y no se mandó. { id } un adjunto para un huésped
       (adjDescartar_, adjuntos.js) · { orbita } un archivo del chat con Alma (archOrbBotar_, archivosorbita.js). Nunca frena. */
    subidaDescartar: function (o) { o = o || {}; return o.orbita && o.orbita.id ? call('archivosOrbita', { que: 'quitar', id: o.orbita.id, descarta: 1 }) : o.id ? call('adjuntoDescartar', { id: o.id }) : Promise.resolve({ ok: true }); },
    cola: { mandar: colaMandar, pendientes: colaPendientes, oir: colaOir, noLlego: colaNoLlego, noLlegoVisto: colaNoLlegoVisto, enAparato: function () { return !COLA.lsMalo; }, vaciar: function () { colaFallas0(); colaAgenda(); } },
    /* Plataforma de pruebas (4-dic-2026, apps-script/pruebahistorial.js): el historial (nada se borra) y abrir sin probar */
    pruebasHistorial: function (o) { return call('pruebasHistorial', o && o.todo ? { todo: 1 } : o && o.primeros ? { primeros: o.primeros } : {}); },   // solo las de elegir; { primeros: 10 }: solo lo de arriba (rápido, 7-dic-2026); { todo: 1 }: el Historial entero (Novedades)
    pruebaDetalle: function (id) { return call('pruebaDetalle', { id: id }); },
    /* Mapas en Alma (6-dic-2026, apps-script/mapas.js · alma/mapas.html): los borradores, rehacer el mapa e Implementar */
    mapasBorradores: function () { return call('mapasBorradores', {}); },
    /* Centro de mando › Reportes (7-dic-2026, apps-script/reportes.js): la lista por proyecto › tema y hacer recurrente uno único */
    reportes: function () { return call('reportes', {}); },
    reporteRecurrente: function (o) { return call('reporteRecurrente', { id: o.id, frecuencia: o.frecuencia || '' }); },
    mapasGuardar: function (o) { return call('mapasGuardar', { id: o.id, borrador: o.borrador }); },
    mapasAjustar: function (o) { return call('mapasAjustar', { pedido: o.pedido }); },
    mapasImplementar: function (o) { return call('mapasImplementar', { id: o.id, texto: o.texto }); },
    /* Revisado, como Gmail: lo que ya abriste (pruebas, pendientes, avisos), por administrador y por id */
    revisados: function () { return call('revisados', {}); },
    revisadoMarcar: function (ids) { return call('revisadoMarcar', { ids: ids }); },   // la prueba visual de un paso (apps-script/pruebavisual.js)
    /* El nuevo chat (js/sa-compositor.js): el micrófono dicta al cuadro y las plantillas personales del «+». */
    dictar: function (o) { return call('dictar', { audio: o.audio, mime: o.mime }); },
    plantillas: function (o) { return call('plantillas', o || {}); },
    /* Mejorar cualquier texto (la roca del nuevo chat y los formularios): devuelve { ok, texto }. Es la misma acción del navegador de la app (campo.js). */
    mejorarTexto: function (texto, donde) { donde = donde || {}; return call('mejorarCampo', { texto: texto, pagina: donde.pagina || '', etiqueta: donde.etiqueta || '', url: donde.url || '', solo: donde.solo ? 1 : 0 }); },   // solo: el botón Mejorar del Trío de Enviar (Decisión 162)
    /* opEnviar({ texto, canal: 'app' | 'hub', orbita?, seguir?, bento? }) → { ok, yo, alma, claude?, paraJuan?, tarjeta? }. Forma vieja: opEnviar(correo, texto) = canal hub.
       orbita (#583): el id del anillo o de la notificación que se tocó; el Hub lo lleva a su tema con su estado. */
    /* Notas (js/alma-notas.js): { op: 'sincronizar', subir, cambios } o { op: 'implementar', cid, ids, ajuste } → { ok, notas, temas }. */
    notas: function (b) { return call('notas', b); },
    opEnviar: function (a, texto) {
      var o = a && typeof a === 'object' ? a : { texto: texto }, q = { texto: o.texto, canal: o.canal === 'app' ? 'app' : 'hub' };
      if (o.orbita) q.orbita = String(o.orbita).slice(0, 90);
      if (o.seguir) q.seguir = String(o.seguir).slice(0, 90);   // «Seguir» en el resumen de pasos: la misma solicitud (Decisión 147)
      if (o.bento) q.bento = 1;   // Bento vivo (#810): la respuesta trae la tarjeta del tema (tvDelChat_)
      return call('opEnviar', q);
    },
    /* uiAccion(accion, { canal: 'app' | 'hub' }): la respuesta a una Tarjeta de acción, a una Decisión del equipo o a un
       Pendiente, como action de A2UI v1.0 { name, surfaceId, sourceComponentId, timestamp, context, userMessage } (ui.js, #1113).
       Devuelve lo mismo que opEnviar (chat y decisión) o que pendienteResponder (Pendientes). */
    uiAccion: function (accion, o) { return call('uiAccion', { accion: accion, canal: o && o.canal === 'app' ? 'app' : 'hub' }); },
    opLista: function () { return call('opLista', {}); }
  };
})(window);

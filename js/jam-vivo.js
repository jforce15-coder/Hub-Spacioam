/* ── El En vivo de Jam Studio: la pantalla (window.JamVivo) ──
   Decisión 122 (docs/decisiones/122-en-vivo-de-jam-studio.md). Lo carga SOLO alma/musica-estudio.html
   dentro de Alma y en el navegador (nunca en la app aparte: .github/jam-aparte.js). Las reglas puras están en
   js/jam-vivo-reglas.js (JamVivoReglas) y las revisa .github/jam-vivo.js.
   Lo que Juan eligió (14-dic-2026): el En vivo graba por defecto; la isla dice «● En vivo · Grabando»; botón para apagar la
   cámara (la sesión sigue con audio y grabando); quien pide unirse lee que se graba; pide con solo audio o audio y cámara y
   su instrumento; el anfitrión aprueba; el invitado sigue el tempo y el tono del anfitrión con candado. Forma: C · Escenario.
   · Quién: abre el En vivo solo el administrador principal; entran solo cuentas de Alma que aceptaron (apps-script/jamvivo.js).
   · La red: PeerJS, como la Sala de Alma (sala/index.html; lo de abajo está copiado y adaptado de ahí). El anfitrión tiene el
     id jv1-<código>-h; cada invitado le habla por un canal de datos y, cuando pasa, el anfitrión reparte la lista de quién
     está y su pulso (tempo y tono). Las llamadas: entre cada par, llama el de id menor. Máximo 4 asientos.
   · Lo que manda cada uno: la salida de Jam Studio + su micrófono (y su cámara si la prende).
   · La grabación (solo el anfitrión): un lienzo con los asientos + la mezcla de todos, por partes de 10 min y trozos de 2 MiB
     al Drive privado de alma@ con la reunión de la Sala (apps-script/reunion.js). */
(function (w) {
  'use strict';
  if (w.JamVivo) return;
  var _letra = '';   // el lienzo no lee var(): se pide una vez, al dibujar
  function letraAlma() { return _letra || (_letra = getComputedStyle(document.documentElement).getPropertyValue('--letra-alma').trim() || 'Montserrat, sans-serif'); }
  var R = w.JamVivoReglas;
  var HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
  var HUB_TOKEN = 'SpacioAM2026!';   // la llave pública del cliente web (la misma de js/alma-client.js); lo que vale es la sesión
  var PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  var OPCIONES = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }, debug: 0 };
  var SUBIDA = 2 * 1024 * 1024, SEGMENTO_MS = 10 * 60 * 1000;
  var COLORES = ['#F0A64A', '#B79CE8', '#7FD6A2', '#FF7F6B', '#6FC3F2', '#F28DC4', '#CFE36B', '#E9C891'];
  var INSTR = [['kal', 'Kalimba', '◍'], ['pno', 'Piano', '♪'], ['sin', 'Sinte', '∿'], ['flt', 'Flauta', '♫'], ['pad', 'Pads', '▦'], ['rit', 'Ritmos', '◉'], ['voz', 'Voz', '◡'], ['gui', 'Guitarra', '♬']];
  var ISLA_ID = 'jam-vivo';
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function guardado(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function sesion() {
    try { if (w.SASesion && SASesion.leer) { var s = SASesion.leer(); if (s) return s; } } catch (e) {}
    try { var m = document.cookie.match(/(?:^|;\s*)sa_auth=([^;]*)/); if (m && m[1]) return decodeURIComponent(m[1]); } catch (e) {}
    return guardado('sa_auth') || null;
  }
  function aleatorio(n) { var a = new Uint8Array(n), s = '', L = 'abcdefghijkmnpqrstuvwxyz23456789'; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += L[a[i] % L.length]; return s; }
  /* La prueba de quien abrió el En vivo: SHA-256 de «secreto:reto». El secreto es de cada ficha y solo lo tienen el Hub, el
     invitado y el administrador principal (jamVivoEstado); así nadie que tome el id del anfitrión en PeerJS puede fingirlo. */
  function prueba(secreto, reto) {
    if (!secreto || !reto || !(w.crypto && crypto.subtle)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(secreto + ':' + reto)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function cargarScript(src) { return new Promise(function (ok, mal) { if (w.Peer) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s); }); }
  function hub(action, cuerpo) {
    var s = sesion(); if (!s) return Promise.resolve({ ok: false, error: 'cuenta' });
    return fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store',
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: HUB_TOKEN, session: s }, cuerpo || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'red' }; });
  }
  function aviso(t, ms) { var a = $('aviso'); if (!a) return; a.textContent = t; a.classList.add('on'); a.style.pointerEvents = 'none'; clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.classList.remove('on'); }, ms || 2800); }
  function E() { return w.Estudio || null; }
  function despertar() { try { var e = E(); if (e && e.audio) e.audio(); } catch (x) {} }
  function instDe(k) { return INSTR.filter(function (x) { return x[0] === k; })[0] || INSTR[0]; }

  /* ════════════════ El estado ════════════════ */
  var dev = guardado('jam-vivo-dev') || (function () { var d = aleatorio(10); guardado('jam-vivo-dev', d); return d; })();
  var V = {
    rol: '', codigo: '', id: '', reunion: null, enlace: '', ficha: '', nombre: '', medios: 'audio', instrumento: 'kal',
    peer: null, mic: null, envio: null, local: null, cam: false, micOn: true, saliendo: false, intentos: 0, viendo: true,
    gente: {},      // por peerId: { peer, ficha, nombre, medios, instrumento, color, entro, anfitrion, cam }
    lazos: {},      // por peerId: { conn, call, flujo, intentos }
    pedidos: {},    // (anfitrión) por ficha: { conn, nombre, medios, instrumento, peer, visto }
    estadoT: 0, pulsoT: 0, pulsoUlt: '', colorN: 0
  };
  var op = { boton: 'vivo-abrir', caja: 'vivo' };

  /* ════════════════ La isla y la píldora ════════════════ */
  function grabando() { return !!(G.rec || G.partes.length) && !!V.reunion; }
  function activo() { return V.rol === 'anfitrion' || V.rol === 'invitado'; }
  function pintarIsla() {
    var t = R.textoIsla({ grabando: V.rol === 'invitado' ? true : grabando() });
    var b = $(op.boton); if (b) { b.classList.toggle('on', activo()); b.setAttribute('aria-pressed', String(activo())); b.setAttribute('aria-label', activo() ? t : 'En vivo de Jam Studio'); }
    var cab = $('vivo-txt'); if (cab) cab.textContent = t;
    if (w.AlmaIsla && AlmaIsla.estado) {
      try {
        /* sigue: algo en vivo que la persona empezó se queda a la vista. Decisión 198 (docs/decisiones/198-los-4-primero.md) */
        if (activo()) AlmaIsla.estado({ id: ISLA_ID, quien: 'Jam Studio', corto: 'En vivo', sigue: true, texto: t, color: '#FF4D3D', tocar: function () { verEscenario(!V.viendo); } });
        else if (AlmaIsla.estadoDe && AlmaIsla.estadoDe() === ISLA_ID) AlmaIsla.quitar(ISLA_ID);
      } catch (e) {}
    }
  }

  /* ════════════════ La caja: tarjeta o escenario ════════════════ */
  function caja() { return $(op.caja); }
  function mostrar(html, clase) { var c = caja(); if (!c) return; c.className = 'vivo ' + (clase || ''); c.innerHTML = html; c.hidden = false; }
  function cerrarCaja() { var c = caja(); if (c) { c.hidden = true; c.innerHTML = ''; } }
  function verEscenario(si) { V.viendo = si; var c = caja(); if (c && V.rol) c.hidden = !si; }

  function tarjetaSinCuenta() {
    mostrar('<div class="vivo-tarjeta"><b class="vivo-t">● En vivo de Jam Studio</b><p>' + esc(R.SIN_CUENTA) + '</p>' +
      '<div class="vivo-fila"><button type="button" class="tecla chica" data-v="cerrar">Entendido</button></div></div>', 'tarjeta');
  }
  /* Pedir unirse: el aviso de que se graba SIEMPRE antes del botón, en letra normal */
  function tarjetaPedir() {
    var e = E(), actual = e && e.E ? e.E.inst : 'kal'; V.instrumento = instDe(actual)[0];
    var inst = INSTR.map(function (x) { return '<button type="button" class="tecla chica" data-inst="' + x[0] + '" aria-pressed="' + (x[0] === V.instrumento) + '">' + esc(x[1]) + '</button>'; }).join('');
    mostrar('<div class="vivo-tarjeta"><b class="vivo-t">● Pedir unirse al En vivo</b>' +
      '<p class="vivo-aviso" id="vivo-aviso">' + esc(R.AVISO) + '</p>' +
      '<div class="vivo-fila" role="radiogroup" aria-label="Cómo entras">' +
        '<button type="button" class="tecla chica" data-medio="audio" aria-pressed="' + (V.medios === 'audio') + '">' + R.textoMedio('audio') + '</button>' +
        '<button type="button" class="tecla chica" data-medio="audio_camara" aria-pressed="' + (V.medios === 'audio_camara') + '">' + R.textoMedio('audio_camara') + '</button></div>' +
      '<div class="vivo-fila vivo-inst" aria-label="Tu instrumento">' + inst + '</div>' +
      '<div class="vivo-fila"><button type="button" class="tecla chica" data-v="cerrar">Ahora no</button><button type="button" class="tecla vivo-si" data-v="pedir">Acepto y pido unirme</button></div></div>', 'tarjeta');
  }
  function tarjetaEspera(t) {
    mostrar('<div class="vivo-tarjeta"><b class="vivo-t">● En vivo de Jam Studio</b><p>' + esc(t) + '</p>' +
      '<div class="vivo-fila"><button type="button" class="tecla chica" data-v="salir">Salir</button></div></div>', 'tarjeta');
  }

  /* El Escenario del En vivo (forma C): 4 asientos en arco, quien abrió al centro y más grande */
  function personasLista() {
    var l = Object.keys(V.gente).map(function (k) { return V.gente[k]; });
    l.push({ peer: 'yo', nombre: V.nombre || 'Tú', instrumento: V.instrumento, color: V.miColor || COLORES[0], entro: V.entro || 0, anfitrion: V.rol === 'anfitrion', cam: V.cam, yo: true, medios: V.medios });
    return l;
  }
  function pintarEscenario() {
    if (!V.rol || V.rol === 'esperando') return;
    var c = caja(); if (!c) return;
    if (!c.classList.contains('escenario')) {
      mostrar('<div class="vivo-cab"><b id="vivo-txt"></b><span class="vivo-dir" id="vivo-dir"></span></div><div class="vivo-esc" id="vivo-esc"></div><div class="vivo-ctrl">' +
        (V.medios === 'audio_camara' ? '<button type="button" class="tecla chica" data-v="cam" id="vivo-cam" aria-pressed="true">Cámara</button>' : '') +
        '<button type="button" class="tecla chica" data-v="mic" id="vivo-mic" aria-pressed="true">Mic</button>' +
        '<button type="button" class="tecla chica" data-v="cerrar" aria-label="Ocultar el escenario (el En vivo sigue)">Ocultar</button>' +
        (V.rol === 'anfitrion' ? '<button type="button" class="tecla chica" data-v="invitar">Invitar</button><button type="button" class="tecla chica vivo-fin" data-v="terminar">Terminar</button>' :
          '<button type="button" class="tecla chica vivo-fin" data-v="salir">Salir</button>') + '</div>', 'escenario');
      c.hidden = !V.viendo; pintarIsla();
    }
    var cajaEsc = $('vivo-esc'), asientos = R.asientos(personasLista());
    asientos.forEach(function (a, i) {
      var k = a.libre ? 'libre-' + i : 'p-' + a.peer, el = cajaEsc.children[i];
      if (!el || el.dataset.k !== k) {
        var nuevo = document.createElement('div'); nuevo.className = 'asiento' + (i === 0 ? ' centro' : '') + (a.libre ? ' libre' : ''); nuevo.dataset.k = k;
        nuevo.innerHTML = a.libre ? '<div class="circ"><span class="ini">Libre</span></div>' :
          '<div class="circ"><video muted playsinline autoplay></video><span class="ini"></span></div><div class="nom"><span class="led"></span><span class="tx"></span><span class="ins"></span></div>';
        if (el) cajaEsc.replaceChild(nuevo, el); else cajaEsc.appendChild(nuevo);
        el = nuevo;
      }
      if (a.libre) return;
      var conVideo = a.cam !== false && (a.yo ? V.cam && V.local && V.local.getVideoTracks().length : !!(V.lazos[a.peer] && V.lazos[a.peer].flujo && V.lazos[a.peer].flujo.getVideoTracks().length));
      var v = el.querySelector('video'), flujo = a.yo ? V.local : V.lazos[a.peer] && V.lazos[a.peer].flujo;
      if (flujo && v.srcObject !== flujo) { v.srcObject = flujo; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      el.classList.toggle('convideo', !!conVideo); el.classList.toggle('yo', !!a.yo);
      var clave = a.yo ? 'yo' : a.peer, circ = el.querySelector('.circ');
      el.classList.toggle('pantalla', D.pantalla === clave); el.classList.toggle('fija', !!D.fija && D.fija === clave);
      el.dataset.col = a.color || COLORES[0];   // el lienzo de la grabación lo lee de aquí (sin getComputedStyle en cada cuadro)
      var prendida = conVideo || (!!D.ensayo && (a.yo ? V.cam : a.cam !== false));   // en el ensayo no hay video de verdad
      if (circ && V.rol === 'anfitrion' && prendida) {   // solo se fija una cámara prendida
        circ.dataset.fijar = clave; circ.setAttribute('role', 'button'); circ.tabIndex = 0;
        circ.setAttribute('aria-label', (D.fija === clave ? 'Soltar ' : 'Fijar en pantalla ') + (a.yo ? 'tu cámara' : 'a ' + String(a.nombre || '').split(' ')[0]));
      } else if (circ && circ.dataset.fijar) { delete circ.dataset.fijar; circ.removeAttribute('role'); circ.removeAttribute('tabindex'); circ.removeAttribute('aria-label'); }
      el.style.setProperty('--c', a.color || COLORES[0]);
      el.querySelector('.ini').textContent = R.inicial(a.nombre);
      el.querySelector('.tx').textContent = a.yo ? 'Tú' : String(a.nombre || '').split(' ')[0];
      el.querySelector('.ins').textContent = instDe(a.instrumento)[2];
      el.querySelector('.ins').title = instDe(a.instrumento)[1];
      el.querySelector('.led').classList.toggle('on', a.yo ? V.micOn : a.mic !== false);
    });
    var dir = $('vivo-dir'); if (dir) dir.textContent = textoLinea();
  }

  /* La tarjeta de pedidos, fija bajo la isla (solo el anfitrión) */
  function pintarPedidos() {
    var t = $('vivo-pedidos');
    var l = Object.keys(V.pedidos).map(function (f) { return V.pedidos[f]; }).filter(function (p) { return p.visto && p.aprobado == null; });
    if (!l.length || V.rol !== 'anfitrion') { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('div'); t.id = 'vivo-pedidos'; t.className = 'vivo-pedidos'; t.setAttribute('role', 'alert'); document.body.appendChild(t); }
    var p = l[0], lleno = !R.puedePedir(personasLista());
    t.innerHTML = '<div class="pl"><b>' + esc(p.nombre) + ' pide unirse</b><span>' + esc(R.textoMedio(p.medios)) + ' · ' + esc(instDe(p.instrumento)[1]) + '</span></div>' +
      '<div class="vivo-fila"><button type="button" class="tecla chica" data-ped="no" data-f="' + esc(p.ficha) + '">Ahora no</button>' +
      (lleno ? '<span class="lleno">Los 4 asientos están llenos</span>' : '<button type="button" class="tecla chica vivo-si" data-ped="si" data-f="' + esc(p.ficha) + '">Dejar pasar</button>') + '</div>';
  }

  /* ════════════════ Lo de aquí: cámara, micrófono y lo que se manda ════════════════ */
  function pedirMedios(conCam) {
    var pide = { audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } };
    if (conCam) pide.video = { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } };
    return navigator.mediaDevices.getUserMedia(pide).then(function (s) {
      V.mic = s; V.cam = !!conCam && s.getVideoTracks().length > 0;
      /* lo que se manda: la salida de Jam Studio + el micrófono (pasados por el audio de Jam Studio) y la cámara */
      var e = E(), ctx = e && e.audio ? e.audio() : null, out = new MediaStream();
      if (ctx && ctx.createMediaStreamDestination) {
        try {
          V.envio = ctx.createMediaStreamDestination();
          V.micFuente = ctx.createMediaStreamSource(s); V.micGan = ctx.createGain(); V.micFuente.connect(V.micGan); V.micGan.connect(V.envio);
          var sal = e.salida && e.salida(); if (sal) sal.connect(V.envio);
          V.envio.stream.getAudioTracks().forEach(function (t) { out.addTrack(t); });
        } catch (x) { V.envio = null; }
      }
      if (!out.getAudioTracks().length) s.getAudioTracks().forEach(function (t) { out.addTrack(t); });
      s.getVideoTracks().forEach(function (t) { out.addTrack(t); });
      V.local = out;
      return out;
    });
  }
  function soltarMedios() {
    try { if (V.mic) V.mic.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { var e = E(), sal = e && e.salida && e.salida(); if (sal && V.envio) sal.disconnect(V.envio); } catch (x) {}
    try { if (V.micFuente) V.micFuente.disconnect(); } catch (x) {}
    try { if (V.micGan) V.micGan.disconnect(); } catch (x) {}
    try { if (V.envio) V.envio.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (x) {}
    V.mic = V.local = V.envio = V.micFuente = V.micGan = null;
  }
  function ponerCam(on) {
    if (!V.mic) return; V.cam = !!on;
    V.mic.getVideoTracks().forEach(function (t) { t.enabled = V.cam; });
    var b = $('vivo-cam'); if (b) { b.setAttribute('aria-pressed', String(V.cam)); b.textContent = V.cam ? 'Cámara' : 'Cámara apagada'; }
    avisarCam(); quizaDecidir('yo'); pintarEscenario(); pintarIsla();
  }
  function ponerMic(on) {
    V.micOn = !!on;
    if (V.micGan) V.micGan.gain.value = V.micOn ? 1 : 0; else if (V.mic) V.mic.getAudioTracks().forEach(function (t) { t.enabled = V.micOn; });
    var b = $('vivo-mic'); if (b) { b.setAttribute('aria-pressed', String(V.micOn)); b.textContent = V.micOn ? 'Mic' : 'Mic apagado'; }
    avisarCam(); pintarEscenario();
  }
  function avisarCam() { if (V.rol === 'anfitrion') mandarGente(); else enviar(V.anfConn, { t: 'cam', on: V.cam, mic: V.micOn }); }

  /* ── El sonido de cada uno va en su propio <audio>; los videos van mudos en los asientos (de la Sala) ── */
  function ponerAudio(pid, s) {
    var id = 'jva-' + pid.replace(/[^a-z0-9-]/gi, ''), a = $(id);
    if (!a) { a = document.createElement('audio'); a.id = id; a.autoplay = true; a.setAttribute('playsinline', ''); a.hidden = true; document.body.appendChild(a); }
    if (a.srcObject !== s) a.srcObject = s;
    var p = a.play(); if (p && p.catch) p.catch(function () {});
    mezclar(pid, s);
  }
  function quitarAudio(pid) { var a = $('jva-' + pid.replace(/[^a-z0-9-]/gi, '')); if (a) a.remove(); if (G.fuentes[pid]) { try { G.fuentes[pid].disconnect(); } catch (e) {} delete G.fuentes[pid]; } }
  function destrabarSonido() {   // iOS: un toque cualquiera vuelve a darle play a lo que se quedó en pausa
    if (!V.rol) return;
    Array.prototype.forEach.call(document.querySelectorAll('audio[id^="jva-"], .asiento video'), function (a) { if (a.srcObject && a.paused) { var p = a.play(); if (p && p.catch) p.catch(function () {}); } });
  }
  document.addEventListener('touchend', destrabarSonido, { passive: true });
  document.addEventListener('click', destrabarSonido);

  /* ════════════════ La red (PeerJS, de la Sala) ════════════════ */
  function crearYo(id, alAbrir) {
    if (V.saliendo) return;
    var p = new Peer(id, OPCIONES); V.peer = p;
    p.on('open', function () { if (p !== V.peer) return; V.intentos = 0; V.sinAnf = 0; if (alAbrir) alAbrir(); });   // el minuto sin quien abrió cuenta solo con mi red bien
    p.on('connection', entranteDatos);
    p.on('call', entranteLlamada);
    p.on('disconnected', function () { if (p !== V.peer || p.destroyed || V.saliendo) return; volverAlServidor(function () { if (p === V.peer && !p.destroyed && p.disconnected) { try { p.reconnect(); } catch (e) { recrearYo(id, alAbrir); } } }); });
    p.on('close', function () { if (p === V.peer && !V.saliendo) { V.peer = null; volverAlServidor(function () { crearYo(id, alAbrir); }); } });
    p.on('error', function (e) {
      if (p !== V.peer) return;
      var t = e && e.type;
      if (t === 'unavailable-id') { p.destroy(); V.peer = null; setTimeout(function () { crearYo(id, alAbrir); }, 2000); return; }   // la sesión de antes sigue en el servidor
      if (t === 'peer-unavailable') { if (V.rol === 'esperando' || V.rol === 'invitado') { if (!V.sinAnf) V.sinAnf = Date.now(); volverAlServidor(conectarAnfitrion); } return; }
      if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' || t === 'disconnected') volverAlServidor(function () { if (p === V.peer && (p.destroyed || p.disconnected)) recrearYo(id, alAbrir); });
    });
  }
  function recrearYo(id, f) { try { if (V.peer) V.peer.destroy(); } catch (e) {} V.peer = null; crearYo(id, f); }
  var servidorT = 0;
  function volverAlServidor(f) { clearTimeout(servidorT); servidorT = setTimeout(function () { if (!V.saliendo) f(); }, R.esperaCreciente(V.intentos++)); }
  function lazo(pid) { return V.lazos[pid] || (V.lazos[pid] = { conn: null, call: null, flujo: null, intentos: 0 }); }
  function enviar(c, m) { try { if (c && c.open) c.send(m); } catch (e) {} }
  function enviarTodos(m) {
    if (V.rol === 'anfitrion') Object.keys(V.lazos).forEach(function (pid) { enviar(V.lazos[pid].conn, m); });
    else enviar(V.anfConn, m);
  }

  function entranteDatos(conn) {
    if (V.rol !== 'anfitrion') { try { conn.close(); } catch (e) {} return; }   // los invitados solo le hablan al anfitrión
    conn.on('data', function (m) { recibirAnf(conn, m); });
    conn.on('close', function () { salioPeer(conn.peer, conn); });
    conn.on('error', function () {});
  }
  /* La llamada: entre cada par llama el de id menor; el otro contesta con lo suyo */
  function llamar(pid) {
    if (!V.peer || !V.local || V.saliendo) return;
    var L = lazo(pid); if (L.call) { var v = L.call; L.call = null; try { v.close(); } catch (e) {} }
    prepararLlamada(pid, V.peer.call(pid, V.local, { metadata: { dev: dev } }));
  }
  function entranteLlamada(call) {
    var pid = call.peer;
    if (!V.local || !aceptoLlamada(pid)) { try { call.close(); } catch (e) {} return; }
    var L = lazo(pid); if (L.call && L.call !== call) { var v = L.call; L.call = null; try { v.close(); } catch (e) {} }
    call.answer(V.local); prepararLlamada(pid, call);
  }
  function aceptoLlamada(pid) { return V.rol === 'anfitrion' ? !!V.gente[pid] : V.rol === 'invitado' && !!V.verificado && pid !== R.idAnfitrion(V.codigo) && !!V.gente[pid]; }   // nada de cámara ni micrófono antes de un «pasa» comprobado
  function prepararLlamada(pid, call) {
    var L = lazo(pid); L.call = call;
    call.on('stream', function (s) { if (L.call !== call) return; L.flujo = s; ponerAudio(pid, s); pintarEscenario(); });
    call.on('close', function () {
      if (L.call !== call) return;
      L.call = null; L.flujo = null; quitarAudio(pid); pintarEscenario();
      if (!V.saliendo && V.gente[pid] && soyQuienLlama(pid)) setTimeout(function () { if (!L.call && V.gente[pid]) llamar(pid); }, R.esperaCreciente(Math.min(L.intentos++, 3)));
    });
    call.on('error', function () {});
    var vigilar = function () {   // el hielo: si falla, la llamada se cierra y se vuelve a pedir
      var pc = call.peerConnection; if (!pc) return setTimeout(vigilar, 500);
      pc.addEventListener('iceconnectionstatechange', function () { if (pc.iceConnectionState === 'failed') { try { call.close(); } catch (e) {} } });
    };
    vigilar();
  }
  function miId() { return V.peer && V.peer.id ? V.peer.id : ''; }
  function soyQuienLlama(pid) {   // con quien abrió, llama siempre el invitado (después de comprobar «pasa»); entre invitados, el de id menor
    if (V.rol === 'anfitrion') return false;
    if (pid === R.idAnfitrion(V.codigo)) return V.rol === 'invitado' && !!V.verificado;
    return !!miId() && miId() < pid;
  }
  function cerrarLazo(pid) {
    var L = V.lazos[pid]; if (!L) return;
    try { if (L.call) L.call.close(); } catch (e) {} try { if (L.conn && V.rol === 'anfitrion') L.conn.close(); } catch (e) {}
    quitarAudio(pid); delete V.lazos[pid];
  }

  /* ════════════════ Quien abre el En vivo (el anfitrión) ════════════════ */
  function abrir() {
    if (V.rol) { verEscenario(!V.viendo); return; }
    if (V.abriendo) return;   // doble toque mientras el Hub contesta
    if (!sesion()) { tarjetaSinCuenta(); return; }
    if (G.partes.some(function (p) { return !p.listo; })) { aviso('Todavía subo la grabación del En vivo anterior…', 3500); return; }   // que no se mezclen dos grabaciones
    V.abriendo = true; despertar(); aviso('Abriendo el En vivo…', 4000);
    /* con el toque: iOS pide la cámara y despierta el audio mientras el Hub contesta; sin cámara, sigue solo con audio */
    var medios = pedirMedios(true).catch(function () { V.medios = 'audio'; return pedirMedios(false); });
    hub('jamVivoAbrir', { id: guardado('jam-vivo-id') || '' }).then(function (r) {
      V.abriendo = false;
      if (!r || !r.ok) { medios.then(soltarMedios, function () {}); aviso(r && r.error === 'red' ? 'Sin internet: no pude abrir el En vivo.' : (r && r.error) || 'No pude abrir el En vivo.', 4000); return null; }
      V.rol = 'anfitrion'; V.id = r.id; V.codigo = r.codigo; V.reunion = r.reunion; V.enlace = r.enlace; V.nombre = r.nombre || ''; V.entro = Date.now(); V.miColor = COLORES[0];
      V.medios = V.medios === 'audio' && V.mic && !V.mic.getVideoTracks().length ? 'audio' : 'audio_camara'; V.instrumento = instDe(E() && E().E ? E().E.inst : 'kal')[0]; V.saliendo = false; V.viendo = true;
      guardado('jam-vivo-id', r.id);
      return Promise.all([medios, cargarScript(PEERJS)]).then(function () {
        crearYo(R.idAnfitrion(V.codigo), function () { pintarEscenario(); });
        if (V.mic && !V.mic.getVideoTracks().length) V.medios = 'audio';
        pintarEscenario(); empezarGrabacion(); empezarDirector(); pintarIsla();
        if (!V.reunion) aviso('No pude empezar a grabar: termina y abre el En vivo otra vez.', 6000);
        V.estadoT = setInterval(revisarPedidos, 4000);
        V.pulsoN = 0; V.pulsoT = setInterval(function () { mandarPulso(++V.pulsoN % 5 === 0); }, 1000);   // al cambiar y, por si acaso, cada 5 s
      });
    }).catch(function () {
      V.abriendo = false; aviso('Necesito el micrófono para el En vivo.', 4000);
      if (V.rol === 'anfitrion' && V.id) { hub('jamVivoCerrar', { id: V.id }); guardado('jam-vivo-id', ''); }   // que no quede abierto 8 h
      clearInterval(V.estadoT); clearInterval(V.pulsoT); pararDirector(); V.rol = ''; soltarMedios(); pintarIsla();
    });
  }
  function pulsoAhora() { var e = E(), T = e && e.T; return T ? { t: 'pulso', bpm: T.bpm, tonica: T.tonica, menor: !!T.menor } : null; }
  function mandarPulso(siempre) {
    var p = pulsoAhora(); if (!p) return; var k = p.bpm + '|' + p.tonica + '|' + p.menor;
    if (!siempre && k === V.pulsoUlt) return; V.pulsoUlt = k; enviarTodos(p);
  }
  function listaGente() {
    var l = Object.keys(V.gente).map(function (k) { var g = V.gente[k]; return { peer: g.peer, nombre: g.nombre, instrumento: g.instrumento, color: g.color, entro: g.entro, cam: g.cam, mic: g.mic, medios: g.medios }; });
    l.push({ peer: miId(), nombre: V.nombre || 'Anfitrión', instrumento: V.instrumento, color: V.miColor, entro: V.entro, cam: V.cam, mic: V.micOn, anfitrion: true, medios: 'audio_camara' });
    return l;
  }
  function mandarGente() { enviarTodos({ t: 'gente', lista: listaGente() }); }
  function recibirAnf(conn, m) {
    if (!m || typeof m !== 'object') return;
    var pid = conn.peer;
    if (m.t === 'pido') {
      var f = String(m.ficha || '').replace(/[^a-f0-9]/g, '').slice(0, 24); if (!f) return;
      var p = V.pedidos[f] || (V.pedidos[f] = { ficha: f, aprobado: null, visto: false });
      p.conn = conn; p.peer = pid; p.reto = String(m.reto || '').replace(/[^a-z0-9]/g, '').slice(0, 32);
      if (!p.visto) { p.nombre = String(m.nombre || '').slice(0, 40); p.medios = R.medioValido(m.medios) || 'audio'; p.instrumento = String(m.instrumento || 'kal').slice(0, 20); }   // después manda lo del Hub, no lo que dice el canal
      if (p.aprobado === true) dejarPasar(p, true);   // volvió (se cayó la red): ya estaba aprobado
      else revisarPedidos();
      return;
    }
    var g = V.gente[pid]; if (!g) return;   // lo demás, solo de quien ya está dentro
    if (m.t === 'cam') { g.cam = !!m.on; g.mic = m.mic !== false; pintarEscenario(); mandarGente(); quizaDecidir(pid); }
    else if (m.t === 'nivel') { var nv = Number(m.v); if (nv >= 0 && nv <= 1) D.lvl[pid] = { v: nv, t: Date.now() }; }
    else if (m.t === 'sale') salioPeer(pid);
  }
  /* Solo entra quien pidió por el canal Y está en el Hub (cuenta de Alma que aceptó que se graba) */
  function revisarPedidos() {
    if (V.rol !== 'anfitrion') return;
    var pend = Object.keys(V.pedidos).filter(function (f) { return V.pedidos[f].aprobado == null; });
    if (!pend.length) { pintarPedidos(); return; }
    hub('jamVivoEstado', { id: V.id }).then(function (r) {
      if (!r || !r.ok) return;
      (r.personas || []).forEach(function (h) {
        var p = V.pedidos[h.ficha]; if (!p || !h.acepto) return;
        p.visto = true; p.secreto = h.secreto || p.secreto; p.nombre = h.nombre || p.nombre; p.medios = h.medios || p.medios; p.instrumento = h.instrumento || p.instrumento;
        if (h.aprobado === true && p.aprobado !== true) dejarPasar(p, true);
        if (h.aprobado === false) p.aprobado = false;
      });
      pintarPedidos();
    });
  }
  function dejarPasar(p, ya) {
    if (!p.secreto) { revisarPedidos(); return; }   // sin su secreto no puedo probar quién soy: espera al Hub
    if (!ya) hub('jamVivoAprobar', { id: V.id, ficha: p.ficha, si: true });
    p.aprobado = true;
    var g = V.gente[p.peer] || (V.gente[p.peer] = { peer: p.peer, ficha: p.ficha, entro: Date.now(), color: COLORES[(++V.colorN) % COLORES.length] });
    g.nombre = p.nombre; g.medios = p.medios; g.instrumento = p.instrumento; g.cam = p.medios === 'audio_camara'; g.mic = true;
    var L = lazo(p.peer); L.conn = p.conn;
    prueba(p.secreto, p.reto).then(function (pr) { enviar(p.conn, { t: 'pasa', prueba: pr }); mandarGente(); mandarPulso(true); mandarPantalla(); });   // el invitado llama él después de comprobarla
    reuGuardar(false);
    pintarPedidos(); pintarEscenario();
  }
  function noPasa(p) { hub('jamVivoAprobar', { id: V.id, ficha: p.ficha, si: false }); p.aprobado = false; prueba(p.secreto, p.reto).then(function (pr) { enviar(p.conn, { t: 'no', prueba: pr }); }); pintarPedidos(); }
  function salioPeer(pid, conn) {
    if (V.rol !== 'anfitrion') return;
    var L = V.lazos[pid]; if (conn && L && L.conn && L.conn !== conn) return;
    if (V.gente[pid]) { delete V.gente[pid]; delete D.lvl[pid]; cerrarLazo(pid); mandarGente(); quizaDecidir(pid); pintarEscenario(); }
  }
  function invitar() {
    var url = V.enlace; if (!url) return;
    if (navigator.share) { navigator.share({ title: 'En vivo de Jam Studio', text: 'Toca conmigo en el En vivo de Jam Studio', url: url }).catch(function () {}); return; }
    try { navigator.clipboard.writeText(url).then(function () { aviso('Copié el enlace para invitar'); }, function () { aviso(url, 6000); }); } catch (e) { aviso(url, 6000); }
  }
  function terminar() {
    V.saliendo = true; clearInterval(V.estadoT); clearInterval(V.pulsoT);
    enviarTodos({ t: 'fin' });
    Object.keys(V.pedidos).forEach(function (f) { var p = V.pedidos[f]; if (!V.gente[p.peer] && p.secreto) prueba(p.secreto, p.reto).then(function (pr) { enviar(p.conn, { t: 'fin', prueba: pr }); }); });   // también a quien espera
    var hayGrab = !!G.rec;
    pararGrabacion();
    hub('jamVivoCerrar', { id: V.id });
    guardado('jam-vivo-id', '');
    setTimeout(function () { Object.keys(V.lazos).forEach(cerrarLazo); try { if (V.peer) V.peer.destroy(); } catch (e) {} V.peer = null; }, 400);
    pararDirector(); soltarMedios(); V.rol = ''; V.gente = {}; V.pedidos = {}; V.sinAnf = 0; pintarPedidos(); cerrarCaja(); pintarIsla();
    aviso(hayGrab && V.reunion ? 'Guardando la grabación…' : 'Terminó el En vivo', 4000);
  }

  /* ════════════════ Quien pide unirse (el invitado, con ?vivo=<código>) ════════════════ */
  function pedirUnirse(codigo) {
    V.codigo = codigo;
    if (!sesion()) { tarjetaSinCuenta(); return; }
    tarjetaPedir();
  }
  function aceptarYPedir() {
    var b = caja() && caja().querySelector('[data-v="pedir"]'); if (b) b.disabled = true;
    tarjetaEspera('Pidiendo entrar…'); despertar();
    var medios = pedirMedios(V.medios === 'audio_camara');
    hub('jamVivoUnirse', { codigo: V.codigo, acepto: true, medios: V.medios, instrumento: instDe(V.instrumento)[0] }).then(function (r) {
      if (!r || !r.ok) { medios.then(soltarMedios, function () {}); if (r && r.error === 'cuenta') tarjetaSinCuenta(); else tarjetaEspera((r && r.texto) || 'No pude pedir entrar. Intenta de nuevo.'); return null; }
      V.ficha = r.ficha; V.secreto = r.secreto || ''; V.nombre = r.nombre || ''; V.rol = 'esperando'; V.saliendo = false;
      var e = E(); if (e && e.ponerInst && /^(kal|pno|sin|flt|pad|rit)$/.test(V.instrumento)) { try { e.ponerInst(V.instrumento); } catch (x) {} }
      return Promise.all([medios, cargarScript(PEERJS)]).then(function () {
        tarjetaEspera('Esperando a que te dejen pasar…');
        crearYo(R.idPeer(V.codigo, dev), conectarAnfitrion);
      });
    }).catch(function () { tarjetaEspera('Necesito el micrófono para entrar.'); soltarMedios(); V.rol = ''; });
  }
  function conectarAnfitrion() {
    if (!V.peer || V.peer.disconnected || V.saliendo || !(V.rol === 'esperando' || V.rol === 'invitado')) return;
    if (V.anfConn && V.anfConn.open) return;
    if (V.sinAnf && Date.now() - V.sinAnf > 60000) { aviso('Se cortó el En vivo', 4000); salir(); return; }   // 1 min sin quien lo abrió
    if (!V.sinAnf) V.sinAnf = Date.now();
    var c = V.peer.connect(R.idAnfitrion(V.codigo), { reliable: true, metadata: { dev: dev } }), reto = aleatorio(24);
    c.on('open', function () { V.anfConn = c; V.verificado = false; V.cola = []; V.reto = reto; V.intentos = 0; V.sinAnf = 0; enviar(c, { t: 'pido', ficha: V.ficha, reto: reto, nombre: V.nombre, medios: V.medios, instrumento: V.instrumento }); });
    c.on('data', function (m) { if (c === V.anfConn) recibirInv(m); });
    c.on('close', function () { if (V.anfConn === c) V.anfConn = null; if (!V.saliendo && V.rol) volverAlServidor(conectarAnfitrion); });
    c.on('error', function () {});
  }
  /* Solo se cree a quien prueba ser quien abrió: «pasa», «no» y «fin» traen su prueba; lo demás, solo después de un «pasa» bueno */
  function recibirInv(m) {
    if (!m || typeof m !== 'object') return;
    if ((m.t === 'pasa' || m.t === 'no' || m.t === 'fin') && !V.verificado) {
      var reto = V.reto;
      prueba(V.secreto, reto).then(function (pr) {
        if (!(pr && m.prueba === pr && reto === V.reto)) return;
        if (m.t === 'pasa') V.verificado = true;
        recibirBueno(m);
        var cola = V.cola || []; V.cola = []; if (V.verificado) cola.forEach(recibirBueno);   // lo que llegó mientras se comprobaba
      });
      return;
    }
    if (V.verificado) recibirBueno(m); else if ((V.cola = V.cola || []).length < 20) V.cola.push(m);
  }
  function recibirBueno(m) {
    if (m.t === 'pasa' && (V.rol === 'esperando' || V.rol === 'invitado')) {
      var primera = V.rol === 'esperando'; V.rol = 'invitado'; V.entro = V.entro || Date.now(); V.viendo = true;
      var e = E(); if (e && e.candado) e.candado(true);
      if (primera) { var c = caja(); if (c) c.className = 'vivo'; empezarDirector(); pintarEscenario(); pintarIsla(); aviso('Entraste al En vivo', 2500); }
      llamar(R.idAnfitrion(V.codigo));   // cada «pasa» es de una conexión nueva: la llamada de antes ya no sirve (llamar la cierra)
    } else if (m.t === 'no') { V.saliendo = true; tarjetaEspera('Ahora no te pueden dejar pasar.'); salirLimpio(false); }
    else if (m.t === 'pulso' && V.rol === 'invitado') {
      var p = R.pulso(m), e2 = E(); if (p && e2) { if (e2.bpm) e2.bpm(p.bpm); if (e2.tono) e2.tono(p.tonica, p.menor); }
    } else if (m.t === 'gente' && V.rol === 'invitado') {
      var anf = R.idAnfitrion(V.codigo), nueva = {}, yo = miId();
      (Array.isArray(m.lista) ? m.lista : []).slice(0, 8).forEach(function (g) {
        if (!g || typeof g.peer !== 'string') return;
        if (g.peer === yo) { V.miColor = g.color; return; }
        nueva[g.peer] = { peer: g.peer, nombre: String(g.nombre || '').slice(0, 40), instrumento: String(g.instrumento || ''), color: g.color, entro: Number(g.entro) || 0, cam: g.cam !== false, mic: g.mic !== false, anfitrion: g.peer === anf };
      });
      Object.keys(V.gente).forEach(function (pid) { if (!nueva[pid]) cerrarLazo(pid); });
      V.gente = nueva;
      Object.keys(V.gente).forEach(function (pid) { var L = lazo(pid); if (!L.call && soyQuienLlama(pid)) llamar(pid); });
      pintarEscenario();
    } else if (m.t === 'pantalla' && V.rol === 'invitado') {
      var pp = typeof m.peer === 'string' ? m.peer.slice(0, 64) : '';
      if (R.MOTIVOS.indexOf(m.motivo) < 0) return;
      D.pantalla = !pp ? 'todos' : pp === miId() ? 'yo' : V.gente[pp] ? pp : 'todos'; D.motivo = m.motivo; D.nombre = String(m.nombre || '').slice(0, 30);
      D.quien = String(m.quien || '').slice(0, 40); D.fija = m.motivo === 'fija' ? D.pantalla : '';
      pintarEscenario();
    } else if (m.t === 'fin') { aviso('Terminó el En vivo', 3000); salir(); }
  }
  function salirLimpio(avisar) {
    if (avisar) enviar(V.anfConn, { t: 'sale' });
    var e = E(); if (e && e.candado) e.candado(false);
    setTimeout(function () { Object.keys(V.lazos).forEach(cerrarLazo); try { if (V.anfConn) V.anfConn.close(); } catch (x) {} V.anfConn = null; try { if (V.peer) V.peer.destroy(); } catch (x) {} V.peer = null; }, 300);
    pararDirector(); soltarMedios(); V.rol = ''; V.gente = {}; pintarIsla();
  }
  function salir() { V.saliendo = true; salirLimpio(true); cerrarCaja(); }

  /* ════════════════ El Director automático (Decisión 134 (docs/decisiones/134-director-automatico-del-en-vivo.md)) ════════════════
     Juan eligió «B · Director automático» en el banco «Varias cámaras» (14-dic-2026): cada cámara del En vivo es una cámara
     del director; en cada bloque de JamVivoReglas.CORTE_COMPASES compases del reloj de Jam Studio sale en pantalla la que
     tiene acción, la línea del Escenario dice por qué, y quien abrió toca un asiento para fijarlo (otro toque lo suelta). Lo
     que sale en pantalla es lo que se graba (dibujar).
     · La acción la mide CADA aparato de sí mismo: su micrófono + las notas que toca en vivo (JamVivoReglas.accion), nunca la
       salida completa (el loop no es alguien tocando); los invitados se la mandan a quien abrió cada segundo ({ t: 'nivel' }).
     · Decide SOLO JamVivoReglas.director y la frase la arma JamVivoReglas.textoDirector según quién la lee.
     · Un reloj de 100 ms (sin bucle de animación); con el audio suspendido (llamada, Siri, bloqueo) no suma ni corta. */
  var D = { pantalla: 'todos', motivo: '', nombre: '', quien: '', fija: '', an: null, buf: null, mic: 0, micN: 0, toques0: 0, envDesde: 0,
    lvl: {}, suma: {}, n: 0, desde: 0, marca: null, t: 0, ensayo: null };
  function ctxListo() { try { var e = E(); return !!(e && e.estado && e.estado().ctx === 'running'); } catch (x) { return false; } }
  function toquesAhora() { try { var e = E(); return e && e.toques ? e.toques() : 0; } catch (x) { return 0; } }
  function miAnalizador() {   // solo MI micrófono (V.micGan: en 0 con el mic apagado), nunca la salida de Jam Studio
    if (D.an || !V.micGan) return D.an;
    try { var a = E().audio().createAnalyser(); a.fftSize = 2048; V.micGan.connect(a); D.an = { a: a, gan: V.micGan }; } catch (e) { D.an = null; }
    return D.an;
  }
  function soltarMiAnalizador() { if (!D.an) return; try { D.an.gan.disconnect(D.an.a); } catch (e) {} D.an = null; }
  function rms() {
    var x = miAnalizador(); if (!x || !x.a.getFloatTimeDomainData) return 0;
    var n = x.a.fftSize; if (!D.buf || D.buf.length !== n) D.buf = new Float32Array(n);
    x.a.getFloatTimeDomainData(D.buf); var s = 0; for (var i = 0; i < n; i++) s += D.buf[i] * D.buf[i];
    return Math.sqrt(s / n);
  }
  function escuchar() {
    if (!(V.rol === 'anfitrion' || V.rol === 'invitado')) return;
    var ahora = Date.now();
    if (!ctxListo()) { D.mic = 0; D.micN = 0; D.toques0 = toquesAhora(); D.envDesde = ahora; D.desde = ahora; return; }   // suspendido: nada cuenta ni corta
    D.mic += rms(); D.micN++;
    if (ahora - D.envDesde >= 1000) {
      var t = toquesAhora(), v = R.accion(D.micN ? D.mic / D.micN : 0, t - D.toques0, ahora - D.envDesde);
      D.mic = 0; D.micN = 0; D.toques0 = t; D.envDesde = ahora;
      if (V.rol === 'anfitrion') D.lvl.yo = { v: v, t: ahora }; else enviar(V.anfConn, { t: 'nivel', v: Math.round(v * 1000) / 1000 });
    }
    if (V.rol === 'anfitrion') dirigir(ahora);
  }
  function dirigir(ahora) {
    ['yo'].concat(Object.keys(V.gente)).forEach(function (k) { var l = D.lvl[k]; D.suma[k] = (D.suma[k] || 0) + (l && ahora - l.t < 3000 ? l.v : 0); });
    D.n++;
    var e = E(), c = e && e.compas ? e.compas() : {};
    var r = R.cortar({ corriendo: c.corriendo, beat: c.beat, bpb: c.bpb, marca: D.marca, ahora: ahora, desde: D.desde, bpm: e && e.T ? e.T.bpm : 96 });
    D.marca = r.marca; if (r.corta) decidir();
  }
  function camaras() {   // las cámaras del director: yo y cada persona que está dentro, con su promedio de acción del bloque
    var med = function (k) { return D.ensayo ? Number(D.ensayo[k]) || 0 : D.n ? (D.suma[k] || 0) / D.n : 0; };
    var l = [{ id: 'yo', nombre: V.nombre || 'Tú', video: D.ensayo ? !!V.cam : !!(V.cam && V.local && V.local.getVideoTracks().length), nivel: med('yo') }];
    Object.keys(V.gente).forEach(function (pid) {
      var g = V.gente[pid], L = V.lazos[pid];
      l.push({ id: pid, nombre: g.nombre, nivel: med(pid), video: g.cam !== false && (D.ensayo ? true : !!(L && L.flujo && L.flujo.getVideoTracks().length)) });
    });
    return l;
  }
  function decidir() {
    if (V.rol !== 'anfitrion') return;
    var d = R.director({ camaras: camaras(), actual: D.pantalla, fija: D.fija });
    if (D.fija && d.pantalla !== D.fija) D.fija = '';   // se apagó la cámara fijada o se fue: vuelve el director
    var cambio = d.pantalla !== D.pantalla || d.motivo !== D.motivo || d.nombre !== D.nombre;
    D.pantalla = d.pantalla; D.motivo = d.motivo; D.nombre = d.nombre; D.suma = {}; D.n = 0; D.desde = Date.now();
    if (cambio) { pintarEscenario(); mandarPantalla(); }
  }
  function mandarPantalla() {
    if (V.rol === 'anfitrion' && D.motivo) enviarTodos({ t: 'pantalla', peer: D.pantalla === 'todos' ? '' : D.pantalla === 'yo' ? miId() : D.pantalla, motivo: D.motivo, nombre: D.nombre, quien: V.nombre || '' });
  }
  function textoLinea() {
    if (!D.motivo) return '';
    var fijable = V.rol === 'anfitrion' && camaras().filter(function (c) { return c.video; }).length > 1;
    return R.textoDirector({ motivo: D.motivo, nombre: D.nombre }, { yo: D.pantalla === 'yo', anfitrion: V.rol === 'anfitrion', quien: D.quien, fijable: fijable });
  }
  function fijar(clave) {
    var c = camaras().filter(function (x) { return x.id === clave; })[0];
    if (!c) return;
    if (!c.video) { aviso((clave === 'yo' ? 'Tu cámara está apagada' : String(c.nombre || '').split(' ')[0] + ' no tiene la cámara prendida'), 2500); return; }
    D.fija = D.fija === clave ? '' : clave; decidir();
  }
  function quizaDecidir(pid) { if (V.rol === 'anfitrion' && (pid === D.pantalla || pid === D.fija)) decidir(); }   // se fue o apagó la cámara quien estaba en pantalla
  function empezarDirector() {
    pararDirector(); var ahora = Date.now(); D.desde = D.envDesde = ahora; D.toques0 = toquesAhora();
    decidir(); D.t = setInterval(escuchar, 100);
  }
  function pararDirector() {
    clearInterval(D.t); D.t = 0; soltarMiAnalizador();
    D.pantalla = 'todos'; D.motivo = ''; D.nombre = ''; D.quien = ''; D.fija = ''; D.lvl = {}; D.suma = {}; D.n = 0; D.marca = null; D.ensayo = null;
  }

  /* ════════════════ La grabación (solo el anfitrión; de la Sala) ════════════════ */
  var G = { nombres: [], reu: null, fallos: 0, rec: null, lienzo: null, mezcla: null, fuentes: {}, desde: 0, flujo: null, mime: '', segT: 0, partes: [], parando: false, raf: 0, subiendo: false, espera: 2000 };
  function grabTipo() {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var mp4 = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'], webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    var l = ios ? mp4.concat(webm) : webm.concat(mp4);
    for (var i = 0; i < l.length; i++) if (w.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(l[i])) return l[i];
    return '';
  }
  function mezclar(pid, s) {
    if (!G.mezcla || G.fuentes[pid] || !s || !s.getAudioTracks().length) return;
    try { var ctx = E().audio(); G.fuentes[pid] = ctx.createMediaStreamSource(s); G.fuentes[pid].connect(G.mezcla); } catch (e) {}
  }
  /* El lienzo: lo que el Director automático tiene en pantalla, a todo el cuadro, con los demás en chico abajo a la derecha;
     sin nadie en pantalla («todos»), el escenario con sus asientos (lo mismo que se ve). Encima, «GRABANDO mm:ss». */
  function circulo(c, el, x, y, d, conNombre) {
    var col = el.dataset.col || '#F0A64A', r = d / 2, v = el.querySelector('video');
    c.save(); c.beginPath(); c.arc(x, y, r + 5, 0, Math.PI * 2); c.fillStyle = col; c.fill();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip(); c.fillStyle = '#151514'; c.fillRect(x - r, y - r, d, d);
    if (el.classList.contains('convideo') && v && v.videoWidth) {
      var k = Math.max(d / v.videoWidth, d / v.videoHeight), vw = v.videoWidth * k, vh = v.videoHeight * k;
      if (el.classList.contains('yo')) { c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); }
      c.drawImage(v, x - vw / 2, y - vh / 2, vw, vh);
    } else { c.fillStyle = col; c.font = '500 ' + Math.round(d * 0.37) + 'px ' + letraAlma(); c.textAlign = 'center'; c.fillText(el.querySelector('.ini').textContent, x, y + d * 0.15); }
    c.restore();
    if (!conNombre) return;
    var n = el.querySelector('.tx').textContent + ' ' + el.querySelector('.ins').textContent;
    c.font = '600 18px ui-monospace, Menlo, monospace'; c.textAlign = 'center'; c.fillStyle = col; c.fillText(n, x, y + r + 30); c.textAlign = 'left';
  }
  function enPantalla(c, W, H, el, ocup) {
    var v = el.querySelector('video'), col = el.dataset.col || '#F0A64A';
    if (v && v.videoWidth) {
      var k = Math.max(W / v.videoWidth, H / v.videoHeight), vw = v.videoWidth * k, vh = v.videoHeight * k;
      c.save(); if (el.classList.contains('yo')) { c.translate(W, 0); c.scale(-1, 1); }
      c.drawImage(v, (W - vw) / 2, (H - vh) / 2, vw, vh); c.restore();
    }
    var n = el.querySelector('.tx').textContent + ' ' + el.querySelector('.ins').textContent;
    c.font = '600 22px ui-monospace, Menlo, monospace'; var nw = c.measureText(n).width;
    c.fillStyle = 'rgba(14,14,13,.72)'; c.fillRect(24, H - 64, nw + 40, 40); c.fillStyle = col; c.fillRect(24, H - 64, 6, 40);
    c.fillStyle = '#EDE8E1'; c.fillText(n, 44, H - 36);
    ocup.filter(function (x) { return x !== el; }).forEach(function (x, i) { circulo(c, x, W - 80 - i * 130, H - 84, 104, false); });
  }
  function dibujar() {
    if (!G.lienzo) return;
    var c = G.lienzo.getContext('2d'), W = G.lienzo.width, H = G.lienzo.height;
    c.fillStyle = '#0E0E0D'; c.fillRect(0, 0, W, H);
    var els = document.querySelectorAll('#vivo-esc .asiento'), pos = [[W / 2, H * 0.4, 280], [W * 0.17, H * 0.6, 190], [W * 0.83, H * 0.6, 190], [W / 2, H * 0.84, 140]];
    var ocup = Array.prototype.filter.call(els, function (el) { return !el.classList.contains('libre'); });
    var grande = D.pantalla !== 'todos' && ocup.filter(function (el) { return el.classList.contains('pantalla') && el.classList.contains('convideo'); })[0];
    if (grande) enPantalla(c, W, H, grande, ocup);
    else ocup.forEach(function (el, i) { circulo(c, el, pos[i][0], pos[i][1], pos[i][2], true); });
    var seg = Math.floor((Date.now() - G.desde) / 1000), tt = 'GRABANDO ' + ('0' + Math.floor(seg / 60)).slice(-2) + ':' + ('0' + seg % 60).slice(-2);
    c.font = '700 16px ui-monospace, Menlo, monospace'; var tw = c.measureText(tt).width;
    c.fillStyle = '#8E2C25'; c.fillRect(W - tw - 36, 18, tw + 24, 30); c.fillStyle = '#fff'; c.fillText(tt, W - tw - 24, 39);
    c.fillStyle = '#EDE8E1'; c.font = '500 17px ' + letraAlma(); c.fillText('Jam Studio · En vivo', 24, 40);
  }
  function bucle(ts) { G.raf = 0; if (!G.rec) return; if (!G.ult || ts - G.ult >= 40) { G.ult = ts; dibujar(); } G.raf = requestAnimationFrame(bucle); }   // a 24 cuadros (lo que graba el lienzo), no a 60   // el único bucle de animación del En vivo
  function nuevaParte() {
    var r = new MediaRecorder(G.flujo, G.mime ? { mimeType: G.mime, videoBitsPerSecond: 1200000 } : undefined);
    var parte = { reu: V.reunion, n: G.partes.length, trozos: [], bytes: 0, desde: 0, cerrado: false, listo: false, tipo: (r.mimeType || G.mime || 'video/webm').split(';')[0] };
    G.partes.push(parte);
    r.ondataavailable = function (e) { if (e.data && e.data.size) { parte.trozos.push(e.data); parte.bytes += e.data.size; subirPaso(); } };
    r.onstop = function () { parte.cerrado = true; subirPaso(); if (G.parando) finGrabacion(); else if (G.rec) G.rec = nuevaParte(); };
    r.start(1000);
    clearTimeout(G.segT); G.segT = setTimeout(function () { if (G.rec === r && !G.parando) try { r.stop(); } catch (e) {} }, SEGMENTO_MS);
    return r;
  }
  /* Se graba solo, sin botón (Juan: «el En vivo graba por defecto») */
  function empezarGrabacion() {
    if (G.rec || !V.reunion || !w.MediaRecorder) { pintarIsla(); return; }
    try {
      var ctx = E() && E().audio(); if (!ctx) throw new Error('sin audio');
      G.mime = grabTipo(); G.parando = false; G.partes = []; G.fuentes = {}; G.nombres = []; G.reu = V.reunion; G.fallos = 0;
      G.lienzo = document.createElement('canvas'); G.lienzo.width = 1280; G.lienzo.height = 720; G.desde = Date.now(); dibujar();
      G.mezcla = ctx.createMediaStreamDestination();
      if (V.envio) { V.micGan.connect(G.mezcla); var sal = E().salida && E().salida(); if (sal) sal.connect(G.mezcla); }
      Object.keys(V.lazos).forEach(function (pid) { if (V.lazos[pid].flujo) mezclar(pid, V.lazos[pid].flujo); });
      G.flujo = G.lienzo.captureStream(24);
      G.mezcla.stream.getAudioTracks().forEach(function (t) { G.flujo.addTrack(t); });
      G.rec = nuevaParte(); G.raf = requestAnimationFrame(bucle);
      reuGuardar(false);
    } catch (e) { G.rec = null; aviso('Este aparato no puede grabar el En vivo.', 4000); }
    pintarIsla();
  }
  function pararGrabacion() { if (!G.rec) return; G.parando = true; clearTimeout(G.segT); try { G.rec.stop(); } catch (e) { finGrabacion(); } }
  function finGrabacion() {
    G.rec = null; G.parando = false; cancelAnimationFrame(G.raf); G.raf = 0;
    Object.keys(G.fuentes).forEach(function (k) { try { G.fuentes[k].disconnect(); } catch (e) {} }); G.fuentes = {};
    try { var sal = E().salida && E().salida(); if (sal && G.mezcla) sal.disconnect(G.mezcla); } catch (e) {}
    try { if (V.micGan && G.mezcla) V.micGan.disconnect(G.mezcla); } catch (e) {}
    try { if (G.flujo) G.flujo.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    G.mezcla = null; G.flujo = null; G.lienzo = null; G.terminada = true; subirPaso();
  }
  function grabEstado() {
    var subidas = G.partes.filter(function (p) { return p.listo; }).length, bytes = G.partes.reduce(function (a, p) { return a + p.bytes; }, 0);
    return { estado: G.rec ? 'grabando' : !G.partes.length ? '' : subidas === G.partes.length ? 'subida' : 'subiendo', partes: G.partes.length, subidas: subidas, bytes: bytes };
  }
  function reuGuardar(fin, reu) {
    reu = reu || V.reunion; if (!reu) return Promise.resolve(false);
    Object.keys(V.gente).forEach(function (k) { var n = V.gente[k].nombre; if (n && G.nombres.indexOf(n) < 0) G.nombres.push(n); });   // quién tocó (se suman, nunca se borran)
    return hub('reunionGuardar', { id: reu.id, llave: reu.llave, eventos: [], participantes: G.nombres.slice(0, 30), grabacion: grabEstado(), fin: !!fin });
  }
  function blobBase64(b) { return new Promise(function (ok, mal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).replace(/^data:[^,]*,/, '')); }; r.onerror = mal; r.readAsDataURL(b); }); }
  /* La subida: la parte más vieja sin terminar de subir, de a 2 MiB (la última, lo que quede) */
  function subirPaso() {
    if (G.subiendo) return;
    G.partes.forEach(function (x) { if (x.cerrado && !x.bytes) x.listo = true; });
    var p = G.partes.filter(function (x) { return !x.listo; })[0];
    if (!p) { if (G.terminada) { G.terminada = false; reuGuardar(true, G.reu).then(function (r) { aviso(r && r.ok ? 'Grabación guardada' : 'La grabación subió, pero no pude cerrarla en el Hub.', 4000); }); } return; }
    var pend = p.bytes - p.desde; if (!(pend >= SUBIDA || (p.cerrado && pend > 0))) return;
    var len = Math.min(SUBIDA, pend), fin = p.cerrado && p.desde + len === p.bytes;
    G.subiendo = true;
    blobBase64(new Blob(p.trozos).slice(p.desde, p.desde + len)).then(function (data) {
      return hub('reunionGrabar', { id: p.reu.id, llave: p.reu.llave, parte: p.n, desde: p.desde, total: fin ? p.bytes : 0, fin: fin, mime: p.tipo, data: data });
    }).then(function (r) {
      G.subiendo = false;
      if (r && r.ok) { p.desde += len; G.espera = 2000; G.fallos = 0; if (r.listo) { p.listo = true; p.trozos = []; } setTimeout(subirPaso, 50); return; }
      if (r && r.recibido != null && isFinite(Number(r.recibido))) { p.desde = Math.max(0, Math.min(p.bytes, Number(r.recibido))); setTimeout(subirPaso, 200); return; }
      if (r && r.reiniciar) { p.desde = 0; setTimeout(subirPaso, 500); return; }
      if (++G.fallos === 6) aviso('No pude subir la grabación: deja esta página abierta y revisa el internet.', 8000);
      G.espera = Math.min(60000, G.espera * 2); setTimeout(subirPaso, G.espera);
    }, function () { G.subiendo = false; G.espera = Math.min(60000, G.espera * 2); setTimeout(subirPaso, G.espera); });
  }
  w.addEventListener('beforeunload', function (e) { if (V.rol === 'anfitrion' || G.partes.some(function (p) { return !p.listo; })) { e.preventDefault(); e.returnValue = ''; } });

  /* ════════════════ Los toques ════════════════ */
  function alTocar(ev) {
    var f = ev.target.closest('[data-fijar]'); if (f && V.rol === 'anfitrion') { fijar(f.dataset.fijar); return; }
    var b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.medio) { V.medios = R.medioValido(b.dataset.medio) || 'audio'; Array.prototype.forEach.call(caja().querySelectorAll('[data-medio]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
    if (b.dataset.inst) { V.instrumento = instDe(b.dataset.inst)[0]; Array.prototype.forEach.call(caja().querySelectorAll('[data-inst]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
    var v = b.dataset.v;
    if (v === 'cerrar') { if (!V.rol) cerrarCaja(); else verEscenario(false); }
    else if (v === 'pedir') aceptarYPedir();
    else if (v === 'salir') salir();
    else if (v === 'cam') ponerCam(!V.cam);
    else if (v === 'mic') ponerMic(!V.micOn);
    else if (v === 'invitar') invitar();
    else if (v === 'terminar') terminar();
  }
  function alTocarPedido(ev) {
    var b = ev.target.closest('[data-ped]'); if (!b) return;
    var p = V.pedidos[b.dataset.f]; if (!p) return;
    if (b.dataset.ped === 'si') dejarPasar(p, false); else noPasa(p);
  }

  w.JamVivo = {
    iniciar: function (o) {
      op = Object.assign(op, o || {});
      var b = $(op.boton), c = caja(); if (!b || !c || !R) return;
      b.addEventListener('click', function () { if (V.rol === 'invitado' || V.rol === 'esperando') verEscenario(!V.viendo); else abrir(); });
      c.addEventListener('click', alTocar);
      c.addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.dataset && ev.target.dataset.fijar) { ev.preventDefault(); alTocar(ev); } });
      document.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('#vivo-pedidos')) alTocarPedido(ev); });
      var q = new URLSearchParams(location.search).get('vivo');
      if (q && R.codigoValido(q)) pedirUnirse(q);
    },
    estado: function () { return { rol: V.rol, codigo: V.codigo, personas: R.ocupados(personasLista()), grabando: grabando(), isla: R.textoIsla({ grabando: grabando() }) }; },
    /* Para el banco y los bots: pintar el escenario con N personas de ejemplo, sin red ni cámara */
    /* Con niveles ({ yo: 0.01, ej0: 0.3, … }), las cámaras van prendidas y el Director automático decide con esos niveles. */
    ensayo: function (n, niveles) {
      V.rol = 'anfitrion'; V.nombre = 'Tú'; V.medios = 'audio_camara'; V.miColor = COLORES[0]; V.gente = {}; V.viendo = true; V.cam = !!niveles;
      var nombres = ['Ana', 'Beto', 'Caro'], inst = ['pno', 'rit', 'flt'];
      for (var i = 0; i < Math.min(3, (n || 1) - 1); i++) V.gente['ej' + i] = { peer: 'ej' + i, nombre: nombres[i], instrumento: inst[i], color: COLORES[i + 1], entro: i + 1, cam: !!niveles, mic: true };
      if (niveles && typeof niveles === 'object') { D.ensayo = niveles; D.fija = ''; decidir(); }
      pintarEscenario(); pintarIsla();
    },
    director: function () { return { pantalla: D.pantalla, motivo: D.motivo, fija: D.fija, texto: textoLinea(), escucha: !!D.t && ctxListo() }; }
  };
})(window);

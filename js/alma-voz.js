/* Spacio AM · Alma por voz dentro del Hub (proveedor del menú compartido, js/sa-nav.js)
   Al deslizar el botón del menú hacia el centro, el menú llama a SAAlmaVoz.start().
   Rápido y liviano:
   - SDK propio de ElevenLabs solo con websocket (js/vendor/eleven-ws.js, ~60 KB) en vez de 650 KB con WebRTC desde un CDN.
   - El agente pide autenticación (apps-script/vozacceso.js): se conecta SIEMPRE con una URL firmada que da el Hub a
     un administrador con sesión, nunca con solo el agent_id. Para no sumar espera, la URL se pide por adelantado (al
     abrir la página, al volver a ella, al tocarla si ya venció, al empezar a jalar el botón y con cada ficha) y se
     guarda 9 min, una sola vez.
   - La ficha del administrador (quién es, saludo) se guarda en el teléfono y se renueva en segundo plano;
     solo la primera vez se espera al Hub.
   - Si la conexión falla por la red, reintenta una vez sola.
   - Hablar con Claudio (#550): si Juan (el administrador principal) pide hablar con Claudio, Alma dice su frase y usa
     hablar_con_claudio; aquí se espera a que termine de hablar, se cierra su conversación y se abre la de Claudio (otro
     agente, otra voz, acción vozClaudio del Hub) en ~1 s, con el halo de la roca todo naranja. Claudio usa volver_con_alma
     y regresa Alma con su voz y su halo. El halo es una variable de CSS (--san-halo) que lee la roca de sa-nav e inicio.
   - Panel de Claudio (apps-script/claudiopanel.js): con Claudio, avisa a la página («sa-voz-claudio») cuándo entra, cuándo
     contesta una herramienta suya (claudio_…) y cuándo se va; la página pide el panel al Hub. Lo que Juan responde tocando
     el panel le llega a Claudio como contexto («sa-claudio-contexto»). */
(function (w) {
  "use strict";
  var SDK = new URL("vendor/eleven-ws.js?v=1.27.0a", (document.currentScript && document.currentScript.src) || location.href).href;
  var mod = null, modP = null;
  function loadSdk() { if (mod) return Promise.resolve(mod); if (!modP) modP = import(SDK).then(function (m) { mod = m; return m; }, function (e) { modP = null; throw e; }); return modP; }
  /* Proveedor de voz para el menú compartido. El Hub usa el de siempre (SAAlmaVoz); otra app crea el suyo con
     SAAlmaVoz.crear({
       clave: "gsp_alma_ficha",              ficha guardada en el teléfono (cada app la suya)
       ficha: () => Promise<{ ok, agent_id, dynamic_variables, first_message, signed_url }>,   quién habla (lo da la app)
       firma: () => Promise<{ ok, signed_url }>,   solo la URL firmada, sin la ficha (opcional: si falta, se pide la ficha)
       vincular: (conversationId) => Promise, liga la llamada en su servidor (opcional)
       contexto: (c) => texto,                qué hay en pantalla (opcional)
       campoContexto: "en_pantalla",          variable del agente donde va ese texto (opcional)
       primerMensaje: () => texto,            saludo de esta llamada según desde dónde se abrió (opcional)
       herramientas: { nombre: fn(params) },  herramientas del lado de la app (client tools de ElevenLabs)
       alMensaje: (origen, texto) => {},      para guardar la conversación donde corresponda (opcional)
       alTerminar: () => {}
     }) */
  function crear(o) {
  o = o || {};
  var KEY = o.clave || "sa_alma_voz_ficha", VIGENCIA = 12 * 3600e3, FIRMA_VIGENCIA = 9 * 60e3;
  var idP = null, idT = 0, ctx = null, ctxKey = "", vivo = null, firmaP = null;
  /* Conversación abierta en pantalla (la pone el Hub): si Juan dice «escríbele…» sin decir a quién, es esta. */
  function ctxTexto(c) {
    if (o.contexto) return o.contexto(c);
    if (!c) return "EN PANTALLA: no hay una conversación de huésped abierta. Si mencionan una reserva, un huésped o un apartamento, búscalo como siempre con secretaria.";
    var d = [c.huesped, c.propiedad, c.fechas].filter(Boolean).join(" · ");
    if (c.vista) return "EN PANTALLA: " + (c.nombre || "Juan") + " está en la sección «" + c.vista + "» del Hub" + (c.detalle ? " (" + c.detalle + ")" : "") + ". Úsalo como contexto de lo que pregunte; si menciona una reserva, persona o apartamento, búscalo con secretaria.";
    if (c.whatsapp) { var tel = String(c.conv_id || "").replace(/^wa:/, "").replace(/\D/g, ""); return "EN PANTALLA: " + (c.nombre || "Juan") + " tiene abierta la conversación de WhatsApp con " + (c.huesped || "un contacto") + (c.propiedad ? " (" + c.propiedad + ")" : "") + (c.codigo ? " · reserva " + c.codigo : "") + (tel ? " · número +" + tel : "") + ". Si dice «escríbele», «mándale», «respóndele», «pásale el código» o pregunta por esa persona sin nombrar a otra, es ESTA conversación: pásale a secretaria el nombre " + (c.huesped || "") + (tel ? ", el número +" + tel : "") + " y la conversación " + (c.conv_id || "") + " (para leerla: ver_conversacion con " + (c.conv_id || "") + "; para escribirle: escribir_a_equipo con ese número si es del equipo o un contacto de trabajo, o enviar_a_huesped por WhatsApp si es huésped). Solo si nombra a otra persona o reserva, búscala."; }
    if (false) return "EN PANTALLA: " + (c.nombre || "Juan") + " tiene abierta la conversación de WhatsApp con " + (c.huesped || "un contacto") + (c.codigo ? " (reserva " + c.codigo + ")" : "") + ". Si dice «escríbele», «respóndele», «mándale» o pregunta por esa persona sin decir otra, es ESTA conversación: pásale a secretaria el nombre " + (c.huesped || "") + (c.conv_id ? " y la conversación " + c.conv_id : "") + ". Solo si nombra a otra persona o reserva, búscala.";
    return "EN PANTALLA: " + (c.nombre || "Juan") + " tiene abierta en el Hub la conversación de la reserva " + (c.codigo || c.conv_id || "") + (d ? " (" + d + ")" : "") + ". " +
      "Si te pide algo sobre «la reserva», «el huésped», «esta conversación», «escríbele», «mándale», «respóndele», o cualquier cosa de una reserva sin decir cuál, es ESTA: no preguntes cuál ni la busques, pásale a secretaria el pedido completo incluyendo el código " + (c.codigo || c.conv_id || "") + (c.huesped ? " y el nombre " + c.huesped : "") + ". " +
      "Solo si nombra otra reserva, otro huésped u otro apartamento distinto, búscala y resuelve como siempre.";
  }
  function setContexto(c) {
    var k = c ? String(c.codigo || c.conv_id || ("vista:" + (c.vista || ""))) : "";
    if (k === ctxKey) { ctx = c; return; }
    ctx = c; ctxKey = k;
    if (vivo && vivo.sendContextualUpdate) { try { vivo.sendContextualUpdate("Cambió la pantalla. " + ctxTexto(c)); } catch (e) {} }
  }
  function leerFicha() { try { var j = JSON.parse(localStorage.getItem(KEY) || "null"); return j && j.agent_id && Date.now() - j.t < VIGENCIA ? j : null; } catch (e) { return null; } }
  function guardarFicha(j) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), agent_id: j.agent_id, dynamic_variables: j.dynamic_variables || {}, first_message: j.first_message || "", language: j.language || "" })); } catch (e) {} }
  /* La URL firmada guardada: vale FIRMA_VIGENCIA (ElevenLabs da 15 min para conectarse) y se usa una sola vez. */
  var FKEY = KEY + ":firma";   // «:» para que se borre con la ficha al cerrar sesión (index.html, copiasBorrar)
  function leerFirma() { try { var j = JSON.parse(localStorage.getItem(FKEY) || "null"); return j && j.u && Date.now() - j.t < FIRMA_VIGENCIA ? j : null; } catch (e) { return null; } }
  function guardarFirma(u) { if (u) { try { localStorage.setItem(FKEY, JSON.stringify({ t: Date.now(), u: u })); } catch (e) {} } }
  function tomarFirma() { var f = leerFirma(); try { localStorage.removeItem(FKEY); } catch (e) {} return f ? f.u : ""; }
  /* Pide la ficha al Hub (como mucho una vez cada 20 s). Trae también una URL firmada: queda para la próxima llamada. */
  function renovar() {
    if (idP && Date.now() - idT < 20000) return idP;
    idT = Date.now();
    idP = (o.ficha ? Promise.resolve().then(o.ficha) : w.ALMA && w.ALMA.vozWeb ? w.ALMA.vozWeb() : Promise.resolve({ ok: false, error: "ALMA no disponible" })).then(function (j) {
      if (j && j.ok && j.agent_id) { guardarFicha(j); if (j.signed_url && !leerFirma()) guardarFirma(j.signed_url); }
      else idP = null;
      return j;
    }, function (e) { idP = null; throw e; });
    return idP;
  }
  /* Solo la URL firmada (acción vozFirma, liviana). Si el Hub no la da (versión anterior, error), la trae la ficha. */
  function pedirFirma() {
    if (firmaP) return firmaP;
    var pedir = o.firma ? Promise.resolve().then(o.firma) : o.ficha ? Promise.resolve(null) : w.ALMA && w.ALMA.vozFirma ? w.ALMA.vozFirma() : Promise.resolve(null);
    firmaP = pedir.then(function (j) {
      if (j && j.ok && j.signed_url) return j.signed_url;
      idP = null;   // sin la liviana: la ficha completa también trae la URL firmada
      return renovar().then(function (f) { if (f && f.ok && f.signed_url) { var g = leerFirma(); if (g && g.u === f.signed_url) tomarFirma(); return f.signed_url; } throw new Error((f && f.error === "timeout") ? "El Hub tardó en responder. Intenta de nuevo." : ((f && f.error) || "No pude abrir la sesión de voz")); });
    }).then(function (u) { firmaP = null; return u; }, function (e) { firmaP = null; throw e; });
    return firmaP;
  }
  /* La URL para esta llamada: la guardada si sigue vigente; si no, se pide (la llamada espera solo en ese caso). */
  function firma() { var u = tomarFirma(); return u ? Promise.resolve(u) : pedirFirma(); }
  /* Por adelantado: si no hay una URL vigente, se pide una y se guarda. Solo en un teléfono que ya habló con Alma
     (tiene su ficha), para no llamar al Hub en cada página de quien nunca usa la voz. */
  function precalentar() {
    if (leerFirma() || firmaP || !leerFicha()) return;
    pedirFirma().then(function (u) { if (!leerFirma()) guardarFirma(u); }, function () {});
  }
  try {
    setTimeout(precalentar, 1500);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") precalentar(); });
    w.addEventListener("focus", precalentar);
    /* Con el Hub abierto mucho rato: al tocar o teclear se renueva si ya venció (como mucho una vez cada 9 min). */
    document.addEventListener("pointerdown", precalentar, { capture: true, passive: true });
    document.addEventListener("keydown", precalentar, { capture: true, passive: true });
  } catch (e) {}
  /* Se adelanta mientras el dedo todavía jala: SDK + ficha fresca + URL firmada. */
  function prepare() { loadSdk().catch(function () {}); renovar().catch(function () {}); precalentar(); unaVozPedir(); }
  /* iPhone: el audio solo arranca si se "despierta" dentro del gesto del usuario. */
  function unlockAudio() {
    try {
      var C = w.AudioContext || w.webkitAudioContext; if (!C) return;
      var c = new C(), b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0); if (c.resume) c.resume();
      setTimeout(function () { try { c.close(); } catch (e) {} }, 800);
    } catch (e) {}
  }
  /* Mismo par de sonidos que el modo anillo (app Alma): inicio al activarse, despedida al terminar. Solo en voz, no en el chat de texto. */
  var SONIDOS = "https://hub.spacioam.com/assets/alma/sonidos/";
  /* En la app de Alma la señal de despedida la toca la app (suena aunque la página aún tenga el micrófono); en el navegador,
     la página. La de inicio la toca SIEMPRE la página: pedírsela a la app justo cuando la página abre el micrófono y el
     audio de la llamada (31-oct) coincidía con llamadas web que conectaban sin sonido y sin micrófono (0 s de audio en
     ElevenLabs). Así queda como funcionaba el 29-oct. */
  /* El halo de la roca según quién habla: Claudio, todo naranja (Juan, 16-nov-2026); Alma, el de cada página. Es la misma
     variable que ya usan la roca de sa-nav y el inicio (--san-halo): no hay movimiento nuevo, solo cambia el color. La app
     de iPhone lo pide igual cuando su voz nativa cambia de agente (inicio.html, AlmaVoz.evento «agente»). */
  /* El naranja de Claudio sale de los tokens de la roca (ds/tokens/roca.json → SANav.halo): nadie copia sus colores. */
  function haloClaudio() { try { return w.SANav && w.SANav.halo ? w.SANav.halo("claudio") : ""; } catch (e) { return ""; } }
  /* Espera de Alma (Juan, 17-nov-2026): «el typing es el sonido mientras se procesa la solicitud; el eco es el sonido de
     espera, como el de las operadoras: avisa que va a tardar unos segundos». Mientras corre una herramienta suena primero
     el tecleo de ElevenLabs (viene en la voz del agente; Alma, Claudio y cualquier agente lo tienen). Si pasa de 2,5 s
     (CORO.umbral), el tecleo se baja (la voz del agente a 0,12 mientras dura la espera; vuelve al terminar o cuando Alma
     habla) y entra el coro de Juan (assets/alma/sonidos/alma-trabaja.wav: loop sin costura de 39 s, 48 kHz mono, −24 LUFS):
     entra en 1,2 s y sale en 1,2 s con curva coseno (ease in / ease out: Juan, 19-nov-2026, «que no entre ni se corte de
     golpe»); −10 dB si Alma habla (250 ms, vuelve en 600 ms) y −6 dB si habla Juan. Cuenta las herramientas y para con la
     última; interrupción o colgar lo bajan en 0,35 s con la misma curva (ya no en seco). Las de fondo (enviar_confirmado, claudio_pedido) y
     las que no esperan respuesta nunca lo tocan. Igual que la app de iPhone (CoroTrabajoReglas.swift). En el navegador lo
     toca Web Audio; dentro de la app de Alma, la app, por el puente («coro»). Por teléfono no hay coro: tecleo.
     Música de espera (Juan, 4-dic-2026: «el coro lo vamos a quitar temporalmente y vamos a poner en su lugar música lo-fi
     funky»): en vez del coro suena una de 4 canciones lo-fi (assets/alma/sonidos/musica-espera-1…4.m4a, loops sin costura,
     −24 LUFS como el coro, hechas para Alma: sin derechos de nadie). Una canción por llamada, distinta de la anterior
     (coroReglas.cancion; en una llamada nunca cambia el ritmo); cada vez que entra, desde otro momento (coroReglas.tramo:
     8 tramos). Ya no se encima con el final de la voz: entra solo cuando Alma terminó su frase y pasó 1 s (coroReglas.puede);
     si Alma da un aviso de progreso, baja mientras habla y vuelve; al terminar la última herramienta sale suave. Dentro de
     la app va la canción en el puente («c»). CORO.musica = false vuelve al coro. Igual que CoroReglas.musica en la app. */
  var CORO = { url: SONIDOS + "alma-trabaja.wav", musica: true, canciones: [1, 2, 3, 4].map(function (n) { return SONIDOS + "musica-espera-" + n + ".m4a"; }),
    tramos: 8, pausa: 1000, umbral: 2500, entra: 1.2, sale: 1.2, corte: 0.35, baja: 0.25, sube: 0.6, tope: 75e3, tecleo: 0.12, almaReciente: 8000,
    sinEspera: { nivel_weebo: 1, mostrar_gif: 1, hablar_con_claudio: 1, volver_con_alma: 1, pasar_a_maricarmen: 1, mostrar_tarjeta_club: 1, mostrar_en_chat: 1, skip_turn: 1, end_call: 1,
      enviar_confirmado: 1, claudio_pedido: 1 } };
  /* Reglas puras (las prueba .github/espera-coro.js): ¿cuenta esta herramienta?, ¿suena ya? y a qué volumen. */
  var coroReglas = {
    cuenta: function (nombre) { return !!nombre && !CORO.sinEspera[nombre]; },
    debe: function (activas, ahora) { var m = Infinity; for (var k in activas) m = Math.min(m, activas[k]); return m !== Infinity && ahora - m >= CORO.umbral; },
    objetivo: function (alma, juan) { return Math.pow(10, (alma ? -10 : juan ? -6 : 0) / 20); },
    rampa: function (desde, hacia) { return hacia === 0 ? CORO.sale : desde === 0 ? CORO.entra : hacia < desde ? CORO.baja : CORO.sube; },
    /* La curva ease-in/ease-out (coseno): arranca y termina con velocidad cero. Igual que CoroReglas.curva en la app. */
    curva: function (p) { var x = Math.max(0, Math.min(1, p)); return (1 - Math.cos(Math.PI * x)) / 2; },
    /* Los puntos de una rampa de `desde` a `hacia` para setValueCurveAtTime. */
    puntos: function (desde, hacia, n) { var a = new Float32Array(n); for (var i = 0; i < n; i++) a[i] = desde + (hacia - desde) * coroReglas.curva(i / (n - 1)); return a; },
    /* Música de espera: la canción de la llamada (cualquiera menos la anterior; azar en [0, 1)), el tramo desde donde entra
       (nunca el mismo seguido) y si ya puede entrar (Alma terminó de hablar y pasó la pausa). */
    cancion: function (anterior, n, azar) {
      if (n <= 1) return 0; var a = Math.max(0, Math.min(0.999999, azar));
      if (!(anterior >= 0 && anterior < n)) return Math.floor(a * n);
      var k = Math.floor(a * (n - 1)); return k >= anterior ? k + 1 : k;
    },
    tramo: function (anterior, azar) { return coroReglas.cancion(anterior, CORO.tramos, azar); },
    puede: function (ahora, finVoz) { return ahora - finVoz >= CORO.pausa; },
    /* Cuánto dura lo que Alma dice (el texto llega al empezar a decirlo; el tecleo también suena como su voz). */
    duraTexto: function (t) { return Math.min(20000, 300 + 65 * String(t || "").length); }
  };
  var coroCtx = null, coroBuf = null, coroBufP = null, coroUrl = "", coroCancion = 0;
  /* Llamada nueva: otra canción que la de la llamada anterior (se guarda en el navegador). */
  function coroElegir() {
    if (!CORO.musica) return;
    var ant = null; try { var g = w.localStorage.getItem("sa_musica_espera"); if (g !== null && g !== "") ant = +g; } catch (e) {}
    coroCancion = coroReglas.cancion(ant, CORO.canciones.length, Math.random());
    try { w.localStorage.setItem("sa_musica_espera", String(coroCancion)); } catch (e) {}
  }
  function enApp() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  /* Dentro del gesto que abre la llamada (iPhone solo deja sonar audio que se despertó en un toque): el contexto y el archivo. */
  function coroPreparar() {
    coroElegir();
    if (enApp()) return;
    try { var C = w.AudioContext || w.webkitAudioContext; if (!C) return; if (!coroCtx) coroCtx = new C(); if (coroCtx.resume) coroCtx.resume(); } catch (e) { return; }
    var url = CORO.musica ? CORO.canciones[coroCancion] : CORO.url;
    if (url !== coroUrl) { coroUrl = url; coroBuf = null; coroBufP = null; }
    if (coroBuf || coroBufP) return;
    coroBufP = fetch(url).then(function (r) { if (!r.ok) throw new Error("coro " + r.status); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { var p = coroCtx.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); })   // su promesa también se atiende (Hub #1856)
      .then(function (b) { if (url === coroUrl) coroBuf = b; }, function () { if (url === coroUrl) coroBufP = null; });
  }
  /* finVoz(): cuándo termina (o terminó) lo que Alma dice. juanHabla: si Juan habla ahora. tecleo(v): el volumen de la voz
     del agente (ahí viene el tecleo). La canción se queda toda la llamada; el tramo cambia cada vez que entra. */
  function crearCoro(finVoz, juanHabla, tecleo) {
    var activas = {}, reloj = 0, permitido = false, sonando = false, objetivo = 0, paraEn = 0, src = null, gan = null, bajo = false;
    var cancion = coroCancion, tramoAnt = null;
    function hay() { for (var k in activas) return true; return false; }
    function poner(v, t) {
      if (enApp()) { try { w.webkit.messageHandlers.alma.postMessage({ accion: "voz", que: "coro", v: v, t: t, c: cancion }); } catch (e) {} return; }
      if (!gan || !coroCtx) return;
      try {
        var g = gan.gain, a = coroCtx.currentTime, d = g.value;
        if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(a); else g.cancelScheduledValues(a);
        g.setValueAtTime(d, a);
        if (t > 0.02) g.setValueCurveAtTime(coroReglas.puntos(d, v, 64), a, t); else g.setValueAtTime(v, a);
      } catch (e) { try { g.cancelScheduledValues(a); g.setValueAtTime(v, a); } catch (e2) {} }
    }
    function bajarTecleo(on) { if (on === bajo) return; bajo = on; try { tecleo(on ? CORO.tecleo : 1); } catch (e) {} }
    function arrancar() {
      if (!enApp()) {
        if (!coroCtx || !coroBuf) return false;
        try {
          gan = coroCtx.createGain(); gan.gain.value = 0; gan.connect(coroCtx.destination);
          var desde = 0;
          if (CORO.musica) { tramoAnt = coroReglas.tramo(tramoAnt, Math.random()); desde = coroBuf.duration * tramoAnt / CORO.tramos; }
          src = coroCtx.createBufferSource(); src.buffer = coroBuf; src.loop = true; src.connect(gan); src.start(0, desde);
        } catch (e) { return false; }
      }
      sonando = true; objetivo = 0; return true;
    }
    function soltar(tras) {
      var s = src, g = gan;
      src = null; gan = null; sonando = false; objetivo = 0;
      if (!s) return;
      function fin() { try { s.stop(); } catch (e) {} try { s.disconnect(); g.disconnect(); } catch (e) {} }
      if (tras) setTimeout(fin, tras); else fin();
    }
    function tick() {
      var ahora = Date.now();
      for (var k in activas) if (ahora - activas[k] > CORO.tope) delete activas[k];   // una respuesta que nunca llegó
      var debe = permitido && coroReglas.debe(activas, ahora), fin = finVoz();
      /* Juan, 4-dic-2026: «que finalice la voz, tengamos un tiempo de espera» y después la entrada suave. */
      if (debe && !sonando && (!coroReglas.puede(ahora, fin) || !arrancar())) return;
      if (!sonando) { if (!hay()) { clearInterval(reloj); reloj = 0; } return; }
      var alma = ahora < fin, nuevo = debe ? coroReglas.objetivo(alma, juanHabla()) : 0;
      bajarTecleo(debe && !alma);   // el tecleo se baja mientras suena la espera; Alma hablando se oye completa
      if (nuevo !== objetivo) {
        var t = coroReglas.rampa(objetivo, nuevo);
        poner(nuevo, t); objetivo = nuevo; if (nuevo === 0) paraEn = ahora + t * 1000 + 60;
      }
      if (!debe && objetivo === 0 && ahora >= paraEn) { soltar(); if (!hay()) { clearInterval(reloj); reloj = 0; } }
    }
    return {
      permitir: function (on) { permitido = !!on; if (!on) this.corta(); },
      empieza: function (id, nombre) {
        if (!permitido || !id || !coroReglas.cuenta(nombre) || activas[id]) return;
        activas[id] = Date.now(); if (!reloj) reloj = setInterval(tick, 25);
      },
      termina: function (id) { if (id) delete activas[id]; if (!hay()) bajarTecleo(false); },
      corta: function () { activas = {}; bajarTecleo(false); if (reloj) { clearInterval(reloj); reloj = 0; } if (sonando) { poner(0, CORO.corte); soltar(CORO.corte * 1000 + 60); } }
    };
  }
  function agenteHalo(a) {
    try {
      var r = document.documentElement;
      if (a === "claudio") { r.setAttribute("data-voz-agente", "claudio"); var hc = haloClaudio(); if (hc) r.style.setProperty("--san-halo", hc); }
      else { r.removeAttribute("data-voz-agente"); r.style.removeProperty("--san-halo"); }
      w.dispatchEvent(new CustomEvent("sa-voz-agente", { detail: { agente: a === "claudio" ? "claudio" : "alma" } }));
    } catch (e) {}
  }
  /* Panel de Claudio: la página (alma/inicio.html) lo pide al Hub con la conversación de Claudio. */
  function avisoClaudio(que, conv) { try { w.dispatchEvent(new CustomEvent("sa-voz-claudio", { detail: { que: que, conv: conv || "" } })); } catch (e) {} }
  function sonido(n, pagina) { try { if (w.SANav && SANav.campana) SANav.campana(); } catch (e) {} try { if (!pagina && w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma) { w.webkit.messageHandlers.alma.postMessage({ accion: "voz", que: "sonido", n: n }); return; } } catch (e) {}
    try { var a = new Audio(SONIDOS + n + ".wav"); a.volume = 0.9; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  /* Notas de actuación del modelo de voz ([warm], [softly], [laughs]…): se oyen como tono, no se leen. */
  function limpiar(t) { return String(t || "").replace(/\[[^\]\n]{1,40}\]/g, "").replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?…])/g, "$1").trim(); }
  function ficha() {
    var f = leerFicha();
    if (f) { renovar().catch(function () {}); return Promise.resolve(f); }
    return renovar().then(function (j) {
      if (!j || !j.ok || !j.agent_id) throw new Error((j && j.error === "timeout") ? "El Hub tardó en responder. Intenta de nuevo." : ((j && j.error) || "No pude abrir la sesión de voz"));
      return j;
    });
  }
  /* Bento vivo (#810, js/alma-bento.js): en la computadora (pantalla ancha) la llamada web también muestra la tarjeta del
     tema en el bento. La llamada se liga como «expandida» (el Hub solo arma tarjetas ahí o en la app: tvPermitida_) y,
     cuando contesta la secretaria, se pide la tarjeta UNA vez (vozTarjeta, sin IA ni Hospitable). La página la recibe con
     el evento «sa-voz-tarjeta» ({ tarjeta } o { fin: true }). */
  function bvActivo() { try { return !o.vincular && !!(w.AlmaBento && w.AlmaBento.ancho()); } catch (e) { return false; } }
  function hubPost(action, extra) {
    var dst = w.ALMA && w.ALMA.destino ? w.ALMA.destino() : null, ses = w.SAAuth && w.SAAuth.session ? w.SAAuth.session() : null;
    if (!dst || !dst.url) return Promise.resolve(null);
    return fetch(dst.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: dst.token, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  /* Una voz a la vez (Juan, 19-nov-2026: «solo debería haber un agente por voz activo; si está activado el teléfono, usar
     por default el agente del teléfono»; apps-script/vivo.js). En la computadora o el iPad (no en el teléfono) y solo en el
     Hub: si el iPhone está en una llamada, aquí no se abre otra («La llamada sigue en tu iPhone»); si el iPhone empieza una
     mientras aquí hay otra, la de aquí se cuelga («Tu iPhone tomó la llamada»). Para no sumar espera, el estado se pide por
     adelantado (prepare) y vale UNA_VOZ_MS; al empezar se espera como mucho UNA_VOZ_ESPERA. */
  var UNA_VOZ_MS = 20000, UNA_VOZ_ESPERA = 1500, UNA_VOZ_CADA = 6000, unaVoz = { r: null, t: 0, p: null };
  function escritorio() { var ua = ""; try { ua = (w.navigator && w.navigator.userAgent) || ""; } catch (e) {} return !o.ficha && !o.vincular && !!ua && !/iPhone|iPod|Android.*Mobile/i.test(ua); }
  function unaVozPedir() {
    if (!escritorio()) return Promise.resolve(null);
    if (unaVoz.p) return unaVoz.p;
    unaVoz.p = hubPost("vivoLeer", { solo_estado: 1 }).then(function (r) { unaVoz.p = null; if (r && r.ok) { unaVoz.r = r; unaVoz.t = Date.now(); } return r && r.ok ? r : null; });
    return unaVoz.p;
  }
  /* ¿El iPhone tiene la llamada? → "iPhone" o "" (con lo de hace poco, o esperando un poco al Hub). */
  function unaVozOtra() {
    if (!escritorio()) return Promise.resolve("");
    var de = function (r) { return r && r.en_llamada && r.dispositivo === "iPhone" ? "iPhone" : ""; };
    if (unaVoz.r && Date.now() - unaVoz.t < UNA_VOZ_MS && !unaVoz.p) { var r0 = unaVoz.r; unaVozPedir(); return Promise.resolve(de(r0)); }
    return Promise.race([unaVozPedir(), new Promise(function (ok) { setTimeout(function () { ok(null); }, UNA_VOZ_ESPERA); })]).then(de);
  }
  var tvConv = "", tvUltima = "";
  function tvAvisar(d) { try { w.dispatchEvent(new CustomEvent("sa-voz-tarjeta", { detail: d })); } catch (e) {} }
  function tvPedir() {
    if (!tvConv || !bvActivo()) return;
    hubPost("vozTarjeta", { conv_id: tvConv }).then(function (j) {
      var t = j && j.ok && j.tarjeta; if (!t || !t.id || t.id === tvUltima) return;
      tvUltima = t.id; tvAvisar({ tarjeta: t });
    });
  }
  /* Qué herramienta usa Alma ahora mismo, para la isla del chat de voz (js/alma-chatvoz.js): el mismo aviso que da la app. Sin id y
     sin on: ninguna. Con la secretaria, cuál usa por dentro lo dice el Hub (haciendo → vozTarjeta, hace: { n, ms }).
     Decisión 106 (docs/decisiones/106-chat-de-voz.md) */
  function avisoHerr(r, on) { try { w.dispatchEvent(new CustomEvent("sa-voz-herramienta", { detail: { id: (r && r.tool_call_id) || "", nombre: String((r && r.tool_name) || ""), on: !!on, conv: tvConv } })); } catch (e) {} }
  function haciendo(conv) { return hubPost("vozTarjeta", { conv_id: conv }).then(function (j) { return (j && j.ok && j.hace) || null; }); }
  /* Tarjeta de cada turno (apps-script/tarjetaturno.js; Juan, 24-nov-2026: «mostrar información SIEMPRE, relevante a la
     conversación»): con cada respuesta de Alma se pide vozTurno con lo que dijo y lo último que dijiste; el Hub arma, sin IA,
     el tablero de lo que se habla (o deja el que está) y la página lo pinta igual que el de la secretaria. */
  var tvYo = "", tvTurnoT = 0;
  function tvTurno(alma) {
    if (!tvConv || !bvActivo() || !alma) return;
    clearTimeout(tvTurnoT);
    tvTurnoT = setTimeout(function () {
      hubPost("vozTurno", { conv_id: tvConv, alma: String(alma).slice(0, 2000), yo: tvYo.slice(0, 600) }).then(function (j) {
        var t = j && j.ok && j.tarjeta; if (!t || !t.id || t.id === tvUltima) return;
        tvUltima = t.id; tvAvisar({ tarjeta: t });
      });
    }, 400);
  }
  /* Liga la llamada al administrador en el Hub; si falla (red, Hub dormido), reintenta. */
  function vincular(id, n) {
    var fn = o.vincular || (w.ALMA && w.ALMA.vozWebVincular); if (!fn) return;
    if (bvActivo()) fn = function (x) { return hubPost("vozWebVincular", { conv_id: x, expandida: 1 }); };
    Promise.resolve().then(function () { return fn(id); }).then(function (r) { if ((!r || !r.ok) && n < 3) setTimeout(function () { vincular(id, n + 1); }, 1500 * (n + 1)); },
      function () { if (n < 3) setTimeout(function () { vincular(id, n + 1); }, 1500 * (n + 1)); });
  }
  /* El contexto de pantalla va en una variable del agente: en el Hub se suma a quien_llama; otra app puede usar la suya (o.campoContexto). */
  function conCtx(dv) { var r = {}; for (var k in dv) r[k] = dv[k]; if (o.campoContexto) r[o.campoContexto] = ctxTexto(ctx); else r.quien_llama = (r.quien_llama || "") + "\n\n" + ctxTexto(ctx); return r; }
  var CANAL_CHAT = 'CANAL: CHAT DE TEXTO. La persona está en el chat de la app: te escribe y también puede seguir hablándote (el micrófono sigue abierto). Tu respuesta se ve escrita en la pantalla y también se oye con tu voz: responde breve y claro, con frases que suenen bien al leerse en voz alta (puedes usar saltos de línea). No digas «llamada», no ofrezcas colgar ni «te dejo continuar». Si no llega un mensaje nuevo, NO preguntes si sigue ahí: el silencio es normal en un chat (está leyendo o escribiendo); usa skip_turn y espera en silencio. Si mandas algo a segundo plano, di que se lo confirmas aquí en el chat o por WhatsApp. Cuando le ofrezcas elegir entre caminos o acciones, escribe la pregunta terminada en «?» y debajo de 2 a 5 opciones, una por línea, empezando con «• » y de 6 palabras como mucho (si hace falta aclarar, después de « — »): la app las muestra como botones. No uses «• » para otras listas.';
  var EN_SILENCIO = 'EN SILENCIO: la persona te habla, pero tu voz no suena; lee lo que respondes en la pantalla, como subtítulos. Haz lo que pide (abre, busca, ejecuta) y responde muy corto, en una o dos frases. No preguntes si sigue ahí.';
  var CON_VOZ = 'CON VOZ: la persona volvió a la voz; ya te oye y le hablas como siempre.';
  var CANAL_VOZ = 'CANAL: VOZ. La persona volvió a hablar contigo en voz alta: es una conversación hablada.';
  var CANAL_NOTA = 'CANAL: CHAT · NOTA DE VOZ. La persona te está grabando una nota de voz dentro del chat. Espera a que termine y responde por escrito, como en el chat.';
  /* Lo que Alma dice al volver de Claudio (Juan no la llamó: ya estaba en la llamada). */
  var VUELTA = "Aquí estoy de nuevo. ¿Qué más hacemos?";
  function start(h, op) {
    unlockAudio(); coroPreparar();
    var enChat = false, sono = true, silencio = !!(op && op.silencio);
    /* Hablar con Claudio: quién habla ahora, si está hablando (para no cortarle la frase) y la serie de la conversación
       vigente (la que se cierra al cambiar de agente no termina la llamada). */
    var agente = "alma", habla = false, callada = 0, serie = 0, cambio = false, mod = null, colgo = false, convClaudio = "";
    /* Pasos de la llamada web (guardia 18-dic-2026, #1877): una llamada web quedó «failed» en ElevenLabs (1002, no llegó voz de
       Juan en 60 s) y no se supo si la página se fue a segundo plano o si el micrófono no mandaba audio. Cada llamada web deja
       sus pasos en el Hub (vozWebPasos → registro del robot «anillo», origen «web»): motivo del cierre, segundos con audio del
       micrófono (getInputVolume, cada 1 s) y tiempo oculta. Sin texto de la conversación. No cuelga al ocultarse: eso se decide
       con una llamada real (parte 2). */
    var wp = { t0: Date.now(), pasos: [], micMax: 0, micS: 0, muestras: 0, oculta: 0, ocultaMs: 0, mandado: false, cada: 0 };
    function wpHora() { var d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return (n < 10 ? "0" : "") + n; }).join(":"); }
    function wpPaso(t) { wp.pasos.push(wpHora() + " " + String(t).slice(0, 140)); if (wp.pasos.length > 20) wp.pasos.shift(); }
    function wpMic() { if (!vivo) return; var v = 0; try { v = vivo.getInputVolume() || 0; } catch (e) {} wp.muestras++; if (v > wp.micMax) wp.micMax = v; if (v > 0.02) wp.micS++; }
    function wpOculta() { if (document.visibilityState === "hidden") { wp.oculta = Date.now(); wpPaso("Llamada web: la página quedó oculta"); } else if (wp.oculta) { wp.ocultaMs += Date.now() - wp.oculta; wp.oculta = 0; wpPaso("Llamada web: la página volvió a verse"); } }
    function wpResumen() { var s = Math.round((Date.now() - wp.t0) / 1000), oc = wp.ocultaMs + (wp.oculta ? Date.now() - wp.oculta : 0);
      return s + " s · micrófono: " + (wp.micS ? "con audio " + wp.micS + " s de " + wp.muestras + " (máx " + wp.micMax.toFixed(2) + ")" : "sin audio (máx " + wp.micMax.toFixed(2) + ")") + (oc ? " · oculta " + Math.round(oc / 1000) + " s" : ""); }
    function wpQuitar() { wp.mandado = true; clearInterval(wp.cada); document.removeEventListener("visibilitychange", wpOculta); w.removeEventListener("pagehide", wpSale); }
    function wpMandar(motivo, beacon) {
      if (wp.mandado) return; wpQuitar();
      wpPaso("Llamada terminada (web): " + motivo + " · " + wpResumen());
      var dst = w.ALMA && w.ALMA.destino ? w.ALMA.destino() : null;
      if (beacon && dst && dst.url && w.navigator && w.navigator.sendBeacon) {
        try { var ses = w.SAAuth && w.SAAuth.session ? w.SAAuth.session() : null;
          w.navigator.sendBeacon(dst.url, new Blob([JSON.stringify({ hub: 1, action: "vozWebPasos", token: dst.token, session: ses, pasos: wp.pasos })], { type: "text/plain;charset=utf-8" })); return; } catch (e) {}
      }
      hubPost("vozWebPasos", { pasos: wp.pasos });
    }
    function wpSale() { if (vivo) wpMandar("la página se cerró con la llamada abierta (pagehide)", true); }
    function wpMotivo(d) { if (colgo) return "colgó Juan"; d = d || {}; var r = d.reason === "user" ? "colgó la página" : d.reason === "agent" ? "colgó ElevenLabs" : d.reason === "error" ? "error" : "se cerró";
      var x = [d.closeCode, d.closeReason || d.message].filter(Boolean).join(" ");   // p. ej. «1002 No user message received…»
      return r + (x ? " (" + String(x).slice(0, 90) + ")" : ""); }
    document.addEventListener("visibilitychange", wpOculta); w.addEventListener("pagehide", wpSale);
    /* Alma habla de verdad (no solo el tecleo, que también llega como su voz): está sonando y dijo algo hace poco.
       finTexto: cuándo termina lo que dijo (su texto llega al empezar; al callar, ya terminó). */
    var textoAlma = 0, finTexto = 0;
    var coro = crearCoro(function () { return habla ? Math.min(finTexto, textoAlma + CORO.almaReciente) : Math.min(finTexto, callada || 0); },
      function () { try { return !!vivo && vivo.getInputVolume() > 0.08; } catch (e) { return false; } },
      function (v) { try { if (vivo) vivo.setVolume({ volume: silencio ? 0 : v }); } catch (e) {} });
    /* Lo que Juan respondió tocando el Panel de Claudio: Claudio lo sabe en esta misma conversación. */
    function alContexto(e) { var t = e && e.detail && e.detail.texto; if (!t || agente !== "claudio" || !vivo) return; try { vivo.sendContextualUpdate(String(t).slice(0, 600)); } catch (x) {} }
    w.addEventListener("sa-claudio-contexto", alContexto);
    function saleClaudio() { if (convClaudio || agente === "claudio") { convClaudio = ""; avisoClaudio("sale"); } }
    agenteHalo("alma");
    /* Una voz a la vez: mientras aquí hay llamada, cada UNA_VOZ_CADA se mira si el iPhone empezó otra (con la de Alma ya
       ligada: convAqui). */
    var convAqui = "", vigia = 0;
    function vigilar() {
      clearTimeout(vigia); vigia = 0;
      if (!escritorio() || colgo) return;
      vigia = setTimeout(function () {
        if (colgo || !vivo) return;
        unaVozPedir().then(function (r) {
          if (colgo || !vivo) return;
          if (r && r.en_llamada && r.dispositivo === "iPhone" && r.fresca && convAqui && r.conv !== convAqui) {
            var c = vivo; colgo = true; vivo = null; h.status("Tu iPhone tomó la llamada");
            setTimeout(function () { try { c.endSession(); } catch (e) {} }, 1200);
            return;
          }
          vigilar();
        });
      }, UNA_VOZ_CADA);
    }
    sonido("alma-inicio", true);
    function despedida() { if (sono) { sono = false; if (!enChat && !silencio) sonido("alma-fin"); } }
    function terminada() { clearTimeout(vigia); vigia = 0; if (tvConv) { tvConv = ""; tvUltima = ""; tvAvisar({ fin: true }); } coro.permitir(false); vivo = null; saleClaudio(); w.removeEventListener("sa-claudio-contexto", alContexto); agenteHalo("alma"); despedida(); h.ended(); if (o.alTerminar) { try { o.alTerminar(); } catch (e) {} } }
    function abrir(f, m, u) {
      var yo = serie, claudio = agente === "claudio";
      var opt = {
        signedUrl: u, connectionType: "websocket", dynamicVariables: claudio ? (f.dynamic_variables || {}) : conCtx(f.dynamic_variables || {}),
        onConnect: function (x) { if (yo !== serie) return; wpPaso("Llamada web conectada"); clearInterval(wp.cada); wp.cada = setInterval(wpMic, 1000); h.status("Te escucho"); if (!claudio && x && x.conversationId) { tvConv = convAqui = x.conversationId; vincular(x.conversationId, 0); vigilar(); }
          if (claudio && x && x.conversationId) { convClaudio = x.conversationId; avisoClaudio("entra", convClaudio); } },   // Panel de Claudio: la lista al entrar
        onAgentToolRequest: function (r) { if (yo !== serie || !r) return; coro.empieza(r.tool_call_id, String(r.tool_name || "")); avisoHerr(r, true); },
        onInterruption: function () { if (yo !== serie) return; coro.corta(); avisoHerr(); },
        onAgentToolResponse: function (r) { if (yo !== serie || !r) return; coro.termina(r.tool_call_id); avisoHerr(r);
          if (!claudio && String(r.tool_name || "") === "secretaria") tvPedir();
          if (!claudio || !convClaudio || !/^claudio_/.test(String(r.tool_name || ""))) return; avisoClaudio("herramienta", convClaudio); },
        onMessage: function (x) { if (!x || yo !== serie) return; if (x.source === "ai") { textoAlma = Date.now(); finTexto = Math.max(finTexto, textoAlma) + coroReglas.duraTexto(x.message); } var t = x.source === "ai" ? limpiar(x.message) : x.message; if (t) { if (!claudio) { if (x.source === "ai") tvTurno(t); else tvYo = String(t); } h.message(x.source, t); if (o.alMensaje) { try { o.alMensaje(x.source, t); } catch (e) {} } } },
        onModeChange: function (x) { if (yo !== serie || !x) return; habla = x.mode === "speaking"; if (!habla) callada = Date.now(); if (!enChat) h.status(habla ? (claudio ? "Claudio habla" : "Alma habla") : "Te escucho"); },
        onDisconnect: function (d) { if (yo !== serie) return; wpMandar(wpMotivo(d)); terminada(); },
        onError: function (e) { if (yo !== serie) return; wpPaso("Error: " + (typeof e === "string" ? e : (e && e.message) || "conexión")); h.error(typeof e === "string" ? e : (e && e.message) || "Se perdió la conexión"); }
      };
      /* mostrar_en_chat (#381): la app de iPhone la atiende en su voz nativa. Aquí, si la página no trae la suya
         (o.herramientas, p. ej. «Alma aquí»), se contesta enseguida que no se pudo: Alma lo dice por voz y nunca espera. */
      var ht = { mostrar_en_chat: function () { return "Aquí no hay chat a la vista: no se mostró. Díselo por voz, en corto, solo lo más importante."; },
        nivel_weebo: function (p) { try { if (w.SANav && w.SANav.rocaEnergia) w.SANav.rocaEnergia(p && p.nivel); } catch (e) {} },   // el medidor (#410) es de la app de iPhone; aquí solo la energía de la roca (Hub #1209); no espera respuesta
        mostrar_gif: function (p) { if (bvActivo()) { try { w.dispatchEvent(new CustomEvent("sa-voz-gif", { detail: { idea: p && p.idea } })); } catch (e) {} } },   // el GIF de la broma: en el Bento vivo de la computadora (js/alma-gif.js); en otra página, nada
        // las tarjetas de clubes viven solo en el iPhone (voz.js, vozMostrarTarjetaClub_): aquí no hay ninguna
        mostrar_tarjeta_club: function () { return "Las tarjetas de clubes se guardan y se muestran solo en la app de Alma del iPhone: aquí no se pueden poner en pantalla. Díselo en una frase."; },
        // Temporizadores con Alma (voz.js, vozTemporizador_): aquí los pone en el Hub AlmaTemporizador (js/sa-nav.js); la app los atiende sola
        temporizador: function (p) { return w.AlmaTemporizador ? w.AlmaTemporizador.herramienta(p) : "Aquí no puedo poner temporizadores: pídemelo en la app de Alma. Díselo en una frase."; } };
      if (o.herramientas) for (var k in o.herramientas) ht[k] = o.herramientas[k];
      /* Hablar con Claudio: solo el proveedor del Hub (ALMA.vozClaudio) sabe abrirlo; las demás apps no lo ofrecen. */
      if (puedeClaudio()) {
        if (claudio) ht = { volver_con_alma: function () { cambiarA("alma"); } };
        else ht.hablar_con_claudio = function (p) { cambiarA("claudio", p && p.motivo); };
      }
      opt.clientTools = ht;
      var fm = f.first_message; if (!claudio && f.first_message !== VUELTA && o.primerMensaje) { try { fm = o.primerMensaje() || fm; } catch (e) {} }
      if (fm || f.language) { opt.overrides = { agent: {} }; if (fm) opt.overrides.agent.firstMessage = fm; if (f.language) opt.overrides.agent.language = f.language; }
      coro.corta(); coro.permitir(true);   // la conversación nueva (también al pasar a Claudio) empieza sin herramientas en curso
      return m.Conversation.startSession(opt);
    }
    /* Cambiar de agente (Hablar con Claudio y volver con Alma): se pide la conversación nueva mientras termina la frase de
       quien habla (como mucho 6 s), se cierra la de antes sin colgar la llamada y se abre la nueva. Si no se puede, quien
       estaba sigue y lo dice; si ya se había cerrado, la llamada termina con el error. */
    function cambiarA(nuevo, motivo) {
      if (cambio || !vivo || nuevo === agente) return;
      cambio = true;
      var pedir = nuevo === "claudio" ? w.ALMA.vozClaudio(String(motivo || "").slice(0, 300)).then(function (j) {
        if (!j || !j.ok || !j.signed_url) throw new Error((j && j.error) || "No pude abrir a Claudio");
        return [{ dynamic_variables: j.dynamic_variables || {}, first_message: j.first_message || "" }, j.signed_url];
      }) : ficha().then(function (f) { return firma().then(function (u) { return [Object.assign({}, f, { first_message: VUELTA }), u]; }); });
      var t0 = Date.now(), termina = new Promise(function (ok) { (function mira() { if ((!habla && Date.now() - callada > 350) || Date.now() - t0 > 6000) ok(); else setTimeout(mira, 120); })(); });
      var cerrada = false;
      Promise.all([pedir, termina, mod ? Promise.resolve(mod) : loadSdk()]).then(function (r) {
        if (colgo || !vivo) return;   // Juan colgó mientras tanto: no se abre nada
        var viejo = vivo; serie++; cerrada = true; vivo = null; habla = false;
        if (nuevo !== "claudio") saleClaudio();   // vuelve Alma: el Panel de Claudio se quita
        try { viejo.endSession(); } catch (e) {}
        agente = nuevo; agenteHalo(nuevo); h.status("Conectando…");
        return abrir(r[0][0], r[2], r[0][1]).then(function (c) { vivo = c; });
      }).catch(function (e) {
        var msg = (e && e.message) || "No se pudo cambiar";
        if (!cerrada && vivo) { try { vivo.sendContextualUpdate("No se pudo " + (nuevo === "claudio" ? "pasar con Claudio" : "volver con Alma") + ": " + msg + ". Díselo a Juan en una frase y sigue tú."); } catch (x) {} return; }
        agente = "alma"; h.error(msg); terminada();
      }).then(function () { cambio = false; });
    }
    /* La ficha primero: la primera vez (sin ficha guardada) trae también la URL firmada y no hace falta otra vuelta al Hub. */
    return Promise.all([ficha().then(function (f) { return firma().then(function (u) { return [f, u]; }); }), loadSdk(), unaVozOtra()]).then(function (r) {
      var f = r[0][0], u = r[0][1], m = r[1]; mod = m;
      if (r[2]) {   // una voz a la vez: la llamada sigue en el iPhone; aquí no se abre otra
        colgo = true; wpQuitar(); h.status("La llamada sigue en tu " + r[2]);
        return new Promise(function (ok) { setTimeout(function () { coro.permitir(false); w.removeEventListener("sa-claudio-contexto", alContexto); h.ended(); ok(null); }, 1400); });
      }
      return abrir(f, m, u).catch(function (e) {
        if (e && (e.name === "NotAllowedError" || e.name === "SecurityError" || e.name === "NotFoundError")) throw e;
        /* Reintento con otra URL firmada (cada una se usa una vez). */
        return new Promise(function (ok) { setTimeout(ok, 600); }).then(firma).then(function (u2) { return abrir(f, m, u2); });
      });
    }).catch(function (e) {
      wpQuitar();
      if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) throw new Error("Permite el micrófono para hablar con Alma.");
      if (e && e.name === "NotFoundError") throw new Error("No encontré un micrófono.");
      throw e;
    }).then(function (conv) {
      if (!conv) return { end: function () {}, level: function () { return 0; }, sendText: function () {}, mute: function () {}, chat: function () {}, nota: function () {}, silencio: function () {} };
      vivo = conv;
      if (silencio) { try { conv.setVolume({ volume: 0 }); conv.sendContextualUpdate(EN_SILENCIO); } catch (e) {} }   // pedida en silencio: desde el saludo
      /* Todo va a la conversación vigente (la de Alma o la de Claudio). */
      return {
        end: function () { var c = vivo; colgo = true; vivo = null; setTimeout(function () { wpMandar("colgó Juan"); }, 2500); coro.permitir(false); saleClaudio(); agenteHalo("alma"); despedida(); try { c && c.endSession(); } catch (e) {} },
        level: function () { try { return vivo ? vivo.getOutputVolume() : 0; } catch (e) { return 0; } },
        sendText: function (t) { try { vivo.sendUserMessage(t); } catch (e) {} },
        mute: function (on) { try { vivo.setMicMuted(!!on); } catch (e) {} },
        /* Alma sabe por dónde le hablan. Modo chat de la llamada (#333, #334): el micrófono sigue (Alma te oye) y su
           respuesta se ve escrita en el hilo y también suena con su voz (Juan, #561: antes quedaba en volumen 0). */
        chat: function (on) { enChat = on; try { vivo.setVolume({ volume: silencio ? 0 : 1 }); } catch (e) {} if (!on) h.status("Te escucho");
          try { vivo.sendContextualUpdate(on ? CANAL_CHAT : CANAL_VOZ); } catch (e) {} },
        /* La llamada en silencio (Juan, 18-dic-2026: «Alma no responde, solo ejecuta, y responde solo en texto»; sa-nav
           almaSilencio y chatSilencio): la voz de Alma no suena y el micrófono sigue (te oye); lo que dice se lee en la isla o
           en el hilo. off: vuelve la voz. Lo mismo que SoloTextoReglas.silencio de la app. */
        silencio: function (on) { silencio = !!on; try { vivo.setVolume({ volume: silencio ? 0 : 1 }); vivo.sendContextualUpdate(silencio ? EN_SILENCIO : CON_VOZ); } catch (e) {} },
        /* nota de voz dentro del chat: Alma responde por escrito. El micrófono ya sigue abierto en el chat: al soltar no se apaga. */
        nota: function (on) { if (on) { try { vivo.setMicMuted(false); vivo.sendContextualUpdate(CANAL_NOTA); } catch (e) {} } }
      };
    });
  }
  /* Solo el Hub (sin ficha propia) abre a Claudio: con la acción vozClaudio, que el Hub da solo al principal. */
  function puedeClaudio() { return !o.ficha && !!(w.ALMA && w.ALMA.vozClaudio); }
  return { prepare: prepare, start: start, limpiar: limpiar, setContexto: setContexto, agente: agenteHalo, coroReglas: coroReglas, haciendo: haciendo };
  }
  w.SAAlmaVoz = crear({});
  w.SAAlmaVoz.crear = crear;
})(window);

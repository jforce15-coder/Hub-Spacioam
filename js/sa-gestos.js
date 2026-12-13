/* Gestos en la pantalla, el motor de la página (Juan, 12-dic-2026: «controlar la pantalla con la mano: seguir el dedo índice
   señalando… en el desktop lo deberíamos poder habilitar si queremos, y en el iPhone solo cuando está en modo gimbal»).
   Las reglas (qué es señalar, abrir y cerrar la mano) están en js/sa-gestos-reglas.js; los niveles que se navegan, en
   js/sa-niveles.js (SANiveles). Aquí se junta todo:
     · En la computadora: apagado de fábrica; se enciende en Ajustes › Voz y modos › «Controlar la pantalla con la mano»
       (se recuerda en este navegador). Encendido, la cámara se prende SOLO mientras hay una pantalla de niveles a la vista
       (Tu equipo) y se apaga sola a los pocos segundos de cerrarla. Mientras está prendida se ve el aviso «Cámara · gestos»
       arriba a la izquierda (tocarlo la apaga). La mano la ve MediaPipe Hands aquí mismo, en el navegador: el modelo se baja
       una vez y ningún cuadro sale de la computadora (no se dibuja, no se guarda, no se manda).
     · En la app (iPhone o iPad): la cámara es la de la app y solo con el estabilizador conectado (alma-app GestosMano.swift).
       La página le avisa cuándo hay una pantalla de niveles ({ accion: "gestos", que: "pantalla", on }) y la app le manda los
       puntos de la mano (SAGestos.mano), nunca la imagen. Las mismas reglas deciden en los dos.
     · El cursor: un punto coral donde señala el índice; lo que está debajo se resalta (SANiveles.apuntar).
   Privacidad: nada de video a servidores; este archivo no hace fetch ni XHR (lo revisa .github/gestos-pantalla.js). */
(function (w, d) {
  "use strict";
  if (w.SAGestos || !d) return;
  var R = w.SAGestosReglas;
  if (!R) return;
  var CLAVE = "sa_gestos_pantalla";
  var MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  var MODELO = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  var APAGAR_TRAS = 6000;    // ms sin pantalla de niveles: la cámara se apaga
  var CADA = 50;             // ms entre cuadros (20 por segundo)

  function enApp() { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); }
  function leer() { try { return w.localStorage.getItem(CLAVE) === "1"; } catch (x) { return false; } }
  function niveles() { return w.SANiveles || null; }

  var S = { ajuste: leer(), camara: false, video: null, flujo: null, marcador: null, cargando: null, det: new R.Detector(),
    cur: null, aviso: null, ultimoActiva: 0, appPantalla: null, reloj: null, ultimoCuadro: 0, ayudaVista: false, error: "" };

  var css = [
    ".sag-cur{position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;z-index:2147483000;pointer-events:none;",
    "background:radial-gradient(circle,rgba(233,130,106,.95) 0 35%,rgba(233,130,106,.25) 36% 70%,transparent 71%);box-shadow:0 0 18px 4px rgba(233,130,106,.35);opacity:0;transition:opacity .15s ease}",
    ".sag-cur.on{opacity:1}",
    ".sag-aviso{position:fixed;left:max(12px,env(safe-area-inset-left,0px));top:max(12px,calc(env(safe-area-inset-top,0px) + 6px));z-index:2147483001;display:flex;align-items:center;gap:8px;",
    "padding:7px 12px 7px 10px;border:0;border-radius:999px;background:rgba(40,32,30,.78);color:#FFF7F2;font:600 11.5px/1.2 Montserrat,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 22px -10px rgba(0,0,0,.5)}",
    ".sag-aviso i{width:8px;height:8px;border-radius:50%;background:#FF6B57;box-shadow:0 0 0 3px rgba(255,107,87,.25)}",
    ".sag-aviso small{display:block;font-weight:500;opacity:.8;margin-top:2px}",
    ".sag-aviso[hidden]{display:none}"
  ].join("");

  function armar() {
    if (S.cur) return;
    var st = d.createElement("style"); st.textContent = css; d.head.appendChild(st);
    S.cur = d.createElement("div"); S.cur.className = "sag-cur"; S.cur.setAttribute("aria-hidden", "true"); d.body.appendChild(S.cur);
    S.aviso = d.createElement("button"); S.aviso.type = "button"; S.aviso.className = "sag-aviso"; S.aviso.hidden = true;
    S.aviso.setAttribute("aria-label", "La cámara está prendida para los gestos. Toca para apagarla.");
    S.aviso.onclick = function () { ponerAjuste(false); };
    d.body.appendChild(S.aviso);
  }
  function pintarAviso() {
    armar();
    var on = S.camara && !enApp();
    S.aviso.hidden = !on;
    if (!on) return;
    var ayuda = !S.ayudaVista;
    S.aviso.innerHTML = "<i></i><span>Cámara · gestos" + (ayuda ? "<small>Señala con el índice · abre la mano para entrar · puño para subir</small>" : S.error ? "<small>" + S.error + "</small>" : "") + "</span>";
    if (ayuda) setTimeout(function () { S.ayudaVista = true; pintarAviso(); }, 7000);
  }

  /* Lo que decide el detector, a la pantalla */
  function aplicar(evs) {
    var N = niveles();
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.tipo === "cursor") {
        armar();
        S.cur.style.transform = "translate(" + (e.x * w.innerWidth).toFixed(1) + "px," + (e.y * w.innerHeight).toFixed(1) + "px)";
        S.cur.classList.add("on");
        if (N) N.apuntar(e.id);
      } else if (e.tipo === "suelta") {
        if (S.cur) S.cur.classList.remove("on");
      } else if (e.tipo === "zoom") {
        if (N) N.zoom(e.valor, e.id);
        if (!e.valor && N) N.apuntar(null);
      } else if (e.tipo === "entrar") {
        if (N) { N.apuntar(null); N.entrar(e.id); }
        vibrar();
      } else if (e.tipo === "salir") {
        if (N) { N.apuntar(null); N.salir(); }
        vibrar();
      }
    }
  }
  function vibrar() { if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {} }
  function objetivo(x, y) { var N = niveles(); return N ? N.objetivoEn(x * w.innerWidth, y * w.innerHeight) : null; }

  /* Un cuadro: la mano (o null) y la hora en segundos. */
  function paso(mano, t) {
    var N = niveles();
    if (!N || !N.activa()) { aplicar(S.det.reiniciar()); return; }
    aplicar(S.det.paso(mano, t, objetivo));
  }

  // MARK: la computadora (MediaPipe en el navegador)

  function cargarModelo() {
    if (S.cargando) return S.cargando;
    S.cargando = import(MP + "/vision_bundle.mjs").then(function (v) {
      return v.FilesetResolver.forVisionTasks(MP + "/wasm").then(function (fs) {
        var op = function (del) { return { baseOptions: { modelAssetPath: MODELO, delegate: del }, runningMode: "VIDEO", numHands: 1, minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.5 }; };
        return v.HandLandmarker.createFromOptions(fs, op("GPU")).catch(function () { return v.HandLandmarker.createFromOptions(fs, op("CPU")); });
      });
    });
    S.cargando.catch(function () { S.cargando = null; });
    return S.cargando;
  }

  function encender() {
    if (S.camara || enApp()) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.error = "Este navegador no deja usar la cámara."; return; }
    S.camara = true; S.error = ""; pintarAviso();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false }).then(function (f) {
      if (!S.camara) { f.getTracks().forEach(function (t) { t.stop(); }); return; }
      S.flujo = f;
      var v = S.video || d.createElement("video");
      v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
      if (!v.parentNode) d.body.appendChild(v);
      v.srcObject = f; S.video = v;
      return v.play().then(cargarModelo).then(function (m) { S.marcador = m; if (S.camara) bucle(); });
    }).catch(function (e) {
      S.error = e && e.name === "NotAllowedError" ? "Sin permiso de cámara." : "No pude prender la cámara.";
      apagar(); S.camara = false; pintarAviso();
      if (S.aviso) { S.aviso.hidden = false; S.aviso.innerHTML = "<i></i><span>Gestos<small>" + S.error + "</small></span>"; setTimeout(pintarAviso, 5000); }
    });
  }
  function apagar() {
    if (S.flujo) S.flujo.getTracks().forEach(function (t) { t.stop(); });
    S.flujo = null;
    if (S.video) { S.video.srcObject = null; }
    if (S.camara) aplicar(S.det.reiniciar());
    S.camara = false; pintarAviso();
  }
  function bucle() {
    if (!S.camara || !S.marcador || !S.video) return;
    var ahora = performance.now();
    if (ahora - S.ultimoCuadro >= CADA && S.video.readyState >= 2) {
      S.ultimoCuadro = ahora;
      var r = null;
      try { r = S.marcador.detectForVideo(S.video, ahora); } catch (x) { r = null; }
      var lm = r && r.landmarks && r.landmarks[0];
      var asp = S.video.videoWidth && S.video.videoHeight ? S.video.videoWidth / S.video.videoHeight : 4 / 3;
      paso(lm ? R.deMediaPipe(lm, asp, true) : null, ahora / 1000);
    }
    w.requestAnimationFrame(bucle);
  }

  // MARK: cuándo va la cámara (o, en la app, cuándo pedirle la mano)

  function revisar() {
    var N = niveles(), activa = !!(N && N.activa()), ahora = Date.now();
    if (activa) S.ultimoActiva = ahora;
    if (enApp()) {
      if (activa !== S.appPantalla) {
        S.appPantalla = activa;
        try { w.webkit.messageHandlers.alma.postMessage({ accion: "gestos", que: "pantalla", on: activa }); } catch (x) {}
        if (!activa) aplicar(S.det.reiniciar());
      }
      return;
    }
    if (S.ajuste && activa && !d.hidden) encender();
    else if (S.camara && (!S.ajuste || d.hidden || ahora - S.ultimoActiva > APAGAR_TRAS)) apagar();
  }
  function ponerAjuste(on) {
    S.ajuste = !!on;
    try { w.localStorage.setItem(CLAVE, on ? "1" : "0"); } catch (x) {}
    if (!on) apagar();
    revisar();
    try { w.dispatchEvent(new CustomEvent("sa-gestos", { detail: { ajuste: S.ajuste, camara: S.camara } })); } catch (x) {}
  }

  w.addEventListener("sa-niveles", revisar);
  d.addEventListener("visibilitychange", revisar);
  S.reloj = setInterval(revisar, 700);

  w.SAGestos = {
    /* Ajustes › Voz y modos (solo la computadora; en la app manda el estabilizador) */
    ajuste: function () { return S.ajuste; }, ponerAjuste: ponerAjuste, enApp: enApp,
    camara: function () { return S.camara; },
    /* La app (GestosMano.swift): los 15 puntos de la mano en orden [x0, y0, …] con el origen arriba y en espejo; null = no hay mano */
    mano: function (lista, aspecto) { paso(lista ? R.deApp(lista, aspecto) : null, performance.now() / 1000); },
    /* Para el banco de prueba y los bots: una mano ya armada ({ p, aspecto }) y la hora en segundos */
    paso: paso,
    estado: function () { return { estado: S.det.estado, camara: S.camara, ajuste: S.ajuste, activa: !!(niveles() && niveles().activa()) }; }
  };
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", revisar); else revisar();
})(window, document);

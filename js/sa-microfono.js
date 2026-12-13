/* Spacio AM · El micrófono: UNA SOLA PIEZA para oír en las páginas del Hub y en los bancos de prueba (Juan, 12-dic-2026: «las
   pruebas dicen que no tienen acceso al micrófono, y Música tampoco»; registro pjmxkkdjf8465). Quien quiera oír pasa por aquí:
   el armazón de la prueba (js/sa-prueba.js: notas de voz, el oído del afinador y el puente del banco) y Música
   (alma/musica-estudio.html, también sus comandos de voz). Lo revisa .github/microfono-puente.js.
   Las dos causas que había (con evidencia, 12-dic-2026):
     1. La sesión de audio. Música (y varios bancos) ponen navigator.audioSession.type = "playback" para sonar con el iPhone en
        silencio. Con eso WebKit rechaza todo getUserMedia: «AudioSession category is not compatible with audio capture»
        (InvalidStateError, WebKit MediaDevices.cpp), en Safari y en la app, y la página decía «El micrófono no está disponible
        aquí». Y como el tipo vive en la página (Page::audioSessionType), al volver al inicio el armazón también fallaba.
        pedir() lo pone en «play-and-record» antes de pedir el micrófono y lo devuelve como estaba al soltar la última pista.
     2. El banco va en un iframe con sandbox SIN allow-same-origin (origen opaco, js/sa-prueba.js): ahí la política de
        permisos no deja abrir el micrófono (NotAllowedError, WebKit UserMediaRequest.cpp) ni reconocer la voz. No se le da
        el micrófono al iframe (seguiría sin ver la sesión ni las llaves): el armazón lo abre por él (servir) y SAMicrofono.dentro,
        el código que el armazón le pone AL PRINCIPIO del banco, le da un navigator.mediaDevices.getUserMedia y un
        SpeechRecognition que piden todo por postMessage { tipo: "alma-mic" }. El banco no cambia una línea.
   La app (alma-app) ya da el micrófono sin preguntar a las páginas de Spacio AM (MicrofonoReglas.swift); las notas de voz de
   las pruebas, que se graban en el armazón, siempre funcionaron.
   API:
     SAMicrofono.pedir(restricciones) → Promise<MediaStream>; el error trae .razon: «permiso» · «sesion» · «sin».
     SAMicrofono.oir({ lang, continuo, parciales, segundos, alEmpezar(), alOir(texto, final), alTerminar(error) }) → { parar(), soltar() }
       (en la app, el reconocimiento del teléfono por el puente «prueba» de PruebaGuiada.swift; fuera, el del navegador).
       parar() corta y olvida lo que faltaba; soltar() deja de oír pero entrega lo último que se dijo (alOir con final) antes
       de alTerminar: es el dedo que se levanta en la esfera de encargo (js/sa-esfera.js; Juan, 13-dic-2026). En la app,
       parciales pide a PruebaGuiada los pedazos mientras hablas ({ tipo: "oyendo" }) y soltar le dice que cierre ya
       ({ que: "soltar" }); una app que todavía no lo sabe sigue hasta el silencio y lo entrega igual.
     SAMicrofono.tono(alTono(hz, rms), { dormido(despertar)? }) → { parar() }: la nota y qué tan fuerte suena (autocorrelación).
     SAMicrofono.servir(iframe, { dormido(despertar)? }) → { quitar() }: el puente de ESE iframe.
     SAMicrofono.dentro: la función que va dentro del banco (el armazón la inyecta, ver js/sa-prueba.js conAdaptador).
   Nada se graba ni va al Hub: las muestras van solo al iframe que las pidió y solo mientras las pide (las renueva cada 20 s;
   a los SAMicrofono.VIDA ms sin renovar, al esconder la app o al cerrar la prueba se apaga). */
(function (w, d) {
  if (w.SAMicrofono) return;
  var VIDA = 60000;   // sin «sigue» del banco en este tiempo, el puente se apaga solo

  /* ── La sesión de audio: «play-and-record» mientras haya una pista viva (o un pedido en curso); luego, la de antes ──
     Música vuelve a poner «playback» en CADA toque (desbloquear, alma/musica-estudio.html) y eso cortaría la grabación: mientras
     se oye, lo que la página pida se guarda y se pone al soltar la última pista (guardar). */
  var VIVAS = 0, PEDIDOS = 0, ANTES = null, CRUDO = null;
  function oyendo() { return VIVAS > 0 || PEDIDOS > 0; }
  function poner(s, t) { if (CRUDO) CRUDO.call(s, t); else s.type = t; }
  function guardar(s) {
    if (CRUDO) return;
    try {
      var p = Object.getPrototypeOf(s), dsc = p && Object.getOwnPropertyDescriptor(p, "type");
      if (!dsc || !dsc.get || !dsc.set) return;
      CRUDO = dsc.set;
      Object.defineProperty(s, "type", {
        configurable: true, enumerable: true,
        get: function () { return dsc.get.call(s); },
        set: function (v) { if (oyendo()) { ANTES = String(v); return; } dsc.set.call(s, v); }
      });
    } catch (e) { CRUDO = null; }
  }
  function sesionGrabar() {
    var s = navigator.audioSession; if (!s) return;
    guardar(s);
    try { var t = s.type; if (t && t !== "auto" && t !== "play-and-record") { if (ANTES == null) ANTES = t; poner(s, "play-and-record"); } } catch (e) {}
  }
  function sesionSoltar() {
    if (oyendo() || ANTES == null) return;
    var t = ANTES; ANTES = null;
    try { if (navigator.audioSession.type !== t) poner(navigator.audioSession, t); } catch (e) {}
  }
  function razon(e) {
    var n = e && e.name;
    return n === "NotAllowedError" || n === "SecurityError" || n === "PermissionDeniedError" ? "permiso" : n === "InvalidStateError" ? "sesion" : "sin";
  }
  function fallo(r) { var e = new Error("micrófono: " + r); e.razon = r; e.name = r === "permiso" ? "NotAllowedError" : r === "sesion" ? "InvalidStateError" : "NotFoundError"; return e; }
  /* Cada pista cuenta mientras vive: al pararla (stop) o al terminarse sola, se descuenta. */
  function contar(flujo) {
    flujo.getTracks().forEach(function (t) {
      VIVAS++;
      var hecho = false, parar = t.stop;
      var fin = function () { if (hecho) return; hecho = true; VIVAS--; setTimeout(sesionSoltar, 0); };
      try { t.stop = function () { try { parar.call(t); } catch (e) {} fin(); }; } catch (e) {}
      try { t.addEventListener("ended", fin); } catch (e) {}
    });
    return flujo;
  }
  function pedir(c) {
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) return Promise.reject(fallo("sin"));
    sesionGrabar(); PEDIDOS++;
    return md.getUserMedia(c || { audio: true }).then(function (f) { PEDIDOS--; return contar(f); }, function (e) {
      PEDIDOS--; setTimeout(sesionSoltar, 0);
      var x = e || fallo("sin"); try { x.razon = razon(e); } catch (er) {} throw x;
    });
  }

  /* ── Reconocer la voz: en la app, el del teléfono (una frase por vez; con continuo, una tras otra); fuera, el del navegador ── */
  var SR_NAV = w.SpeechRecognition || w.webkitSpeechRecognition || null;   // el del navegador, antes de que nadie lo cambie
  var ESPERAS = {}, PARCIALES = {}, seq = 0;
  function app() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  /* Lo que la app contesta llega a AlmaPruebaGuiada.evento (el mismo puente de la prueba guiada): lo nuestro, por su id. */
  function eventoApp() {
    var g = w.AlmaPruebaGuiada || (w.AlmaPruebaGuiada = { evento: function () {} });
    if (g._mic) return; var antes = g.evento;
    g.evento = function (e) {
      if (e && e.tipo === "oido" && ESPERAS[e.id]) { var f = ESPERAS[e.id]; delete ESPERAS[e.id]; delete PARCIALES[e.id]; f(e); return; }
      if (e && e.tipo === "oyendo" && PARCIALES[e.id]) { PARCIALES[e.id](e.texto); return; }
      return antes && antes.apply(this, arguments);
    };
    g._mic = true;
  }
  function oir(o) {
    o = o || {};
    var vivo = true, r = null, error = "", soltado = false, idApp = "";
    var h = { parar: function () { if (!vivo) return; vivo = false; if (r) { try { r.stop(); } catch (e) {} } else terminar(""); },
      soltar: function () {
        if (!vivo) return; vivo = false; soltado = true;
        if (r) { try { r.stop(); } catch (e) {} return; }   // el navegador entrega lo último antes de onend
        if (idApp && ESPERAS[idApp]) { try { w.webkit.messageHandlers.alma.postMessage({ accion: "prueba", que: "soltar", id: idApp }); } catch (e) {} return; }
        terminar("");
      } };
    var terminado = false;
    function terminar(err) { if (terminado) return; terminado = true; vivo = false; VIVAS = Math.max(0, VIVAS - 1); setTimeout(sesionSoltar, 0); if (o.alTerminar) { try { o.alTerminar(err || ""); } catch (e) {} } }
    function oye(t, fin) { t = String(t || "").trim().slice(0, 500); if (t && o.alOir) { try { o.alOir(t, !!fin); } catch (e) {} } }
    VIVAS++; sesionGrabar();
    if (app()) {
      eventoApp();
      var una = function () {
        if (!vivo) { terminar(""); return; }
        var id = "mic" + (++seq) + Date.now().toString(36); idApp = id;
        if (o.parciales) PARCIALES[id] = function (t) { if (vivo) oye(t, false); };
        ESPERAS[id] = function (e) {
          if (e && e.error) { terminar("not-allowed"); return; }
          if (vivo || soltado) oye(e && e.texto, true);
          if (vivo && o.continuo) setTimeout(una, 150); else terminar("");
        };
        try { w.webkit.messageHandlers.alma.postMessage({ accion: "prueba", que: "escuchar", id: id, segundos: Math.max(3, Math.min(30, +o.segundos || 8)), parciales: !!o.parciales }); } catch (e) { delete ESPERAS[id]; delete PARCIALES[id]; terminar("not-allowed"); return; }
        if (o.alEmpezar) { try { o.alEmpezar(); } catch (e) {} }
      };
      una();
      return h;
    }
    if (!SR_NAV) { setTimeout(function () { terminar("not-allowed"); }, 0); return h; }
    var empezar = function () {
      r = new SR_NAV(); r.lang = o.lang || "es-MX"; r.continuous = !!o.continuo; r.interimResults = !!o.parciales; r.maxAlternatives = 1;
      r.onstart = function () { if (o.alEmpezar) { try { o.alEmpezar(); } catch (e) {} } };
      r.onresult = function (e) { for (var i = e.resultIndex || 0; i < e.results.length; i++) oye(e.results[i][0] && e.results[i][0].transcript, e.results[i].isFinal); };
      r.onerror = function (e) { error = (e && e.error) || "error"; };
      /* Safari corta el continuo solo de vez en cuando: si nadie lo paró y no hubo error de permiso, sigue */
      r.onend = function () { r = null; if (vivo && o.continuo && error !== "not-allowed" && error !== "service-not-allowed") { error = ""; setTimeout(empezar, 120); } else terminar(error); };
      try { r.start(); } catch (e) { r = null; terminar("not-allowed"); }
    };
    empezar();
    return h;
  }

  /* ── El oído del afinador: SOLO la nota (hz) y qué tan fuerte suena (rms) cada 60 ms ── */
  function tonoDe(b, sr) {
    var n = b.length, r = 0, i, j; for (i = 0; i < n; i++) r += b[i] * b[i]; r = Math.sqrt(r / n);
    if (r < 0.01) return { hz: 0, rms: r };
    var tope = Math.min(n - 1, Math.round(sr / 50)), c = new Float32Array(tope + 1);
    for (var l = 0; l <= tope; l++) { var s = 0; for (j = 0; j < n - l; j++) s += b[j] * b[j + l]; c[l] = s; }
    var dd = 0; while (dd < tope && c[dd] > c[dd + 1]) dd++;
    var mx = -1, t0 = -1; for (i = dd; i <= tope; i++) if (c[i] > mx) { mx = c[i]; t0 = i; }
    if (t0 <= 0 || t0 >= tope || mx < c[0] * 0.3) return { hz: 0, rms: r };
    var a = (c[t0 - 1] + c[t0 + 1] - 2 * c[t0]) / 2, bb = (c[t0 + 1] - c[t0 - 1]) / 2, t = a ? t0 - bb / (2 * a) : t0;
    return { hz: sr / t, rms: r };
  }
  function tono(alTono, o) {
    o = o || {};
    var AC = w.AudioContext || w.webkitAudioContext, x = { vivo: true };
    x.parar = function () {
      if (!x.vivo) return; x.vivo = false; clearInterval(x.iv);
      try { x.flujo.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} try { x.ctx.close(); } catch (e) {}
    };
    if (!AC) { setTimeout(function () { alTono(null, null, "sin micrófono"); }, 0); x.vivo = false; return x; }
    pedir({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (flujo) {
      if (!x.vivo) { flujo.getTracks().forEach(function (t) { t.stop(); }); return; }
      var ctx = new AC(), an = ctx.createAnalyser(); an.fftSize = 2048; ctx.createMediaStreamSource(flujo).connect(an);
      var buf = new Float32Array(an.fftSize); x.flujo = flujo; x.ctx = ctx;
      try { ctx.resume(); } catch (e) {}
      var despertar = function () { try { ctx.resume(); } catch (e) {} };
      x.iv = setInterval(function () {
        if (ctx.state !== "running") { if (o.dormido) o.dormido(despertar); return; }
        if (o.despierto) o.despierto();
        if (an.getFloatTimeDomainData) an.getFloatTimeDomainData(buf);
        else { var u = new Uint8Array(an.fftSize); an.getByteTimeDomainData(u); for (var k = 0; k < u.length; k++) buf[k] = (u[k] - 128) / 128; }
        var t = tonoDe(buf, ctx.sampleRate);
        alTono(Math.round(t.hz * 10) / 10, Math.round(t.rms * 1000) / 1000);
      }, 60);
    }, function (e) { x.vivo = false; alTono(null, null, e && e.razon === "permiso" ? "permiso" : "sin micrófono"); });
    return x;
  }

  /* ── El puente de un iframe aislado (el banco): abrir/sigue/cerrar el micrófono y oír/no-oir la voz ── */
  function limpio(a) {   // solo las restricciones de audio que sirven, nada más viaja a getUserMedia
    if (!a || typeof a !== "object") return true;
    var o = {}; ["echoCancellation", "noiseSuppression", "autoGainControl", "channelCount"].forEach(function (k) { if (k in a && (typeof a[k] === "boolean" || typeof a[k] === "number")) o[k] = a[k]; });
    return Object.keys(o).length ? o : true;
  }
  function servir(f, o) {
    o = o || {};
    var AC = w.AudioContext || w.webkitAudioContext, vivo = true, abiertos = {}, oyendo = {};
    function a(m, tr) { if (!vivo || !f || !f.contentWindow) return; m.tipo = "alma-mic"; try { f.contentWindow.postMessage(m, "*", tr || []); } catch (e) {} }
    function cerrar(id, avisar) {
      var x = abiertos[id]; if (!x) return; delete abiertos[id];
      clearInterval(x.iv); if (x.proc) x.proc.onaudioprocess = null;
      try { x.src.disconnect(); x.proc.disconnect(); x.z.disconnect(); } catch (e) {}
      try { x.flujo.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} try { x.ctx.close(); } catch (e) {}
      if (avisar) a({ que: "fin", id: id });
    }
    function abrir(id, aud) {
      if (abiertos[id]) { abiertos[id].hasta = Date.now() + VIDA; return; }
      if (!AC) { a({ que: "error", id: id, razon: "sin" }); return; }
      var x = abiertos[id] = { hasta: Date.now() + VIDA };
      pedir({ audio: limpio(aud) }).then(function (flujo) {
        if (abiertos[id] !== x) { flujo.getTracks().forEach(function (t) { t.stop(); }); return; }
        var ctx = new AC(), src = ctx.createMediaStreamSource(flujo), proc = ctx.createScriptProcessor(2048, 1, 1), z = ctx.createGain(); z.gain.value = 0;
        src.connect(proc); proc.connect(z); z.connect(ctx.destination);
        x.flujo = flujo; x.ctx = ctx; x.src = src; x.proc = proc; x.z = z;
        try { ctx.resume(); } catch (e) {}
        proc.onaudioprocess = function (e) {
          if (abiertos[id] !== x) return;
          var m = new Float32Array(e.inputBuffer.getChannelData(0));   // una copia: el búfer de la tarjeta de audio se reúsa
          a({ que: "pcm", id: id, d: m }, [m.buffer]);
        };
        x.iv = setInterval(function () {
          if (Date.now() > x.hasta) { cerrar(id, true); return; }
          if (ctx.state !== "running" && o.dormido) o.dormido(function () { try { ctx.resume(); } catch (e) {} });
        }, 1000);
        a({ que: "listo", id: id, sr: ctx.sampleRate });
      }, function (e) { if (abiertos[id] === x) delete abiertos[id]; a({ que: "error", id: id, razon: (e && e.razon) || razon(e) }); });
    }
    function escuchar(id, m) {
      if (oyendo[id]) return;
      oyendo[id] = oir({ lang: String(m.lang || "es-MX").slice(0, 12), continuo: !!m.continuo, parciales: !!m.parciales,
        alEmpezar: function () { a({ que: "oir-empieza", id: id }); },
        alOir: function (t, fin) { a({ que: "oido", id: id, texto: t, final: !!fin }); },
        alTerminar: function (err) { delete oyendo[id]; a({ que: "oir-fin", id: id, error: err || "" }); } });
    }
    function mensaje(ev) {
      if (!vivo || !f || ev.source !== f.contentWindow) return;
      var m = ev.data; if (!m || m.tipo !== "alma-mic") return;
      var id = String(m.id || "").slice(0, 40); if (!id) return;
      if (m.que === "abrir") abrir(id, m.audio);
      else if (m.que === "sigue") { if (abiertos[id]) abiertos[id].hasta = Date.now() + VIDA; }
      else if (m.que === "cerrar") cerrar(id, false);
      else if (m.que === "oir") escuchar(id, m);
      else if (m.que === "no-oir") { if (oyendo[id]) oyendo[id].parar(); }
    }
    function todo() { Object.keys(abiertos).forEach(function (k) { cerrar(k, true); }); Object.keys(oyendo).forEach(function (k) { oyendo[k].parar(); }); }
    function vis() { if (d.hidden) todo(); }
    w.addEventListener("message", mensaje); d.addEventListener("visibilitychange", vis);
    return { quitar: function () { if (!vivo) return; todo(); vivo = false; w.removeEventListener("message", mensaje); d.removeEventListener("visibilitychange", vis); } };
  }

  /* ── DENTRO DEL BANCO (el armazón la inyecta al principio del archivo, antes de sus scripts): getUserMedia y SpeechRecognition
     que le piden todo al armazón. Corre en el iframe aislado; no ve nada de afuera, solo recibe lo que pidió. ── */
  function dentro() {
    var w = window, P = w.parent; if (P === w || w.__almaMic) return; w.__almaMic = true;
    var AC = w.AudioContext || w.webkitAudioContext, seq = 0, esperas = {}, flujos = {}, oyentes = {};
    function manda(m) { m.tipo = "alma-mic"; try { P.postMessage(m, "*"); } catch (e) {} }
    function err(r) { var n = r === "permiso" ? "NotAllowedError" : r === "sesion" ? "InvalidStateError" : "NotFoundError", e; try { e = new DOMException("Micrófono: " + r, n); } catch (x) { e = new Error("Micrófono: " + r); e.name = n; } return e; }
    function nuevoId(l) { return l + (++seq) + Date.now().toString(36); }
    /* Las muestras que llegan, al ritmo del audio de aquí (con su remuestreo si la frecuencia no es la misma) */
    function llenar(x, out) {
      var paso = x.sr / x.ctx.sampleRate, i, c;
      if (!x.corre && x.total >= x.sr * 0.08) x.corre = true;   // 80 ms de colchón antes de empezar (sin cortes)
      for (i = 0; i < out.length; i++) {
        if (!x.corre) { out[i] = 0; continue; }
        c = x.cola[0];
        while (c && x.pos >= c.length) { x.pos -= c.length; x.total -= c.length; x.cola.shift(); c = x.cola[0]; }
        if (!c) { out[i] = 0; x.corre = false; x.pos = 0; continue; }
        var k = Math.floor(x.pos), fr = x.pos - k, va = c[k], vb = k + 1 < c.length ? c[k + 1] : (x.cola[1] ? x.cola[1][0] : va);
        out[i] = va + (vb - va) * fr; x.pos += paso;
      }
      while (x.total > x.sr * 0.5 && x.cola.length > 1) { x.total -= x.cola.shift().length; x.pos = 0; }   // atrasado: se salta
    }
    function cerrar(id, avisar) {
      var x = flujos[id]; if (!x) return; delete flujos[id];
      clearInterval(x.sigue); if (x.proc) x.proc.onaudioprocess = null;
      try { x.fuente.stop(); } catch (e) {} try { x.ctx.close(); } catch (e) {}
      try { x.flujo.getTracks().forEach(function (t) { t._fin = true; if (t._parar) t._parar.call(t); }); } catch (e) {}
      if (avisar) manda({ que: "cerrar", id: id });
    }
    function gum(c) {
      if (!c || !c.audio || c.video || !AC) return Promise.reject(err("sin"));   // solo audio
      var id = nuevoId("m"), ctx; try { ctx = new AC(); } catch (e) { return Promise.reject(err("sin")); }
      try { ctx.resume(); } catch (e) {}   // dentro del toque de Juan: el audio de aquí despierta
      var x = flujos[id] = { ctx: ctx, cola: [], pos: 0, total: 0, sr: ctx.sampleRate, corre: false };
      return new Promise(function (ok, no) {
        esperas[id] = { ok: function (sr) {
          x.sr = +sr || ctx.sampleRate;
          var proc = ctx.createScriptProcessor(2048, 1, 1), dst = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null;
          if (!dst) { cerrar(id, true); no(err("sin")); return; }
          var fu = ctx.createConstantSource ? ctx.createConstantSource() : ctx.createOscillator(), g0 = ctx.createGain(), z = ctx.createGain(); g0.gain.value = 0; z.gain.value = 0;
          fu.connect(g0); g0.connect(proc); try { fu.start(); } catch (e) {}   // una entrada muda: así el procesador siempre corre
          proc.connect(dst); proc.connect(z); z.connect(ctx.destination);
          proc.onaudioprocess = function (e) { llenar(x, e.outputBuffer.getChannelData(0)); };
          x.proc = proc; x.fuente = fu; x.flujo = dst.stream;
          x.flujo.getTracks().forEach(function (t) { t._parar = t.stop; t.stop = function () { if (t._fin) return; t._fin = true; try { t._parar.call(t); } catch (e) {} cerrar(id, true); }; });
          x.sigue = setInterval(function () { manda({ que: "sigue", id: id }); }, 20000);
          ok(x.flujo);
        }, no: function (e) { cerrar(id, false); no(e); } };
        var a = c.audio, o = typeof a === "object" ? {} : true;
        if (o !== true) ["echoCancellation", "noiseSuppression", "autoGainControl", "channelCount"].forEach(function (k) { if (k in a && (typeof a[k] === "boolean" || typeof a[k] === "number")) o[k] = a[k]; });
        manda({ que: "abrir", id: id, audio: o });
        setTimeout(function () { var e = esperas[id]; if (e) { delete esperas[id]; e.no(err("permiso")); manda({ que: "cerrar", id: id }); } }, 20000);
      });
    }
    /* El reconocimiento de voz, con la misma forma que el del navegador (start, stop, onresult, results[i][0].transcript…) */
    function SR() { this.lang = "es-MX"; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this._id = ""; this._l = {}; this._fin = []; }
    SR.prototype.addEventListener = function (t, fn) { (this._l[t] = this._l[t] || []).push(fn); };
    SR.prototype.removeEventListener = function (t, fn) { var l = this._l[t] || []; var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); };
    SR.prototype._emite = function (t, e) {
      e = e || {}; e.type = t; e.target = this; var yo = this, h = this["on" + t];
      if (typeof h === "function") { try { h.call(yo, e); } catch (x) { setTimeout(function () { throw x; }); } }
      (this._l[t] || []).slice().forEach(function (fn) { try { fn.call(yo, e); } catch (x) { setTimeout(function () { throw x; }); } });
    };
    SR.prototype.start = function () {
      if (this._id) { var e; try { e = new DOMException("Ya está escuchando", "InvalidStateError"); } catch (x) { e = new Error("Ya está escuchando"); } throw e; }
      var id = this._id = nuevoId("o"); oyentes[id] = this; this._fin = []; this._parcial = "";
      manda({ que: "oir", id: id, lang: String(this.lang || "es-MX"), continuo: !!this.continuous, parciales: !!this.interimResults });
    };
    SR.prototype.stop = SR.prototype.abort = function () { if (this._id) manda({ que: "no-oir", id: this._id }); };
    function resultado(t, fin) { var r = [{ transcript: t, confidence: 0.9 }]; r.isFinal = fin; r.item = function (i) { return this[i]; }; return r; }
    function lista(l) { l.item = function (i) { return this[i]; }; return l; }
    w.addEventListener("message", function (ev) {
      if (ev.source !== P) return; var m = ev.data; if (!m || m.tipo !== "alma-mic") return;
      var x = flujos[m.id], e = esperas[m.id], s = oyentes[m.id];
      if (m.que === "pcm" && x && m.d && m.d.length) { x.cola.push(m.d); x.total += m.d.length; }
      else if (m.que === "listo" && e) { delete esperas[m.id]; e.ok(m.sr); }
      else if (m.que === "error" && e) { delete esperas[m.id]; e.no(err(m.razon)); }
      else if (m.que === "fin" && x) cerrar(m.id, false);
      else if (m.que === "oir-empieza" && s) { s._emite("start"); s._emite("audiostart"); s._emite("speechstart"); }
      else if (m.que === "oido" && s) {
        var t = String(m.texto || ""), res = s._fin.slice();
        if (m.final) { s._fin.push(resultado(t, true)); res = s._fin.slice(); s._parcial = ""; } else res.push(resultado(t, false));
        s._emite("result", { resultIndex: m.final ? s._fin.length - 1 : s._fin.length, results: lista(res) });
      }
      else if (m.que === "oir-fin" && s) {
        delete oyentes[m.id]; s._id = "";
        if (m.error) s._emite("error", { error: String(m.error), message: "" });
        s._emite("end");
      }
    });
    try {
      var md = navigator.mediaDevices;
      if (!md) { md = {}; try { Object.defineProperty(navigator, "mediaDevices", { value: md, configurable: true }); } catch (e) { navigator.mediaDevices = md; } }
      md.getUserMedia = gum;
    } catch (e) {}
    try { w.SpeechRecognition = SR; w.webkitSpeechRecognition = SR; } catch (e) {}
  }

  w.SAMicrofono = { pedir: pedir, oir: oir, tono: tono, servir: servir, dentro: dentro, VIDA: VIDA, _tonoDe: tonoDe };
})(window, document);

/* SADestino · a dónde lleva tocar una notificación (Juan, 17-dic-2026: «Si hago tap sobre alguna de estas notificaciones, me
   gustaría que me llevase directamente a una página donde yo pueda ver el contexto y tomar una decisión… ahorita me abre la
   aplicación pero no me muestra nada en pantalla»).
   El Hub arma el destino de toda push con pushDestino_ (apps-script/pushdestino.js): ?ver=pend:<id> (la tarjeta de su
   decisión en el Centro de mando), ?ver=noti:<id> (su renglón en Notificaciones) o ?ver=pend | ?ver=noti (la lista). Esta
   página lo lee al abrir (con la app cerrada, la notificación abre aquí; con la app abierta, OneSignal la lleva aquí:
   js/push.js, navigate) y la app de iPhone llama SADestino.abrir(t, id, previo) (alma-app NotifPush.verJS).
   Si la tarjeta ya se resolvió, no queda una hoja vacía: un aviso dice «Ya está resuelto» y por quién (el motivo que dejó
   quien la cerró), y se abre el Centro de mando. Solo ids en la dirección: nunca un código ni datos del huésped.
   Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md).
   El mensaje de Alma (noti av:…) se abre en su ventanita con su contexto, y SADestino.inicio() es la única vuelta al inicio:
   Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md). */
(function (w, d) {
  "use strict";
  var RE = /^[A-Za-z0-9:_.-]{1,120}$/;
  var TIPOS = { pend: 1, noti: 1 };
  function ses() { try { return w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) { return null; } }
  /* El Hub, con la misma sesión y destino que usa ALMA (alma-client.js). */
  function hub(accion, extra, n) {
    var dd = w.ALMA && ALMA.destino ? ALMA.destino() : null;
    /* Una notificación abre esto antes de que la página termine de cargar: se espera al cliente, no se pierde el pedido. */
    if ((!dd || !dd.url) && d.readyState !== "complete" && (n || 0) < 100) return new Promise(function (ok) { setTimeout(function () { ok(hub(accion, extra, (n || 0) + 1)); }, 100); });
    if (!dd || !dd.url || !w.fetch) return Promise.resolve({ ok: false, error: "no_url" });
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: accion, token: dd.token, session: ses() }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: "red" }; });
  }
  /* Abre la hoja en cuanto SANav existe (así pide sus datos) y otra vez cuando ya los tiene, para ir a la tarjeta: seis
     veces por segundo, hasta 15 s. */
  function ver(t, id) {
    var n = 100, ya = false;
    (function f() {
      try {
        if (w.SANav && SANav.ver) {
          var dt = SANav.datos ? SANav.datos() : null;
          if (dt && (t === "pend" ? dt.pend : dt.noti)) { SANav.ver(t, id); return; }
          if (!ya) { ya = true; SANav.ver(t, id); }
        }
      } catch (e) {}
      if (--n > 0) setTimeout(f, 150);
    })();
  }
  function aviso(titulo, texto) {
    var a = d.createElement("div");
    a.className = "sa-aviso sa-destino-aviso"; a.setAttribute("role", "status"); a.setAttribute("data-sa-aviso", "");
    a.style.cssText = "position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147483000;max-width:420px;margin:0 auto;padding:14px 16px;border-radius:18px;font:15px/1.35 -apple-system,system-ui,sans-serif";
    var b = d.createElement("b"); b.textContent = titulo; b.style.display = "block";
    var p = d.createElement("div"); p.textContent = texto || "";
    a.appendChild(b); if (texto) a.appendChild(p);
    a.onclick = function () { a.remove(); };
    (d.body || d.documentElement).appendChild(a);
    setTimeout(function () { if (a.isConnected) a.remove(); }, 7000);
  }
  /* VOLVER AL INICIO: una sola pieza (Juan, 17-dic-2026: «al cerrar una prueba o alguna notificación Alma se está quedando
     atascada»). Cierra las pruebas abiertas y quita su tapa (SAPrueba.cerrarTodas, js/sa-prueba.js): lo que la prueba
     escondía vuelve a verse completo. La usan abrir() y la app de iPhone antes de ir a un destino (NotifPush). */
  function inicio() {
    try { if (w.SAPrueba && SAPrueba.cerrarTodas) SAPrueba.cerrarTodas(); } catch (e) {}
    d.documentElement.classList.remove("sap-tapa");
    return true;
  }


  /* EL MENSAJE DE ALMA CON SU CONTEXTO (apps-script/mensajes.js, Decisión 090): al tocar «Alma te dejó un mensaje» se abre
     ese mensaje en su ventanita. SALE DE LA ISLA: nace del lugar de la isla (la de verdad o la simulada,
     js/alma-isla.js; sin isla, del centro de arriba), crece hacia abajo y se recoge a ella.
     SOLO SALE SOLA UNA DECISIÓN (Juan, 17-dic-2026, con la captura del iPhone: «Están obstruyendo la pantalla… no se pueden
     esconder, si las escondes una se empieza a salir otra… Alma no sabe qué hacer con las notificaciones… si la toco se va
     para arriba, se pone en el centro de la pantalla tapando el texto»). Las reglas viven en piezas puras (SADestino.reglas,
     .github/notif-ajustes.js bloque 13):
     · abreSola: al abrir Alma o al volver a ella, sale sola SOLO una decisión que nunca salió (m.decide), y no si Juan la
       escondió hace menos de CALLA_MIN minutos (salvo urgente: la lista fija de La jornada de Alma). Lo informativo nunca
       sale solo ni suma al número de la isla: está en Para ti (Decisión 117). Una ventanita a la vez.
     · cerrar: responder, deslizar, Minimizar, deslizar hacia arriba o tocar fuera la recogen a la isla y callan
       las que siguen: NUNCA sale la siguiente sola. Tocar el número de la isla la vuelve a abrir.
     · botonesDe: lo informativo ya no llega a la isla (Decisión 117); lo que pide algo, sus opciones A · B · C del mismo tamaño y peso (la
       recomendada marcada) y, discretos, «Contestar con voz» y «Ver todo».
     · marco: dónde va la ventanita (la isla que crece: empieza debajo de la isla y del área segura, nunca más de un tercio
       de la pantalla ni hasta la barra de abajo; Decisión 107) y el lugar fijo de Alma en ella: su hueco en la barra de
       arriba (data-sa-hueco), a la izquierda, como el icono de una notificación. La roca de sa-nav se sienta ahí (js/sa-nav.js, hojaConHueco) y
       tocarla no la mueve: el toque es de la ventanita.
     LAS TRES FORMAS, SEGÚN EL MOMENTO (Juan, 17-dic-2026, en el banco «Avisos desde la isla»: «Serían todas las opciones,
     dependiendo del uso o el momento»). Una sola regla, forma(m, o), decide cómo sale un mensaje (la misma tabla que
     AvisoFormaReglas.forma en la app):
     · C · la píldora: en una reunión, una llamada o el modo conferencia (noMolestar) nada sale solo; la isla dice el
       número («2 decisiones») y tocarla abre la forma A. Lo informativo ya no llega a la isla (Decisión 117).
     · B · el banner: en cualquier otra pantalla, una decisión que sale sola (abreSola) es un banner angosto que cuelga de
       la isla, con Alma en su hueco a un lado. Se recoge solo al número al rato, o al tocar fuera o deslizarlo hacia arriba.
     · A · la isla crece: solo cuando Juan toca (el banner, el número de la isla o la notificación). Título, una línea y las
       opciones iguales en fila, nunca más de un tercio de la pantalla. Una decisión a la vez («1 de 2»).
     Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md)
     Decisión 099 (docs/decisiones/099-la-ventanita-solo-sale-con-una-decision.md)
     Decisión 103 (docs/decisiones/103-las-tres-formas-del-aviso.md). */
  var M = { el: null, lista: [], min: false, chip: null, despues: 0, graba: null, banner: null, bannerT: 0 };
  var CALLA_MIN = 30, K_CALLA = "sad_callado", K_VISTOS = "sad_vistos", ALMA_TAM = 38, ALMA_HUECO = "encajada", BANNER_S = 8;
  /* Lo que la página sabe del momento: el modo conferencia y la llamada (inicio.html, AlmaConf y AlmaVoz los cuentan con
     SADestino.momento). Una pantalla que no quiere avisos encima (una reunión) lleva data-no-molestar en <html>. */
  var MO = { conferencia: false, llamada: false };
  function quieto() { try { return w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  /* Los tiempos al ritmo de Alma (el mismo reloj de la isla, js/alma-isla.js: SANav.rocaMs). */
  function ms(x) { try { var k = w.SANav && SANav.rocaMs ? SANav.rocaMs(1000) / 1000 : 0; return x * (k > 0.2 && k < 6 ? k : 1); } catch (e) { return x; } }
  function guardado(k, def) { try { var v = JSON.parse(w.localStorage.getItem(k) || "null"); return v == null ? def : v; } catch (e) { return def; } }
  function guardar(k, v) { try { w.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ── Las reglas (puras: sin página; las prueba .github/notif-ajustes.js, bloque 13) ── */
  function esDecision(m) { var c = (m && m.contexto) || {}; return !!(m && (m.decide != null ? m.decide : c.opciones && c.opciones.length)); }
  /* LA ISLA SOLO PIDE ALGO O MUESTRA EL AVANCE (Juan, 18-dic-2026: «solo deberíamos de poner notificaciones que necesiten
     nuestra acción o ver el progreso de alguna solicitud… Todas las notificaciones de quedó pedido, ya está en proceso, esas
     no son necesarias»). pide(m) es la única puerta: entra a la isla (la ventanita, el banner y su número) solo lo que el Hub
     marcó isla «accion» (mensajeIsla_, apps-script/mensajes.js) o una decisión; siempre con sus respuestas rápidas. El
     avance de una solicitud no es un aviso: va en su línea de tiempo, que la isla muestra sola (js/progreso-isla.js).
     Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md) */
  function pide(m) { var c = (m && m.contexto) || {}; return !!(m && m.contexto && (m.isla === "accion" || esDecision(m)) && c.opciones && c.opciones.length); }
  /* Decisiones primero (la urgente antes), luego lo más reciente. */
  function orden(lista) {
    return (lista || []).slice().sort(function (a, b) {
      var da = esDecision(a) ? (a.urgente ? 2 : 1) : 0, db = esDecision(b) ? (b.urgente ? 2 : 1) : 0;
      return db - da || (b.ts || 0) - (a.ts || 0);
    });
  }
  /* El mensaje que puede salir solo, o null. o: { ahora, calladoHasta, vistos: { id: 1 } }. */
  function abreSola(lista, o) {
    o = o || {}; var ahora = o.ahora || Date.now(), calla = (o.calladoHasta || 0) > ahora, vistos = o.vistos || {};
    var l = orden(lista);
    for (var i = 0; i < l.length; i++) {
      var m = l[i];
      if (!pide(m) || vistos[m.id]) continue;
      if (calla && !m.urgente) continue;
      return m;
    }
    return null;
  }
  /* Qué botones lleva: { opciones: [{ letra, texto, rec, ir, despues }], secundarios: ["voz", "ver"] }. Nunca un «Entendido»
     solo: lo que no pide nada no llega aquí (pide). ir: abre su conversación o su tarjeta; despues: vuelve mañana. */
  function botonesDe(m) {
    var c = (m && m.contexto) || {}, ops = pide(m) ? c.opciones.slice(0, 4) : [];
    if (!ops.length) return { opciones: [], secundarios: [] };
    var ir = ops.some(function (o) { return o.ir; });
    return { opciones: ops.map(function (o, i) { return { letra: "ABCD".charAt(i), texto: o.texto, rec: !!o.recomendada, ir: !!o.ir, despues: !!o.despues }; }),
      secundarios: ["voz"].concat((m.donde || m.orbita) && !ir ? ["ver"] : []) };
  }
  /* ¿Es un momento de no molestar? En una reunión (la pantalla lo dice), una llamada o el modo conferencia. Lo mismo que
     AvisoFormaReglas.noMolestar en la app. o: { conferencia, llamada, reunion }. */
  function noMolestar(o) { o = o || {}; return !!(o.conferencia || o.llamada || o.reunion); }
  /* La forma de un mensaje: "isla" (A), "banner" (B) o "pildora" (C). o: { tocado (Juan lo pidió), sola (abreSola lo
     dejó salir), conferencia, llamada, reunion }. A solo al tocar; en no molestar, solo el número; una decisión que sale
     sola, el banner; lo demás, el número. */
  function forma(m, o) {
    o = o || {};
    if (o.tocado && m) return "isla";
    if (noMolestar(o)) return "pildora";
    if (o.sola && m && pide(m)) return "banner";
    return "pildora";
  }
  /* Dónde va A (la isla que crece). i: la isla { x, top, bottom, w }; vw, vh: la pantalla; o: { abajo } lo que ocupa la
     barra de abajo, { arriba } el área segura de arriba (env(safe-area-inset-top)). → { left, top, width, maxH, alma: { x, y, s } }
     (alma: el centro y el tamaño del hueco de Alma en la barra de arriba, a la izquierda).
     EMPIEZA DEBAJO DE LA ISLA Y DEL ÁREA SEGURA (Juan, 18-dic-2026, con captura del iPhone: «La notificación no baja hasta
     la posición que tiene que bajar y Alma no se posiciona en el lugar donde se tiene que posicionar»). Antes nacía encima
     de la isla (top = isla − 4): en el aparato la Dynamic Island tapaba «1 de 2 ›» y el título, y el hueco de Alma quedaba
     dentro de la barra de estado, donde la roca no puede ir (rocaEncaje la deja entera dentro del área segura, js/sa-nav.js):
     se quedaba más abajo, encima del texto. Con top ≥ área segura + aire, el hueco siempre está donde la roca sí cabe.
     Decisión 107 (docs/decisiones/107-la-ventanita-debajo-de-la-isla.md) */
  var MARCO = { aire: 8, lado: 16, ancho: 440, padTop: 8, padLado: 16, barra: 48, tercio: 1 / 3, minH: 160, abajo: 112,
    banner: 56, bannerAncho: 340, bannerLado: 44, bannerPad: 9 };
  function marco(i, vw, vh, o) {
    o = o || {};
    var ancho = Math.min(MARCO.ancho, vw - 2 * MARCO.lado), left = Math.max(MARCO.lado, Math.min(i.x - ancho / 2, vw - ancho - MARCO.lado));
    var top = Math.max(i.bottom || 0, o.arriba || 0) + MARCO.aire, abajo = o.abajo != null ? o.abajo : MARCO.abajo;
    var maxH = Math.max(MARCO.minH, Math.min(Math.round(vh * MARCO.tercio), vh - top - abajo));
    return { left: left, top: top, width: ancho, maxH: maxH,
      alma: { x: left + MARCO.padLado + ALMA_TAM / 2, y: top + MARCO.padTop + MARCO.barra / 2, s: ALMA_TAM } };
  }
  /* Dónde va B (el banner angosto que cuelga de la isla): debajo de la isla, centrado en ella, con Alma en su hueco a la
     izquierda. → { left, top, width, height, alma: { x, y, s } }. */
  function marcoBanner(i, vw, o) {
    o = o || {};
    var ancho = Math.min(MARCO.bannerAncho, vw - 2 * MARCO.bannerLado), left = Math.max(MARCO.lado, Math.min(i.x - ancho / 2, vw - ancho - MARCO.lado));
    var top = Math.max(i.bottom || 0, o.arriba || 0) + MARCO.aire;   // como A: debajo de la isla y del área segura (Decisión 107)
    return { left: left, top: top, width: ancho, height: MARCO.banner,
      alma: { x: left + MARCO.bannerPad + ALMA_TAM / 2, y: top + MARCO.banner / 2, s: ALMA_TAM } };
  }

  /* ── La página ── */
  function arribaSeguro() {
    var p = d.createElement("div"); p.style.cssText = "position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden";
    (d.body || d.documentElement).appendChild(p); var h = p.getBoundingClientRect().height || 0; p.remove(); return h;
  }
  /* Dónde está la isla ahora: la de Alma (.isla4 .i4-f) si se ve; si no, una isla de mentira arriba al centro. */
  function ancla() {
    try { var f = d.querySelector(".isla4:not([hidden]) .i4-f"); if (f) { var r = f.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return { x: r.left + r.width / 2, top: r.top, bottom: r.bottom, w: r.width, h: r.height }; } } catch (e) {}
    var t = arribaSeguro() + 8; return { x: w.innerWidth / 2, top: t, bottom: t + 30, w: 120, h: 30 };
  }
  /* Lo que ocupa la barra de abajo (el menú de Alma), para que la ventanita nunca llegue a ella. */
  function abajoOcupa() {
    try { var b = d.querySelector(".san-bar,.san-menu,.san-dockbar,[data-sa-barra]"), r = b && b.getBoundingClientRect(); if (r && r.height && r.top > w.innerHeight / 2) return Math.max(MARCO.abajo, w.innerHeight - r.top + 12); } catch (e) {}
    return MARCO.abajo;
  }
  function boton(texto, cls, fn) { var b = d.createElement("button"); b.type = "button"; b.className = cls || ""; b.textContent = texto; b.onclick = fn; return b; }
  /* A es la isla que crece: negra como la isla, sólida (la letra es la pareja de un fondo oscuro fijo). B es un banner
     angosto, del mismo negro. */
  var CSS = ".sa-destino-mensaje{position:fixed;z-index:2147483000;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:8px 16px 14px;border-radius:30px;font:15px/1.38 -apple-system,system-ui,sans-serif;box-sizing:border-box;touch-action:pan-y;box-shadow:0 18px 48px rgba(0,0,0,.3)}" +
    ".sa-aviso.sa-destino-mensaje,.sa-destino-banner{background:#0E0F12;color:var(--sa-sobre-oscuro,#fff)}" +
    ".sa-destino-mensaje .asa{position:relative;display:flex;align-items:center;gap:10px;min-height:48px;cursor:grab;touch-action:none}" +
    ".sa-destino-mensaje .alma,.sa-destino-banner .alma{flex:none;width:38px;height:38px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(127,127,127,.22)}" +
    ".sa-destino-mensaje .cab{flex:1;min-width:0}" +
    ".sa-destino-mensaje .pag{flex:none;min-height:44px;padding:0 6px;border:0;background:transparent;color:inherit;font:600 12px -apple-system,system-ui,sans-serif;opacity:.7;cursor:pointer}" +
    ".sa-destino-mensaje .min{min-width:44px;min-height:44px;margin-right:-8px;padding:0 8px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:14px;opacity:.75;cursor:pointer}" +
    ".sa-destino-mensaje .de{margin:2px 0 0;font-size:12px;font-weight:600;opacity:.62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".sa-destino-mensaje h3{margin:2px 0 0;font-size:17px;line-height:1.3;font-weight:650;letter-spacing:-.01em;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}" +
    ".sa-destino-mensaje .linea{margin:3px 0 0;font-size:14px;opacity:.78;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.sa-destino-mensaje .linea.entera{-webkit-line-clamp:none;font-size:15px;opacity:.92}.sa-destino-mensaje .datos{margin:8px 0 0;padding:0 0 0 18px;font-size:14px;opacity:.78}.sa-destino-mensaje .prob{margin:4px 0 0;font-size:13px;opacity:.7;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}" +
    ".sa-destino-mensaje .abc{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px;margin-top:12px}.sa-destino-mensaje .abc button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:52px;padding:6px 6px;border-radius:16px;border:0;background:rgba(255,255,255,.12);color:inherit;font:inherit;font-size:14px;font-weight:600;line-height:1.2;text-align:center;cursor:pointer}" +
    ".sa-destino-mensaje .abc button b{font-size:12px;font-weight:600;opacity:.7}.sa-destino-mensaje .abc button span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden}.sa-destino-mensaje .abc button:last-child:nth-child(odd){grid-column:1/-1}.sa-destino-mensaje .abc button.tuya{background:transparent;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}" +
    ".sa-destino-mensaje .abc button.rec{background:rgba(233,130,106,.24);box-shadow:inset 0 0 0 1.5px #E9826A}" +
    ".sa-destino-mensaje .abc em{font-size:10px;font-style:normal;font-weight:600;letter-spacing:.02em;color:#F2A08C}" +
    ".sa-destino-mensaje .porq{margin:8px 2px 0;font-size:12px;opacity:.68}" +
    ".sa-destino-mensaje .sec{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:4px}.sa-destino-mensaje .sec button:not(.sar){display:flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:14px;opacity:.72;cursor:pointer}" +
    ".sa-destino-mensaje .sec .vz i{width:8px;height:8px;border-radius:50%;background:currentColor;opacity:.55}.sa-destino-mensaje .sec .vz.on{opacity:1}.sa-destino-mensaje .sec .vz.on i{background:#E5484D;opacity:1;animation:sad-pt 1s infinite}.sa-destino-mensaje .vzc{position:relative;min-height:0;border-radius:14px}.sa-destino-mensaje .vzc.graba{min-height:44px;margin-top:6px;scroll-margin-bottom:12px}.sa-destino-mensaje .vzc .sac-rec{background:#1C1B1A;color:#EDE8E1}.sa-destino-mensaje .vzc .sac-rec *{color:inherit}.sa-destino-mensaje .vzc .sac-rec .onda i{background:#EDE8E1}.sa-destino-mensaje .abc:has(~ .vzc.graba) .tuya{display:none}.sa-destino-mensaje .vzc .ok{display:none}" +
    ".sa-destino-mensaje .tuv{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;margin:6px 0 2px}.sa-destino-mensaje .tuv textarea{flex:1;min-width:0;min-height:52px;padding:10px 12px;border:1px solid rgba(255,255,255,.28);border-radius:14px;background:#26272B;color:inherit;font:inherit;font-size:16px;line-height:1.35;resize:none}.sa-destino-mensaje .tuv textarea::placeholder{color:inherit;opacity:.7}.sa-destino-mensaje .tuv button{min-height:44px;padding:0 16px;border:0;border-radius:14px;background:#FFFFFF;color:var(--sa-sobre-claro,#16171a);font:inherit;font-weight:600;cursor:pointer}.sa-destino-mensaje .tuv button:disabled{opacity:.5}.sa-destino-mensaje .tuv .pista{flex-basis:100%;margin:0}" +
    "@keyframes sad-pt{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){.sa-destino-mensaje .sec .vz.on i{animation:none}}" +
    ".sa-destino-mensaje.lee .resp{position:sticky;bottom:0;margin-bottom:-14px;padding-bottom:10px;background:#0E0F12}.sa-destino-mensaje .sad-voz{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}" +
    ".sa-destino-mensaje .hueso{display:grid;gap:10px;margin:8px 0 6px}.sa-destino-mensaje .hueso i{height:14px;border-radius:7px;background:rgba(255,255,255,.16);animation:sad-hueso 1.4s ease-in-out infinite}.sa-destino-mensaje .hueso i:first-child{width:56%;height:18px}.sa-destino-mensaje .hueso i:last-child{width:78%}" +
    "@keyframes sad-hueso{50%{opacity:.45}}@media (prefers-reduced-motion:reduce){.sa-destino-mensaje .hueso i{animation:none}}" +
    ".sa-destino-mensaje .hecho{margin-top:12px;font-weight:600}.sa-destino-mensaje .hecho small{display:block;margin-top:4px;font-weight:400;opacity:.75}.sa-destino-mensaje .pista{margin-top:10px;font-size:12px;opacity:.6;text-align:center}" +
    ".sa-destino-banner{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:10px;box-sizing:border-box;padding:0 14px 0 9px;border:0;border-radius:999px;font:600 14px/1.25 -apple-system,system-ui,sans-serif;text-align:left;cursor:pointer;touch-action:none;box-shadow:0 10px 24px -10px rgba(0,0,0,.6)}" +
    ".sa-destino-banner .bt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sa-destino-banner .bt small{display:block;font-size:12px;font-weight:500;opacity:.62;overflow:hidden;text-overflow:ellipsis}.sa-destino-banner .chev{flex:none;font-size:18px;opacity:.5}" +
    /* En la Tarjeta de la hora (Decisión 144): ocupa el centro de la barra, en su vidrio y con su letra; la hora le cede. */
    ".sa-destino-banner .ti{display:block;overflow:hidden;text-overflow:ellipsis}" +
    ".sa-destino-banner.en-hora{position:absolute;left:0;right:0;top:0;width:auto;max-width:calc(420px * var(--ini-k,1));height:100%;min-height:44px;margin:0 auto;z-index:1;gap:8px;padding:0 10px 0 14px;font-family:inherit;font-size:calc(13px * var(--ini-k,1));background:var(--vid-tono,rgba(255,255,255,.4));color:var(--vid-tx,#2F2E2E);box-shadow:inset 0 0 0 1px var(--vid-luz,rgba(255,255,255,.5));pointer-events:auto;-webkit-tap-highlight-color:transparent}" +
    ".sa-destino-banner.en-hora .bt small{font-size:calc(11px * var(--ini-k,1));opacity:.72}.sa-destino-banner.en-hora .chev{opacity:.6}" +
    ".sa-destino-banner.en-hora.angosto{gap:6px;padding:0 8px 0 10px}.sa-destino-banner.en-hora.angosto .bt small{display:none}" +
    ".sa-destino-banner.en-hora.angosto .ti{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:calc(12px * var(--ini-k,1));line-height:1.15}" +
    ".sa-destino-banner.en-hora .pt{flex:none;width:8px;height:8px;border-radius:50%;background:var(--color-peach,#E9826A);animation:sad-late 1.6s ease-out 2}" +
    "@keyframes sad-late{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--color-peach,#E9826A) 60%,transparent)}100%{box-shadow:0 0 0 8px color-mix(in srgb,var(--color-peach,#E9826A) 0%,transparent)}}" +
    "html.sad-en-hora [data-sa-aviso-cede]{opacity:0!important;filter:blur(4px);transition:opacity .25s ease,filter .25s ease!important}" +
    "html.sad-en-hora [data-sa-aviso-cede],html.sad-en-hora [data-sa-aviso-cede] *{pointer-events:none!important}" +
    "@media (prefers-reduced-motion:reduce){.sa-destino-banner.en-hora .pt{animation:none}html.sad-en-hora [data-sa-aviso-cede]{filter:none}}" +
    ".sa-destino-chip{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:6px;min-height:32px;min-width:44px;padding:0 12px;border:0;border-radius:999px;background:#111;color:#fff;font:600 13px -apple-system,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}.sa-destino-chip i{width:8px;height:8px;border-radius:50%;background:#E9826A}";
  function estilo() { if (d.getElementById("sa-destino-css")) return; var st = d.createElement("style"); st.id = "sa-destino-css"; st.textContent = CSS; (d.head || d.documentElement).appendChild(st); }
  /* La forma de salir y volver a la isla: la ventanita encogida al ancho y al alto de la isla, en su lugar. */
  function desdeIsla(a) {
    var r = a.getBoundingClientRect(), i = ancla();
    return { transform: "translate(" + (i.x - (r.left + r.width / 2)).toFixed(1) + "px," + (i.top - r.top).toFixed(1) + "px) scale(" + Math.max(0.05, i.w / r.width).toFixed(3) + "," + Math.max(0.03, i.h / r.height).toFixed(3) + ")", opacity: 0.6, borderRadius: "999px" };
  }
  function animar(a, de, a2, dura, fin) {
    if (quieto() || !a.animate) { if (fin) fin(); return; }
    try { var an = a.animate([de, a2], { duration: ms(dura), easing: fin ? "cubic-bezier(.55,0,.75,.2)" : "cubic-bezier(.2,.9,.25,1.1)" }); if (fin) an.onfinish = fin; } catch (e) { if (fin) fin(); }
  }
  /* Cuelga de la isla (marco) y de ahí no se mueve (Juan, 17-dic-2026: en el iPhone salía abajo, como hoja): no es un aviso
     que se aparta de la roca (sin data-sa-aviso; data-sa-hoja) y nada le puede poner un translate.
     Decisión 092 (docs/decisiones/092-la-ventanita-cuelga-de-la-isla.md) */
  function colocar(a) {
    var i = ancla(), k = marco(i, w.innerWidth, w.innerHeight, { abajo: abajoOcupa(), arriba: arribaSeguro() });
    a.style.left = k.left + "px"; a.style.top = k.top + "px"; a.style.width = k.width + "px"; 
    /* Lo que solo se lee crece hasta donde empieza la barra de abajo; sus botones quedan fijos al pie (.lee .resp). */
    a.style.maxHeight = (a.classList.contains("lee") ? Math.max(k.maxH, w.innerHeight - k.top - abajoOcupa()) : k.maxH) + "px";
    a.style.transformOrigin = (i.x - k.left).toFixed(0) + "px 0px";
    a.style.setProperty("translate", "none", "important");
  }

  /* EL AVISO DEL INICIO VA DENTRO DE LA TARJETA DE LA HORA (Juan, 18-dic-2026, con la captura del iPhone: el banner
     «toca para decidir» colgaba de la isla y quedaba encima de la Barra de arriba, tapando la hora, Carpeta y Navegador: «el
     botón de archivo, settings y browser se quedan fijos, y toda la parte de la hora, el día y todo que está en el centro,
     cuando entra una notificación, eso se va a cambiar y ahí se va a desplegar la notificación… y después se quita con
     animación y vuelve a la versión anterior»). Una página que tiene lugar para el aviso lo marca con
     data-sa-aviso-lugar="<id del vidrio que lo lleva>" (el inicio: #aviso-hora, el centro de la Barra de arriba). lugarAviso()
     es la única puerta: si ese lugar se ve (y su vidrio también), el banner nace DENTRO de él (es su hijo: no puede pintarse
     fuera ni tapar los botones redondos, y se mueve con la barra), mide lo que mide el centro y lo de [data-sa-aviso-cede]
     (la hora y el saludo) se funde mientras está (html.sad-en-hora). Sin lugar, o con la barra apartada, cuelga de la isla
     como antes (Decisión 092). Ahí no lleva el hueco de Alma: la roca se queda donde está y nada le pasa por encima.
     Decisión 144 (docs/decisiones/144-el-aviso-va-en-la-hora.md) */
  var LUGAR_MIN = 120, ANGOSTO = 180;
  /* Se ve, o está entrando: con la barra que vuelve, su fundido apenas empieza y el aviso ya se muda (nunca un cuadro
     encima de los botones). */
  function visible(e) {
    try {
      var cs = w.getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") return false;
      if (parseFloat(cs.opacity || "1") >= 0.5) return true;
      return !!(e.getAnimations && e.getAnimations().some(function (a) { return a.transitionProperty === "opacity"; }));
    } catch (x) { return false; }
  }
  function lugarAviso() {
    var l = d.querySelector("[data-sa-aviso-lugar]"); if (!l || !visible(l)) return null;
    var r = l.getBoundingClientRect(); if (r.width < LUGAR_MIN || r.height < 30) return null;
    var g = d.getElementById(l.getAttribute("data-sa-aviso-lugar") || ""); if (g && !visible(g)) return null;
    return l;
  }
  function enHora(b) { return !!(b && b.classList.contains("en-hora")); }
  var CURVA = "cubic-bezier(.22,1,.36,1)";   // --ease de ds/movimiento.md: contenido que entra solo, sin rebote
  /* La entrada y la salida en la hora: baja un poco desde la isla y se va subiendo hacia ella. Con «reducir movimiento»,
     un fundido corto. */
  function animarHora(b, entra, fin) {
    var q = quieto(), fuera = q ? { opacity: 0 } : { transform: "translateY(-40%) scale(.94)", opacity: 0, filter: "blur(4px)" }, dentro = q ? { opacity: 1 } : { transform: "none", opacity: 1, filter: "blur(0)" };
    if (!b.animate) { if (fin) fin(); return; }
    try { var an = b.animate(entra ? [fuera, dentro] : [dentro, fuera], { duration: q ? 150 : ms(entra ? 420 : 300), easing: entra ? CURVA : "cubic-bezier(.4,0,1,1)", fill: "both" }); if (fin) an.onfinish = fin; } catch (e) { if (fin) fin(); }
  }
  /* Pone el banner en su lugar: dentro de la Tarjeta de la hora (lugar) o colgando de la isla (sin lugar). La forma (el
     punto o el hueco de Alma, hoja o no) sale de ahí; es la misma para nacer y para mudarse. */
  function montar(b, lugar) {
    var marca = b.querySelector(".pt,.alma"); if (marca) { marca.removeAttribute("data-sa-hueco"); marca.remove(); }
    var hu = d.createElement("span"); hu.setAttribute("aria-hidden", "true");
    if (lugar) {   // en la Tarjeta de la hora: sin hueco de Alma (la roca no viaja), un punto coral en su lugar (Decisión 144)
      [].slice.call(lugar.querySelectorAll(".sa-destino-banner")).forEach(function (v) { if (v !== b) v.remove(); });   // el que todavía se iba, fuera ya
      b.classList.add("en-hora"); b.removeAttribute("data-sa-hoja"); b.removeAttribute("data-al-paso");   // sigue a la barra, que ya es su objeto (Decisión 040)
      b.style.cssText = ""; hu.className = "pt"; hu.style.animationDuration = ms(1600) + "ms";
      b.insertBefore(hu, b.firstChild); lugar.appendChild(b); d.documentElement.classList.add("sad-en-hora");
      var r = lugar.getBoundingClientRect(), ti = b.querySelector(".ti");
      b.classList.toggle("angosto", r.width < ANGOSTO || !!(ti && ti.scrollWidth > ti.clientWidth + 1));   // se lee entero: sin «toca para decidir», el título en dos renglones
      animarHora(b, true);
    } else {
      b.classList.remove("en-hora", "angosto"); b.setAttribute("data-sa-hoja", ""); b.setAttribute("data-al-paso", "blando");
      hu.className = "alma"; hu.setAttribute("data-sa-hueco", ALMA_HUECO);
      b.insertBefore(hu, b.firstChild); (d.body || d.documentElement).appendChild(b); colocarBanner(b);
      d.documentElement.classList.remove("sad-en-hora");
      animar(b, desdeIsla(b), { transform: "none", opacity: 1 }, 380);
    }
  }
  /* UNA SOLA REGLA PARA EL LUGAR (Consejo, 18-dic-2026): cuando cambia si hay lugar (la barra vuelve o se aparta, se gira la
     pantalla), el banner se muda: a la hora si ahora hay lugar, a la isla si ya no. Nunca queda encima de la barra ni
     escondido con ella. */
  function revisarLugar() {
    var b = M.banner; if (!b) return;
    var l = lugarAviso();
    if (l ? b.parentNode === l : !enHora(b)) { if (!l) colocarBanner(b); return; }
    montar(b, l);
  }
  var revisarT = [];
  function revisarPronto() {
    if (!M.banner) return;
    revisarT.forEach(clearTimeout); revisarLugar();
    revisarT = [450, 950].map(function (t) { return setTimeout(revisarLugar, t); });   // lo que la barra tarda en irse o volver (su fundido)
  }
  try {
    if (w.MutationObserver) {
      var mo = new MutationObserver(revisarPronto);
      mo.observe(d.documentElement, { attributes: true, attributeFilter: ["class"] });
      var obsBody = function () { if (d.body) mo.observe(d.body, { attributes: true, attributeFilter: ["class"] }); };
      if (d.body) obsBody(); else d.addEventListener("DOMContentLoaded", obsBody);
    }
  } catch (e) {}
  /* Se va: en la hora, sube hacia la isla y la hora entra a la vez (se cruzan, como al entrar); en la isla, se encoge a ella. */
  function salir(b, luego) {
    var hu = b.querySelector("[data-sa-hueco]"); if (hu) hu.removeAttribute("data-sa-hueco");   // Alma vuelve a su lugar ya
    if (enHora(b)) {
      b.classList.add("sale"); b.style.pointerEvents = "none";
      if (!enHora(M.banner)) d.documentElement.classList.remove("sad-en-hora");
      animarHora(b, false, function () { b.remove(); if (luego) luego(); });
    } else animar(b, { transform: "none", opacity: 1 }, desdeIsla(b), 260, function () { b.remove(); if (luego) luego(); });
  }

  /* ── B · el banner angosto que cuelga de la isla ── */
  function colocarBanner(b) {
    var k = marcoBanner(ancla(), w.innerWidth, { arriba: arribaSeguro() });
    b.style.left = k.left + "px"; b.style.top = k.top + "px"; b.style.width = k.width + "px"; b.style.height = k.height + "px";
    b.style.setProperty("translate", "none", "important");
  }
  /* Una decisión que sale sola fuera de una reunión: el banner con Alma en su hueco, el título y de qué es. Tocarlo la abre
     en A; tocar fuera, deslizarlo hacia arriba o dejarlo BANNER_S segundos lo recoge al número de la isla. Sale una vez:
     queda vista y no vuelve a salir sola. */
  function banner(m) {
    quitarBanner(); estilo(); senalFuera();
    var vistos = guardado(K_VISTOS, []); if (vistos.indexOf(m.id) < 0) { vistos.push(m.id); guardar(K_VISTOS, vistos.slice(-80)); }
    var cara = m.cara || {}, b = d.createElement("button"); b.type = "button"; b.className = "sa-destino-banner"; b.setAttribute("data-al-paso", "blando");   // un aviso: se hunde al paso de Alma. Decisión 132 (docs/decisiones/132-alma-y-su-entorno.md)
    b.setAttribute("data-sa-hoja", "");
    var tit = cara.titulo || m.titulo || "Alma te pregunta algo", de = cara.de || "Decisión";
    b.setAttribute("aria-label", de + ": " + tit + ". Toca para decidir");
    var bt = d.createElement("span"); bt.className = "bt";
    var ti = d.createElement("span"); ti.className = "ti"; ti.textContent = tit; bt.appendChild(ti);
    var sm = d.createElement("small"); sm.textContent = de.length > 16 ? de : de + " · toca para decidir"; bt.appendChild(sm);
    var ch = d.createElement("span"); ch.className = "chev"; ch.setAttribute("aria-hidden", "true"); ch.textContent = "›";
    b.appendChild(bt); b.appendChild(ch);
    b.addEventListener("sa-roca", function (e) { if (e && e.stopPropagation) e.stopPropagation(); });   // tocar a Alma en su hueco es tocar el banner
    var y0 = null;
    b.addEventListener("pointerdown", function (e) { y0 = e.clientY; });
    b.addEventListener("pointerup", function (e) { var dy = y0 == null ? 0 : e.clientY - y0; y0 = null; if (dy < -24) { b.dataset.subio = "1"; recogerBanner(true); } });
    b.onclick = function () { if (b.dataset.subio || M.banner !== b) return; clearTimeout(M.bannerT); M.banner = null; salir(b); M.min = false; chip(); pintar(true); };   // A: la isla crece; el banner se va con su salida
    M.banner = b; montar(b, lugarAviso());
    clearTimeout(M.bannerT); M.bannerT = setTimeout(function () { if (M.banner === b) recogerBanner(false); }, ms(BANNER_S * 1000));
  }
  function quitarBanner() {
    clearTimeout(M.bannerT); var b = M.banner; M.banner = null; if (!b) return;
    var hu = b.querySelector("[data-sa-hueco]"); if (hu) hu.removeAttribute("data-sa-hueco"); b.remove();
    d.documentElement.classList.remove("sad-en-hora");
  }
  /* El banner vuelve a la isla y queda el número. calla: Juan lo apartó (tocar fuera, hacia arriba): nada sale solo un rato. */
  function recogerBanner(calla) {
    var b = M.banner; if (!b) return;
    clearTimeout(M.bannerT); M.banner = null; M.min = true;
    if (calla) guardar(K_CALLA, Date.now() + CALLA_MIN * 60000);
    salir(b);   // en la hora: sube hacia la isla y vuelve la hora; en la isla: se encoge a ella
    senal(); chip();
  }

  /* ── El momento (no molestar) ── */
  function momentoAhora(o) {
    var r = { conferencia: MO.conferencia, llamada: MO.llamada, reunion: false };
    try { r.reunion = !!(d.documentElement.hasAttribute && d.documentElement.hasAttribute("data-no-molestar")); } catch (e) {}
    for (var k in (o || {})) r[k] = o[k];
    return r;
  }
  /* La página cuenta lo que pasa: SADestino.momento({ conferencia }) o ({ llamada }). Al entrar a no molestar, el banner
     vuelve al número; al salir, la decisión que esperó puede salir (una sola, si nadie la vio todavía). */
  function momento(o) {
    var antes = noMolestar(momentoAhora());
    o = o || {};
    if ("conferencia" in o) MO.conferencia = !!o.conferencia;
    if ("llamada" in o) MO.llamada = !!o.llamada;
    var ahora = noMolestar(momentoAhora());
    if (ahora && M.banner) recogerBanner(false);
    if (antes && !ahora && !M.el && !M.banner && M.lista.length) poner([], false);
    return ahora;
  }
  function irDonde(m) {
    var dd = m.donde || null;
    if (dd && dd.t === "noti") { ver("noti", dd.id); return; }
    if (dd && dd.t === "pend") { abrir("pend", dd.id); return; }
    /* El correo del banco del Pago de tarjetas (apps-script/tarjetas.js, tarjDonde_): se abre en Gmail, aparte. */
    if (dd && dd.t === "correo" && /^[A-Za-z0-9]{6,40}$/.test(dd.id)) { try { w.open("https://mail.google.com/mail/u/0/#all/" + dd.id, "_blank"); } catch (e) {} return; }
    if (dd && dd.t === "conv") {
      try { if (w.AlmaConv && AlmaConv.abrir && AlmaConv.abrir("/alma/bandeja.html?p=" + encodeURIComponent(dd.id))) return; } catch (e) {}
      location.href = "/alma/inicio.html?conv=" + encodeURIComponent(dd.id); return;
    }
    var orb = (dd && dd.t === "orbita" && dd.id) || m.orbita;
    /* El mensaje entero va a SANav.chat: de ahí sale el pedido de verdad (SAChat.fijado.pedidoDe), no el título fijo del aviso
       («No se pudo»; Juan, 18-dic-2026). Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md) */
    if (orb && w.SANav && SANav.chat) { SANav.chat({ orbita: orb, mensaje: m }); return; }
    ver("noti", m.id);
  }
  function islaAvisa() { try { return !!(w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa()); } catch (e) { return false; } }
  function reabre() { if (!M.lista.length) return; revisar(); quitarBanner(); M.min = false; senalFuera(); chip(); M.lista = orden(M.lista); pintar(true); }
  /* La señal en la isla misma: el número junto a Los 4 (callado: ya salió como aviso; tocarlo la reabre).
     Decisión 198 (docs/decisiones/198-los-4-primero.md) */
  function senal() {
    if (!islaAvisa()) return;
    var n = M.lista.length, dec = M.lista.filter(esDecision).length; if (!n) { senalFuera(); return; }
    var texto = dec === n ? (n === 1 ? "1 decisión" : n + " decisiones") : n + " por atender";
    try { AlmaIsla.estado({ id: "mensajes-alma", quien: "Alma", texto: texto, cuantos: n, callado: true, decide: dec > 0, tocar: reabre }); } catch (e) {}
  }
  function senalFuera() { try { if (w.AlmaIsla && AlmaIsla.quitar) AlmaIsla.quitar("mensajes-alma"); } catch (e) {} }
  /* La señal junto a la isla (solo donde no hay isla): cuántos mensajes quedan; tocarla vuelve a abrir la ventanita. */
  function chip() {
    if (M.chip) { M.chip.remove(); M.chip = null; }
    if (!M.min || !M.lista.length) return;
    /* Si la isla de Alma ya dice «N mensajes por leer», la señal sobra: encima de la isla tapaba su texto (Decisión 092). */
    if (islaAvisa()) return;
    estilo(); var i = ancla(), c = d.createElement("button"); c.type = "button"; c.className = "sa-destino-chip";
    var n = M.lista.length; c.setAttribute("aria-label", (n === 1 ? "1 mensaje de Alma" : n + " mensajes de Alma") + ". Toca para verlo");
    c.appendChild(d.createElement("i")); c.appendChild(d.createTextNode(String(n)));
    c.style.top = (i.top + i.h / 2 - 16).toFixed(0) + "px"; c.style.left = Math.min(w.innerWidth - 60, i.x + i.w / 2 + 8).toFixed(0) + "px";
    c.onclick = reabre;
    (d.body || d.documentElement).appendChild(c); M.chip = c;
    animar(c, { transform: "scale(.3)", opacity: 0 }, { transform: "none", opacity: 1 }, 320);
  }
  /* Recoger la ventanita a la isla. min: queda el número (Minimizar, Ir a decidir); sin min: ya no queda nada que leer. */
  function recoger(min, luego) {
    var a = M.el; M.el = null; M.min = !!min;
    if (a) { var hu = a.querySelector("[data-sa-hueco]"); if (hu) hu.removeAttribute("data-sa-hueco"); }   // Alma vuelve a su lugar ya, no se va con ella a la isla
    var fin = function () { if (a) a.remove(); chip(); if (luego) luego(); };
    if (!a) { fin(); return; }
    animar(a, { transform: "none", opacity: 1, borderRadius: "30px" }, desdeIsla(a), 300, fin);
    if (min && M.lista.length) senal(); else senalFuera();
  }
  /* La única que cierra (responder, deslizar, Minimizar, hacia arriba, tocar fuera): se recoge a la isla, queda
     el número y nada sale solo durante CALLA_MIN minutos (salvo urgente). Nunca pinta la siguiente. */
  function cerrar(luego) {
    /* Lo informativo que Juan abrió al tocar su notificación ya se leyó: no suma al número de la isla (Decisión 117). */
    /* Mientras carga no se sabe si pide algo: no se marca leído hasta que el Hub lo diga (mensaje, abajo). */
    M.lista = M.lista.filter(function (x) { if (!x.tocado || pide(x)) return true; if (!x.fallo && !x.cargando) hub("mensaje_leido", { id: x.id }); return false; });
    guardar(K_CALLA, Date.now() + CALLA_MIN * 60000);
    recoger(M.lista.length > 0, luego);
  }
  function quitarDeLista(m) { M.lista = M.lista.filter(function (x) { return x.id !== m.id; }); }
  /* «Abrir la conversación» (y las demás ir): queda atendido y lleva a donde se resuelve. */
  function irYa(m) { hub("mensaje_leido", { id: m.id }); quitarDeLista(m); cerrar(function () { irDonde(m); }); }
  /* Leído en su chat (js/sa-chats.js): sale del número, igual que al cerrar la ventanita. Lo que pide algo sigue contando. */
  function leidoEnChat(id) {
    hub("mensaje_ver", { id: id }).then(function (r) {
      if (!r || !r.ok || !r.mensaje || r.mensaje.isla === "accion" || esDecision(r.mensaje)) return;
      hub("mensaje_leido", { id: id }); quitarDeLista({ id: id }); if (!M.el) chip(); if (!M.lista.length) senalFuera(); else if (M.min) senal();
    });
  }
  function leido(m) {
    hub("mensaje_leido", { id: m.id });
    quitarDeLista(m); cerrar();
  }
  /* Deslizar a la izquierda (Después): la única que pospone es mensajePosponer_ (apps-script/mensajes.js): vuelve mañana a las 8. */
  function posponer(m) {
    hub("mensaje_posponer", { id: m.id }).then(function (r) { if (r && r.ok) M.despues = r.para_despues || M.despues + 1; });
    M.despues++;
    quitarDeLista(m); cerrar();
  }
  /* A · B · C o la nota de voz: la única que responde es mensajeResponder_ (mensajes.js). Decisión 093 (docs/decisiones/093-para-despues-y-responder-desde-la-ventanita.md) */
  function hecho(m, r, como) {
    var a = M.el; if (!a) return;
    var zona = a.querySelector(".resp"); if (!zona) return; zona.innerHTML = "";
    var p = d.createElement("p"); p.className = "hecho"; p.textContent = "✓ Respondido" + (como ? " " + como : "") + (r && r.opcion ? " · " + r.opcion : "");
    if (r && r.texto && r.texto !== r.opcion) { var sm = d.createElement("small"); sm.textContent = "«" + r.texto.slice(0, 160) + (r.texto.length > 160 ? "…" : "") + "»"; p.appendChild(sm); }
    zona.appendChild(p);
    setTimeout(function () { if (M.el !== a) return; quitarDeLista(m); cerrar(); }, 1400);
  }
  function responder(m, i, b) {
    if (b) b.disabled = true;
    hub("mensaje_responder", { id: m.id, opcion: i }).then(function (r) {
      if (r && r.ok) { hecho(m, r); return; }
      if (b) b.disabled = false;
      var z = M.el && M.el.querySelector(".resp"), e = d.createElement("p"); e.className = "pista"; e.textContent = (r && r.error) || "No se pudo. ¿Otra vez?"; if (z) z.appendChild(e);
    });
  }
  /* Contestar con voz: el mismo grabador del cuadro de texto (SAComp.dictar, js/sa-compositor.js) con guardar: la nota de
     voz se guarda y es LA respuesta. Primer toque graba (punto rojo y tiempo); el segundo para y guarda. */
  function conComp(cb) {
    if (w.SAComp && w.SAComp.guarda) { cb(); return; }
    var yo = d.querySelector('script[src*="sa-destino.js"]'), base = yo ? yo.src.replace(/sa-destino\.js.*$/, "") : "/js/";
    var s = d.createElement("script"); s.src = base + "sa-compositor.js?v=2027-01-01-efectos"; s.onload = function () { if (w.SAComp) cb(); }; (d.head || d.documentElement).appendChild(s);
  }
  /* Tu propia versión, escrita: el mismo camino que la voz (mensaje_responder con texto). Un segundo toque la recoge.
     Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
  function tuVersion(m, caja) {
    var ya = caja.querySelector(".tuv"); if (ya) { ya.remove(); return; }
    var f = d.createElement("form"); f.className = "tuv";
    var ta = d.createElement("textarea"); ta.rows = 2; ta.maxLength = 600; ta.placeholder = "Escribe tu propia versión…"; ta.setAttribute("aria-label", "Tu propia versión");
    var ev = d.createElement("button"); ev.type = "submit"; ev.textContent = "Enviar"; f.appendChild(ta); f.appendChild(ev);
    f.onsubmit = function (e) {
      e.preventDefault(); var t = ta.value.trim(); if (!t) { ta.focus(); return; }
      ev.disabled = true;
      hub("mensaje_responder", { id: m.id, texto: t }).then(function (r) {
        if (r && r.ok) { hecho(m, r); return; }
        ev.disabled = false; var er = f.querySelector(".pista") || f.appendChild(d.createElement("p")); er.className = "pista"; er.textContent = (r && r.error) || "No se pudo. ¿Otra vez?";
      });
    };
    caja.insertBefore(f, caja.firstChild); if (M.el) colocar(M.el); try { ta.focus({ preventScroll: true }); f.scrollIntoView({ block: "nearest" }); } catch (e) {}
  }
  /* «Contestar con voz» es el Botón Record en píldora (js/sa-record.js), Decisión 159 (docs/decisiones/159-boton-record-unico.md): ícono + «Record», con su LED. Se
     carga junto a este archivo la primera vez; sin él queda el botón discreto de antes. */
  var recCb = [];
  function conRecord(cb) {
    if (w.SARecord) { cb(); return; }
    recCb.push(cb); if (recCb.length > 1) return;   // varios avisos a la vez: un solo pedido
    var yo = d.querySelector('script[src*="sa-destino.js"]'), base = yo ? yo.src.replace(/sa-destino\.js.*$/, "") : "/js/";
    var s = d.createElement("script"); s.src = base + "sa-record.js?v=2026-12-25-record";
    s.onload = function () { var l = recCb; recCb = []; if (w.SARecord) l.forEach(function (f) { try { f(); } catch (e) {} }); };
    s.onerror = function () { recCb = []; s.remove(); };
    (d.head || d.documentElement).appendChild(s);
  }
  function voz(m, bt, caja) {
    if (M.graba) { M.graba.parar(); return; }
    conComp(function () {
      /* en la píldora, el nombre que se oye sigue a lo que se ve (Record → Guardar → Guardando…) */
      var pil = bt.classList.contains("sar"), nombre = function (t, oir) { bt.lastChild.textContent = t; if (pil) { bt.setAttribute("aria-label", oir); bt.title = oir; } };
      var listo = function () { M.graba = null; bt.classList.remove("on"); caja.classList.remove("graba"); nombre(pil ? "Record" : "Contestar con voz", "Record: contestar con voz"); };
      M.graba = w.SAComp.dictar({ caja: caja,
        boton: pil ? bt : null,
        guardar: function (audio, mime) { nombre("Guardando…", "Guardando la respuesta de voz"); return hub("mensaje_responder", { id: m.id, audio: audio, mime: mime }); },
        onTexto: function (t, r) { hecho(m, r || { texto: t }, "con voz"); },
        onFin: listo }) || null;
      if (M.graba) { bt.classList.add("on"); caja.classList.add("graba"); nombre(pil ? "Guardar" : "Parar y guardar", "Guardar la respuesta de voz");
        try { caja.scrollIntoView({ block: "nearest" }); } catch (e) {} }   // en el teléfono la franja (tiempo y onda) quedaba bajo el borde
    });
  }
  /* De qué es (el título corto del aviso), debajo de la barra de arriba: en la barra, el medio es de la isla (la cámara). */
  function cabecera(m) { return (m && m.cara && m.cara.de) || (esDecision(m) ? "Decisión" : "Alma"); }
  /* «1 de 2»: una decisión a la vez. Tocarlo pasa a la siguiente (Juan la pidió: no sale sola). */
  function siguiente() { if (M.lista.length < 2) return; M.lista.push(M.lista.shift()); pintar(false); }
  /* Deslizar como en Correos (js/sa-deslizar.js, la regla única): derecha = Listo, izquierda = Después. Hacia arriba,
     desde la barra de arriba, se minimiza. */
  function deslizar(a, cual) {
    var x0 = 0, y0 = 0, dx = 0, dy = 0, va = false, G = w.SADeslizar;
    if (!G) return;
    a.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest("button,textarea,.asa,.sac-rec")) return; va = true; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; a.style.transition = "none"; });
    a.addEventListener("pointermove", function (e) { if (!va) return; dx = e.clientX - x0; dy = e.clientY - y0; if (Math.abs(dx) > Math.abs(dy)) { a.style.transform = "translateX(" + dx + "px) rotate(" + (dx / 40).toFixed(2) + "deg)"; a.style.opacity = String(Math.max(.35, 1 - Math.abs(dx) / 400)); } });
    var fin = function () {
      if (!va) return; va = false; var k = G.decidir(dx, Math.abs(dy) > Math.abs(dx) ? dy : 0);
      a.style.transition = "transform .28s ease, opacity .28s";
      if (k === "listo" || k === "despues") {
        a.style.transform = "translateX(" + (k === "listo" ? 120 : -120) + "%)"; a.style.opacity = "0";
        setTimeout(function () { a.style.transition = ""; a.style.transform = ""; a.style.opacity = ""; var m = cual(); if (!m) return; if (soloLee(m)) cerrar(); else if (k === "listo") leido(m); else posponer(m); }, 260);
      } else { a.style.transform = ""; a.style.opacity = ""; }
    };
    a.addEventListener("pointerup", fin); a.addEventListener("pointercancel", function () { va = false; a.style.transform = ""; a.style.opacity = ""; });
  }
  /* Juan tocó su notificación y no pide nada (o todavía no se sabe): se lee entera aquí mismo y solo se cierra. */
  function soloLee(m) { return !!(m && m.tocado && !pide(m)); }
  /* Pinta el primero de la lista. nace: sale de la isla (si no, cambia el contenido en su lugar).
     Jerarquía: la barra (Alma en su hueco · de qué es · Minimizar) → el título → UNA línea con lo que importa → (decisión)
     el problema, las opciones y por qué la recomendada → lo secundario. Sin rótulos en mayúsculas ni «Por qué te llega» genérico. */
  function pintar(nace) {
    var m = M.lista[0]; if (!m || !m.contexto) return;
    var lee = soloLee(m), hueso = m.cargando && !m.dice;   // hueso: la web no trae el texto; se ve su lugar mientras llega
    if (M.graba) { try { M.graba.cancelar(); } catch (e) {} M.graba = null; }
    estilo(); senalFuera();
    var vistos = guardado(K_VISTOS, []); if (vistos.indexOf(m.id) < 0) { vistos.push(m.id); guardar(K_VISTOS, vistos.slice(-80)); }
    var a = M.el, nuevo = !a;
    if (nuevo) { a = d.createElement("div"); M.el = a; a.className = "sa-aviso sa-destino-mensaje"; a.setAttribute("role", "dialog"); a.setAttribute("aria-label", "Mensaje de Alma"); a.setAttribute("data-sa-hoja", ""); }
    a.innerHTML = "";
    var c = m.contexto, cara = m.cara || {}, bt = botonesDe(m);
    var asa = d.createElement("div"); asa.className = "asa";
    /* El lugar fijo de Alma: la roca de sa-nav se sienta aquí (hojaConHueco) y no tapa nada de la ventanita. */
    var hu = d.createElement("div"); hu.className = "alma"; hu.setAttribute("data-sa-hueco", ALMA_HUECO); hu.setAttribute("aria-hidden", "true");
    var cab = d.createElement("div"); cab.className = "cab";   // empuja «1 de 2 ›» y Minimizar a la derecha
    var mn = boton("Minimizar", "min", function () { cerrar(); }); mn.setAttribute("aria-label", "Minimizar a la isla");
    asa.appendChild(hu); asa.appendChild(cab);
    if (M.lista.length > 1) { var pg = boton("1 de " + M.lista.length + " ›", "pag", siguiente); pg.setAttribute("aria-label", "Una de " + M.lista.length + ". Toca para ver la siguiente"); asa.appendChild(pg); }
    if (!lee) asa.appendChild(mn);   // lo que solo se lee se cierra con «Listo», abajo
    a.appendChild(asa); a.classList.toggle("lee", lee);
    var de = d.createElement("p"); de.className = "de"; de.textContent = cabecera(m); a.appendChild(de);
    /* deslizar hacia arriba desde la barra de arriba la recoge (como una hoja que vuelve a su lugar) */
    var y0 = null;
    asa.addEventListener("pointerdown", function (e) { if (e.target === mn) return; y0 = e.clientY; try { asa.setPointerCapture(e.pointerId); } catch (x) {} });
    asa.addEventListener("pointermove", function (e) { if (y0 == null) return; var dy = Math.min(0, e.clientY - y0); a.style.transform = "translateY(" + dy + "px)"; });
    var suelta = function (e) { if (y0 == null) return; var dy = e.clientY - y0; y0 = null; a.style.transform = ""; if (dy < -36) cerrar(); };
    asa.addEventListener("pointerup", suelta); asa.addEventListener("pointercancel", function () { y0 = null; a.style.transform = ""; });
    var tit = cara.titulo || m.titulo; if (tit) { var t = d.createElement("h3"); t.textContent = tit; a.appendChild(t); }
    var li = d.createElement("p"); li.className = "linea" + (lee ? " entera" : ""); li.textContent = (lee && m.texto) || cara.linea || c.pasaba; if (hueso) li.className = "sad-voz"; a.appendChild(li);
    if (hueso) { var hs = d.createElement("div"); hs.className = "hueso"; hs.setAttribute("aria-hidden", "true"); for (var hi = 0; hi < 3; hi++) hs.appendChild(d.createElement("i")); a.appendChild(hs); }
    if (lee && m.datos && m.datos.length) { var dl = d.createElement("ul"); dl.className = "datos"; m.datos.slice(0, 3).forEach(function (x) { var y = d.createElement("li"); y.textContent = x; dl.appendChild(y); }); a.appendChild(dl); }
    if (m.cargando) a.setAttribute("aria-busy", "true"); else a.removeAttribute("aria-busy");
    if (c.problema) { var pr = d.createElement("p"); pr.className = "prob"; pr.textContent = c.problema; a.appendChild(pr); }
    if (c.porque && c.porque !== c.pasaba) { var pq = d.createElement("p"); pq.className = "prob"; pq.textContent = c.porque; a.appendChild(pq); }
    var zr = d.createElement("div"); zr.className = "resp"; a.appendChild(zr);
    if (bt.opciones.length) {
      /* A · B · C: un grupo, todas del mismo tamaño y peso; la recomendada marcada (Decisión 091). Tocar una es tu respuesta. */
      var abc = d.createElement("div"); abc.className = "abc"; abc.setAttribute("role", "group"); abc.setAttribute("aria-label", "Tu respuesta");
      abc.style.setProperty("--n", "2");   // de dos en dos, con el texto entero; la última es «Tu propia versión» (tuya)
      bt.opciones.forEach(function (o, i) {
        var b = d.createElement("button"); b.type = "button"; if (o.rec) b.className = "rec";
        var l = d.createElement("b"); l.textContent = o.letra; var s = d.createElement("span"); s.textContent = o.texto; b.appendChild(l); b.appendChild(s);
        if (o.rec) { var em = d.createElement("em"); em.textContent = "Recomendada"; b.appendChild(em); }
        b.setAttribute("aria-label", "Opción " + o.letra + ": " + o.texto + (o.rec ? " (recomendada)" : ""));
        b.onclick = function () { if (o.ir) irYa(m); else if (o.despues) posponer(m); else responder(m, i, b); }; abc.appendChild(b);
      });
      if (bt.secundarios.indexOf("voz") >= 0) abc.appendChild(boton("Tu propia versión", "tuya", function () { tuVersion(m, vc); }));
      zr.appendChild(abc);
      if (c.porque_rec) { var pqr = d.createElement("p"); pqr.className = "porq"; pqr.textContent = "La recomiendo porque " + c.porque_rec.charAt(0).toLowerCase() + c.porque_rec.slice(1); zr.appendChild(pqr); }
      var sec = d.createElement("div"), vc = d.createElement("div"); sec.className = "sec"; vc.className = "vzc";
      if (bt.secundarios.indexOf("voz") >= 0) { var bv = d.createElement("button"); bv.type = "button"; bv.className = "vz"; bv.appendChild(d.createElement("i")); bv.appendChild(d.createTextNode("Contestar con voz")); bv.onclick = function () { voz(m, bv, vc); }; sec.appendChild(bv);
        conRecord(function () { var rb = w.SAPiezas.record({ tam: "pildora", etiqueta: "Record", aria: "Record: contestar con voz", clase: "vz" }); rb.onclick = function () { voz(m, rb, vc); }; if (bv.parentNode) bv.parentNode.replaceChild(rb, bv); }); }
      if (bt.secundarios.indexOf("ver") >= 0) sec.appendChild(boton("Ver todo", "ver", function () { cerrar(function () { irDonde(m); }); }));
      zr.appendChild(sec); zr.appendChild(vc);
    }
    if (lee) {
      if (m.fallo && m.dice) { var nf = d.createElement("p"); nf.className = "pista"; nf.textContent = m.fallo; zr.appendChild(nf); }
      var sl = d.createElement("div"); sl.className = "sec";
      if (m.fallo) sl.appendChild(boton("Intentar de nuevo", "ver", function () { mensaje(m.id, m.previo); }));
      else if (!m.cargando && (m.donde || m.orbita)) sl.appendChild(boton("Ver todo", "ver", function () { cerrar(function () { irDonde(m); }); }));
      sl.appendChild(boton("Listo", "ver", function () { cerrar(); }));
      zr.appendChild(sl);
    }
    a.setAttribute("aria-description", lee ? "Desliza a un lado para cerrarlo." : "Desliza a la derecha: listo. A la izquierda: para después.");
    if (nuevo) {
      (d.body || d.documentElement).appendChild(a); deslizar(a, function () { return M.lista[0]; });
      a.addEventListener("sa-roca", function (e) { if (e && e.stopPropagation) e.stopPropagation(); });   // tocar a Alma en su hueco: se queda ahí (no va al centro)
    }
    colocar(a); a.scrollTop = 0;
    if (nuevo || nace) animar(a, desdeIsla(a), { transform: "none", opacity: 1, borderRadius: "30px" }, 440);
  }
  /* Tocar fuera del banner lo recoge al número (y calla un rato: Juan lo apartó). */
  d.addEventListener("pointerdown", function (e) {
    if (M.banner && e.target && !M.banner.contains(e.target) && !(e.target.closest && e.target.closest(".isla4,.sa-destino-chip,#sa-nav-root"))) recogerBanner(true);
  }, true);
  /* Tocar fuera la esconde (Juan, 17-dic-2026: «no se pueden esconder»). La isla (su número) y Alma no cuentan como fuera. */
  d.addEventListener("pointerdown", function (e) {
    if (!M.el || !e.target || M.el.contains(e.target)) return;
    if (e.target.closest && e.target.closest(".isla4,.sa-destino-chip,#sa-nav-root")) return;
    cerrar();
  }, true);
  /* Los mensajes que llegan (del Hub). abre: Juan lo pidió (tocó la notificación o el número). Si no, sale sola solo una
     decisión que nunca salió y si Juan no escondió una hace poco (abreSola); lo demás queda en el número de la isla. */
  function poner(lista, abre) {
    var ya = {}; M.lista.forEach(function (x) { ya[x.id] = 1; });
    (lista || []).forEach(function (x) { if (pide(x) && !ya[x.id]) { M.lista.push(x); ya[x.id] = 1; } });
    M.lista = M.el && M.lista.length ? [M.lista[0]].concat(orden(M.lista.slice(1))) : orden(M.lista);   // la que Juan está leyendo no se mueve
    if (!M.lista.length) { senalFuera(); chip(); return; }
    if (M.el) { senalFuera(); return; }   // una ventanita a la vez: la abierta se queda
    if (M.banner && !abre) return;          // el banner que está fuera se queda; lo nuevo suma al número cuando se recoja
    var sola = abre ? M.lista[0] : abreSola(M.lista, { calladoHasta: guardado(K_CALLA, 0), vistos: guardado(K_VISTOS, []).reduce(function (o, id) { o[id] = 1; return o; }, {}) });
    /* La forma (Decisión 103): A si Juan la pidió, el número en una reunión o si no hay decisión que salga, B si sale sola. */
    var f = forma(sola, momentoAhora({ tocado: !!abre, sola: !!sola }));
    if (f === "pildora") { M.min = true; senal(); chip(); return; }
    M.lista = [sola].concat(M.lista.filter(function (x) { return x !== sola; }));
    M.min = false; chip();
    if (f === "banner") { banner(sola); return; }
    quitarBanner(); pintar(true);
  }
  /* TOCAR UN AVISO LO ENSEÑA YA (Juan, 22-dic-2026: «si hacemos tap en esa notificación, realmente nada pasa… se tarda
     demasiado en cargar, no carga en automático lo que deberíamos de ver, que es la notificación»). La ventanita sale en el
     mismo toque: con lo que ya decía la notificación (previo: { titulo, texto, lineas }, lo manda la app) o, sin eso, con
     el lugar del texto ya dibujado; el Hub la completa después (opciones, «Ver todo»). Si no pide nada, se lee aquí entera: tocar su
     notificación es pedirla, así que la regla de la isla (Decisión 117) no la esconde.
     Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md) */
  function ponerTocado(m) {
    M.lista = M.lista.filter(function (x) { return x.id !== m.id; }); M.lista.unshift(m);
    quitarBanner(); M.min = false; chip(); pintar(!M.el);
  }
  function mensaje(id, previo) {
    var p = previo && typeof previo === "object" ? previo : {}, tx = String(p.texto || "").slice(0, 1000), ti = String(p.titulo || "").slice(0, 80);
    var m = { id: id, tocado: true, cargando: true, dice: !!tx, previo: previo, texto: tx || "Abriendo tu aviso…", contexto: { pasaba: tx || "Abriendo tu aviso…" }, cara: { de: "Alma", titulo: ti },
      datos: (Array.isArray(p.lineas) ? p.lineas : []).slice(0, 3).map(String) };
    ponerTocado(m);
    hub("mensaje_ver", { id: id }).then(function (r) {
      /* Puede no ser ya la primera (tocó dos seguidas) ni estar (la cerró): se completa donde esté y se pinta solo si es la de encima. */
      var i = M.lista.indexOf(m), encima = i === 0 && !!M.el, x = r && r.ok && r.mensaje;
      m.cargando = false;
      if (x) {
        x.tocado = true; x.dice = true;
        if (i >= 0) { M.lista[i] = x; M.lista = M.lista.filter(function (y) { return y === x || y.id !== x.id; }); if (encima) pintar(false); }
        else if (pide(x)) poner([x], false);              // la cerró antes de ver que pedía algo: queda en el número
        else if (tx) hub("mensaje_leido", { id: x.id });   // sin el texto en pantalla, no lo vio: no se marca leído
        return;
      }
      if (i < 0) return;
      if (r && r.ok) {                                    // ya no está guardado
        if (tx) { if (encima) pintar(false); return; }    // lo que decía la notificación basta
        M.lista.splice(i, 1); if (encima) recoger(M.lista.length > 0, function () { ver("noti", id); });
        return;
      }
      if (!ses() || /^(usuario|sesi[oó]n|session)$/i.test(String((r && r.error) || ""))) { M.lista.splice(i, 1); if (encima) recoger(M.lista.length > 0); alEntrar("noti", id, previo); return; }
      m.fallo = r && r.error === "red" ? "Sin conexión. Revisa tu internet e intenta de nuevo." : "No pude traer este aviso completo. Intenta de nuevo en un momento.";
      if (!tx) m.texto = m.fallo;
      m.dice = true; if (encima) pintar(false);
    });
  }
  /* Sin sesión no hay aviso que traer: se le dice y se abre solo en cuanto entre (hasta 10 min). */
  function alEntrar(t, id, previo) {
    var antes = JSON.stringify(ses() || ""), n = 600;
    aviso("Entra otra vez para ver tu aviso", "Se abre solo en cuanto entres.");
    clearInterval(M.entra);
    M.entra = setInterval(function () {
      var s = ses(); if (s && JSON.stringify(s) !== antes) { clearInterval(M.entra); abrir(t, id, previo); return; }
      if (--n < 0) clearInterval(M.entra);
    }, 1000);
  }

  /* MIENTRAS JUAN REVISA UN AVISO, NADIE LE HABLA ENCIMA (Juan, 22-dic-2026: «deberíamos ponerle mute a las notificaciones de
     voz mientras la persona está revisando esa notificación»). La página sabe si sigue ahí: la ventanita, una hoja o el chat
     (body.san-hoja; html.san-ocupada no sirve: también es una llamada minimizada) o Conversaciones (html.conv-dentro). Se lo dice a la app cada 8 s y al terminar; los avisos hablados
     esperan en su fila (alma-app, MomentoAviso.revisando). Si la página muere, la app deja de oírla y sigue sola.
     Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md) */
  var RV = { t: 0, desde: 0, visto: 0, ult: 0, sigue: false }, RV_LATE = 8000, RV_ABRE = 20000, RV_TOPE = 600000, RV_NADA = 2500;
  function rvApp(on) { try { w.webkit.messageHandlers.alma.postMessage({ accion: "aviso", que: "revisando", on: on }); } catch (e) {} }
  function rvAbierto() { var c = d.documentElement.classList; return !!M.el || c.contains("conv-dentro") || !!(d.body && d.body.classList.contains("san-hoja")); }
  /* ¿Sigue revisando? o: { abierto, visto, ms, nada }: ms desde el toque; nada, los ms que lleva sin nada abierto («Ver todo» cierra
     la ventanita un momento antes de que salga su hoja: eso no es terminar). Pura: la prueba .github/notif-ajustes.js. */
  function rvSigue(o) { return o.ms < RV_TOPE && (o.abierto || (o.visto ? o.nada < RV_NADA : o.ms < RV_ABRE)); }
  function revisar() {
    clearInterval(RV.t); RV.desde = RV.ult = Date.now(); RV.visto = 0; RV.sigue = true; rvApp(true);
    RV.t = setInterval(function () {
      var a = Date.now(), ab = !d.hidden && rvAbierto();
      if (!rvSigue({ abierto: ab, visto: !!RV.visto, ms: a - RV.desde, nada: a - RV.visto })) { clearInterval(RV.t); RV.sigue = d.hidden; rvApp(false); return; }   // RV.sigue: salió de Alma a medio leer
      if (ab) RV.visto = a;
      if (a - RV.ult >= RV_LATE) { RV.ult = a; rvApp(true); }
    }, 500);
    return true;
  }
  function sinLeer() {
    hub("mensajes_sin_leer").then(function (r) {
      if (!(r && r.ok)) return;
      M.despues = r.para_despues || 0;
      /* lo que ya se leyó en otro lado deja de contar */
      var hay = {}; (r.mensajes || []).forEach(function (x) { hay[x.id] = 1; });
      if (!M.el) M.lista = M.lista.filter(function (x) { return hay[x.id]; });
      poner(r.mensajes || [], false);
    });
  }
  w.addEventListener("resize", function () { if (M.el) colocar(M.el); if (M.banner) revisarPronto(); if (M.chip) chip(); });


  /* t: "pend" | "noti"; id: el de la tarjeta o "" para la lista; previo: lo que decía la notificación (mensaje). */
  function abrir(t, id, previo, directo) {
    if (!TIPOS[t]) return false;
    id = RE.test(String(id || "")) ? String(id) : "";
    /* Tocar un aviso abre el chat de su tema (js/sa-chats.js), que en una página recién abierta todavía no cargó. Lo que no es un
       tema guardado, y a quien no es el administrador principal, lo de siempre (directo). Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md) */
    if (id && !directo && !w.SAChats && d.readyState === "loading") { d.addEventListener("DOMContentLoaded", function () { abrir(t, id, previo); }); return true; }
    inicio(); revisar();
    /* La notificación del Resumen de la isla abre su tarjeta, con sus renglones y botones (js/resumen-isla.js). Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md) */
    if (t === "noti" && /^av:resumen-/.test(id)) { w.SAResumenPedido = id; if (w.ResumenIsla) ResumenIsla.deAviso(id); return true; }
    if (id && !directo && w.SAChats && SAChats.deAviso(t, id, previo, function () { abrir(t, id, previo, true); }, function () { if (t === "noti" && /^av:/.test(id)) leidoEnChat(id); })) return true;
    if (t === "noti" && /^(av:|pd)/.test(id)) { mensaje(id, previo); return true; }
    ver(t, id);   // la tarjeta sale ya; si resultó resuelta, se dice encima (antes se esperaba al Hub para abrir)
    if (t !== "pend" || !id) return true;
    hub("pendiente_estado", { id: id }).then(function (r) {
      if (r && r.ok && r.estado && r.estado !== "abierto")
        aviso("Ya está resuelto", r.estado === "no_existe" ? "Esa tarjeta ya no está en el Centro de mando." : (r.motivo || (r.estado === "vencido" ? "Venció sin respuesta." : "Alguien ya la resolvió.")));
    });
    return true;
  }
  /* ?ver=pend:<id> · ?ver=noti:<id> · ?ver=pend · ?ver=noti */
  function deUrl() {
    var fue = false;
    try {
      var q = new URLSearchParams(location.search), v = q.get("ver") || "";
      var m = /^(pend|noti)(?::(.{1,120}))?$/.exec(v);
      if (m) {
        q.delete("ver"); history.replaceState(history.state, "", location.pathname + (String(q) ? "?" + q : "") + location.hash);
        fue = true; abrir(m[1], m[2] || "");
      }
    } catch (e) {}
    /* Sin destino en la dirección: el mensaje sin leer aparece al abrir (con la sesión ya cargada). */
    if (!fue) setTimeout(sinLeer, 2500);
  }
  /* Al volver a la app (estaba en segundo plano): otra vez, por si llegó uno mientras tanto. */
  d.addEventListener("visibilitychange", function () { if (d.hidden) return; if (RV.sigue && rvAbierto()) revisar(); setTimeout(sinLeer, 1200); });
  w.SADestino = { abrir: abrir, inicio: inicio, mensaje: mensaje, revisar: revisar, sinLeer: sinLeer, momento: momento, reglas: { abreSola: abreSola, botonesDe: botonesDe, pide: pide, marco: marco, marcoBanner: marcoBanner, forma: forma, noMolestar: noMolestar, orden: orden, rvSigue: rvSigue, CALLA_MIN: CALLA_MIN, ALMA_TAM: ALMA_TAM } };
  /* Con destino en la dirección no se espera a que termine de cargar la página: el aviso sale lo primero. */
  if (d.readyState === "complete") setTimeout(deUrl, 0);
  else if (d.body && /[?&]ver=/.test(w.location ? w.location.search : "")) deUrl();
  else w.addEventListener("load", deUrl);
})(window, document);

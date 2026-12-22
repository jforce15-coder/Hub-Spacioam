/* ── Lo que pienso (Juan, 4-dic-2026) ─────────────────────────────────────────────────────────────────────────────────
   Juan, 4-dic-2026: «lo primero que deberíamos de haber es todos los procesos que están en proceso y los que ya tienen un
   resultado […] que aparezca ahí fácilmente como un ítem, al hacer clic, aparece toda la información, sólo la información
   […] no quiero que pongamos audio a menos que el usuario selecciona que quiero escucharlo».
   Dos fases (Juan, 8-dic-2026: «La pantalla de Hear My Thoughts tiene 2 fases»):
   · Fase 1, la librería de las órbitas. La nubecita «Escucha lo que pienso» asoma arriba de la roca del inicio cuando hay
     pedidos en órbita (AlmaPiensa.nube); al tocarla, la lista: «En proceso» (los 5 más recientes) y «Con resultado» (los 3
     últimos; el límite lo pone apps-script/piensa.js), y dos atajos (Pruebas · Necesita tu decisión).
     Al elegir uno (o un pedido en órbita) se abre el detalle: la roca de quien lo hace (Alma o Claudio, con su halo), el
     resumen, lo que pediste, el resultado y qué falta. Si está EN PROCESO, quien lo hace empieza a narrar solo (Juan:
     «debería empezar a narrar el proceso: un resumen de títulos … describe los últimos 5 … y se queda en el último que está
     en proceso»): los títulos de sus últimos pasos, uno por uno, escritos y dichos, y se queda en el de ahora (narrar).
     Si ya terminó, no suena nada hasta que tocas «Narrar». Abajo, siempre: «Narrar» (o «Narrar otra vez») y «Conversar».
   · Fase 2, Conversar: la vista de chat (burbujas, «Pregúntame lo que quieras de esto», micrófono, campo y Enviar; la barra
     es la pieza única SAPregunta, js/sa-pregunta.js). Una orden de cerrar («Descartar. Ya se resolvió») la hace el Hub de
     verdad y lo confirma (piensaCerrar_).
   · Una sola roca (Juan, 7-dic-2026: «hay dos botones rocas y solo debe haber uno»): arriba no se dibuja otra; .ap-roca es
     el HUECO (data-sa-hueco) donde se pone la roca viva del inicio (js/sa-nav.js, huecoDe). Un toque a ella narra el
     pedido otra vez (evento «sa-roca»).
   · La nube «Escucha lo que pienso» (Juan, 7-dic-2026: «no iba a ser un botón, sino una nubecita, una nube como
     semi-caricaturesca, que adentro diga escucha lo que pienso. Y al presionarla vemos todos los procesos») vive solo en el
     inicio, arriba de la roca. Dentro del pedido ya no va (8-dic-2026: ocupaba el lugar de «Narrar» y Juan lo perdió).
   Datos: el Hub, acción de sesión `pedidoPensamientos` (apps-script/piensa.js, solo el administrador principal).
   Con reducir movimiento: sin nubes que se mueven ni resortes, solo fundidos. */
(function (w, d) {
  "use strict";
  var RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var $ = function (s, r) { return (r || d).querySelector(s); };
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hace(ts) { if (!ts) return ""; var m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? "ahora" : m < 60 ? "hace " + m + " min" : m < 1440 ? "hace " + Math.round(m / 60) + " h" : "hace " + Math.round(m / 1440) + " d"; }
  function nombre(q) { return q === "claudio" ? "Claudio" : "Alma"; }

  /* La piel de Escucha lo que pienso, una sola fuente (Hub, chat de voz, 17-dic-2026): el velo sobre el atardecer, la
     burbuja de vidrio claro de Alma, la oscura tuya, su cabecera, su texto y las nubes. El chat de voz de la llamada
     (js/alma-chatvoz.js) arma sus burbujas con esto mismo (AlmaPiensa.piel): nadie copia los colores. */
  var PIEL = {
    velo: "background:linear-gradient(180deg,rgba(60,42,44,.28),rgba(60,42,44,.12) 40%,rgba(60,42,44,.34));-webkit-backdrop-filter:blur(26px) saturate(1.25);backdrop-filter:blur(26px) saturate(1.25)",
    burbuja: "box-sizing:border-box;padding:14px 16px 15px;border-radius:22px;color:#3E3F3F;box-shadow:0 24px 50px -28px rgba(50,30,30,.55),inset 0 0 0 .5px rgba(255,255,255,.7)",
    claro: "background:rgba(250,248,246,.8);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4)",
    /* sin vidrio (un hilo largo de burbujas no aguanta un blur en cada una en el iPhone): el mismo tono, más tupido */
    claroLiviano: "background:rgba(250,248,246,.9)",
    yo: "background:rgba(62,63,63,.82);color:#FFFDFB",
    cabeza: "display:flex;align-items:center;gap:8px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867",
    punto: "width:14px;height:14px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.8)",
    texto: "margin:6px 0 0;font:500 15px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F;min-height:1.5em",
    cursor: "display:inline-block;width:2px;height:1em;margin-left:2px;vertical-align:-2px;background:#B3553E",
    nube: "position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,250,246,.55) 45%,rgba(255,250,246,0) 100%);will-change:transform"
  };
  var CSS = [
    ".ap{position:fixed;inset:0;z-index:2147483100;color:#FFFDFB;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;opacity:0;pointer-events:none;transition:opacity .5s ease;overflow:hidden}",
    ".ap.on{opacity:1;pointer-events:auto}",
    /* el fondo es el del inicio (detrás), más velado: estamos dentro de su cabeza */
    ".ap-velo{position:absolute;inset:0;" + PIEL.velo + "}",
    ".ap-x{position:absolute;left:max(16px,env(safe-area-inset-left));top:max(14px,calc(env(safe-area-inset-top) + 6px));z-index:6;width:40px;height:40px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#FFFDFB;background:rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35)}",
    ".ap-x::after{content:'';position:absolute;inset:-2px;border-radius:50%}",
    ".ap-parar{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(14px,calc(env(safe-area-inset-top) + 6px));z-index:6;height:40px;border:0;border-radius:20px;padding:0 16px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#FFFDFB;background:rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35);cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s}",
    ".ap.oye .ap-parar{opacity:1;pointer-events:auto}",
    /* la roca de quien lo hace: arriba; al escuchar sube y se achica */
    ".ap-roca{position:absolute;left:50%;top:calc(max(14px,env(safe-area-inset-top)) + 70px);z-index:4;width:140px;height:140px;transform:translateX(-50%);transition:transform 1.1s cubic-bezier(.3,1.1,.5,1),top 1.1s cubic-bezier(.3,1.1,.5,1)}",
    ".ap.oye .ap-roca{top:calc(max(14px,env(safe-area-inset-top)) + 2px);transform:translateX(-50%) scale(.46)}",
    ".ap-est{position:absolute;left:0;right:0;top:calc(max(14px,env(safe-area-inset-top)) + 228px);bottom:0;z-index:4;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 28px calc(env(safe-area-inset-bottom) + 28px);transition:opacity .6s ease,transform .8s ease}",
    ".ap.oye .ap-est{opacity:0;transform:translateY(16px);pointer-events:none}",
    ".ap-quien{font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:rgba(255,253,251,.86)}",
    ".ap-tit{margin:12px 0 0;font:400 30px/1.12 Valky,Georgia,serif;color:#FFFDFB;text-wrap:balance}",
    ".ap-meta{margin-top:10px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,253,251,.7)}",
    ".ap-res{margin:20px 0 0;max-width:340px;font:500 15px/1.55 Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.94);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}",
    ".ap-pie{margin-top:auto;width:100%;max-width:360px;display:flex;flex-direction:column;align-items:center;gap:14px}",
    ".ap-oir{width:100%;min-height:54px;border:0;border-radius:27px;display:flex;align-items:center;justify-content:center;gap:10px;font:600 16px Montserrat,system-ui,sans-serif;color:#3E3F3F;background:rgba(250,248,246,.94);box-shadow:0 18px 40px -22px rgba(40,25,25,.5);cursor:pointer;transition:scale .3s cubic-bezier(.3,1.35,.55,1)}",
    ".ap-oir:active{scale:.96}.ap-oir[disabled]{opacity:.55;cursor:default}",
    /* las nubes: capas detrás y delante de las burbujas */
    ".ap-nubes{position:absolute;inset:-20%;pointer-events:none;opacity:0;transition:opacity 1.6s ease}",
    ".ap.oye .ap-nubes{opacity:1}",
    ".ap-nubes.atras{z-index:2}.ap-nubes.medio{z-index:3}.ap-nubes.delante{z-index:5}",
    ".ap-nube{" + PIEL.nube + "}",
    ".ap-nubes.atras .ap-nube{filter:blur(18px);opacity:.55}.ap-nubes.medio .ap-nube{filter:blur(10px);opacity:.42}.ap-nubes.delante .ap-nube{filter:blur(30px);opacity:.5}",
    "@keyframes ap-deriva{0%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(var(--dx),var(--dy),0) scale(var(--ds))}100%{transform:translate3d(0,0,0) scale(1)}}",
    ".ap.oye .ap-nube{animation:ap-deriva var(--t) ease-in-out infinite}",
    /* la niebla se espesa al cortarse */
    ".ap-niebla{position:absolute;inset:0;z-index:7;pointer-events:none;background:radial-gradient(120% 80% at 50% 55%,rgba(255,252,249,.0),rgba(255,252,249,.0));opacity:0;transition:opacity 1.2s ease}",
    ".ap.corta .ap-niebla{opacity:1;background:radial-gradient(120% 80% at 50% 55%,rgba(255,252,249,.92),rgba(246,236,230,.85))}",
    /* las burbujas: una pila como las notificaciones del iPhone */
    ".ap-pila{position:absolute;left:0;right:0;z-index:4;top:calc(max(14px,env(safe-area-inset-top)) + 96px);bottom:calc(env(safe-area-inset-bottom) + 24px);padding:0 16px;pointer-events:none}",
    ".ap.abierta .ap-pila{overflow:auto;pointer-events:auto;-webkit-overflow-scrolling:touch}",
    ".ap-b{position:absolute;left:16px;right:16px;bottom:34%;max-width:520px;margin:0 auto;" + PIEL.burbuja + ";" + PIEL.claro + ";transform-origin:50% 100%;",
    "transition:transform .75s cubic-bezier(.3,1.2,.5,1),opacity .6s ease,filter .6s ease;opacity:0;transform:translateY(46px) scale(.94);filter:blur(6px)}",
    ".ap-b.k0{opacity:1;transform:none;filter:none}",
    /* como las notificaciones del iPhone: las anteriores se pliegan detrás, del alto de la nueva, y asoman abajo */
    ".ap-b.k1{opacity:.7;transform:translateY(11px) scale(.94);filter:blur(.4px);overflow:hidden}.ap-b.k2{opacity:.42;transform:translateY(21px) scale(.88);filter:blur(.8px);overflow:hidden}",
    ".ap-b.k3,.ap-b.k4{opacity:0;transform:translateY(28px) scale(.82);filter:blur(2px);overflow:hidden}",
    ".ap-b.k1 .ap-bx,.ap-b.k2 .ap-bx{visibility:hidden}",
    /* abierta (acordeón): todas en lista, de la primera a la última */
    ".ap.abierta .ap-b{position:relative;left:auto;right:auto;bottom:auto;margin:0 auto 10px;opacity:1;transform:none;filter:none;height:auto!important}",
    ".ap.abierta .ap-b .ap-bx{visibility:visible}",
    ".ap-bh{" + PIEL.cabeza + "}",
    ".ap-bh i{" + PIEL.punto + ";background:var(--ap-halo)}",
    ".ap-bt{" + PIEL.texto + "}",
    ".ap-bt .cur{" + PIEL.cursor + ";animation:ap-cur 1s steps(2) infinite}",
    "@keyframes ap-cur{50%{opacity:0}}",
    ".ap-esc{display:inline-flex;gap:5px;padding:8px 2px 2px}.ap-esc i{width:7px;height:7px;border-radius:50%;background:#B9B0A8;animation:ap-esc 1.2s ease-in-out infinite}.ap-esc i:nth-child(2){animation-delay:.18s}.ap-esc i:nth-child(3){animation-delay:.36s}",
    "@keyframes ap-esc{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}",
    ".ap-img{margin:12px 0 0;border-radius:16px;overflow:hidden;background:#EFEAE4;opacity:0;filter:blur(22px) saturate(.5);transform:scale(.97);transition:opacity 2.4s ease,filter 2.8s cubic-bezier(.2,.7,.2,1),transform 2.8s cubic-bezier(.2,.7,.2,1)}",
    ".ap-img.ve{opacity:1;filter:none;transform:none}.ap-img img{display:block;width:100%;max-height:34vh;object-fit:cover;object-position:top}",
    ".ap-fin{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:6;display:none;justify-content:center;gap:10px;padding:0 16px}",
    ".ap.abierta .ap-fin{display:flex}.ap.abierta .ap-pila{bottom:calc(env(safe-area-inset-bottom) + 96px)}",
    ".ap-fin button{min-height:48px;border:0;border-radius:24px;padding:0 20px;font:600 14px Montserrat,system-ui,sans-serif;color:#3E3F3F;background:rgba(250,248,246,.94);cursor:pointer}",
    /* hablarlo: la conversación en lista sobre las nubes, abajo el micrófono, preguntas de ejemplo y Sí · No */
    ".ap.habla .ap-pila{overflow:auto;pointer-events:auto;bottom:calc(env(safe-area-inset-bottom) + 130px);-webkit-overflow-scrolling:touch}",
    ".ap.habla .ap-b{position:relative;left:auto;right:auto;bottom:auto;margin:0 auto 10px;opacity:1;transform:none;filter:none;height:auto!important}",
    ".ap.habla .ap-b .ap-bx{visibility:visible}",
    ".ap-b.yo{margin-right:0!important;margin-left:18%!important;width:auto;" + PIEL.yo + "}.ap-b.yo .ap-bt{color:#FFFDFB}.ap-b.yo .ap-bh{color:rgba(255,253,251,.7);justify-content:flex-end}.ap-b.yo .ap-bh i{display:none}",
    ".ap.habla .ap-tu{display:flex}",
    ".ap-tu{display:none;position:absolute;left:0;right:0;bottom:0;z-index:6;flex-direction:column;align-items:center;padding:12px 16px calc(env(safe-area-inset-bottom) + 18px)}",
    "@media (prefers-reduced-motion:reduce){.ap-b,.ap-roca,.ap-est,.ap-img{transition-duration:.01s!important}.ap.oye .ap-nube{animation:none}}"
  ].join("\n");

  function nubes(capa, n, k) {
    for (var i = 0; i < n; i++) {
      var c = el("span", "ap-nube"), t = 22 + ((i * 7 + k * 5) % 14), sz = (k === 3 ? 340 : 240) + ((i * 53 + k * 31) % 220);
      c.style.cssText = "width:" + sz + "px;height:" + Math.round(sz * .62) + "px;left:" + ((i * 37 + k * 19) % 100) + "%;top:" + ((i * 29 + k * 23) % 100) + "%;margin:-" + Math.round(sz / 2) + "px 0 0 -" + Math.round(sz / 2) + "px;" +
        "--dx:" + (i % 2 ? "" : "-") + (30 + (i * 13) % 50) + "px;--dy:" + (i % 3 ? "-" : "") + (14 + (i * 11) % 30) + "px;--ds:" + (1 + ((i % 3) - 1) * .08) + ";--t:" + t + "s;animation-delay:-" + (i * 3) + "s";
      capa.appendChild(c);
    }
  }
  function haloDe(q) { try { return w.SANav && SANav.halo ? SANav.halo(q === "claudio" ? "claudio" : "alma") : ""; } catch (e) { return ""; } }
  /* Se dice y se escribe CON LA VOZ QUE SUENA (Juan, 8-dic-2026; Decisión 019 (docs/decisiones/019-narrar-con-la-voz.md)):
     SAPrueba.narrar (js/sa-prueba.js) es la única pieza que narra; esto solo pone dónde se escribe. o: { bx: la burbuja (con
     sus puntitos de «escribiendo…» hasta que la voz suena) | en: el elemento donde se escribe; texto: lo que se escribe si no
     es lo mismo que se dice; empieza(): cuando la voz empieza a sonar }. Sin o, solo se dice. Si la cortas, queda la frase
     entera. */
  function conVoz(dicho, q, o) {
    o = o || {}; var escrito = o.texto != null ? String(o.texto) : dicho, pt = o.en || null, tx = null, cur = null, ult = 0;
    var escribe = o.bx || o.en ? function (parcial, fin) {
      if (!tx) { if (o.bx) { o.bx.innerHTML = ""; pt = el("p", "ap-bt"); o.bx.appendChild(pt); } else pt.textContent = ""; tx = d.createTextNode(""); cur = el("span", "cur"); pt.appendChild(tx); pt.appendChild(cur); }
      tx.nodeValue = parcial; if (fin && cur.parentNode) cur.remove();
      if (o.bx && (fin || parcial.length - ult >= 24)) { ult = parcial.length; apilar(); }
    } : null;
    var N = w.SAPrueba && SAPrueba.narrar;
    if (!N) { if (o.empieza) o.empieza(); if (escribe) escribe(escrito, true); return espera(Math.min(9000, 900 + dicho.length * 55)); }
    return Promise.resolve(N(dicho, { quien: q, texto: escrito, escribir: escribe, empieza: o.empieza, entero: RM })).catch(function () {});
  }
  function callar() { var v = w.SAPrueba && SAPrueba.voz; try { if (v && v.callar) v.callar(); } catch (e) {} }
  function apilar() {
    if (A.root.classList.contains("habla")) return;   // hablarlo: la conversación va en lista
    var bs = A.root.querySelectorAll(".ap-b"), n = bs.length;
    var h = n ? bs[n - 1].scrollHeight : 0;
    Array.prototype.forEach.call(bs, function (b, i) { var k = Math.min(4, n - 1 - i); b.className = "ap-b k" + k; b.style.height = k ? h + "px" : ""; });
  }
  function burbuja(q, ts) {
    var b = el("div", "ap-b"), h = el("div", "ap-bh"); h.appendChild(el("i")); h.appendChild(el("span", "", nombre(q) + (ts ? " · " + hace(ts) : " · ahora")));
    var bx = el("div", "ap-bx"); b.appendChild(h); b.appendChild(bx); $(".ap-pila", A.root).appendChild(b);
    void b.offsetWidth; apilar(); return bx;
  }
  function escuchar() {
    var x = A.dato || {}, L = (x.pensamientos || []).slice(-5), q = x.quien === "claudio" ? "claudio" : "alma", r = A.root, n = ++A.corre;
    if (!L.length) return;
    callar(); r.classList.remove("abierta", "corta"); $(".ap-pila", r).innerHTML = ""; r.classList.add("oye");
    var vivo = function () { return n === A.corre && r.classList.contains("on"); };
    var cadena = espera(RM ? 200 : 1100);
    L.forEach(function (p, k) {
      cadena = cadena.then(function () {
        if (!vivo()) return;
        var bx = burbuja(q, p.ts), esc = el("div", "ap-esc"); esc.innerHTML = "<i></i><i></i><i></i>"; bx.appendChild(esc);
        return espera(RM ? 300 : 1100 + (k ? 400 : 0)).then(function () {
          if (!vivo()) return;
          return conVoz((k ? "Mmm… " : "") + p.texto, q, { bx: bx }).then(function () {
            if (!vivo() || !p.img || !p.img.src) return;
            var f = el("div", "ap-img"), im = el("img"); im.src = p.img.src; im.alt = p.img.alt || ""; f.appendChild(im); bx.appendChild(f);
            void f.offsetWidth; f.classList.add("ve"); im.onload = apilar; setTimeout(apilar, 60);
            return Promise.all([conVoz(p.img.narra || p.img.alt || "Mira, así se ve.", q), espera(RM ? 300 : 2600)]);
          }).then(function () { return vivo() ? espera(RM ? 200 : 650) : null; });
        });
      });
    });
    cadena.then(function () {
      if (!vivo()) return;
      if (x.en_curso !== false) {
        /* sigue pensando: la última se queda escribiendo… y se corta */
        var bx = burbuja(q, 0), esc = el("div", "ap-esc"); esc.innerHTML = "<i></i><i></i><i></i>"; bx.appendChild(esc);
        return espera(RM ? 600 : 2600).then(function () {
          if (!vivo()) return; r.classList.add("corta");
          return espera(RM ? 300 : 1300).then(function () { if (vivo()) parar(true); });
        });
      }
      r.classList.add("abierta"); var pila = $(".ap-pila", r); pila.scrollTop = pila.scrollHeight;
    });
  }
  function parar(volver) {
    A.corre++; callar();
    if (!A.root) return;
    A.root.classList.remove("oye", "abierta", "habla", "nota");
    setTimeout(function () { if (A.root) { A.root.classList.remove("corta"); $(".ap-pila", A.root).innerHTML = ""; } }, 500);
  }
  function bajar() { var p = A.root && $(".ap-pila", A.root); if (p) p.scrollTop = p.scrollHeight; }
  /* una burbuja de quien lo pide: escribiendo…, y luego lo dice con su voz mientras se escribe */
  function dicho(q, tx, n) {
    var bx = burbuja(q, 0), esc = el("div", "ap-esc"); esc.innerHTML = "<i></i><i></i><i></i>"; bx.appendChild(esc); bajar();
    return espera(RM ? 200 : 850).then(function () {
      if (n !== A.corre) { bx.parentNode.remove(); return; }
      return conVoz(tx, q, { bx: bx });
    }).then(bajar);
  }
  function yoDije(tx) {
    var b = el("div", "ap-b yo"), h = el("div", "ap-bh"), bx = el("div", "ap-bx"); h.appendChild(el("span", "", "Tú · ahora"));
    bx.appendChild(el("p", "ap-bt", tx)); b.appendChild(h); b.appendChild(bx); $(".ap-pila", A.root).appendChild(b); bajar();
  }  var NUEVO_CSS = [
    /* la lista (la nubecita abre aquí): lo que sigue en curso y lo que ya trajo resultado, cada uno un renglón de vidrio */
    ".ap-lis{display:none;position:absolute;left:0;right:0;top:0;bottom:0;z-index:4;flex-direction:column;padding:calc(max(14px,env(safe-area-inset-top)) + 64px) 16px calc(env(safe-area-inset-bottom) + 18px);box-sizing:border-box;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}",
    ".ap.lis .ap-lis{display:flex}.ap.lis .ap-roca,.ap.lis .ap-est{display:none}",
    ".ap-lis>header{text-align:center;margin:0 auto 18px;max-width:520px}.ap-lis>header b{display:block;font:400 30px/1.12 Valky,Georgia,serif;color:#FFFDFB}",
    ".ap-lis>header small{display:block;margin-top:8px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,253,251,.8)}",
    ".ap-sec{width:100%;max-width:520px;margin:0 auto 14px}.ap-sec>b{display:block;margin:0 6px 8px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,253,251,.86)}",
    ".ap-it{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;box-sizing:border-box;margin:0 0 8px;padding:12px 14px;border:0;border-radius:20px;text-align:left;cursor:pointer;font:inherit;color:#3E3F3F;background:rgba(250,248,246,.82);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);box-shadow:0 18px 40px -26px rgba(50,30,30,.5),inset 0 0 0 .5px rgba(255,255,255,.7)}",
    ".ap-it:active{scale:.97}.ap-it>i{flex:none;width:14px;height:14px;border-radius:50%;background:var(--h,#E9826A);box-shadow:0 0 0 3px rgba(255,255,255,.8)}",
    ".ap-it>div{flex:1;min-width:0}.ap-it b{display:block;font:600 14.5px/1.3 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}.ap-it small{display:block;margin-top:3px;font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".ap-it em{flex:none;font:600 9.5px Montserrat,system-ui,sans-serif;font-style:normal;letter-spacing:.12em;text-transform:uppercase;padding:5px 8px;border-radius:10px;background:#EFEAE4;color:#55524F}",
    ".ap-it em.curso{background:#F7E3D4;color:#9A4A22}.ap-it em.fallo{background:#F2DAD5;color:#9E3326}",
    ".ap-vacio{margin:6px auto 14px;max-width:520px;text-align:center;font:500 14px/1.5 Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.9)}",
    ".ap-atajos{display:flex;gap:10px;width:100%;max-width:520px;margin:4px auto 0}.ap-atajos button{flex:1;min-height:50px;border:0;border-radius:25px;font:600 13.5px Montserrat,system-ui,sans-serif;color:#FFFDFB;background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.45);cursor:pointer}",
    ".ap-atajos button:active{scale:.96}",
    /* el detalle: toda la información, escrita (sin audio hasta que tocas Narrar) */
    ".ap.pedido .ap-est{overflow:auto;-webkit-overflow-scrolling:touch;top:calc(max(14px,env(safe-area-inset-top)) + 196px)}.ap.pedido .ap-est>*{flex-shrink:0}",
    ".ap-info{margin:16px 0 0;width:100%;max-width:400px;box-sizing:border-box;text-align:left;padding:4px 16px;border-radius:22px;color:#3E3F3F;background:rgba(250,248,246,.86);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px)}",
    ".ap-info:empty{display:none}.ap-info div{padding:11px 0;border-top:1px solid rgba(62,63,63,.08)}.ap-info div:first-child{border-top:0}",
    ".ap-info b{display:block;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#938B8A}",
    ".ap-info p{margin:4px 0 0;font:500 14.5px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F;white-space:pre-line;overflow-wrap:anywhere}",
    ".ap-dos{display:flex;gap:10px;width:100%;align-items:center}.ap-dos .ap-oir{flex:1}",
    ".ap-oir.otro{background:rgba(255,255,255,.2);color:#FFFDFB;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.45)}",
    /* narrar (fase 1): los títulos de sus últimos pasos, uno por uno; el de ahora se queda latiendo con el halo */
    ".ap-pasos{list-style:none;margin:16px 0 0;padding:6px 16px;width:100%;max-width:400px;box-sizing:border-box;text-align:left;border-radius:22px;color:#3E3F3F;background:rgba(250,248,246,.86);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px)}",
    ".ap-pasos:empty{display:none}.ap-pasos li{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid rgba(62,63,63,.08);transition:opacity .4s ease}.ap-pasos li:first-child{border-top:0}",
    ".ap-pasos li>i{flex:none;width:10px;height:10px;border-radius:50%;background:#C9C0B8}.ap-pasos li.fin>i{background:#7DA383}",
    ".ap-pasos li.ahora>i{background:var(--ap-halo,#E9826A);animation:ap-ahora 1.6s ease-out infinite}@keyframes ap-ahora{0%{box-shadow:0 0 0 0 rgba(233,130,106,.55)}100%{box-shadow:0 0 0 9px rgba(233,130,106,0)}}",
    ".ap-pasos li .t{flex:1;min-width:0;font:500 14.5px/1.4 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}",
    ".ap-pasos li.ahora .t{font-weight:600}.ap-pasos li em{flex:none;font:600 9.5px Montserrat,system-ui,sans-serif;font-style:normal;letter-spacing:.12em;text-transform:uppercase;padding:4px 8px;border-radius:10px;background:#F7E3D4;color:#9A4A22}",
    ".ap.narra .ap-pasos li:not(.suena){opacity:.62}",
    /* el resumen de pasos (js/sa-pasos.js), siempre a la vista; la lista de la narración, solo mientras narra */
    ".ap-linea{width:100%;display:flex;justify-content:center;margin:16px 0 0}.ap-linea:empty{display:none}.ap:not(.narra) .ap-pasos{display:none}",
    "@media (prefers-reduced-motion:reduce){.ap-pasos li.ahora>i{animation:none}}",
    /* la nube «Escucha lo que pienso» del inicio (nube(), abajo): dentro de la capa que le da el inicio, sin z-index propio.
       Los fundidos salen de NUBE (nubeTiempos): se va sin pedidos (--ap-n-va), entra suave (--ap-n-entra) y, si la roca sale
       de su lugar, se va rápido (.fuera, --ap-n-sale). */
    ".ap-nubecita{position:absolute;left:0;top:0;width:144px;height:76px;border:0;padding:0;margin:0;background:none;cursor:pointer;color:var(--vid-tx,#2A2652);font:600 12.5px/1.22 Montserrat,system-ui,sans-serif;-webkit-tap-highlight-color:transparent;opacity:0;visibility:hidden;pointer-events:none;transition:opacity var(--ap-n-va,.8s) ease,visibility 0s linear var(--ap-n-va,.8s)}",
    ".ap-nubecita.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity var(--ap-n-entra,.7s) ease,visibility 0s}",
    ".ap-nubecita.on.fuera{opacity:0;pointer-events:none;transition:opacity var(--ap-n-sale,.2s) ease,visibility 0s}",
    ".ap-nubecita.nueva{transition:opacity var(--ap-n-entra,.7s) ease,visibility 0s}.ap-nubecita:focus-visible{outline:none}.ap-nubecita:focus-visible .vidrio{outline:2px solid #E9826A;outline-offset:-38px;border-radius:78px}",
    /* Vidrio líquido (Juan, 12-dic-2026: «más translúcido … con el estilo liquid glass que tenemos ahora para los botones de
       navegación»; Decisión 056): los mismos tokens --vid-* del Vidrio del momento (js/sa-nav.js, cambian con
       html[data-vidrio] según la fase del día); un solo backdrop-filter, recortado con la forma de la nube y su cola (el
       clip-path se lo pone nube() con nubeRecorte). El .vidrio sobra NUBE.orilla_px por cada lado para que la cola quepa.
       La orilla de luz (--vid-luz) y la sombra blanda de afuera van en el dibujo (.forma). Dos estilos (data-estilo): vidrio
       (de fábrica) y claro (más cuerpo blanco; el banco de prueba los cambia con AlmaPiensa.nubeEstilo). */
    ".ap-nubecita .vidrio{position:absolute;left:-40px;top:-40px;width:224px;height:156px;overflow:visible;background:var(--vid-barra,rgba(255,255,255,.34));-webkit-backdrop-filter:var(--vid-filtro,blur(12px) saturate(1.5));backdrop-filter:var(--vid-filtro,blur(12px) saturate(1.5))}",
    ".ap-nubecita[data-estilo=claro] .vidrio{background:var(--san-vidrio,rgba(255,255,255,.72))}",
    ".ap-nubecita .forma .orilla path,.ap-nubecita .forma .orilla circle{fill:none;stroke:var(--vid-luz,rgba(255,255,255,.9));stroke-width:1}.ap-nubecita .forma .brillo>*{fill:url(#ap-vid-brillo);stroke:none}.ap-nubecita .forma .sombra>*{fill:#000;stroke:none}.ap-nubecita .forma .afuera{flood-color:rgba(20,14,40,.32)}",
    ".ap-nubecita .forma stop.b1{stop-color:rgba(255,255,255,.42)}.ap-nubecita .forma stop.b2{stop-color:rgba(255,255,255,0)}",
    "@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.ap-nubecita .vidrio{background:rgba(255,253,251,.92)}}",
    "@media (prefers-reduced-transparency:reduce){.ap-nubecita .vidrio{background:#FFFDFB;-webkit-backdrop-filter:none;backdrop-filter:none}}",
    /* levita como la roca: el flote de ROCA.viajes.energia (ver nubeFlote), curva (1-cos)/2 */
    ".ap-nubecita .flota{position:absolute;inset:0;display:block;will-change:transform;transition:scale .3s cubic-bezier(.3,1.35,.55,1);animation:ap-flota var(--ap-fl-s,1.7s) cubic-bezier(.37,0,.63,1) infinite alternate}",
    "@keyframes ap-flota{from{transform:translate3d(0,var(--ap-fl-a,3px),0)}to{transform:translate3d(0,calc(var(--ap-fl-a,3px) * -1),0)}}",
    ".ap-nubecita:active .flota{scale:.95}",
    /* el dibujo en su propia capa: los dibujitos de adentro se mueven sin volver a pintar la sombra */
    ".ap-nubecita .forma{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;will-change:transform}",
    ".ap-nubecita .dentro{position:absolute;inset:12px 16px;display:grid;place-items:center}.ap-nubecita .dentro>*{grid-area:1/1}",
    ".ap-nubecita .txt{text-align:center;white-space:nowrap;animation:ap-nt var(--ap-nS,9.5s) ease-in-out infinite}",
    ".ap-nubecita .dib{width:64px;height:45px;opacity:0;animation:ap-nd var(--ap-nT,57s) ease-in-out var(--ap-nd,0s) infinite both}.ap-nubecita .dib svg{display:block;width:100%;height:100%;overflow:visible;stroke-linecap:round;stroke-linejoin:round}",
    /* un solo reloj: si no se ve (escondida o la pestaña oculta), todo se detiene donde iba */
    ".ap-nubecita:not(.on) *,.ap-nubecita.fuera *,.ap-nubecita.pausa *{animation-play-state:paused!important}",
    /* los dibujitos (propios, en SVG; fondo transparente) */
    ".ap-nubecita .m-a{transform-origin:24px 17px;animation:ap-ala .24s ease-in-out infinite alternate}@keyframes ap-ala{to{transform:scaleX(.28)}}",
    ".ap-nubecita .m-v{animation:ap-revuela 2.4s ease-in-out infinite}@keyframes ap-revuela{0%,100%{transform:translate(-4px,2px) rotate(-6deg)}50%{transform:translate(4px,-3px) rotate(6deg)}}",
    ".ap-nubecita .b-luz{animation:ap-enciende 2s ease-in-out infinite}@keyframes ap-enciende{0%,30%{opacity:0}48%,86%{opacity:1}100%{opacity:0}}",
    ".ap-nubecita .e{transform-box:fill-box;transform-origin:center;animation:ap-brilla 1.6s ease-in-out infinite}.ap-nubecita .e.e2{animation-delay:-.55s}.ap-nubecita .e.e3{animation-delay:-1.1s}@keyframes ap-brilla{0%,100%{transform:scale(.5) rotate(0);opacity:.55}50%{transform:scale(1.1) rotate(45deg);opacity:1}}",
    ".ap-nubecita .c{transform-box:fill-box;transform-origin:center;animation:ap-latido 1.25s ease-in-out infinite}@keyframes ap-latido{0%,46%,100%{transform:scale(.9)}12%{transform:scale(1.08)}24%{transform:scale(.95)}34%{transform:scale(1.04)}}",
    ".ap-nubecita .a-v{animation:ap-planea 2.8s ease-in-out infinite}@keyframes ap-planea{0%{transform:translate(-12px,5px) rotate(-3deg);opacity:0}18%,82%{opacity:1}50%{transform:translate(0,-1px) rotate(3deg)}100%{transform:translate(12px,-5px) rotate(-5deg);opacity:0}}",
    ".ap-nubecita .g1{transform-origin:19px 18px;animation:ap-gira 4.5s linear infinite}.ap-nubecita .g2{transform-origin:33px 11px;animation:ap-gira 3s linear infinite reverse}@keyframes ap-gira{to{transform:rotate(1turn)}}",
    /* con reducir movimiento: solo el texto, quieta (cambia de lugar sin deslizarse) */
    "@media (prefers-reduced-motion:reduce){.ap-nubecita .dib{display:none}.ap-nubecita .txt{animation:none;opacity:1}.ap-nubecita .flota{animation:none}.ap-nubecita,.ap-nubecita.on,.ap-nubecita.on.fuera{transition:opacity .3s ease,visibility 0s}}",
    /* el pedido: la roca un poco más arriba para que quepan la narración y la información */
    ".ap.pedido .ap-roca{top:calc(max(14px,env(safe-area-inset-top)) + 40px)}",
    /* Escuchando o conversando la roca sube y se achica (.ap.oye, arriba) también en el pedido: la regla de arriba pesa lo
       mismo y venía después, así que la dejaba abajo (+40) y tapaba la primera burbuja (Juan, 8-dic-2026). Y las burbujas
       empiezan debajo de la roca, con aire: el hueco termina en +104 (2 + 70 + 140 × 0,46 ÷ 2) y la roca viva lo pasa
       unos px con su borde; la pila empieza en +120. Lo revisa .github/lo-que-pienso.js (la primera burbuja libre). */
    ".ap.pedido.oye .ap-roca{top:calc(max(14px,env(safe-area-inset-top)) + 2px)}",
    ".ap.pedido.oye .ap-pila{top:calc(max(14px,env(safe-area-inset-top)) + 120px)}",
    /* Narrar y Conversar siempre a la vista, fuera de lo que se desliza: si la información es larga, se desliza arriba de ellos */
    ".ap-pie{display:none;position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 24px);z-index:5;margin:0 auto;padding:0 28px;box-sizing:border-box;max-width:416px;transition:opacity .6s ease}",
    ".ap.pedido .ap-pie{display:flex}.ap.oye .ap-pie{opacity:0;pointer-events:none}",
    ".ap.pedido .ap-est{bottom:calc(env(safe-area-inset-bottom) + 92px);padding-bottom:16px;-webkit-mask-image:linear-gradient(#000 calc(100% - 22px),transparent);mask-image:linear-gradient(#000 calc(100% - 22px),transparent)}",
    ".ap-dos .ap-oir{font-size:15px;gap:8px;white-space:nowrap;padding:0 12px}"
  ];
  /* La nube de pensamiento (Juan, 8-dic-2026: la de las tiras cómicas, con lóbulos redondos y borde fino): un trazo de
     arcos sobre una elipse de w × h, cada arco hacia afuera. La usa la nube del inicio. o: corrida o px a la derecha y abajo
     (el recorte del vidrio, que sobra por los lados). */
  function nubeForma(w, h, o) {
    o = +o || 0;
    var n = 10, cx = w / 2 + o, cy = h / 2 + o, rx = w / 2 - 9, ry = h / 2 - 8, pt = [], s = "", k, f = function (v) { return Math.round(v * 10) / 10; };
    for (k = 0; k < n; k++) { var a = -Math.PI / 2 + 2 * Math.PI * (k + (k % 2 ? .1 : -.06)) / n; pt.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    for (k = 0; k < n; k++) {
      var p = pt[k], q = pt[(k + 1) % n], r = Math.hypot(q[0] - p[0], q[1] - p[1]) * (k % 3 === 1 ? .58 : .66);
      s += (k ? "" : "M" + f(p[0]) + " " + f(p[1])) + "A" + f(r) + " " + f(r) + " 0 0 1 " + f(q[0]) + " " + f(q[1]);
    }
    return s + "Z";
  }

  var ICO = {
    oir: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>',
    habla: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>'
  };
  var A = { root: null, dato: null, corre: 0, desdeLista: false, hilo: [], preg: null, nube: null, nubeN: -1, nubeL: null, nubeEsta: false, nubeMovio: 0, nubeK: 0 };

  /* el Hub (acción de sesión pedidoPensamientos, apps-script/piensa.js), con tiempo máximo como alma-client.js */
  function pedir(extra) {
    var dd = w.ALMA && ALMA.destino ? ALMA.destino() : null, ses = null;
    try { ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {}
    if (!dd || !dd.url) return Promise.resolve(null);
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, reloj = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store", signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify(Object.assign({ hub: 1, action: "pedidoPensamientos", token: dd.token, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return null; }).then(function (j) { clearTimeout(reloj); return j; });
  }

  function montar() {
    if (A.root) return A.root;
    if (!d.getElementById("ap-css")) { var s = el("style"); s.id = "ap-css"; s.textContent = CSS + "\n" + NUEVO_CSS.join("\n"); d.head.appendChild(s); }
    var r = el("div", "ap"); r.setAttribute("role", "dialog"); r.setAttribute("aria-label", "Lo que pienso");
    r.innerHTML = '<div class="ap-velo"></div><div class="ap-nubes atras"></div><div class="ap-nubes medio"></div>' +
      '<button type="button" class="ap-x" aria-label="Volver"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<button type="button" class="ap-parar">Parar</button>' +
      '<div class="ap-lis"><header><b>Lo que pienso</b><small>Lo que está en proceso y lo que ya tiene resultado</small></header><div class="ap-lis-l"></div>' +
      '<div class="ap-atajos"><button type="button" class="pr">Pruebas</button><button type="button" class="de">Necesita tu decisión</button></div></div>' +
      '<div class="ap-roca"></div>' +
      '<div class="ap-est"><span class="ap-quien"></span><h2 class="ap-tit"></h2><span class="ap-meta"></span><p class="ap-res"></p><div class="ap-linea"></div><ol class="ap-pasos" aria-label="Sus últimos pasos" aria-live="polite"></ol><div class="ap-info"></div></div>' +
      '<div class="ap-pie"><div class="ap-dos"><button type="button" class="ap-oir narrar">' + ICO.oir + '<span>Narrar</span></button><button type="button" class="ap-oir otro conversar">' + ICO.habla + '<span>Conversar</span></button></div></div>' +
      '<div class="ap-pila" aria-live="polite"></div><div class="ap-nubes delante"></div><div class="ap-niebla"></div>' +
      '<div class="ap-tu"></div>' +
      '<div class="ap-fin"><button type="button" class="ap-otra">Escuchar otra vez</button><button type="button" class="ap-vol">Volver</button></div>';
    d.body.appendChild(r); A.root = r;
    nubes($(".ap-nubes.atras", r), 6, 1); nubes($(".ap-nubes.medio", r), 4, 2); nubes($(".ap-nubes.delante", r), 5, 3);
    $(".ap-x", r).onclick = atras;
    $(".ap-parar", r).onclick = function () { parar(true); };
    /* la roca viva en su hueco: un toque narra este pedido otra vez; sus gestos los maneja ella */
    r.addEventListener("sa-roca", function (e) { if (e && e.detail && e.detail.que === "toque" && r.classList.contains("pedido") && !r.classList.contains("oye") && !r.classList.contains("narra")) narrar(); });
    /* escuchando o conversando la roca sube y se achica: el hueco le dice su tamaño */
    if (w.MutationObserver) new w.MutationObserver(rocaHueco).observe(r, { attributes: true, attributeFilter: ["class"] });
    $(".ap-oir.conversar", r).onclick = function () { conversar(); };
    $(".ap-oir.narrar", r).onclick = function () { if (r.classList.contains("narra")) callarNarra(); else narrar(); };
    $(".ap-otra", r).onclick = function () { escuchar(); };
    $(".ap-vol", r).onclick = function () { parar(true); };
    $(".ap-atajos .pr", r).onclick = function () { cerrar(); try { if (w.SANav && SANav.pendientes) SANav.pendientes("pruebas"); } catch (e) {} };
    $(".ap-atajos .de", r).onclick = function () { cerrar(); try { if (w.SANav && SANav.pendientes) SANav.pendientes("si"); } catch (e) {} };
    /* fase 2: la barra «Pregúntame lo que quieras de esto» es la pieza única (js/sa-pregunta.js) */
    if (w.SAPregunta) A.preg = SAPregunta.montar($(".ap-tu", r), { alEnviar: preguntar, alGrabar: callar });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && r.classList.contains("on")) atras(); });
    return r;
  }
  /* Volver: de lo que estás oyendo o conversando, al pedido; del pedido, a la lista (si viniste de ahí); de la lista, al inicio */
  function atras() {
    var r = A.root; if (!r) return;
    if (r.classList.contains("oye")) { parar(true); return; }
    if (r.classList.contains("pedido") && A.desdeLista) { lista(); return; }
    cerrar();
  }

  /* El hueco solo existe con el pedido abierto (cerrada, la pantalla sigue en la página y no debe llamar a la roca) */
  function rocaHueco() {
    var r = A.root, rc = r && $(".ap-roca", r); if (!rc) return;
    if (r.classList.contains("on") && r.classList.contains("pedido")) rc.setAttribute("data-sa-hueco", r.classList.contains("oye") ? "boton" : "portal");
    else rc.removeAttribute("data-sa-hueco");
  }
  /* El resumen de sus últimos 5 pasos, siempre a la vista, sin tocar Narrar (Juan, 18-dic-2026). Lo arma el Hub (x.linea) y lo
     pinta SAPasos, la misma pieza del chat. «Seguir» lleva lo que escribes al chat con Alma, dentro de este mismo pedido:
     ahí queda guardado y se hace de verdad (Conversar solo contesta). Sin chat en la página, se conversa aquí.
     Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md) */
  function pintarLinea(x) {
    var c = $(".ap-linea", A.root); c.textContent = "";
    var t = w.SAPasos && x.linea ? SAPasos.pintar(x.linea, { doc: d, vacio: true, alSeguir: x.estado === "cerrado" ? null : seguir }) : null;
    if (t) c.appendChild(t);
  }
  function seguir(texto) {
    var x = A.dato || {}, ok = false;
    try { ok = !!(x.id && w.SANav && SANav.chat && SANav.chat({ texto: texto, orbita: x.id, seguir: true })); } catch (e) {}
    if (ok) { cerrar(); return; }
    conversar(); preguntar(texto);
  }
  function pintarEstado(x) {
    var r = A.root, q = x.quien === "claudio" ? "claudio" : "alma", hl = haloDe(q);
    r.style.setProperty("--ap-halo", hl || (q === "claudio" ? "#F5821F" : "#E9826A"));
    var rc = $(".ap-roca", r); rc.setAttribute("aria-hidden", "true"); rocaHueco();
    /* aquí no se dibuja otra roca: viene la del inicio, viva. Solo en una página sin la roca de sa-nav se dibuja la quieta. */
    if (!(w.SANav && SANav.tapada) && !rc.firstChild) { try { if (w.SANav && SANav.roca) SANav.roca(rc, { tam: "portal", hace: x.en_curso !== false }); } catch (e) {} }
    $(".ap-quien", r).textContent = nombre(q) + (x.en_curso === false ? (x.estado === "cerrado" ? " lo cerró" : x.estado === "no se pudo" || x.estado === "fallo" ? " no pudo terminar" : " ya terminó") : " está pensando");
    $(".ap-tit", r).textContent = x.nombre || "Pedido";
    var meta = []; if (x.paso) meta.push(x.paso); if (x.desde) meta.push("empezó " + hace(x.desde)); $(".ap-meta", r).textContent = meta.join(" · ");
    $(".ap-res", r).textContent = x.resumen || (x.paso ? nombre(q) + " va en «" + String(x.paso).toLowerCase() + "»." : x.linea ? "" : "Todavía no hay pasos guardados.");   // con el resumen de pasos, él lo dice
    pintarLinea(x);
    var inf = $(".ap-info", r); inf.innerHTML = "";
    [["Lo que pediste", x.pidio], ["Resultado", x.resultado && x.resultado !== x.resumen ? x.resultado : ""], ["Qué falta", x.falta && x.falta !== "Nada" ? x.falta : ""]].forEach(function (k) {
      if (!k[1]) return; var dv = el("div"); dv.appendChild(el("b", "", k[0])); dv.appendChild(el("p", "", k[1])); inf.appendChild(dv);
    });
  }
  /* Elegir un pedido: su detalle. Si está en proceso, quien lo hace empieza a narrar solo en cuanto llegan sus pasos
     (Juan, 8-dic-2026); si ya terminó, todo queda escrito y suena solo con «Narrar». */
  function abrir(x) {
    x = x || {}; var r = montar(); A.corre++; callar(); A.hilo = [];
    A.desdeLista = !!x.desdeLista;
    A.dato = { id: x.id, quien: x.quien, nombre: x.nombre, paso: x.paso, desde: x.desde, en_curso: x.estado ? x.estado === "en_curso" : true, estado: x.estado || "", resumen: x.resultado || "", pensamientos: [], pasos: [] };
    r.classList.remove("oye", "abierta", "corta", "habla", "lis", "narra"); r.classList.add("pedido"); $(".ap-pila", r).innerHTML = ""; $(".ap-pasos", r).innerHTML = "";
    pintarEstado(A.dato); botonNarrar(); $(".ap-est", r).scrollTop = 0; r.classList.add("on");
    var n = A.corre;
    if (x.id) pedir({ id: x.id }).then(function (j) {
      if (n !== A.corre || !j || !j.ok) return;
      A.dato = Object.assign({}, A.dato, j, { id: x.id }); pintarEstado(A.dato);
      if (A.dato.en_curso !== false) narrar();
    });
  }

  /* ── Narrar (fase 1): «un resumen de títulos … describe los últimos 5 … y se queda en el último que está en proceso» ──
     Una línea por paso, en orden: aparece escrita mientras quien lo hace la dice con su voz (decir y escribir, los de
     siempre), y la de ahora se queda latiendo con su halo. Uno terminado cierra con «Listo» o «No pude terminar».
     narracion es pura (la prueba .github/lo-que-pienso.js la corre sin página). */
  function narracion(pasos, enCurso, fallo) {
    var t = (pasos || []).map(function (p) { return String((p && p.titulo) || (typeof p === "string" ? p : "") || "").trim(); })
      .filter(function (x) { return x && !/^(listo|actualizando|no se pudo)$/i.test(x); }).slice(-5);
    if (!t.length && enCurso) return [{ titulo: "Empezando", dicho: "Apenas estoy empezando: todavía no hay pasos.", ahora: true }];
    var out = t.map(function (ti, k) {
      var ultimo = k === t.length - 1, ahora = !!enCurso && ultimo, g = /^\S+(ando|endo)(\s|$)/i.test(ti), bajo = ti.charAt(0).toLowerCase() + ti.slice(1);
      var con = t.length === 1 ? "" : k === 0 ? "primero " : ahora ? "y ahora " : "luego ";
      var frase = ahora ? (g ? "estoy " + bajo : "voy en «" + bajo + "»") : (g ? "estuve " + bajo : "pasé por «" + bajo + "»");
      if (ahora && !con) frase = "ahora " + frase;
      var dicho = con + frase; dicho = dicho.charAt(0).toUpperCase() + dicho.slice(1) + ".";
      return { titulo: ti, dicho: dicho, ahora: ahora };
    });
    if (!enCurso) out.push({ titulo: fallo ? "No pude terminar" : "Listo", dicho: fallo ? "Y al final no pude terminar." : (out.length ? "Y al final quedó listo." : "Ya quedó listo."), fin: true });
    return out;
  }
  function botonNarrar() {
    var r = A.root, b = r && $(".ap-oir.narrar span", r); if (!b) return;
    b.textContent = r.classList.contains("narra") ? "Parar" : $(".ap-pasos", r).childNodes.length ? "Narrar otra vez" : "Narrar";
  }
  function callarNarra() { A.corre++; callar(); if (A.root) { A.root.classList.remove("narra"); Array.prototype.forEach.call(A.root.querySelectorAll(".ap-pasos li.suena"), function (li) { li.classList.remove("suena"); }); } botonNarrar(); }
  function narrar() {
    var r = A.root, x = A.dato || {}; if (!r) return;
    var q = x.quien === "claudio" ? "claudio" : "alma", n = ++A.corre, ol = $(".ap-pasos", r);
    var L = narracion(x.pasos, x.en_curso !== false, x.estado === "fallo" || x.estado === "no se pudo");
    callar(); ol.innerHTML = ""; r.classList.add("narra"); botonNarrar();
    var cadena = espera(RM ? 100 : 450);
    L.forEach(function (ln) {
      cadena = cadena.then(function () {
        if (n !== A.corre) return;
        var li = el("li", ln.ahora ? "ahora" : ln.fin ? "fin" : ""), t = el("span", "t");
        li.appendChild(el("i")); li.appendChild(t); if (ln.ahora) li.appendChild(el("em", "", "Ahora")); ol.appendChild(li);
        try { li.scrollIntoView({ block: "nearest", behavior: RM ? "auto" : "smooth" }); } catch (e) {}
        /* el renglón se enciende y su título se escribe cuando la voz suena (Decisión 019) */
        return conVoz(ln.dicho, q, { en: t, texto: ln.titulo, empieza: function () { if (n === A.corre) li.classList.add("suena"); } }).then(function () { li.classList.remove("suena"); return n === A.corre ? espera(RM ? 50 : 250) : null; });
      });
    });
    cadena.then(function () { if (n !== A.corre) return; r.classList.remove("narra"); botonNarrar(); });
  }
  /* La lista: lo que sigue en curso arriba, lo que ya trajo resultado abajo; tocar uno abre todo lo que se sabe */
  function lista() {
    var r = montar(); A.corre++; callar(); var n = A.corre;
    r.classList.remove("oye", "abierta", "corta", "habla", "pedido"); r.classList.add("lis", "on"); $(".ap-pila", r).innerHTML = "";
    var L = $(".ap-lis-l", r); L.innerHTML = ""; L.appendChild(el("p", "ap-vacio", "Un momento…"));
    pedir({}).then(function (j) {
      if (n !== A.corre) return; L.innerHTML = "";
      var ps = j && j.ok ? j.procesos || [] : null;
      if (!ps) { L.appendChild(el("p", "ap-vacio", "No pude traer la lista ahora. Inténtalo otra vez en un momento.")); return; }
      var curso = ps.filter(function (p) { return p.estado === "en_curso"; }), hechos = ps.filter(function (p) { return p.estado !== "en_curso"; });
      if (!ps.length) { L.appendChild(el("p", "ap-vacio", "Ahora no hay nada en proceso.")); return; }
      [["En proceso", curso], ["Con resultado", hechos]].forEach(function (s) {
        if (!s[1].length) return; var sec = el("div", "ap-sec"); sec.appendChild(el("b", "", s[0]));
        s[1].forEach(function (p) { sec.appendChild(renglon(p)); }); L.appendChild(sec);
      });
    });
  }
  function renglon(p) {
    var b = el("button", "ap-it"); b.type = "button"; var q = p.quien === "claudio" ? "claudio" : "alma";
    var i = el("i"); i.style.setProperty("--h", haloDe(q) || (q === "claudio" ? "#F5821F" : "#E9826A")); b.appendChild(i);
    var dv = el("div"); dv.appendChild(el("b", "", p.nombre || "Pedido"));
    var sub = [nombre(q)]; if (p.estado === "en_curso" && p.paso) sub.push(p.paso); sub.push(hace(p.fin || p.desde));
    dv.appendChild(el("small", "", sub.filter(Boolean).join(" · "))); b.appendChild(dv);
    b.appendChild(el("em", p.estado === "en_curso" ? "curso" : p.estado === "fallo" ? "fallo" : "", p.estado === "en_curso" ? "En curso" : p.estado === "fallo" ? "No se pudo" : "Listo"));
    b.onclick = function () { abrir(Object.assign({}, p, { desdeLista: true })); };
    return b;
  }
  function cerrar() {
    if (!A.root) return; parar(false); parar2(); A.root.classList.remove("on", "narra");
  }
  function parar2() { if (A.preg) A.preg.parar(); }

  /* ── Conversar (Juan: «si se habla, se queda ahí»): preguntas sobre este pedido, sin salir de la pantalla ── */
  function conversar() {
    var x = A.dato || {}, q = x.quien === "claudio" ? "claudio" : "alma", r = A.root, n = ++A.corre;
    callar(); $(".ap-pila", r).innerHTML = ""; r.classList.add("oye", "habla"); r.classList.remove("abierta", "corta");
    A.hilo.forEach(function (m) { if (m.de === "yo") yoDije(m.texto); else { var bx = burbuja(q, 0); bx.appendChild(el("p", "ap-bt", m.texto)); } });
    if (!A.hilo.length) dicho(q, "¿Qué quieres saber de «" + (x.nombre || "esto") + "»?", n);
    r.classList.remove("narra"); botonNarrar();
    setTimeout(function () { if (A.preg) A.preg.foco(); }, 400);
  }
  function preguntar(t) {
    var x = A.dato || {}, q = x.quien === "claudio" ? "claudio" : "alma", n = ++A.corre; callar();
    yoDije(t); var antes = A.hilo.slice(-6); A.hilo.push({ de: "yo", texto: t });
    var bx = burbuja(q, 0), esc = el("div", "ap-esc"); esc.innerHTML = "<i></i><i></i><i></i>"; bx.appendChild(esc); bajar();
    pedir({ id: x.id, pregunta: t, antes: antes }).then(function (j) {
      var a = j && j.ok && j.respuesta ? String(j.respuesta) : (j && j.error) || "No pude contestar ahora. Inténtalo otra vez.";
      bx.parentNode.remove();
      if (j && j.ok) A.hilo.push({ de: q, texto: a });
      /* una orden de cerrar («Descartar. Ya se resolvió»): el Hub ya lo cerró de verdad; el pedido deja de estar en proceso
         y la órbita del inicio se actualiza ya */
      if (j && j.ok && j.cerrado) {
        A.dato = Object.assign({}, A.dato, { en_curso: false, estado: "cerrado", resumen: a, falta: "" }); pintarEstado(A.dato);
        try { if (w.AlmaOrbita && AlmaOrbita.pedir) AlmaOrbita.pedir(); } catch (e) {}
      }
      return dicho(q, a, n);
    });
  }
  /* ── La nube «Escucha lo que pienso» del inicio (Juan, 8-dic-2026) ──
     «el botón de Hear My Thoughts lo quiero así como te estoy poniendo en la imagen [una nube de pensamiento de tira
     cómica] … adentro quiero que esté el texto, pero a veces aparezca texto y por momentos … un GIF de una mariposa … dar
     la impresión de que Alma está pensando … con el fondo transparente» · «si yo hago clic encima de eso no pasa nada» ·
     «La burbuja de pensamiento debe estar estática pero levitando en la misma ubicación».
     Y la v3 (Juan, 8-dic-2026): «La nube tiene que estar al lado izquierdo debajo de las carpetas para no obstruir el centro
     de la pantalla. Cuando hayan procesos activos, aparece la nube; cuando no hay procesos activos, desaparece. La forma me
     gusta, pero no me gustan los bordes negros … tal vez estilo clay. Cuando la nube esté presente, no vamos a reproducir
     los GIF que aparecen arriba de la cabeza de Alma (los de dentro de la nube sí) … Y si Alma se mueve por alguna
     animación, la nube desaparece; cuando vuelve a estar en el centro, vuelve a aparecer con un fade suave.»
     · Vive DENTRO de la capa que le da el inicio (g.capa: #pob-nube, z-index 891, a la altura de las órbitas) y no lleva
       z-index propio. Antes iba suelta en el body con z-index 40 y la escena de la roca de sa-nav (.san-ov, 890, con un
       fondo que recibe los toques) la tapaba entera: se veía, pero el toque nunca le llegaba. Su capa no lleva nada con
       física: la de las órbitas (#pob) baja a la capa de vuelo (889, js/alma-fisica.js capaVuelo) cuando un anillo vuela,
       y ahí también quedaría tapada. Lo que tapa a las órbitas (Ajustes, avisos, la pantalla de Lo que pienso) la tapa a
       ella también. Sin capa no se muestra. Lo revisa .github/nube-piensa.js.
     · Su lugar (nubeLugar; Juan, 12-dic-2026: «está demasiado lejos de Alma. Tiene que seguir a Alma y tiene que estar
       cerca»; Decisión 056): pegada a la roca, arriba a la izquierda de su cabeza, como la nube de una tira cómica, a
       NUBE.sep_px del borde (ahí cabe la cola: tres burbujitas que se achican hacia la roca). Si ahí tapa un botón o un texto
       (el saludo, la hora, Ajustes), prueba los otros lados (NUBE.angulos); solo si ninguno sirve vuelve al lugar viejo,
       debajo de la Carpeta (g.carpeta). Ubicarla (y medir lo que no tapa) solo cuando cambia la pantalla, vuelve de fuera o
       la roca se corrió más de NUBE.mover_px; en cada cuadro solo la SIGUE: se corre lo mismo que la roca (su resorte).
     · Solo con pedidos EN CURSO (n: los cuenta el inicio; los que ya terminaron no la sacan). Sin ninguno, se va con un
       fundido suave (NUBE.va_s).
     · O la nube o el GIF: mientras la nube está (nubePresente), la ventana del GIF de arriba de la roca no sale
       (js/alma-bento.js, lugar(): la única regla). Los dibujitos de adentro de la nube siguen.
     · Si la roca sale de su lugar (la siesta, una escena, un paseo, la apertura: nubeRocaQuieta), se va al instante con un
       fundido rápido (NUBE.sale_s); cuando vuelve quieta al centro (NUBE.calma_s), reaparece con un fundido suave
       (NUBE.entra_s). Los tiempos van con el reloj de la roca (÷ k de rocaRitmo): con la calma (k 0,6) entra en 0,7 s, se
       va en 0,8 s, con la roca fuera se va en 0,2 s y espera 0,5 s quieta antes de volver.
     · Vidrio líquido (Juan, 12-dic-2026: «un poco más translúcido … con el estilo liquid glass que tenemos ahora para los
       botones de navegación»; Decisión 056): los tokens --vid-* del Vidrio del momento (js/sa-nav.js), un solo
       backdrop-filter recortado con la forma de la nube y su cola (nubeRecorte), la orilla de luz y una sombra blanda
       afuera. Sin borde oscuro (la arcilla del 8-dic se retiró). Estilos: vidrio (de fábrica) y claro.
     · Levita con el flote de la roca (nubeFlote: ROCA.viajes.energia, el mismo alto y la misma vuelta ÷ k de rocaRitmo,
       curva (1-cos)/2). Con reducir movimiento, quieta: solo aparece y desaparece.
     · Adentro piensa: el texto NUBE.texto_s, luego un dibujito NUBE.dibujo_s (mariposa, bombillo, estrellas, corazón,
       avioncito, engranes; propios, en SVG, con el fondo transparente) y otra vez el texto. Todo en CSS, con un solo reloj
       (las vueltas del texto y de los dibujos salen de los mismos dos números) y en pausa cuando no se ve. Con reducir
       movimiento, solo el texto. Ningún dibujo destella: todo sube y baja suave (menos de 1 cambio por segundo).
     g: { cx, cy, r: la roca en su lugar (SANav.piedra); vis: { x, y, d } la roca como se ve ahora; R, rx: la órbita lejana
     (alto y ancho); W, H: la capa; capa; carpeta: la caja del botón de la Carpeta (o null); evitar: rectángulos o una
     función que los da (botones y textos visibles); html: de dónde leer data-siesta, data-apertura y data-roca-lugar (de
     fábrica, la página) } o null para esconderla; n: cuántos pedidos hay en curso.
     Devuelve su caja ({ left, top, right, bottom }, en la capa) para que los nombres de la órbita no la tapen. */
  var NUBE = { w: 144, h: 76, texto_s: 6, dibujo_s: 3.5, fundido_s: .6, mover_px: 24, sep_px: 30, angulos: [-125, -55, -160, -20, 180, 0], orilla_px: 40, entra_s: .42, va_s: .48, sale_s: .12, calma_s: .3,
    casa_pct: .12, casa_px: 10, chica: .8, estilo: "vidrio", estilos: ["vidrio", "claro"] };
  var TINTA = "#3E3F3F";
  var DIBUJOS = [
    /* mariposa: aletea y revolotea */
    '<svg viewBox="0 0 48 34" aria-hidden="true"><g class="m-v"><g class="m-a" stroke="' + TINTA + '" stroke-width="1.1"><path d="M23 16C17 4 6 3 5 10c-1 5 6 8 18 7z" fill="#E9826A"/><path d="M23 18c-9 0-14 4-11 9 3 4 9 0 11-8z" fill="#F2B08F"/><path d="M25 16C31 4 42 3 43 10c1 5-6 8-18 7z" fill="#E9826A"/><path d="M25 18c9 0 14 4 11 9-3 4-9 0-11-8z" fill="#F2B08F"/></g><rect x="22.7" y="10" width="2.6" height="16" rx="1.3" fill="' + TINTA + '"/><path d="M23.4 10.6Q21 5 18 4.2M24.6 10.6Q27 5 30 4.2" fill="none" stroke="' + TINTA + '" stroke-width="1.1"/></g></svg>',
    /* bombillo: se enciende despacio */
    '<svg viewBox="0 0 48 34" aria-hidden="true"><g class="b-luz"><circle cx="24" cy="14" r="12.5" fill="#F7D98B" opacity=".55"/><path d="M24 3.2V.6M15.4 6.4l-1.9-1.9M32.6 6.4l1.9-1.9M12.2 14H9.4M35.8 14h2.8" fill="none" stroke="#E3A47F" stroke-width="1.6"/></g><path d="M24 5.5a8.5 8.5 0 0 0-5 15.4c1 .8 1.6 2 1.6 3.3v1.3h6.8v-1.3c0-1.3.6-2.5 1.6-3.3A8.5 8.5 0 0 0 24 5.5z" fill="#FFFDFB" stroke="' + TINTA + '" stroke-width="1.2"/><path d="M21.3 15.6c.9-1.6 1.8-1.6 2.7 0s1.8 1.6 2.7 0M22.4 16.4V20M25.6 16.4V20" fill="none" stroke="#E9826A" stroke-width="1.1"/><path d="M20.8 28h6.4M21.6 30.6h4.8" fill="none" stroke="' + TINTA + '" stroke-width="1.3"/></svg>',
    /* estrellitas: titilan una tras otra */
    '<svg viewBox="0 0 48 34" aria-hidden="true"><g transform="translate(14 12) scale(1.15)"><path class="e" d="M0-7C.9-1.9 1.9-.9 7 0 1.9.9.9 1.9 0 7-.9 1.9-1.9.9-7 0-1.9-.9-.9-1.9 0-7z" fill="#F2C46B" stroke="' + TINTA + '" stroke-width=".9"/></g><g transform="translate(34 10) scale(.8)"><path class="e e2" d="M0-7C.9-1.9 1.9-.9 7 0 1.9.9.9 1.9 0 7-.9 1.9-1.9.9-7 0-1.9-.9-.9-1.9 0-7z" fill="#E9826A" stroke="' + TINTA + '" stroke-width="1.1"/></g><g transform="translate(26 25) scale(1.35)"><path class="e e3" d="M0-7C.9-1.9 1.9-.9 7 0 1.9.9.9 1.9 0 7-.9 1.9-1.9.9-7 0-1.9-.9-.9-1.9 0-7z" fill="#8FA5C8" stroke="' + TINTA + '" stroke-width=".8"/></g></svg>',
    /* corazón: late dos veces y descansa */
    '<svg viewBox="0 0 48 34" aria-hidden="true"><g class="c"><path d="M24 30C14 23 9 18 9 12.5 9 8.6 12 6 15.4 6c3.2 0 5.6 2 8.6 5.3C27 8 29.4 6 32.6 6 36 6 39 8.6 39 12.5 39 18 34 23 24 30z" fill="#E9826A" stroke="' + TINTA + '" stroke-width="1.2"/><path d="M14 12.5c0-2 1.3-3.4 3.2-3.6" fill="none" stroke="#FFFDFB" stroke-width="1.6" opacity=".8"/></g></svg>',
    /* avioncito de papel: planea de un lado al otro */
    '<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M2 27q8 1 13-5" fill="none" stroke="' + TINTA + '" stroke-width="1" stroke-dasharray="1.5 3" opacity=".5"/><g class="a-v"><path d="M42 9L7 15l13 4z" fill="#FFFDFB" stroke="' + TINTA + '" stroke-width="1.2"/><path d="M42 9L20 19l-1 8z" fill="#E4DFD9" stroke="' + TINTA + '" stroke-width="1.2"/><path d="M20 19l4 3.6" fill="none" stroke="' + TINTA + '" stroke-width="1.1"/></g></svg>',
    /* engranes: giran juntos, cada uno a su lado */
    '<svg viewBox="0 0 48 34" aria-hidden="true"><g class="g1"><circle cx="19" cy="18" r="9.4" fill="none" stroke="#8FA5C8" stroke-width="4" stroke-linecap="butt" stroke-dasharray="2.6 2.32"/><circle cx="19" cy="18" r="7.4" fill="#C2D0E6" stroke="' + TINTA + '" stroke-width="1.1"/><circle cx="19" cy="18" r="2.4" fill="#FFFDFB" stroke="' + TINTA + '" stroke-width="1"/></g><g class="g2"><circle cx="33" cy="11" r="5.8" fill="none" stroke="#E3A47F" stroke-width="3.4" stroke-linecap="butt" stroke-dasharray="2.3 2.25"/><circle cx="33" cy="11" r="4.4" fill="#F3CDA6" stroke="' + TINTA + '" stroke-width="1.1"/><circle cx="33" cy="11" r="1.5" fill="#FFFDFB" stroke="' + TINTA + '" stroke-width=".9"/></g></svg>'
  ];

  /* El reloj de adentro: el texto vuelve cada S = texto + dibujo; cada dibujo, una vez cada 6 S (su turno: animation-delay
     de k × S). Las dos vueltas salen de los mismos números, así que nunca se desfasan. También lo usa el banco de prueba. */
  function nubeRitmo(texto_s, dibujo_s) {
    if (texto_s > 0) NUBE.texto_s = +texto_s; if (dibujo_s > 0) NUBE.dibujo_s = +dibujo_s;
    var t = NUBE.texto_s, f = Math.min(NUBE.fundido_s, NUBE.dibujo_s / 3), S = t + NUBE.dibujo_s, T = S * DIBUJOS.length;
    var pc = function (x, de) { return (Math.round(x / de * 10000) / 100) + "%"; }, ver = "";
    for (var i = 0; i < DIBUJOS.length; i++) ver += '.ap-nubecita[data-ver="' + i + '"] .d' + i + '{opacity:1}';
    /* el texto se va antes de que llegue del todo el dibujo (y al revés): se cruzan apenas, nunca se leen encimados */
    var css = "@keyframes ap-nt{0%," + pc(t, S) + "{opacity:1;transform:none}" + pc(t + f * .7, S) + "," + pc(S - f * .7, S) + "{opacity:0;transform:scale(.9)}100%{opacity:1;transform:none}}" +
      "@keyframes ap-nd{0%," + pc(t + f * .4, T) + "{opacity:0;transform:scale(.8)}" + pc(t + f, T) + "," + pc(S - f, T) + "{opacity:1;transform:none}" + pc(S - f * .4, T) + ",100%{opacity:0;transform:scale(.8)}}" +
      '.ap-nubecita[data-ver] .txt,.ap-nubecita[data-ver] .dib{animation-name:none;opacity:0}.ap-nubecita[data-ver="txt"] .txt{opacity:1}' + ver;
    var s = d.getElementById("ap-nube-ritmo"); if (!s) { s = el("style"); s.id = "ap-nube-ritmo"; d.head.appendChild(s); }
    s.textContent = css;
    if (A.nube) { A.nube.style.setProperty("--ap-nS", S + "s"); A.nube.style.setProperty("--ap-nT", T + "s"); }
    return { texto_s: t, dibujo_s: NUBE.dibujo_s };
  }
  /* Para el banco de prueba: k = 0…5 deja ese dibujo solo, "txt" solo el texto, null vuelve a pensar sola. */
  function nubeVer(k) { if (A.nube) { if (k == null) A.nube.removeAttribute("data-ver"); else A.nube.setAttribute("data-ver", String(k)); } }

  /* El flote de la roca (sa-nav, viajePaso): alto = max(flote_px, diámetro × flote_pct) y una vuelta de flote_s, con la
     energía del inicio (0, la calma) y ÷ k del reloj de la roca (SANav.rocaRitmo). Sin sa-nav, quieta. */
  function nubeFlote(g) {
    var en = null, k = 1;
    try { var tk = w.SANav && SANav.tokens ? SANav.tokens() : null; en = tk && tk.viajes && tk.viajes.energia; } catch (e) { en = null; }
    try { var rr = w.SANav && SANav.rocaRitmo ? SANav.rocaRitmo() : null; if (rr && rr.k > 0) k = rr.k; } catch (e) { k = 1; }
    if (!en || !en.flote_s || !en.flote_px || !en.flote_pct) return { a: 0, s: 1 };
    var a = Math.max(+en.flote_px[0] || 0, 2 * (+g.r || 0) * (+en.flote_pct[0] || 0));
    return { a: Math.round(a * 10) / 10, s: Math.round((+en.flote_s[0] || 0) / k / 2 * 100) / 100 };   // va y vuelve (alternate): media vuelta cada sentido
  }

  /* Dónde va la nube (función pura; la prueba .github/nube-piensa.js la corre con dobles): pegada a la roca, arriba a la
     izquierda (Juan, 12-dic-2026: «tiene que seguir a Alma y tiene que estar cerca»; Decisión 056). Prueba los ángulos de
     NUBE.angulos (grados; 0 = derecha, negativo = arriba), primero «pref» (el lado de antes, para no saltar): el centro de
     la nube a r + NUBE.sep_px + su radio en esa dirección, dentro de la pantalla. Sirve el primero que no toca la roca ni
     tapa nada de «evitar» (la hora, el saludo, los botones). Si ninguno sirve, el lugar viejo: debajo de la Carpeta
     (g.carpeta), bajando hasta quedar libre. La cola: tres burbujitas que salen del borde de la nube hacia la roca y se
     achican. Devuelve { x, y, cola, caja, ang }.
     Decisión 056 (docs/decisiones/056-nube-pegada-a-alma-vidrio.md) */
  function nubeLugar(g, wd, ht, evitar, pref) {
    var cx = +g.cx, cy = +g.cy, r = +g.r || 0, W = +g.W, H = +g.H, M = 12, SEP = 10, ev = evitar || [], c = g.carpeta;
    function choca(x0, y0) {
      for (var i = 0; i < ev.length; i++) { var e = ev[i]; if (e && x0 - 4 < e.right && x0 + wd + 4 > e.left && y0 - 4 < e.bottom && y0 + ht + 4 > e.top) return e; }
      return null;
    }
    function tocaRoca(x0, y0) { var nx = Math.max(x0, Math.min(cx, x0 + wd)), ny = Math.max(y0, Math.min(cy, y0 + ht)); return Math.hypot(nx - cx, ny - cy) < r + 4; }
    var angs = NUBE.angulos.slice(), x0 = null, y = null, ang = null;
    if (pref != null && angs.indexOf(pref) > 0) { angs.splice(angs.indexOf(pref), 1); angs.unshift(pref); }
    for (var a = 0; a < angs.length; a++) {
      var rd = angs[a] * Math.PI / 180, ux0 = Math.cos(rd), uy0 = Math.sin(rd);
      var rad = 1 / Math.sqrt(Math.pow(ux0 / (wd / 2), 2) + Math.pow(uy0 / (ht / 2), 2)), dl = r + NUBE.sep_px + rad;
      var px = Math.round(cx + ux0 * dl - wd / 2), py = Math.round(cy + uy0 * dl - ht / 2);
      px = Math.max(M, Math.min(W - M - wd, px)); py = Math.max(8, Math.min(H - M - ht, py));
      if (tocaRoca(px, py) || choca(px, py)) continue;
      x0 = px; y = py; ang = angs[a]; break;
    }
    if (x0 == null) {   // respaldo: el lugar viejo, debajo de la Carpeta
      x0 = Math.max(M, Math.min(W - M - wd, c && c.width !== 0 ? Math.round(c.left) : M)); y = c && c.height !== 0 ? Math.round(c.bottom) + SEP : 62;
      for (var k = 0, b; k < 12 && (b = choca(x0, y)); k++) y = Math.round(b.bottom) + SEP;   // baja hasta quedar libre
      y = Math.max(8, Math.min(H - M - ht, y));
    }
    /* la cola: del borde de la nube (su elipse) hacia el centro de la roca, cada burbujita más chica y más cerca */
    var mx = wd / 2, my = ht / 2, dx = cx - (x0 + mx), dy = cy - (y + my), dd = Math.hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd;
    var t = 1 / Math.sqrt(Math.pow(ux / (mx - 10), 2) + Math.pow(uy / (my - 9), 2)), hueco = Math.max(0, dd - t - r);
    var kc = Math.max(.5, Math.min(1, hueco / 44));
    var cola = [[8, 6], [19, 4.4], [28, 3]].map(function (q) { return [Math.round((mx + ux * (t + q[0] * kc)) * 10) / 10, Math.round((my + uy * (t + q[0] * kc)) * 10) / 10, q[1]]; });
    return { x: x0, y: y, cola: cola, ang: ang, caja: { left: x0, top: y, right: x0 + wd, bottom: y + ht } };
  }
  /* El recorte del vidrio: la nube y las tres burbujitas de la cola (cada una un subtrayecto), corridas NUBE.orilla_px
     porque el .vidrio sobra por los lados. Para clip-path: path(…). */
  function nubeRecorte(cola) {
    var o = NUBE.orilla_px, s = nubeForma(NUBE.w, NUBE.h, o);
    (cola || []).forEach(function (q) { var x = q[0] + o, y = q[1] + o, r = q[2]; s += " M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + (2 * r) + " 0a" + r + " " + r + " 0 1 0 " + (-2 * r) + " 0Z"; });
    return s;
  }

  /* ¿La roca está quieta en su lugar? (función pura; la prueba la corre con dobles). No, si la siesta la saca a pasear
     (data-siesta), si hay una escena (data-apertura), si viajó a otro lugar en la conversación (data-roca-lugar que no es
     «cc»), o si la roca que se ve (g.vis) está lejos de su lugar (g.cx, g.cy: más de NUBE.casa_pct del radio) o mucho más
     chica (NUBE.chica): eso atrapa cualquier otra animación que la mueva. Crecer con la voz no cuenta. */
  function nubeRocaQuieta(g) {
    var h = g.html || d.documentElement, lu = h && h.getAttribute ? h.getAttribute("data-roca-lugar") : null;
    if (h && h.hasAttribute && (h.hasAttribute("data-siesta") || h.hasAttribute("data-apertura"))) return false;
    if (lu && lu !== "cc") return false;
    var v = g.vis, r = +g.r || 0;
    if (v && isFinite(v.x) && isFinite(v.y)) {
      if (Math.hypot(v.x - g.cx, v.y - g.cy) > Math.max(NUBE.casa_px, r * NUBE.casa_pct)) return false;
      if (v.d > 0 && r > 0 && v.d < 2 * r * NUBE.chica) return false;
    }
    return true;
  }
  /* Los fundidos de la nube con el reloj de la roca (÷ k de rocaRitmo); los lee el CSS (--ap-n-entra, --ap-n-va, --ap-n-sale). */
  function nubeTiempos() {
    var k = 1; try { var rr = w.SANav && SANav.rocaRitmo ? SANav.rocaRitmo() : null; if (rr && rr.k > 0) k = rr.k; } catch (e) { k = 1; }
    return { k: k, entra: NUBE.entra_s / k, va: NUBE.va_s / k, sale: NUBE.sale_s / k, calma: NUBE.calma_s / k };
  }
  /* El estilo del vidrio: vidrio o claro (el banco de prueba los cambia; sin nombre, el de fábrica). */
  function nubeEstilo(k) {
    if (k && NUBE.estilos.indexOf(k) >= 0) NUBE.estilo = k;
    if (A.nube) A.nube.setAttribute("data-estilo", NUBE.estilo);
    return NUBE.estilo;
  }
  function nubeAhora() { return w.performance && w.performance.now ? w.performance.now() : Date.now(); }

  /* El dibujo de encima del vidrio: la sombra blanda solo afuera (no oscurece el vidrio), el brillo de arriba a la
     izquierda y la orilla de luz (como el inset 0 0 0 1px var(--vid-luz) de los botones). La cola, tres círculos c1 c2 c3
     en cada capa (nube() les pone cx y cy). */
  function nubeVidrio() {
    var f = nubeForma(NUBE.w, NUBE.h), cola = '<circle class="c3" r="3"/><circle class="c2" r="4.4"/><circle class="c1" r="6"/>';
    return '<svg class="forma" viewBox="0 0 ' + NUBE.w + ' ' + NUBE.h + '"><defs>' +
      '<filter id="ap-vid-sombra" x="-40%" y="-50%" width="180%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dy="10" result="so"/>' +
      '<feFlood class="afuera"/><feComposite in2="so" operator="in" result="sc"/><feComposite in="sc" in2="SourceAlpha" operator="out"/></filter>' +
      '<radialGradient id="ap-vid-brillo" cx="30%" cy="18%" r="70%"><stop class="b1" offset="0"/><stop class="b2" offset="1"/></radialGradient></defs>' +
      '<g class="sombra" filter="url(#ap-vid-sombra)"><path d="' + f + '"/>' + cola + '</g>' +
      '<g class="brillo" opacity=".7"><path d="' + f + '"/></g>' +
      '<g class="orilla"><path d="' + f + '"/>' + cola + '</g></svg>';
  }

  function nube(g, n) {
    var on = !!(A.nube && A.nube.classList.contains("on"));
    if (!g || !n || !g.capa) { A.nubeEsta = false; if (on) A.nube.classList.remove("on", "fuera"); return null; }
    A.nubeEsta = true;
    var tm = nubeTiempos();
    if (!A.nube) {
      if (!d.getElementById("ap-css")) { var s = el("style"); s.id = "ap-css"; s.textContent = CSS + "\n" + NUEVO_CSS.join("\n"); d.head.appendChild(s); }
      var j = RM ? 0 : Math.floor(Math.random() * DIBUJOS.length);   // cada vez empieza a pensar en otro dibujo (siempre tras el texto)
      A.nube = el("button", "ap-nubecita"); A.nube.type = "button";
      A.nube.innerHTML = '<span class="flota" aria-hidden="true"><span class="vidrio"></span>' + nubeVidrio() +
        '<span class="dentro"><span class="txt">Escucha lo<br>que pienso</span>' +
        DIBUJOS.map(function (dib, i) { return '<span class="dib d' + i + '" style="--ap-nd:calc(var(--ap-nS,9.5s) * ' + ((i - j + DIBUJOS.length) % DIBUJOS.length) + ')">' + dib + '</span>'; }).join("") + '</span></span>';
      A.nube.onclick = function () { lista(); };
      nubeEstilo(); nubeRitmo();
      d.addEventListener("visibilitychange", function () { if (A.nube) A.nube.classList.toggle("pausa", !!d.hidden); });
    }
    if (A.nubeK !== tm.k) { A.nubeK = tm.k; [["entra", tm.entra], ["va", tm.va], ["sale", tm.sale]].forEach(function (p) { A.nube.style.setProperty("--ap-n-" + p[0], Math.round(p[1] * 100) / 100 + "s"); }); }
    if (A.nube.parentNode !== g.capa) { g.capa.appendChild(A.nube); A.nubeL = null; }
    if (A.nubeN !== n) { A.nubeN = n; A.nube.setAttribute("aria-label", "Escucha lo que pienso: " + n + (n === 1 ? " pedido en curso" : " pedidos en curso")); }
    /* la roca fuera de su lugar: se va ya; de vuelta y quieta NUBE.calma_s, reaparece */
    var t = nubeAhora(), quieta = nubeRocaQuieta(g);
    if (!quieta) A.nubeMovio = t;
    var fuera = !quieta || (A.nubeMovio > 0 && t - A.nubeMovio < tm.calma * 1000);
    /* UBICAR (caro: mide lo que no tapa) solo si cambió la pantalla, vuelve de fuera o la roca se corrió más de
       NUBE.mover_px; si no, la SIGUE: se corre lo mismo que la roca (Juan, 12-dic-2026: «tiene que seguir a Alma»). */
    var L = A.nubeL, vuelve = !on || A.nube.classList.contains("fuera");
    if (!fuera && (!L || vuelve || L.W !== g.W || L.H !== g.H || Math.hypot(L.ux - g.cx, L.uy - g.cy) > NUBE.mover_px || Math.abs(L.r - g.r) > NUBE.mover_px / 2)) {
      var lu = nubeLugar(g, NUBE.w, NUBE.h, typeof g.evitar === "function" ? g.evitar() : g.evitar, L ? L.ang : null), fl = nubeFlote(g);
      if (vuelve) A.nube.classList.add("nueva");   // al volver aparece en su lugar, sin deslizarse desde el anterior
      A.nube.style.transform = "translate3d(" + lu.x + "px," + lu.y + "px,0)";
      ["c1", "c2", "c3"].forEach(function (c, i) { A.nube.querySelectorAll("circle." + c).forEach(function (b) { b.setAttribute("cx", lu.cola[i][0]); b.setAttribute("cy", lu.cola[i][1]); }); });
      var vd = A.nube.querySelector(".vidrio"); if (vd) vd.style.clipPath = vd.style.webkitClipPath = 'path("' + nubeRecorte(lu.cola) + '")';
      A.nube.style.setProperty("--ap-fl-a", fl.a + "px"); A.nube.style.setProperty("--ap-fl-s", fl.s + "s");
      A.nubeL = L = { ux: g.cx, uy: g.cy, cx: g.cx, cy: g.cy, r: g.r, W: g.W, H: g.H, x: lu.x, y: lu.y, ang: lu.ang, base: lu.caja, caja: lu.caja };
    } else if (!fuera && L && Math.hypot(L.cx - g.cx, L.cy - g.cy) >= .5) {
      var mx = g.cx - L.ux, my = g.cy - L.uy, b0 = L.base;
      A.nube.style.transform = "translate3d(" + Math.round(L.x + mx) + "px," + Math.round(L.y + my) + "px,0)";
      L.cx = g.cx; L.cy = g.cy; L.caja = { left: b0.left + mx, top: b0.top + my, right: b0.right + mx, bottom: b0.bottom + my };
    }
    if (A.nube.classList.contains("fuera") !== fuera) A.nube.classList.toggle("fuera", fuera);
    if (!on) A.nube.classList.add("on");
    if (A.nube.classList.contains("nueva")) { void A.nube.offsetWidth; A.nube.classList.remove("nueva"); }
    return A.nubeL ? A.nubeL.caja : null;
  }
  /* O la nube o el GIF (Juan, 8-dic-2026): ¿la nube está en el inicio (hay pedidos en curso y su lugar está a la vista)?
     Cuenta aunque se haya ido un momento porque la roca salió a pasear: el GIF de arriba de la roca no aprovecha ese hueco.
     La usa la ventana del GIF (js/alma-bento.js, lugar()). */
  function nubePresente() { return !!A.nubeEsta; }

  w.AlmaPiensa = { abrir: abrir, lista: lista, cerrar: cerrar, escuchar: escuchar, narrar: narrar, narracion: narracion, conversar: conversar, nube: nube, nubeRitmo: nubeRitmo, nubeLugar: nubeLugar, nubeRecorte: nubeRecorte,
    nubeVer: nubeVer, nubeEstilo: nubeEstilo, nubeRocaQuieta: nubeRocaQuieta, nubePresente: nubePresente,
    abierto: function () { return !!(A.root && A.root.classList.contains("on")); },
    /* las reglas de la pantalla, para la revisión sin navegador (.github/lo-que-pienso.js) */
    estilos: function () { return CSS + "\n" + NUEVO_CSS.join("\n"); },
    /* la piel (velo, burbujas, nubes) para el chat de voz de la llamada (js/alma-chatvoz.js): una sola fuente */
    piel: PIEL };
})(window, document);

/* ── Lo que pienso (Juan, 4-dic-2026) ─────────────────────────────────────────────────────────────────────────────────
   Al tocar un pedido en órbita (o uno de la pestaña En cola de Pendientes) se abre su estado: arriba la roca de quien lo
   está haciendo (Claudio con su halo naranja, Alma con el suyo), abajo un resumen de 2 o 3 líneas de sus últimos 10 pasos
   y el botón «Escucha lo que pienso». Al tocarlo, la pantalla se llena de nubes en capas (unas detrás de las burbujas y
   otras delante, más difusas) y sus últimos 5 pensamientos llegan uno por uno como burbujas, apiladas como las
   notificaciones del iPhone: la nueva entra abajo y la anterior se pliega detrás (acordeón). Antes de cada una, «escribiendo…»;
   luego la narra en primera persona, con su voz local, como si lo pensara en ese momento. Si trae una imagen (un diseño,
   una captura), aparece despacio y la explica. Si el pedido sigue en curso, en el último se queda pensando, se corta y
   vuelve al estado; si ya terminó, las burbujas se abren en lista.
   Datos: el Hub, acción `pedidoPensamientos` { id } → { ok, quien, nombre, resumen, paso, desde, en_curso,
   pensamientos: [{ texto, ts, img: { src, alt, narra } }] }. Sin datos, el estado se arma con lo que trae el anillo.
   La voz: SAPrueba.voz.decir (la voz local de la app, o la del navegador). Con reducir movimiento: sin nubes que se
   mueven ni resortes, solo fundidos.

   También aquí: AlmaAudio, el audio rápido del inicio (botón de arriba): en la app pregunta y cambia la salida y el
   micrófono con { accion: "audio_rapido", que: "leer" | "poner" } y la app contesta con AlmaAudio.estado({ … }). */
(function (w, d) {
  "use strict";
  var RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var $ = function (s, r) { return (r || d).querySelector(s); };
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hace(ts) { if (!ts) return ""; var m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? "ahora" : m < 60 ? "hace " + m + " min" : "hace " + Math.round(m / 60) + " h"; }
  function nombre(q) { return q === "claudio" ? "Claudio" : "Alma"; }

  var CSS = [
    ".ap{position:fixed;inset:0;z-index:2147482000;color:#FFFDFB;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;opacity:0;pointer-events:none;transition:opacity .5s ease;overflow:hidden}",
    ".ap.on{opacity:1;pointer-events:auto}",
    /* el fondo es el del inicio (detrás), más velado: estamos dentro de su cabeza */
    ".ap-velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(60,42,44,.28),rgba(60,42,44,.12) 40%,rgba(60,42,44,.34));-webkit-backdrop-filter:blur(26px) saturate(1.25);backdrop-filter:blur(26px) saturate(1.25)}",
    ".ap-x{position:absolute;left:max(16px,env(safe-area-inset-left));top:max(14px,calc(env(safe-area-inset-top) + 6px));z-index:6;width:40px;height:40px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#FFFDFB;background:rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35)}",
    ".ap-x::after{content:'';position:absolute;inset:-2px;border-radius:50%}",
    ".ap-parar{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(14px,calc(env(safe-area-inset-top) + 6px));z-index:6;height:40px;border:0;border-radius:20px;padding:0 16px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#FFFDFB;background:rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35);cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s}",
    ".ap.oye .ap-parar{opacity:1;pointer-events:auto}",
    /* la roca de quien lo hace: arriba; al escuchar sube y se achica */
    ".ap-roca{position:absolute;left:50%;top:calc(max(14px,env(safe-area-inset-top)) + 70px);z-index:4;transform:translateX(-50%);transition:transform 1.1s cubic-bezier(.3,1.1,.5,1),top 1.1s cubic-bezier(.3,1.1,.5,1)}",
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
    ".ap-chat{border:0;background:none;padding:8px 12px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,253,251,.82);cursor:pointer}",
    /* las nubes: capas detrás y delante de las burbujas */
    ".ap-nubes{position:absolute;inset:-20%;pointer-events:none;opacity:0;transition:opacity 1.6s ease}",
    ".ap.oye .ap-nubes{opacity:1}",
    ".ap-nubes.atras{z-index:2}.ap-nubes.medio{z-index:3}.ap-nubes.delante{z-index:5}",
    ".ap-nube{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,250,246,.55) 45%,rgba(255,250,246,0) 100%);will-change:transform}",
    ".ap-nubes.atras .ap-nube{filter:blur(18px);opacity:.55}.ap-nubes.medio .ap-nube{filter:blur(10px);opacity:.42}.ap-nubes.delante .ap-nube{filter:blur(30px);opacity:.5}",
    "@keyframes ap-deriva{0%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(var(--dx),var(--dy),0) scale(var(--ds))}100%{transform:translate3d(0,0,0) scale(1)}}",
    ".ap.oye .ap-nube{animation:ap-deriva var(--t) ease-in-out infinite}",
    /* la niebla se espesa al cortarse */
    ".ap-niebla{position:absolute;inset:0;z-index:7;pointer-events:none;background:radial-gradient(120% 80% at 50% 55%,rgba(255,252,249,.0),rgba(255,252,249,.0));opacity:0;transition:opacity 1.2s ease}",
    ".ap.corta .ap-niebla{opacity:1;background:radial-gradient(120% 80% at 50% 55%,rgba(255,252,249,.92),rgba(246,236,230,.85))}",
    /* las burbujas: una pila como las notificaciones del iPhone */
    ".ap-pila{position:absolute;left:0;right:0;z-index:4;top:calc(max(14px,env(safe-area-inset-top)) + 96px);bottom:calc(env(safe-area-inset-bottom) + 24px);padding:0 16px;pointer-events:none}",
    ".ap.abierta .ap-pila{overflow:auto;pointer-events:auto;-webkit-overflow-scrolling:touch}",
    ".ap-b{position:absolute;left:16px;right:16px;bottom:34%;max-width:520px;margin:0 auto;box-sizing:border-box;padding:14px 16px 15px;border-radius:22px;color:#3E3F3F;background:rgba(250,248,246,.8);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);box-shadow:0 24px 50px -28px rgba(50,30,30,.55),inset 0 0 0 .5px rgba(255,255,255,.7);transform-origin:50% 100%;",
    "transition:transform .75s cubic-bezier(.3,1.2,.5,1),opacity .6s ease,filter .6s ease;opacity:0;transform:translateY(46px) scale(.94);filter:blur(6px)}",
    ".ap-b.k0{opacity:1;transform:none;filter:none}",
    ".ap-b.k1{opacity:.62;transform:translateY(-16px) scale(.94);filter:blur(.6px)}.ap-b.k2{opacity:.34;transform:translateY(-28px) scale(.88);filter:blur(1.2px)}",
    ".ap-b.k3,.ap-b.k4{opacity:0;transform:translateY(-36px) scale(.82);filter:blur(2px)}",
    ".ap-b.k1 .ap-bx,.ap-b.k2 .ap-bx{visibility:hidden}",
    /* abierta (acordeón): todas en lista, de la primera a la última */
    ".ap.abierta .ap-b{position:relative;left:auto;right:auto;bottom:auto;margin:0 auto 10px;opacity:1;transform:none;filter:none}",
    ".ap.abierta .ap-b .ap-bx{visibility:visible}",
    ".ap-bh{display:flex;align-items:center;gap:8px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#938B8A}",
    ".ap-bh i{width:14px;height:14px;border-radius:50%;flex:none;background:var(--ap-halo);box-shadow:0 0 0 2px rgba(255,255,255,.8)}",
    ".ap-bt{margin:6px 0 0;font:500 15px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F;min-height:1.5em}",
    ".ap-bt .cur{display:inline-block;width:2px;height:1em;margin-left:2px;vertical-align:-2px;background:#B3553E;animation:ap-cur 1s steps(2) infinite}",
    "@keyframes ap-cur{50%{opacity:0}}",
    ".ap-esc{display:inline-flex;gap:5px;padding:8px 2px 2px}.ap-esc i{width:7px;height:7px;border-radius:50%;background:#B9B0A8;animation:ap-esc 1.2s ease-in-out infinite}.ap-esc i:nth-child(2){animation-delay:.18s}.ap-esc i:nth-child(3){animation-delay:.36s}",
    "@keyframes ap-esc{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}",
    ".ap-img{margin:12px 0 0;border-radius:16px;overflow:hidden;background:#EFEAE4;opacity:0;filter:blur(22px) saturate(.5);transform:scale(.97);transition:opacity 2.4s ease,filter 2.8s cubic-bezier(.2,.7,.2,1),transform 2.8s cubic-bezier(.2,.7,.2,1)}",
    ".ap-img.ve{opacity:1;filter:none;transform:none}.ap-img img{display:block;width:100%;max-height:34vh;object-fit:cover;object-position:top}",
    ".ap-fin{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:6;display:none;justify-content:center;gap:10px;padding:0 16px}",
    ".ap.abierta .ap-fin{display:flex}.ap.abierta .ap-pila{bottom:calc(env(safe-area-inset-bottom) + 96px)}",
    ".ap-fin button{min-height:48px;border:0;border-radius:24px;padding:0 20px;font:600 14px Montserrat,system-ui,sans-serif;color:#3E3F3F;background:rgba(250,248,246,.94);cursor:pointer}",
    "@media (prefers-reduced-motion:reduce){.ap-b,.ap-roca,.ap-est,.ap-img{transition-duration:.01s!important}.ap.oye .ap-nube{animation:none}}"
  ].join("\n");

  var A = { root: null, dato: null, corre: 0, voz: null };
  function montar() {
    if (A.root) return A.root;
    if (!d.getElementById("ap-css")) { var s = el("style"); s.id = "ap-css"; s.textContent = CSS; d.head.appendChild(s); }
    var r = el("div", "ap"); r.setAttribute("role", "dialog"); r.setAttribute("aria-label", "Lo que está pensando");
    r.innerHTML = '<div class="ap-velo"></div><div class="ap-nubes atras"></div><div class="ap-nubes medio"></div>' +
      '<button type="button" class="ap-x" aria-label="Volver"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<button type="button" class="ap-parar">Parar</button>' +
      '<div class="ap-roca"></div>' +
      '<div class="ap-est"><span class="ap-quien"></span><h2 class="ap-tit"></h2><span class="ap-meta"></span><p class="ap-res"></p>' +
      '<div class="ap-pie"><button type="button" class="ap-oir"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 11v2"/></svg><span>Escucha lo que pienso</span></button>' +
      '<button type="button" class="ap-chat">Preguntarle en el chat</button></div></div>' +
      '<div class="ap-pila" aria-live="polite"></div><div class="ap-nubes delante"></div><div class="ap-niebla"></div>' +
      '<div class="ap-fin"><button type="button" class="ap-otra">Escuchar otra vez</button><button type="button" class="ap-vol">Volver</button></div>';
    d.body.appendChild(r); A.root = r;
    nubes($(".ap-nubes.atras", r), 6, 1); nubes($(".ap-nubes.medio", r), 4, 2); nubes($(".ap-nubes.delante", r), 5, 3);
    $(".ap-x", r).onclick = function () { if (r.classList.contains("oye")) parar(true); else cerrar(); };
    $(".ap-parar", r).onclick = function () { parar(true); };
    $(".ap-oir", r).onclick = function () { escuchar(); };
    $(".ap-otra", r).onclick = function () { escuchar(); };
    $(".ap-vol", r).onclick = function () { parar(true); };
    $(".ap-chat", r).onclick = function () {
      var x = A.dato || {}; cerrar();
      try { if (w.SANav && SANav.chat) SANav.chat({ texto: "¿Cómo va «" + (x.nombre || "el pedido") + "»? Cuéntame qué pasó, qué has hecho y en qué estado está.", orbita: x.id || "" }); } catch (e) {}
    };
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && r.classList.contains("on")) { if (r.classList.contains("oye")) parar(true); else cerrar(); } });
    return r;
  }
  /* nubes de distinto tamaño, cada una con su deriva lenta; la capa de delante pasa por encima de las burbujas */
  function nubes(capa, n, k) {
    for (var i = 0; i < n; i++) {
      var c = el("span", "ap-nube"), t = 22 + ((i * 7 + k * 5) % 14), sz = (k === 3 ? 340 : 240) + ((i * 53 + k * 31) % 220);
      c.style.cssText = "width:" + sz + "px;height:" + Math.round(sz * .62) + "px;left:" + ((i * 37 + k * 19) % 100) + "%;top:" + ((i * 29 + k * 23) % 100) + "%;margin:-" + Math.round(sz / 2) + "px 0 0 -" + Math.round(sz / 2) + "px;" +
        "--dx:" + (i % 2 ? "" : "-") + (30 + (i * 13) % 50) + "px;--dy:" + (i % 3 ? "-" : "") + (14 + (i * 11) % 30) + "px;--ds:" + (1 + ((i % 3) - 1) * .08) + ";--t:" + t + "s;animation-delay:-" + (i * 3) + "s";
      capa.appendChild(c);
    }
  }
  function haloDe(q) { try { return w.SANav && SANav.halo ? SANav.halo(q === "claudio" ? "claudio" : "alma") : ""; } catch (e) { return ""; } }
  function pintarEstado(x) {
    var r = montar(), q = x.quien === "claudio" ? "claudio" : "alma", hl = haloDe(q);
    r.style.setProperty("--ap-halo", hl || (q === "claudio" ? "#F5821F" : "#E9826A"));
    var rc = $(".ap-roca", r); rc.innerHTML = "";
    try { if (w.SANav && SANav.roca) { var st = SANav.roca(rc, { tam: "portal", hace: x.en_curso !== false }); if (st && hl) st.style.setProperty("--san-halo", hl); if (w.SAPulso && st) SAPulso.enFase(st); } } catch (e) {}
    $(".ap-quien", r).textContent = nombre(q) + (x.en_curso === false ? " ya terminó" : " está pensando");
    $(".ap-tit", r).textContent = x.nombre || "Pedido en curso";
    var meta = []; if (x.paso) meta.push(x.paso); if (x.desde) meta.push("empezó " + hace(x.desde)); $(".ap-meta", r).textContent = meta.join(" · ");
    $(".ap-res", r).textContent = x.resumen || (x.paso ? nombre(q) + " va en «" + x.paso.toLowerCase() + "»." : "Todavía no hay pasos guardados.");
    var hay = (x.pensamientos || []).length > 0, b = $(".ap-oir", r); b.disabled = !hay; $(".ap-oir span", r).textContent = hay ? "Escucha lo que pienso" : "Aún no hay pensamientos";
  }
  function cargar(x) {
    var dd = w.ALMA && ALMA.destino ? ALMA.destino() : null, ses = null;
    try { ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {}
    if (!dd || !dd.url) return Promise.resolve(null);
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store", body: JSON.stringify({ hub: 1, action: "pedidoPensamientos", id: x.id, token: dd.token, session: ses }) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function abrir(x) {
    x = x || {}; var r = montar(); A.corre++;
    A.dato = { id: x.id, quien: x.quien, nombre: x.nombre, paso: x.paso, desde: x.desde, en_curso: x.estado ? x.estado === "en_curso" : true, pensamientos: [] };
    r.classList.remove("oye", "abierta", "corta"); $(".ap-pila", r).innerHTML = "";
    pintarEstado(A.dato); r.classList.add("on");
    var n = A.corre;
    cargar(x).then(function (j) {
      if (n !== A.corre || !j || !j.ok) return;
      A.dato = Object.assign({}, A.dato, j, { id: x.id }); pintarEstado(A.dato);
    });
  }
  function cerrar() {
    if (!A.root) return; parar(false); A.root.classList.remove("on");
  }
  /* la voz: la local de la app (o la del navegador) por SAPrueba; sin ella, el tiempo de leerla */
  function decir(t, q) {
    var v = w.SAPrueba && SAPrueba.voz;
    if (v && v.decir) { try { return Promise.resolve(v.decir(t, q)).catch(function () {}); } catch (e) {} }
    return espera(Math.min(9000, 900 + t.length * 55));
  }
  function callar() { var v = w.SAPrueba && SAPrueba.voz; try { if (v && v.callar) v.callar(); } catch (e) {} }
  function apilar() {
    var bs = A.root.querySelectorAll(".ap-b"), n = bs.length;
    Array.prototype.forEach.call(bs, function (b, i) { var k = Math.min(4, n - 1 - i); b.className = "ap-b k" + k; });
  }
  function burbuja(q, ts) {
    var b = el("div", "ap-b"), h = el("div", "ap-bh"); h.appendChild(el("i")); h.appendChild(el("span", "", nombre(q) + (ts ? " · " + hace(ts) : " · ahora")));
    var bx = el("div", "ap-bx"); b.appendChild(h); b.appendChild(bx); $(".ap-pila", A.root).appendChild(b);
    void b.offsetWidth; apilar(); return bx;
  }
  /* las letras salen al ritmo de la voz (más o menos 14 por segundo) */
  function escribir(p, t, n) {
    var i = 0, cur = el("span", "cur"); p.textContent = ""; var tx = d.createTextNode(""); p.appendChild(tx); p.appendChild(cur);
    return new Promise(function (ok) {
      (function paso() {
        if (n !== A.corre) return ok();
        i = Math.min(t.length, i + (RM ? t.length : 2)); tx.nodeValue = t.slice(0, i);
        if (i >= t.length) { cur.remove(); return ok(); }
        setTimeout(paso, 140);
      })();
    });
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
          bx.innerHTML = ""; var pt = el("p", "ap-bt"); bx.appendChild(pt);
          var habla = decir((k ? "Mmm… " : "") + p.texto, q);
          return Promise.all([habla, escribir(pt, p.texto, n)]).then(function () {
            if (!vivo() || !p.img || !p.img.src) return;
            var f = el("div", "ap-img"), im = el("img"); im.src = p.img.src; im.alt = p.img.alt || ""; f.appendChild(im); bx.appendChild(f);
            void f.offsetWidth; f.classList.add("ve");
            return Promise.all([decir(p.img.narra || p.img.alt || "Mira, así se ve.", q), espera(RM ? 300 : 2600)]);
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
    A.root.classList.remove("oye", "abierta");
    setTimeout(function () { if (A.root) { A.root.classList.remove("corta"); $(".ap-pila", A.root).innerHTML = ""; } }, 500);
  }
  w.AlmaPiensa = { abrir: abrir, cerrar: cerrar, escuchar: escuchar, abierto: function () { return !!(A.root && A.root.classList.contains("on")); } };

  /* ── Audio rápido ── */
  var AU = { espera: [], estado: null, demo: null };
  function nativo() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  function pedirApp(m) {
    return new Promise(function (ok) {
      var t = setTimeout(function () { ok({ ok: false, error: "sin_respuesta" }); }, 1800);
      AU.espera.push(function (o) { clearTimeout(t); ok(o); });
      try { w.webkit.messageHandlers.alma.postMessage(Object.assign({ accion: "audio_rapido" }, m)); } catch (e) { clearTimeout(t); ok({ ok: false }); }
    });
  }
  w.AlmaAudio = {
    /* la app contesta aquí: { ok, salida, micro, hay: { lentes } } */
    estado: function (o) { AU.estado = o; var f = AU.espera.splice(0); f.forEach(function (g) { g(o); }); },
    /* la vista previa (banco de prueba) lo simula: AlmaAudio.simular({ salida, micro, hay }) */
    simular: function (o) { AU.demo = Object.assign({ ok: true }, o); },
    hay: function () { return nativo() || !!AU.demo; },
    leer: function () { if (AU.demo) return Promise.resolve(AU.demo); return nativo() ? pedirApp({ que: "leer" }) : Promise.resolve({ ok: false }); },
    poner: function (que, valor) {
      if (AU.demo) { AU.demo[que] = valor; return Promise.resolve({ ok: true }); }
      var m = { que: "poner" }; m[que] = valor; return nativo() ? pedirApp(m) : Promise.resolve({ ok: false });
    }
  };
})(window, document);

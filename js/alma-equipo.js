/* Tu equipo en esferas (Juan, 23-nov-2026, Hub #990): «cuando yo pregunte en qué está trabajando el equipo, deberían de
   aparecer esferas alrededor del botón roca de Alma, como cuando hacemos un tap y aparecen las esferas de la persona, solo
   que en este caso serían todo el equipo, incluido Claudio, como desarrollo. […] Finanzas tomó esa decisión, hizo esto,
   pero están esperando tu decisión para esto. ¿Lo apruebas? Sí, no. Bueno, siguiente.»

   Lo pinta la página del inicio de la app (alma/inicio.html) con los datos del Hub (apps-script/equipos.js,
   eqEsferasDatos_): una esfera por área del equipo alrededor de la roca, con cuántas cosas esperan tu sí. Abajo, la
   tarjeta del área al frente: lo que hizo y UNA decisión a la vez, con sus botones:
     · propuesta  Sí / No (lo mismo que Agentes: agDecidir_)
     · pregunta   las opciones de Claudio (lo mismo que Pendientes: «mp:<id>»)
     · unir       Unir (lo mismo que Pendientes)
   y «Siguiente» (la siguiente decisión del área o, al final, la siguiente área que espera algo). Tocar otra esfera la pone
   al frente. Se cierra con ✕ o tocando la roca.
   Se abre sola: en una llamada, con la tarjeta de la llamada tipo «datos» clase «equipo» (AlmaEquipo.tarjeta); en el chat,
   cuando la respuesta trae `equipo` (la página envuelve ALMA.opEnviar). En una llamada, lo que Juan toca se le cuenta a
   Alma (cfg.voz) para que la voz siga en la misma área.
   Mismas piedras que las esferas de las áreas (.esf de inicio.html): alabastro, anillo fino de su color, halo que respira. */
(function (w, d) {
  "use strict";
  if (w.AlmaEquipo) return;
  var ICON = {
    operaciones: '<path d="M4 7h16M4 12h10M4 17h6"/><circle cx="18" cy="16" r="2.6"/>',
    huespedes: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v8.5h11V10"/><path d="M10.5 18.5v-4h3v4"/>',
    finanzas: '<path d="M6 18.5v-4M12 18.5v-8M18 18.5V5.5"/>',
    crecimiento: '<path d="M4.5 17.5 10 12l3 3 6.5-7"/><path d="M15 8h4.5v4.5"/>',
    marketing: '<path d="M4.5 10v4l9 4V6z"/><path d="M13.5 9.5a3 3 0 0 1 0 5"/><path d="M7 14.5l1.2 4"/>',
    mantenimiento: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4.5 15.5l4 4 5-5a4 4 0 0 0 5-5l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    mejora: '<path d="M12 4.5v3M12 16.5v3M4.5 12h3M16.5 12h3"/><circle cx="12" cy="12" r="3.4"/>',
    desarrollo: '<path d="M9 8 5 12l4 4M15 8l4 4-4 4"/>'
  };
  var COLOR = {
    operaciones: ["#E9826A", "#F2B08F"], huespedes: ["#D99AA0", "#F0C4C3"], finanzas: ["#8FB38C", "#C3D9B8"], crecimiento: ["#E3A47F", "#F3CDA6"],
    marketing: ["#C98BB3", "#E8C5DC"], mantenimiento: ["#8FA5C8", "#C2D0E6"], mejora: ["#A9A4CC", "#D5D1EA"], desarrollo: ["#6F9AA8", "#BFD8DF"]
  };
  var RM = w.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var S = { cfg: {}, datos: null, abierta: false, foco: "", i: 0, capa: null, card: null, esf: [], voz: false, ocupado: false, geo: null, hechos: {} };

  var css = [
    ".eqp{position:fixed;inset:0;z-index:870;pointer-events:none;font-family:Montserrat,system-ui,-apple-system,sans-serif}",
    "body.eqp-on #sa-nav-root .san-ov,body.eqp-on #sa-nav-root .san-ov-bg{pointer-events:none!important}",
    "body.eqp-on #sa-nav-root .san-rock{pointer-events:auto!important}",
    /* como con las esferas de las áreas: «Toca a Alma», los botones de abajo y los chicos se van mientras se ve el equipo */
    "body.eqp-on #sa-nav-root .san-ov-ui,body.eqp-on #sa-nav-root .san-ov-st,body.eqp-on .hola,body.eqp-on .orbita,body.eqp-on .ajustes.col,body.eqp-on .ajustes.avion,body.eqp-on .vj-vivo,body.eqp-on .vj-salas,body.eqp-on .pob-s,body.eqp-on .pob-orb,body.eqp-on .bv,body.eqp-on .barra-av{opacity:0!important;pointer-events:none!important;transition:opacity .15s!important}",
    ".eqp .esf{opacity:0;transition:opacity .35s ease}",
    ".eqp.on .esf{pointer-events:auto}",
    ".eqp .esf .piedra svg{color:#B9B0A7}",
    ".eqp .esf.frente .piedra svg{color:var(--c)}",
    ".eqp .esf .nom{opacity:1;font-size:9px;letter-spacing:.07em;top:calc(100% + 7px)}",
    ".eqp .esf .quien{position:absolute;left:50%;top:calc(100% + 19px);transform:translateX(-50%);white-space:nowrap;font:500 9.5px Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.85);text-shadow:0 1px 8px rgba(40,25,25,.5)}",
    ".eqp .esf .cuenta{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#E9826A;color:#fff;font:700 10.5px/20px Montserrat,system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2.5px rgba(255,255,255,.85),0 3px 6px rgba(160,70,50,.3);z-index:2}",
    ".eqp .esf.al-dia .cuenta{display:none}",
    ".eqp .esf.al-dia .piedra{filter:saturate(.6)}",
    ".eqp .esf .pres{transition:transform .45s cubic-bezier(.3,1.5,.5,1)}",
    ".eqp .esf.frente .pres{transform:scale(1.16)}",
    ".eqp .esf.frente .halo{opacity:.95}",
    ".eqp.con-frente .esf:not(.frente){opacity:.72}",
    /* La tarjeta del área al frente: vidrio claro, abajo, sobre el atardecer */
    ".eqp-card{position:fixed;left:50%;bottom:max(16px,calc(env(safe-area-inset-bottom) + 10px));width:min(420px,calc(100vw - 32px));transform:translate(-50%,24px);opacity:0;pointer-events:none;",
    "box-sizing:border-box;padding:16px 16px 14px;border-radius:24px;background:rgba(251,250,248,.9);-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);",
    "box-shadow:0 20px 44px -18px rgba(60,35,30,.45),inset 0 0 0 .5px rgba(255,255,255,.7);color:#3E3A37;transition:opacity .35s ease,transform .5s cubic-bezier(.3,1.2,.5,1)}",
    ".eqp.on .eqp-card{opacity:1;transform:translate(-50%,0);pointer-events:auto}",
    ".eqp-cab{display:flex;align-items:center;gap:8px;margin:0 0 8px}",
    ".eqp-pt{width:10px;height:10px;border-radius:50%;background:var(--c,#E9826A);flex:none}",
    ".eqp-area{font:700 12px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.1em;text-transform:uppercase;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".eqp-pos{font:600 11px Montserrat,system-ui,sans-serif;color:#9C928A;white-space:nowrap}",
    ".eqp-x{width:32px;height:32px;margin:-6px -6px -6px 0;border:0;border-radius:50%;background:none;color:#9C928A;display:grid;place-items:center;cursor:pointer;flex:none}",
    ".eqp-x svg{width:16px;height:16px}",
    ".eqp-hizo{font:500 12.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6862;margin:0 0 10px}",
    ".eqp-hizo b{font-weight:700;color:#3E3A37}",
    ".eqp-eti{font:700 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#C9705E;margin:0 0 4px}",
    ".eqp-tit{font:600 15px/1.35 Montserrat,system-ui,sans-serif;margin:0 0 4px;color:#2F2B28}",
    ".eqp-por{font:500 12.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6862;margin:0 0 12px;max-height:5.8em;overflow:auto}",
    ".eqp-vacio{font:500 13px/1.45 Montserrat,system-ui,sans-serif;color:#6F6862;margin:2px 0 12px}",
    ".eqp-bts{display:flex;flex-wrap:wrap;gap:8px}",
    ".eqp-bt{flex:1 1 auto;min-height:44px;padding:0 14px;border:0;border-radius:14px;font:600 13.5px Montserrat,system-ui,sans-serif;cursor:pointer;background:#ECE9E5;color:#3E3A37;touch-action:manipulation}",
    ".eqp-bt.si{background:#E9826A;color:#fff}",
    ".eqp-bt.sig{flex:0 0 auto;background:none;color:#6F6862;padding:0 8px}",
    ".eqp-bt:disabled{opacity:.5}",
    ".eqp-bt:active{transform:scale(.97)}",
    ".eqp-nota{font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#5F8A5E;margin:8px 0 0;min-height:1em}",
    ".eqp-nota.mal{color:#B4452A}",
    ".eqp-nota:empty{display:none}",
    "@media (prefers-color-scheme:dark){.eqp-card{background:rgba(40,36,34,.88);color:#F1EEEA}.eqp-tit{color:#FBFAF8}.eqp-hizo,.eqp-por,.eqp-vacio{color:#CFC8C1}.eqp-hizo b{color:#FBFAF8}.eqp-bt{background:#4A4440;color:#F1EEEA}.eqp-bt.sig{background:none;color:#CFC8C1}}",
    "@media (prefers-reduced-motion:reduce){.eqp-card,.eqp .esf,.eqp .esf .pres{transition:opacity .2s ease}}"
  ].join("");

  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function equipos() { return (S.datos && S.datos.equipos) || []; }
  function area(k) { return equipos().filter(function (e) { return e.k === k; })[0] || null; }
  function pendientes(e) { return e ? (e.items || []).filter(function (it) { return !S.hechos[it.id]; }) : []; }
  function conAlgo() { return equipos().filter(function (e) { return pendientes(e).length; }); }

  function armar() {
    if (S.capa) return;
    var st = el("style"); st.textContent = css; d.head.appendChild(st);
    S.capa = el("div", "eqp"); S.capa.setAttribute("aria-label", "Tu equipo"); S.capa.setAttribute("role", "dialog");
    S.card = el("div", "eqp-card"); S.card.setAttribute("aria-live", "polite");
    S.capa.appendChild(S.card); d.body.appendChild(S.capa);
    w.addEventListener("resize", function () { if (S.abierta) { S.geo = geo(); escena(); pintarEsferas(); } });
  }
  /* Dónde va cada una: un círculo alrededor de la roca (que se encoge), arriba de la tarjeta. */
  function geo() {
    var W = innerWidth, H = innerHeight, n = Math.max(1, equipos().length);
    var dd = Math.max(46, Math.min(62, W * .13)), alma = Math.max(84, Math.min(112, W * .24));
    /* Un óvalo un poco más alto que ancho: en el teléfono sobra alto y así los nombres no chocan con la esfera de al lado. */
    var R = Math.max(alma / 2 + dd / 2 + 30, Math.min(150, W / 2 - dd / 2 - 40)), Ry = Math.min(R * 1.16, (H - 300) / 2 - dd / 2);
    if (Ry < R * .9) Ry = R * .9;
    var card = S.card ? Math.max(200, S.card.offsetHeight || 230) : 230;
    var top = 60 + Ry + dd / 2, bajo = H - card - 30 - Ry - dd / 2 - 30;
    var cy = Math.max(top, Math.min(H * .36, bajo));
    return { W: W, H: H, d: dd, R: R, Ry: Ry, cx: W / 2, cy: cy, alma: alma, n: n };
  }
  function escena() { if (w.SANav && SANav.escena && S.geo) try { SANav.escena({ y: S.geo.cy / S.geo.H, s: S.geo.alma }); } catch (e) {} }

  function pintarEsferas() {
    var g = S.geo; if (!g) return;
    S.esf.forEach(function (b, i) {
      var ang = (-90 + i * 360 / g.n) * Math.PI / 180, x = g.cx + Math.cos(ang) * g.R, y = g.cy + Math.sin(ang) * g.Ry;
      b.style.setProperty("--d", g.d.toFixed(1) + "px");
      b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    });
  }
  function armarEsferas() {
    S.esf.forEach(function (b) { b.remove(); }); S.esf = [];
    equipos().forEach(function (e, i) {
      var b = el("button", "esf eq-" + e.k); b.type = "button";
      b.setAttribute("data-nivel-id", "area:" + e.k);   // los gestos la pueden señalar y entrar (js/sa-niveles.js, nivel 0)
      var c = COLOR[e.k] || COLOR.mejora; b.style.setProperty("--c", c[0]); b.style.setProperty("--c2", c[1]);
      b.innerHTML = '<span class="resp"><span class="pres"><span class="halo"></span><span class="piedra"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[e.k] || ICON.mejora) + "</svg></span></span></span>";
      b.querySelector(".pres").appendChild(el("span", "cuenta"));
      b.appendChild(el("span", "nom", e.n));
      if (e.quien) b.appendChild(el("span", "quien", e.quien));
      b.onclick = function () { enfocar(e.k, true); };
      S.capa.insertBefore(b, S.card); S.esf.push(b);
    });
    marcar();
  }
  /* Cuántas esperan en cada esfera y cuál está al frente */
  function marcar() {
    var algo = false;
    equipos().forEach(function (e, i) {
      var b = S.esf[i]; if (!b) return; var n = pendientes(e).length;
      b.querySelector(".cuenta").textContent = n ? String(n) : "";
      b.classList.toggle("al-dia", !n); b.classList.toggle("frente", e.k === S.foco); if (e.k === S.foco) algo = true;
      b.setAttribute("aria-label", e.n + (e.quien ? " (" + e.quien + ")" : "") + (n ? ": " + n + (n === 1 ? " cosa espera tu sí" : " cosas esperan tu sí") : ": al día"));
      b.setAttribute("aria-pressed", e.k === S.foco ? "true" : "false");
    });
    S.capa.classList.toggle("con-frente", algo);
  }
  /* La salida escalonada: de la roca hacia su lugar (sin animación con «reducir movimiento») */
  function entrar() {
    S.esf.forEach(function (b, i) {
      b.style.transition = "none"; b.style.opacity = "0";
      setTimeout(function () { if (!S.abierta) return; b.style.transition = ""; b.style.opacity = "1"; }, RM ? 0 : 60 + i * 45);
    });
  }

  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  function pintarCard(nota, mal) {
    var e = area(S.foco), c = S.card; c.innerHTML = "";
    if (!e) return;
    var col = (COLOR[e.k] || COLOR.mejora)[0]; c.style.setProperty("--c", col);
    var L = pendientes(e); if (S.i >= L.length) S.i = 0;
    var cab = el("div", "eqp-cab"); cab.appendChild(el("span", "eqp-pt"));
    cab.appendChild(el("span", "eqp-area", e.n + (e.quien ? " · " + e.quien : "")));
    if (L.length > 1) cab.appendChild(el("span", "eqp-pos", (S.i + 1) + " de " + L.length));
    var x = el("button", "eqp-x"); x.type = "button"; x.innerHTML = X; x.setAttribute("aria-label", "Cerrar tu equipo"); x.onclick = function () { cerrar(); };
    cab.appendChild(x); c.appendChild(cab);
    if (e.hizo || e.trabaja || e.vencieron) {
      var h = el("p", "eqp-hizo");
      if (e.hizo) { h.appendChild(el("b", "", "Hizo: ")); h.appendChild(d.createTextNode(e.hizo + (e.cuando ? " (" + e.cuando + ")" : ""))); }
      if (e.trabaja) { if (e.hizo) h.appendChild(d.createTextNode(" ")); h.appendChild(d.createTextNode(e.trabaja)); }
      /* Lo que venció sin decidirse esta semana (pasó su fecha o 7 días; agVencer_, Juan 12-dic-2026) */
      if (e.vencieron) { if (e.hizo || e.trabaja) h.appendChild(d.createTextNode(" ")); h.appendChild(el("b", "", "Vencieron: ")); h.appendChild(d.createTextNode(e.vencieron + " sin decidir esta semana.")); }
      c.appendChild(h);
    }
    var bts = el("div", "eqp-bts"), it = L[S.i];
    if (!it) {
      c.appendChild(el("p", "eqp-vacio", "Nada espera tu sí en " + e.n + "."));
      var sigA = siguienteArea();
      if (sigA) boton(bts, "si", "Ver " + sigA.n, function () { enfocar(sigA.k, true); });
      else boton(bts, "", "Cerrar", function () { cerrar(); });
    } else {
      c.appendChild(el("p", "eqp-eti", it.tipo === "unir" ? "Listo para unir" : it.tipo === "pregunta" ? "Claudio pregunta" : "Espera tu sí"));
      c.appendChild(el("p", "eqp-tit", it.titulo));
      if (it.porque) c.appendChild(el("p", "eqp-por", it.porque));
      if (it.tipo === "propuesta") {
        boton(bts, "", "No", function () { decidir(it, false); });
        boton(bts, "si", "Sí, apruébalo", function () { decidir(it, true); });
      } else if (it.tipo === "unir") {
        boton(bts, "si", "Unir", function () { unir(it); });
      } else if (it.tipo === "pregunta") {
        (it.opciones || []).forEach(function (o, k) { boton(bts, k ? "" : "si", o, function () { responder(it, o); }); });
        if (!(it.opciones || []).length) boton(bts, "si", "Responder en el chat", function () { cerrar(); try { w.dispatchEvent(new CustomEvent("sa-equipo-responder", { detail: { id: it.id, titulo: it.titulo } })); } catch (x2) {} });
      }
      boton(bts, "sig", "Siguiente ›", function () { siguiente(true); });
    }
    c.appendChild(bts);
    var n = el("p", "eqp-nota" + (mal ? " mal" : ""), nota || ""); c.appendChild(n);
  }
  function boton(cont, cls, txt, fn) {
    var b = el("button", "eqp-bt" + (cls ? " " + cls : ""), txt); b.type = "button";
    b.onclick = function () { if (S.ocupado) return; fn(); };
    cont.appendChild(b); return b;
  }
  function bloquear(on) { S.ocupado = on; [].forEach.call(S.card.querySelectorAll(".eqp-bt"), function (b) { b.disabled = on; }); }

  /* La siguiente área que espera algo (en el orden de las esferas, después de la del frente) */
  function siguienteArea() {
    var L = equipos(), i = L.map(function (e) { return e.k; }).indexOf(S.foco);
    for (var k = 1; k <= L.length; k++) { var e = L[(i + k) % L.length]; if (e.k !== S.foco && pendientes(e).length) return e; }
    return null;
  }
  function siguiente(tocado) {
    var e = area(S.foco), L = pendientes(e);
    if (S.i + 1 < L.length) { S.i++; pintarCard(); if (tocado) contar("Juan pasó a la siguiente de " + e.n + "."); return; }
    var s = siguienteArea();
    if (s) { enfocar(s.k, tocado); return; }
    S.i = 0; pintarCard(L.length ? "" : "Ya no queda nada esperando tu sí.");
  }
  function enfocar(k, tocado) {
    if (!area(k)) return;
    var cambio = k !== S.foco; S.foco = k; if (cambio) S.i = 0;
    marcar(); pintarCard(); S.geo = geo(); escena(); pintarEsferas();
    if (tocado && cambio) contar("Juan abrió en la pantalla la esfera de " + area(k).n + ".");
  }
  /* En una llamada: lo que Juan hace con el dedo, Alma lo sabe (así la voz sigue en la misma área) */
  function contar(que) {
    if (!S.voz || !S.cfg.voz) return;
    var e = area(S.foco), it = pendientes(e)[S.i];
    var t = "[Tu equipo] " + que + (e ? " En pantalla: " + e.n + (e.hizo ? ". Hizo: " + e.hizo : "") +
      (it ? ". Espera su sí: «" + it.titulo + "»" + (it.n ? " (propuesta número " + it.n + ")" : "") + ". Díselo en una o dos frases y pregúntale si lo aprueba." : ". Nada espera su sí ahí; ofrécele la siguiente área.") : "");
    try { S.cfg.voz(t); } catch (x) {}
  }
  function hecho(it, nota) {
    S.hechos[it.id] = 1; marcar();
    var e = area(S.foco), L = pendientes(e);
    if (S.i >= L.length) S.i = 0;
    pintarCard(nota);
    recargar();
  }
  function decidir(it, si) {
    if (!S.cfg.decidir) return;
    bloquear(true);
    Promise.resolve(S.cfg.decidir(it.id, si)).then(function (r) {
      bloquear(false);
      var x = r && r.decididas && r.decididas[0];
      if (!r || r.ok === false || (x && x.estado === "error")) { pintarCard("No salió: " + ((x && x.error) || (r && r.error) || "inténtalo otra vez") + ".", true); return; }
      hecho(it, si ? "Aprobado: ya se hizo." : "Listo, no se hace.");
      contar("Juan " + (si ? "aprobó" : "rechazó") + " en la pantalla «" + it.titulo + "»; no se lo vuelvas a preguntar.");
    }, function () { bloquear(false); pintarCard("Sin conexión: inténtalo otra vez.", true); });
  }
  function responder(it, texto) {
    if (!S.cfg.responder) return;
    bloquear(true);
    Promise.resolve(S.cfg.responder(it.id, texto)).then(function (r) {
      bloquear(false);
      if (!r || r.ok === false) { pintarCard("No salió: " + ((r && r.error) || "inténtalo otra vez") + ".", true); return; }
      hecho(it, "Le llegó a Claudio: «" + texto + "».");
      contar("Juan respondió en la pantalla a Claudio en «" + it.titulo + "»: «" + texto + "». Ya le llegó; no se lo vuelvas a preguntar.");
    }, function () { bloquear(false); pintarCard("Sin conexión: inténtalo otra vez.", true); });
  }
  function unir(it) {
    if (!S.cfg.unir || !it.pr) return;
    bloquear(true);
    Promise.resolve(S.cfg.unir(it.pr)).then(function (r) {
      bloquear(false);
      if (!r || r.ok === false) { pintarCard("No se pudo unir: " + ((r && (r.error || r.mensaje)) || "inténtalo otra vez") + ".", true); return; }
      hecho(it, "Unido: se publica solo en unos minutos.");
      contar("Juan unió en la pantalla «" + it.titulo + "».");
    }, function () { bloquear(false); pintarCard("Sin conexión: inténtalo otra vez.", true); });
  }
  /* Datos frescos por detrás (sin mover lo que Juan ve) */
  function recargar() {
    if (!S.cfg.cargar) return Promise.resolve(null);
    return Promise.resolve(S.cfg.cargar()).then(function (r) { if (r && r.ok && S.abierta) aplicar(r, null); return r; }, function () { return null; });
  }
  function aplicar(datos, foco) {
    var antes = equipos().map(function (e) { return e.k; }).join(",");
    S.datos = datos; S.hechos = {};
    if (!S.capa) armar();
    if (equipos().map(function (e) { return e.k; }).join(",") !== antes) { armarEsferas(); if (S.abierta) entrar(); } else marcar();
    var f = foco && area(foco) ? foco : area(S.foco) ? S.foco : ((conAlgo()[0] || equipos()[0] || {}).k || "");
    if (f !== S.foco) { S.foco = f; S.i = 0; }
    marcar(); pintarCard();
  }

  function abrir(datos, o) {
    o = o || {}; armar();
    if (o.voz) { S.voz = true; S.i = 0; }
    var yaAbierta = S.abierta;
    if (datos) aplicar(datos, o.foco);
    else if (!S.datos) { return recargar().then(function (r) { if (r && r.ok) abrir(r, o); }); }
    else if (o.foco && area(o.foco)) { S.foco = o.foco; S.i = 0; marcar(); pintarCard(); }
    if (!equipos().length) return;
    S.abierta = true; d.body.classList.add("eqp-on");
    if (S.cfg.alAbrir) try { S.cfg.alAbrir(); } catch (x) {}
    S.capa.classList.add("on");
    S.geo = geo(); escena(); pintarEsferas();
    if (!yaAbierta) { entrar(); if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {} }
    if (!datos) recargar();
  }
  function cerrar() {
    if (!S.abierta) return;
    S.abierta = false; S.voz = false; d.body.classList.remove("eqp-on"); S.capa.classList.remove("on", "con-frente");
    S.esf.forEach(function (b, i) { b.style.opacity = "0"; });
    if (w.SANav && SANav.escena) try { SANav.escena(null); } catch (x) {}
    if (S.cfg.alCerrar) try { S.cfg.alCerrar(); } catch (x) {}
  }

  w.AlmaEquipo = {
    /* cfg: { cargar, decidir(id, si), responder(id, texto), unir(pr), voz(texto), alAbrir, alCerrar } */
    iniciar: function (cfg) { S.cfg = cfg || {}; },
    abrir: abrir, cerrar: cerrar,
    abierta: function () { return S.abierta; },
    /* Los datos de las esferas (los niveles de adentro los usan: js/sa-niveles.js) */
    datos: function () { return S.datos; },
    /* La tarjeta de la llamada (tipo «datos», clase «equipo»): abre las esferas con el área de la que habla Alma al frente.
       Devuelve true si era suya (la página no pinta el tablero). */
    tarjeta: function (t) {
      if (!t || t.tipo !== "datos" || t.clase !== "equipo" || !t.equipo || !t.equipo.equipos) return false;
      abrir({ ok: true, ts: t.equipo.ts, esperan: t.equipo.esperan, equipos: t.equipo.equipos }, { foco: t.equipo.foco, voz: true });
      return true;
    },
    /* Para las capturas y las pruebas */
    probar: function (datos, foco) { abrir(datos, { foco: foco }); }
  };
})(window, document);

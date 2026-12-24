/* ═══ BANNER DE LOS 4 (Juan, 24-dic-2026; eligió A · Producto en el banco pjmy234ww6599) ═══════════════════════════════
   Una foto grande, un titular corto y un botón, con la marca propia de Alma: no la de Spacio AM. Siempre los mismos cuatro
   ejemplos (un viaje, una compra, una reserva y un proyecto); de cada uno, la versión que va con la persona: su ciudad y sus
   temas, que manda el Hub (apps-script/bannerpersona.js). Las fotos son la colección de Alma (assets/alma/fotos): no se
   genera ninguna por persona. «Pruébalo» abre el buscador con el ejemplo escrito; nada se manda solo.
     AlmaBanner.elegir(persona, semana) → [{ f, tipo, t, p, e }] · pura
     AlmaBanner.montar(caja, { alProbar: fn(texto) }) → { persona(p) }
   Cambia de foto solo una vuelta y se queda quieto; tocarlo lo para. Con «reducir movimiento» no se mueve solo.
   Revisión: .github/banner-los-4.js. Decisión 201 (docs/decisiones/201-fotos-y-banner-de-alma.md) */
(function (w) {
  "use strict";
  var TIPOS = ["viaje", "compra", "reserva", "proyecto"], CLAVE = "alma_banner_1";
  /* f: la foto · te: los temas · en: dónde tiene sentido (sin él, en cualquier lugar) · y: qué parte de la foto manda.
     {c} es la ciudad; sin ciudad conocida se usa el texto que va después de la barra. */
  var FICHAS = [
    { f: "tren", tipo: "viaje", te: ["mar", "deporte", "viaje"], en: "europa", t: "La costa en tren, este viernes.", p: "Buscan boletos y hotel. Tú eliges.", e: "Tren y hotel en la costa desde {c}, de viernes a domingo|Tren y hotel en la costa, de viernes a domingo" },
    { f: "patio", tipo: "viaje", te: ["cafe", "cocina", "viaje"], en: "guatemala", y: 35, t: "Una casa con patio, este viernes.", p: "Buscan en varias páginas. Tú eliges.", e: "Casa con patio en Antigua Guatemala para el viernes" },
    { f: "ciudad", tipo: "viaje", te: ["musica", "arte", "viaje"], t: "Una semana de jazz en París.", p: "Buscan vuelo y hotel. Tú eliges.", e: "Vuelo de {c} a París y hotel, una semana|Vuelo a París y hotel, una semana" },
    { f: "cabana", tipo: "viaje", te: ["familia", "casa", "viaje"], t: "Una cabaña junto al lago.", p: "Buscan en varias páginas. Tú eliges.", e: "Cabaña junto a un lago para cuatro, cerca de {c}|Cabaña junto a un lago para cuatro" },
    { f: "zapatos", tipo: "compra", te: ["deporte", "mar"], y: 42, t: "Tus zapatillas, al mejor precio.", p: "Comparan tiendas, precio y entrega.", e: "Compara precios de zapatillas para correr" },
    { f: "cafe", tipo: "compra", te: ["cafe", "cocina"], y: 25, t: "Tu cafetera, al mejor precio.", p: "Comparan tiendas, precio y entrega.", e: "Compara precios de una cafetera de espresso" },
    { f: "audifonos", tipo: "compra", te: ["musica", "arte"], t: "Tus audífonos, al mejor precio.", p: "Comparan tiendas, precio y entrega.", e: "Compara precios de audífonos de estudio" },
    { f: "bici", tipo: "compra", te: ["familia"], t: "Su primera bici, al mejor precio.", p: "Comparan tiendas, precio y entrega.", e: "Compara precios de una bici de equilibrio de madera" },
    { f: "surf", tipo: "reserva", te: ["mar", "deporte"], en: "mar", y: 22, t: "Surf el sábado, a las nueve.", p: "Revisan las escuelas cerca de ti.", e: "Clase de surf cerca de {c}, sábado a las 9:00" },
    { f: "mesa", tipo: "reserva", te: ["cocina", "cafe"], t: "Mesa para dos, mañana a las ocho.", p: "Revisan los restaurantes cerca de ti.", e: "Mesa para dos en {c}, mañana a las 20:00|Mesa para dos cerca de mí, mañana a las 20:00" },
    { f: "escena", tipo: "reserva", te: ["musica"], t: "Dos entradas para el sábado.", p: "Revisan las salas cerca de ti.", e: "Dos entradas para jazz el sábado en {c}|Dos entradas para jazz el sábado, cerca de mí" },
    { f: "museo", tipo: "reserva", te: ["familia", "arte"], t: "El museo en familia, el domingo.", p: "Revisan horarios y entradas cerca de ti.", e: "Entradas de museo en {c} para cuatro, domingo|Entradas de museo cerca de mí para cuatro, domingo" },
    { f: "maqueta", tipo: "proyecto", te: ["casa"], t: "Tu reforma, con tres presupuestos.", p: "Piden precios y te los ponen lado a lado.", e: "Tres presupuestos para una reforma en {c}|Tres presupuestos para una reforma" },
    { f: "local", tipo: "proyecto", te: ["cafe", "negocio", "cocina"], t: "El permiso de tu cafetería.", p: "Llenan el formulario contigo, paso a paso.", e: "Permiso para abrir una cafetería en {c}|Permiso para abrir una cafetería" },
    { f: "estudio", tipo: "proyecto", te: ["musica"], t: "Tu estudio en casa, presupuestado.", p: "Piden precios y te los ponen lado a lado.", e: "Presupuesto para un estudio de grabación en casa" },
    { f: "taller", tipo: "proyecto", te: ["arte", "familia"], t: "Abre tu taller de cerámica.", p: "Llenan los trámites contigo, paso a paso.", e: "Trámites para abrir un taller de cerámica en {c}|Trámites para abrir un taller de cerámica" }
  ];
  var CON_MAR = { Valencia: 1 };
  function vale(x, p) {
    if (!x.en) return true;
    if (x.en === "europa") return /^Europe\//.test(p.zona || "");
    if (x.en === "guatemala") return p.zona === "America/Guatemala";
    return !!CON_MAR[p.ciudad];
  }
  /* De cada ejemplo, el que más toca los temas de la persona. Si el segundo queda cerca (70 %), se turnan por semana. El
     ejemplo con más puntos abre. Un tema cuenta por su parte del total, para que muchas notas de uno no tapen lo demás. */
  function elegir(persona, semana) {
    var p = persona || {}, temas = p.temas || {}, tope = 1; semana = Math.max(0, Math.floor(semana || 0));
    Object.keys(temas).forEach(function (k) { tope = Math.max(tope, Number(temas[k]) || 0); });
    return TIPOS.map(function (tipo) {
      var l = FICHAS.filter(function (x) { return x.tipo === tipo && vale(x, p); }).map(function (x, i) {
        return { x: x, i: i, n: x.te.reduce(function (s, k) { return s + Math.sqrt((Number(temas[k]) || 0) / tope); }, 0) / Math.sqrt(x.te.length) + (x.en ? 0.05 : 0) };
      }).sort(function (a, b) { return b.n - a.n || a.i - b.i; });
      var cerca = l.filter(function (a) { return a.n >= l[0].n * 0.7; }), a = cerca[semana % cerca.length], e = a.x.e.split("|");
      return { f: a.x.f, tipo: tipo, y: a.x.y || 50, t: a.x.t, p: a.x.p, n: a.n, e: p.ciudad || !e[1] ? e[0].replace("{c}", p.ciudad || "") : e[1] };
    }).map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return b.x.n - a.x.n || a.i - b.i; }).map(function (o) { return o.x; });
  }

  var CSS = ".alma-ban{position:relative;overflow:hidden;height:clamp(300px,52vh,440px);margin:14px 0 4px;border-radius:26px;color:#fff;background:#1b1714;touch-action:pan-y;user-select:none;-webkit-user-select:none;font:400 15px/1.35 -apple-system,'SF Pro Display',system-ui,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}" +
    ".alma-ban img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s ease;-webkit-user-drag:none}.alma-ban img.on{opacity:1}" +
    ".alma-ban .ve{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(18,14,11,0) 28%,rgba(18,14,11,.5) 56%,rgba(18,14,11,.84) 100%)}" +
    ".alma-ban .tx{position:absolute;left:20px;right:20px;bottom:18px}.alma-ban h2{margin:0;font:600 31px/1.06 -apple-system,'SF Pro Display',system-ui,'Helvetica Neue',Arial,sans-serif;letter-spacing:-.025em;max-width:11.5em;text-wrap:balance}.alma-ban p{margin:8px 0 0;max-width:36ch}" +
    ".alma-ban .pie{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}.alma-ban button{font:inherit;border:0;padding:0;cursor:pointer;touch-action:manipulation}.alma-ban button:focus-visible{outline:2px solid #fff;outline-offset:3px}" +
    ".alma-ban .ir{min-height:44px;padding:0 22px;border-radius:99px;font-weight:600;background:#fff;color:#1d1d1f;transition:transform .16s cubic-bezier(.23,1,.32,1)}.alma-ban .ir:active{transform:scale(.97)}" +
    ".alma-ban .pts{display:flex}.alma-ban .pts button{width:24px;height:44px;display:grid;place-items:center;background:none}.alma-ban .pts button::before{content:'';width:7px;height:7px;border-radius:9px;background:rgba(255,255,255,.55)}.alma-ban .pts button[aria-current=true]::before{width:18px;background:#fff}" +
    "@media (min-width:700px){.alma-ban h2{font-size:46px}.alma-ban{font-size:17px}.alma-ban .tx{left:34px;right:34px;bottom:28px}}@media (max-height:640px){.alma-ban p{display:none}}@media (prefers-reduced-motion:reduce){.alma-ban img,.alma-ban .ir{transition:none}}";

  function montar(caja, op) {
    var d = w.document, L = [], n = 0, pasos = 0, reloj = 0, tocado = false, x0 = null, movio = false;
    var quieto = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion:reduce)").matches), base = op.fotos || "../assets/alma/fotos/";
    if (!d.getElementById("alma-ban-css")) { var s = d.createElement("style"); s.id = "alma-ban-css"; s.textContent = CSS; d.head.appendChild(s); }
    caja.innerHTML = '<section class="alma-ban" aria-label="Lo que Los 4 pueden hacer por ti"><div class="fo" aria-hidden="true"></div><div class="ve"></div><div class="tx"><h2></h2><p></p><div class="pie"><button type="button" class="ir">Pruébalo</button><div class="pts"></div></div></div></section>';
    var q = function (s) { return caja.querySelector(s); }, todos = function (s) { return [].slice.call(caja.querySelectorAll(s)); };
    function pide(i) { var m = todos("img")[i]; if (m && !m.getAttribute("src")) m.src = base + L[i].f + ".jpg?v=1"; }
    function ir(i) {
      n = (i + L.length) % L.length; pide(n);
      todos("img").forEach(function (e, k) { e.classList.toggle("on", k === n); });
      todos(".pts button").forEach(function (e, k) { e.setAttribute("aria-current", k === n); });
      q("h2").textContent = L[n].t; q("p").textContent = L[n].p;
    }
    function para() { clearInterval(reloj); reloj = 0; }
    function toco() { tocado = true; para(); }
    function anda() {
      para(); pasos = 0; if (quieto || tocado) return;
      reloj = setInterval(function () {
        if (d.hidden) return;
        pasos++; ir(n + 1); if (pasos >= L.length) { para(); return; }   // una vuelta y se queda en la primera
        pide((n + 1) % L.length);
      }, 6000);
    }
    function poner(l) {
      if (L.length && l.map(function (x) { return x.f + x.e; }).join() === L.map(function (x) { return x.f + x.e; }).join()) return;
      L = l; q(".fo").innerHTML = L.map(function (x) { return '<img alt="" decoding="async" style="object-position:50% ' + x.y + '%">'; }).join("");
      q(".pts").innerHTML = L.map(function (x, i) { return '<button type="button" data-i="' + i + '" aria-label="Ejemplo ' + (i + 1) + ': ' + x.tipo + '"></button>'; }).join("");
      ir(0); anda();
    }
    q(".alma-ban").addEventListener("click", function (ev) {
      if (movio) { movio = false; return; }
      var b = ev.target.closest("[data-i]"); if (b) { toco(); ir(+b.dataset.i); return; }
      if (ev.target.closest(".ir")) { toco(); op.alProbar(L[n].e); }
    });
    q(".alma-ban").addEventListener("pointerdown", function (ev) { x0 = ev.clientX; movio = false; });
    q(".alma-ban").addEventListener("pointerup", function (ev) { if (x0 != null && Math.abs(ev.clientX - x0) > 40) { movio = true; toco(); ir(n + (ev.clientX < x0 ? 1 : -1)); setTimeout(function () { movio = false; }, 60); } x0 = null; });
    q(".alma-ban").addEventListener("pointercancel", function () { x0 = null; });
    function semana() { return Date.now() / 604800000; }
    /* Al abrir, los de la última vez (solo la zona, la ciudad y los números de cada tema); si no hay, los de todos. */
    var antes = null; try { antes = JSON.parse(w.localStorage.getItem(CLAVE) || "null"); } catch (e) { antes = null; }
    var zona = ""; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { zona = ""; }
    poner(elegir(antes || { zona: zona }, semana()));
    return { persona: function (p) {
      if (!p || typeof p !== "object") return;
      try { w.localStorage.setItem(CLAVE, JSON.stringify({ zona: p.zona, ciudad: p.ciudad, temas: p.temas })); } catch (e) { console.error("banner: " + e); }
      if (!tocado) poner(elegir(p, semana()));   // si ya lo está usando, no se lo cambia debajo del dedo
    } };
  }
  w.AlmaBanner = { elegir: elegir, montar: montar, FICHAS: FICHAS };
})(typeof window !== "undefined" ? window : this);

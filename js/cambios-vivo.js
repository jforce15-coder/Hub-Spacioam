/* Cambios en vivo (Juan, 29-dic-2026: «Quiero ver un status en vivo de todos los cambios de los últimos 10 días incluidos hoy y
   ayer»). La vista interna de Progreso, alma/progreso.html?cambios=1: solo ahí se carga. Decisión 143 (docs/decisiones/143-progreso-por-secciones.md)
   · Los cambios los lee de GitHub este archivo, sin llave (el repo es público): primero los 10 días y después, cada minuto y con
     la página a la vista, lo que se movió desde la última lectura. Sin llave GitHub deja 10 búsquedas por minuto.
   · Unido = Listo, abierto = En proceso, cerrado sin unir = Cerrado. «Te espera» y «Frenado» los dice el Hub (progreso_lista con
     cambios: progresoGrupo_), nunca esta página. Si el Hub no contestó, su número es una raya y no un cero.
   · La hora que se ve es la de la última lectura completa. Si GitHub falla o pide esperar, queda lo último y se dice.
   · El título es texto de fuera: entra con textContent. El enlace se arma aquí con el repo y el número: solo puede ir a GitHub.
   · En el teléfono queda solo lo público de GitHub (SACopia.cambios); los pedidos y sus preguntas, no.
   Check con dobles: .github/cambios-vivo.js. */
(function (w) {
  "use strict";
  if (w.SACambios) return;
  const DUENO = "jforce15-coder", API = "https://api.github.com/search/issues", MIN = 60000, POR_PAGINA = 100, DIAS = 10, POR_MINUTO = 9;
  const EST = { l: "Listo", t: "En proceso", j: "Te espera", f: "Frenado", d: "Cerrado" };
  const APPS = { "hub-spacioam": "Hub", navegador: "Navegador", "alma-app": "App de Alma", "epi-spacioam": "Epi", "hola-spacioam": "Hola", "docs-spacioam": "Docs", "grow-spacioam": "Grow", "mi-spacioam": "Mi", "the-gentle-stoic-parent": "The Gentle Stoic Parent", "spacio-am": "Spacio AM" };
  const app = (repo) => APPS[String(repo).toLowerCase()] || repo;   // unos repos van con mayúscula y otros no
  const enlace = (c) => "https://github.com/" + DUENO + "/" + encodeURIComponent(c.a) + "/pull/" + Number(c.n);

  /* ── Puro ── */
  /* Lo que manda GitHub de un cambio → { k, a: repo, n, t: título, e: l|t|d, f: cuándo quedó así, m: su último movimiento }, o null. */
  function deGitHub(x) {
    const r = new RegExp("^https://github\\.com/" + DUENO + "/([\\w.-]+)/pull/(\\d+)$").exec(String((x && x.html_url) || ""));
    if (!r) return null;
    const unido = (x.pull_request || {}).merged_at, m = Date.parse(x.updated_at), e = unido ? "l" : x.state === "open" ? "t" : x.state === "closed" ? "d" : "";
    const f = Date.parse(unido || (e === "d" ? x.closed_at : x.updated_at));
    return e && f && m ? { k: r[1] + "#" + r[2], a: r[1], n: Number(r[2]), t: String(x.title || "Sin título").slice(0, 300), e: e, f: f, m: m } : null;
  }
  /* Junta lo que ya estaba con lo que llegó: de cada cambio, el movimiento más nuevo (una lectura vieja no pisa a una nueva). */
  function juntar(antes, llega) {
    const M = new Map((antes || []).map((c) => [c.k, c]));
    (llega || []).forEach((c) => { const y = M.get(c.k); if (!y || c.m >= y.m) M.set(c.k, c); });
    return [...M.values()].sort((a, b) => b.f - a.f || (a.k < b.k ? -1 : 1));
  }
  const dos = (n) => (n < 10 ? "0" : "") + n;
  const claveDia = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); };
  /* Los 10 días con hoy, del más viejo al de hoy, en la hora del aparato (el día cambia bien aunque cambie el horario). */
  function dias(ahora) {
    const h = new Date(ahora);
    return Array.from({ length: DIAS }, (_, i) => { const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - (DIAS - 1 - i)); return { k: claveDia(d), desde: d.getTime() }; });
  }
  /* Lo que sabe el Hub de los cambios abiertos de cada pedido. Con varios abiertos no se sabe cuál es el frenado: se dice del pedido. */
  function vista(cambios, pedidos) {
    const abiertos = new Set(cambios.filter((c) => c.e === "t").map((c) => c.k)), H = {};
    (pedidos || []).forEach((p) => {
      const ks = (p.prs || []).map((u) => { const r = /github\.com\/[^/]+\/([\w.-]+)\/pull\/(\d+)/.exec(u); return r ? r[1] + "#" + r[2] : ""; }).filter((k) => abiertos.has(k));
      ks.forEach((k) => {
        const e = p.etapa || {}, g = p.grupo;
        const x = g === "decision" ? { e: "j", p: (p.accion && p.accion.pregunta) || e.frase || "", id: p.id }
          : g === "frenada" ? { e: ks.length === 1 ? "f" : "t", p: (ks.length === 1 ? "" : "Su pedido está frenado: ") + (p.motivo || e.frase || ""), id: p.id }
          : { e: "t", p: [e.t, e.frase].filter(Boolean).join(" · "), id: p.id };
        const orden = { j: 3, f: 2, t: 1 };
        if (!H[k] || orden[x.e] > orden[H[k].e]) H[k] = x;
      });
    });
    return cambios.map((c) => (H[c.k] ? Object.assign({}, c, H[c.k]) : Object.assign({}, c, { p: "", id: "" })));
  }
  /* Cuánto esperar cuando GitHub dice que no: lo que manda en sus encabezados, o un minuto; nunca más de una hora. */
  function esperaHasta(estado, cab, ahora) {
    if (estado !== 403 && estado !== 429) return 0;
    const ra = Number(cab("retry-after")) * 1000, re = Number(cab("x-ratelimit-reset")) * 1000, t = ra > 0 ? ahora + ra : re > ahora ? re + 1000 : ahora + MIN;
    return Math.min(t, ahora + 60 * MIN);
  }

  /* ── El lector: una lectura a la vez ── */
  function lector(op) {
    const L = { lista: [], hora: 0, tope: 0, todo: 0, espera: 0, falla: "", yendo: null };
    let pedidas = [];
    const c = op.copia;
    if (c && Array.isArray(c.lista)) { L.lista = juntar([], c.lista); L.hora = c.hora || 0; L.tope = c.tope || 0; L.todo = c.todo || 0; }
    /* Una página: lo que se movió desde «desde», lo más viejo primero */
    async function pagina(desde) {
      const ahora = Date.now(); pedidas = pedidas.filter((t) => ahora - t < MIN);
      if (pedidas.length >= POR_MINUTO) { L.espera = pedidas[0] + MIN; throw new Error("tope"); }
      pedidas.push(ahora);
      const q = "is:pr user:" + DUENO + " updated:>=" + new Date(desde).toISOString().slice(0, 19) + "Z", corta = new AbortController(), reloj = setTimeout(() => corta.abort(), 15000);
      try {
        const r = await w.fetch(API + "?q=" + encodeURIComponent(q) + "&sort=updated&order=asc&per_page=" + POR_PAGINA, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: corta.signal });
        if (!r.ok) { L.espera = esperaHasta(r.status, (h) => r.headers.get(h), Date.now()); throw new Error(L.espera ? "tope" : "red"); }
        const j = await r.json(); if (!Array.isArray(j.items)) throw new Error("red");
        if (j.incomplete_results) throw new Error("medias");
        return j.items;
      } finally { clearTimeout(reloj); }
    }
    /* Avanza por la fecha del último cambio leído (L.tope) y no por número de página: si algo se mueve a media lectura no se salta
       ninguno, y si GitHub corta, la próxima sigue donde se quedó. Cada hora se lee todo otra vez. */
    async function leer(todo) {
      const ahora = Date.now(), entera = !L.tope || ahora - L.todo > 60 * MIN || (todo === true && ahora - L.todo > 2 * MIN), vistos = new Set();
      if (entera) { L.tope = dias(ahora)[0].desde; L.todo = ahora; }
      /* 5 minutos de más: el buscador de GitHub tarda un poco en enterarse de lo último */
      let desde = entera ? L.tope : L.tope - 5 * MIN;
      try {
        for (;;) {
          const l = await pagina(desde), c = l.map(deGitHub).filter(Boolean), ultimo = l.length ? Date.parse(l[l.length - 1].updated_at) : 0;
          L.lista = juntar(L.lista, c); c.forEach((x) => vistos.add(x.k)); L.tope = Math.max(L.tope, ultimo || 0);
          if (l.length < POR_PAGINA) break;
          desde = ultimo > desde ? ultimo : desde + 1000;
        }
        if (entera) L.lista = L.lista.filter((x) => vistos.has(x.k));   // lo que GitHub ya no enseña, se va
        L.hora = Date.now(); L.falla = ""; L.espera = 0;
      } catch (e) { L.falla = e.message === "tope" || e.message === "medias" ? e.message : "red"; }   // la hora no se mueve
      const d0 = dias(Date.now())[0].desde; L.lista = L.lista.filter((x) => x.f >= d0);
      if (!L.falla && op.guardar) op.guardar({ lista: L.lista, hora: L.hora, tope: L.tope, todo: L.todo });
    }
    L.leer = function (todo) {
      if (L.yendo) return L.yendo;
      if (Date.now() < L.espera) return Promise.resolve();
      L.yendo = leer(todo).finally(() => { L.yendo = null; });
      return L.yendo;
    };
    return L;
  }

  /* ── La pantalla ── */
  function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function cuando(ts) { return (claveDia(ts) === claveDia(Date.now()) ? "" : SAHora.fecha(ts, "", { day: "numeric", month: "short" }) + ", ") + SAHora.texto(ts); }
  const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /* op: { lista, sub, problema: nodos de la página; copia, guardar(datos), otra(): volver a intentar todo } */
  function montar(op) {
    const L = lector({ copia: op.copia, guardar: (d) => { if (hubOk) op.guardar(d); } });
    let hubOk = false, puede = !!op.copia, pedidos = null, hubFalla = "", F = { e: "", a: "", d: "", q: "" }, n = 40, firma = "", P = null;

    function armar() {
      P = {}; const caja = el("div", "cv");
      P.cifras = el("div", "cv-cifras"); P.cifras.setAttribute("role", "group"); P.cifras.setAttribute("aria-label", "En qué quedaron");
      P.graf = el("section", "cv-graf"); P.graf.append(el("h2", "sec-h", "Listos por día"), P.dias = el("div", "cv-dias"));
      P.q = el("input", "cv-q"); P.q.type = "search"; P.q.placeholder = "Busca: Health, cámara, notas…"; P.q.setAttribute("aria-label", "Buscar un cambio");
      P.q.value = F.q; P.q.oninput = () => { F.q = P.q.value; n = 40; pintar(true); };
      P.apps = el("div", "cv-apps"); P.apps.setAttribute("role", "group"); P.apps.setAttribute("aria-label", "De qué app");
      P.filas = el("div"); P.nada = el("div", "vacio"); P.quita = el("button", "boton", "Quitar filtros"); P.quita.type = "button";
      P.quita.onclick = () => { F = { e: "", a: "", d: "", q: "" }; P.q.value = ""; n = 40; pintar(true); };
      P.mas = el("button", "boton cv-mas"); P.mas.type = "button"; P.mas.onclick = () => { n += 60; pintar(true); };
      P.porPed = el("details", "cv-ped"); P.porPed.append(el("summary", "", "Por pedido"), P.peds = el("div"));
      caja.append(P.cifras, P.graf, P.q, P.apps, P.filas, P.nada, P.mas, P.porPed); op.lista.replaceChildren(caja);
    }
    function boton(i, on, toca, c) { const b = el("button", c); b.type = "button"; b.dataset.cv = i; b.setAttribute("aria-pressed", String(on)); b.onclick = () => { toca(); n = 40; pintar(true); }; return b; }
    function error(titulo, texto) {
      P = null; firma = ""; const v = el("div", "vacio"), b = el("button", "boton prin", "Intentar de nuevo"); b.type = "button"; b.onclick = op.otra;
      v.append(el("b", "", titulo), texto, el("br"), b); op.lista.replaceChildren(v);
    }
    function fila(c) {
      const f = el("div", "cv-c"), a = el("a", "cv-t", c.t), hora = app(c.a) + " · " + SAHora.texto(c.f);
      a.href = enlace(c); a.target = "_blank"; a.rel = "noopener"; f.dataset.k = c.k;
      f.append(el("b", "cv-e " + c.e, EST[c.e]), a, el("small", "", hora));
      if (c.p && (c.e === "j" || c.e === "f")) { const d = el("a", "cv-p", (c.e === "j" ? "Decidir: " : "Por qué: ") + c.p); d.href = "progreso.html#" + encodeURIComponent(c.id); f.append(d); }
      else if (c.p) f.append(el("em", "cv-p", c.p));
      return f;
    }
    function pintarHora() {
      const s = op.sub, falla = L.falla && !L.yendo ? L.falla : "";
      s.replaceChildren();
      const alDia = L.hora && !L.falla && Date.now() - L.hora < 3 * MIN;
      if (L.hora) { const p = el("i", "cv-punto" + (alDia ? "" : " no")); p.setAttribute("aria-hidden", "true"); s.append(p, el("strong", "", (alDia ? "Al día a las " : "Última lectura: ") + cuando(L.hora)), " · últimos 10 días"); }
      else s.append(L.falla ? "Sin leer todavía" : "Leyendo los últimos 10 días…");
      const t = [];
      if (puede && falla === "tope") t.push("GitHub pidió esperar hasta las " + SAHora.texto(L.espera));
      else if (puede && falla) t.push((falla === "medias" ? "GitHub contestó a medias" : "GitHub no contesta") + ": vuelvo a intentar en un minuto.");
      if (t.length && L.lista.length) t.push(L.hora ? "Ves lo último que leí." : "Faltan cambios por leer.");
      if (puede && hubFalla) t.push("El Hub no contesta: no sé qué te espera ni qué está frenado.");
      const x = t.join(" "); if (op.problema.textContent !== x) op.problema.textContent = x; op.problema.hidden = !x;
    }
    function pintar(tocado) {
      op.lista.closest("main").setAttribute("aria-busy", String(!puede || (!L.lista.length && !L.falla && !L.hora)));
      pintarHora();
      if (!puede) { if (hubFalla) { op.sub.textContent = "Los cambios de los últimos 10 días"; error("No pude abrir los cambios", hubFalla); } return; }
      if (!L.lista.length && !L.hora) { if (L.falla && !L.yendo) error("No pude leer los cambios", "GitHub no contestó. Vuelvo a intentar solo en un minuto."); return; }
      const D = dias(Date.now()), sello = JSON.stringify([L.lista.length, L.lista.reduce((t, c) => t + c.m, 0), D[9].k, pedidos && pedidos.map((p) => [p.id, p.nombre, p.grupo, p.motivo, p.etapa, p.accion && p.accion.pregunta, p.prs])]);
      if (!tocado && P && sello === firma) return;   // nada cambió: no se toca la pantalla
      firma = sello; if (!P) armar(); if (F.d && !D.some((d) => d.k === F.d)) F.d = "";
      const R = vista(L.lista, pedidos).filter((c) => c.f >= D[0].desde), cuenta = (e) => R.filter((c) => c.e === e).length;
      /* Al repintar solo, lo que estás leyendo no se mueve: se guarda la primera fila a la vista y el botón con el foco */
      const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.cv : "", arriba = document.querySelector(".cab").offsetHeight;
      const ancla = !tocado && w.scrollY > 0 ? [...P.filas.querySelectorAll(".cv-c")].find((x) => x.getBoundingClientRect().bottom > arriba) : null, ay = ancla ? ancla.getBoundingClientRect().top : 0;

      P.cifras.replaceChildren(...[["l", "listos", "listo"], ["t", "en proceso"], ["j", "te esperan", "te espera"], ["f", "frenados", "frenado"]].map(([e, varios, uno]) => {
        const sabe = pedidos || e === "l" || e === "t", x = cuenta(e) === 1 && uno ? uno : varios, b = boton("e" + e, F.e === e, () => { F.e = F.e === e ? "" : e; }, "cv-cifra " + e);
        b.append(el("b", "", sabe ? cuenta(e) : "—"), el("span", "", x)); if (!sabe) { b.disabled = true; b.setAttribute("aria-label", x + ": el Hub no lo ha dicho"); } return b;
      }));
      /* Con un estado que no es Listo, la lista va primero (como los filtros de Progreso) */
      P.graf.hidden = !!F.e && F.e !== "l";
      const listos = D.map((d) => R.filter((c) => c.e === "l" && claveDia(c.f) === d.k).length), max = Math.max(1, ...listos);
      P.dias.replaceChildren(...D.map((d, i) => {
        const b = boton("d" + d.k, F.d === d.k, () => { F.d = F.d === d.k ? "" : d.k; }, "cv-d"), barra = el("i"), pie = el("small");
        barra.style.height = Math.round((listos[i] / max) * 84) + "px";
        pie.append(i === 9 ? "hoy" : SAHora.fecha(d.desde, "", { weekday: "short" }), el("br"), String(new Date(d.desde).getDate()));
        b.setAttribute("aria-label", SAHora.fecha(d.desde, "", { weekday: "long", day: "numeric", month: "long" }) + ": " + listos[i] + (listos[i] === 1 ? " listo" : " listos"));
        b.append(el("span", "", listos[i]), barra, pie); return b;
      }));
      const veces = {}; R.forEach((c) => { veces[c.a] = (veces[c.a] || 0) + 1; }); if (F.a && !veces[F.a]) veces[F.a] = 0;
      P.apps.replaceChildren(...[""].concat(Object.keys(veces).sort((a, b) => veces[b] - veces[a])).map((a) => {
        const b = boton("a" + a, F.a === a, () => { F.a = a; }, "fil"); b.append(a ? app(a) : "Todas", el("b", "", a ? veces[a] : R.length)); return b;
      }));
      const q = F.q.toLowerCase().trim(), V = R.filter((c) => (!F.e || c.e === F.e) && (!F.a || c.a === F.a) && (!F.d || claveDia(c.f) === F.d) && (!q || (c.t + " " + app(c.a) + " " + EST[c.e] + " " + c.p + " " + c.n).toLowerCase().includes(q)));
      const h = []; let dia = "";
      V.slice(0, n).forEach((c) => {
        const k = claveDia(c.f);
        if (k !== dia) { dia = k; const t = el("h2", "sec-h", mayus(k === D[9].k ? "hoy" : k === D[8].k ? "ayer" : SAHora.fecha(c.f, "", { weekday: "long", day: "numeric", month: "long" }))); t.append(el("em", "", V.filter((x) => claveDia(x.f) === k).length)); h.push(t); }
        h.push(fila(c));
      });
      P.filas.replaceChildren(...h);
      P.nada.hidden = !!V.length; P.nada.replaceChildren(el("b", "", R.length ? "Nada con ese filtro" : "Sin cambios en 10 días"), ...(R.length ? [P.quita] : []));
      P.mas.hidden = V.length <= n; P.mas.textContent = "Ver más (" + (V.length - n) + ")";
      /* Lo de antes («Cambios por pedido»): cada pedido con sus cambios, aunque tengan más de 10 días */
      const con = (pedidos || []).filter((p) => (p.prs || []).length); P.porPed.hidden = !con.length;
      P.peds.replaceChildren(...con.map((p) => {
        const c = el("div", "cambio"); c.append(el("b", "", p.nombre), el("small", "", [p.etapa && p.etapa.t, p.etapa && p.etapa.frase].filter(Boolean).join(" · ")));
        p.prs.forEach((u) => { const r = /^https:\/\/github\.com\/[\w.-]+\/([\w.-]+)\/pull\/(\d+)$/.exec(u); if (!r) return; const a = el("a", "", app(r[1]) + " #" + r[2]); a.href = u; a.target = "_blank"; a.rel = "noopener"; c.append(a); });
        return c;
      }));
      if (foco) { const b = [...op.lista.querySelectorAll("[data-cv]")].find((x) => x.dataset.cv === foco); if (b) b.focus({ preventScroll: true }); }
      if (ancla) { const y = [...P.filas.children].find((x) => x.dataset.k === ancla.dataset.k); if (y) w.scrollBy(0, y.getBoundingClientRect().top - ay); }
    }
    pintar();
    return {
      leer: (todo) => { const y = L.leer(todo); pintarHora(); return y.then(() => pintar()); },
      /* Lo que contestó el Hub: quién entra (solo el administrador principal) y qué espera a Juan. j.red: no hubo conexión. */
      hub: (j) => {
        if (j.ok) { hubOk = puede = true; hubFalla = ""; pedidos = j.pedidos; }
        else { hubFalla = j.error || "Intenta de nuevo."; if (!j.red && !hubOk) puede = false; }
        pintar();
        if (j.ok && L.hora) op.guardar({ lista: L.lista, hora: L.hora, tope: L.tope, todo: L.todo });
      }
    };
  }
  w.SACambios = { montar: montar, lector: lector, puro: { deGitHub: deGitHub, juntar: juntar, dias: dias, claveDia: claveDia, vista: vista, esperaHasta: esperaHasta, enlace: enlace, app: app } };
})(window);

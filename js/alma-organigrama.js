/* ── El organigrama vivo de Tu equipo (alma/agentes.html; Juan, 12-dic-2026; specs/2026-12-12-organigrama-equipo) ──
   Un menú con zoom por niveles hecho de planetas y lunas. Alma al centro; Juan arriba; Los 4, las áreas del Equipo de
   agentes y Claudio son planetas del material de la piedra (var(--san-esfera)), del tamaño de su trabajo; cada tarea es un
   DESTELLO (docs/GLOSARIO.md) que orbita su planeta. Lo que decidió Juan (12-dic-2026):
   · los planetas giran despacio alrededor del centro (banco: B); un destello atorado se frena y titila con su «!» (2);
     tocarlo dice por qué y qué lo destraba;
   · los destellos orbitan ALREDEDOR de su planeta (arriba, a un lado, abajo o al otro) y pasan por DETRÁS; nunca por
     enfrente ni tocándolo (lunaPos; lo revisa .github/organigrama.js);
   · lo que pasa de un planeta a otro se ve viajar con una curva de una órbita a otra (nunca recta, sin líneas);
   · Los 4 siempre están, con sus 4 destellos y su brillo arcoíris (js/alma-cuatro-colores.js, una sola fuente); libres, siguen
     orbitando, se tranquilizan poco a poco y al final el planeta da pistas de lo que saben hacer (CUATRO_PISTAS_);
   · zoom por niveles: se señala un planeta y se entra (abrir la mano, pellizco, rueda o tocarlo otra vez); cada zoom
     muestra más (lo de abajo con sus destellos → el equipo → cómo trabaja → su mapa de procesos de alma/mapas.html); el
     zoom contrario sube. Siempre se ve dónde estás (la ruta de arriba) y Alma siempre se ve (al centro o en la esquina).
   Al centro va la luz de Alma, sin piedra: la roca es una sola y es la de sa-nav (Una sola roca, #1067).
   Decisión 053 (docs/decisiones/053-organigrama-luz-de-alma.md): luz de Alma al centro, órbitas sin tocar, colores de Los 4 de una sola fuente y zoom por niveles.
   Un solo bucle de requestAnimationFrame al reloj de la roca (rocaRitmo, ds/tokens/roca.json: base 0,6, ciclo 3,6 s,
   curva (1-cos)/2); se para con la página escondida y con «reducir movimiento» (todo quieto, se sigue leyendo).

   API para los gestos (el agente que sigue el índice) y para el dedo o el mouse:
     AlmaOrganigrama.apuntar(id | { x, y } | null)  señala (resalta) un planeta; con { x, y } (de la pantalla), el más cercano
     AlmaOrganigrama.entrar(id?)   entra al planeta (sin id: al señalado; sin señalado: un nivel más hondo del actual)
     AlmaOrganigrama.salir()       sube un nivel
     AlmaOrganigrama.girar(rad)    gira los planetas alrededor del centro
     AlmaOrganigrama.acercar(f)    zoom continuo (f > 1 acerca); pasado el umbral entra o sale
     AlmaOrganigrama.nivelActual   { nivel, id, vista, ruta: [{ id, vista, n }] }
     AlmaOrganigrama.planetas()    [{ id, n, x, y, r }] en coordenadas de la pantalla
     evento «alma-organigrama-nivel» en window (detail = nivelActual) cada vez que cambia el nivel.
   Y se registra en SANiveles (js/sa-niveles.js, Decisión 051), el contrato de los gestos de la mano (js/sa-gestos.js): con
   el organigrama a la vista, señalar, abrir la mano y cerrarla manejan estos niveles (cada planeta lleva data-nivel-id). */
(function (w) {
  'use strict';
  var d = w.document;
  var RITMO = { base: 0.6, min: 0.45, tope: 1.25 }, CICLO = 3.6;
  var K = Math.max(RITMO.min, Math.min(RITMO.tope, RITMO.base));
  var curva = function (x) { x = Math.max(0, Math.min(1, x)); return (1 - Math.cos(Math.PI * x)) / 2; };
  var T = { vuelta: CICLO * 1.4, viaje: CICLO * 0.6, fin: CICLO * 0.6, giro: CICLO * 70, calma: CICLO * 2, pista: CICLO * 2.6 };
  var RM = false; try { RM = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var MAX_LUNAS = 6, MAX_CENTRO = 9;   // más no caben sin chocar con el vecino: el resto se cuenta en la ficha
  var VISTAS = ['sistema', 'equipo', 'procesos', 'mapa'];
  var VISTA_N = { equipo: 'El equipo', procesos: 'Cómo trabaja', mapa: 'Su mapa' };
  /* Los mapas de procesos que ya existen (alma/mapas.json; alma/mapas.html#mapa-<id>), por planeta de arriba. Sin el suyo,
     el nivel lo dice y enlaza «El mapa de todo» (lo revisa .github/organigrama.js contra alma/mapas.json). */
  var MAPAS = { '': 'alma-conversacion', operaciones: 'epi-salida-limpieza', huespedes: 'alma-huespedes', finanzas: 'epi-pagos', desarrollo: 'publicar', claudio: 'publicar', mejora: 'vigia' };
  var MAPA_TODO = 'todo';

  /* ── La órbita de una luna (Juan: «no pasar por enfrente, sino alrededor: arriba, a un lado, abajo o al otro, pero sin
     tocar»). A los lados va a «lado» del centro; en la mitad de adelante (s > 0) nunca se acerca más que «frente» (fuera
     del planeta y de su brillo); en la de atrás se mete hasta «atras» (detrás del planeta: no se ve). om gira la órbita. ── */
  function lunaGeo(r, anillo, S) {
    var aire = Math.max(0.5 * r, 9 * S) + anillo * 8 * S;
    return { lado: r + aire + 0.12 * r, frente: r + aire, atras: 0.45 * r };
  }
  function lunaPos(P, t, ang, S) {
    var g = lunaGeo(P.r, t.anillo, S), s = Math.sin(ang), c = Math.cos(ang);
    var bm = (g.frente + g.atras) / 2, bd = (g.frente - g.atras) / 2;
    var lx = g.lado * c, ly = (bm + bd * s) * s, co = Math.cos(t.om), si = Math.sin(t.om);
    var x = lx * co - ly * si, y = lx * si + ly * co, dist = Math.hypot(x, y);
    return { x: P.x + x, y: P.y + y, z: s, oculta: s < 0 && dist < P.r + 2 * S };
  }

  var E = { el: null, capa: null, vistaEl: null, mini: null, pista: null, ficha: null, cuentas: null, ruta: null, sis: null, ags: [], N: {},
    foco: '', vista: 'sistema', apuntado: '', sel: null, W: 360, H: 400, S: 1, C: { x: 180, y: 200 }, R: 120, RY: 110, giro: 0, reloj: 0, antes: 0,
    raf: 0, visto: {}, primera: true, firma: '', zoom: 1, tZoom: 0, peso: {}, pistaI: 0, pistaT: 0 };
  var PL = {}, LUNAS = {};

  function el(t, c, padre) { var e = d.createElement(t); if (c) e.className = c; if (padre) padre.appendChild(e); return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(t, at, padre) { var e = d.createElementNS(NS, t); for (var k in at) e.setAttribute(k, at[k]); if (padre) padre.appendChild(e); return e; }
  /* Los colores de Los 4 salen de su única fuente (js/alma-cuatro-colores.js): «cuatro-naranja» → su color de punto. */
  function col(c) {
    if (!/^cuatro-/.test(c || '')) return c || '#BCC6E8';
    var C = w.AlmaCuatroColores; return (C && C.punto(c)) || '#FFFDFB';
  }
  var ICO = {
    casa: 'M5 11.5 12 6l7 5.5M7 10v8h10v-8M10.5 18v-4h3v4', maleta: 'M5.5 9h13v9h-13zM9.5 9V7h5v2M5.5 13h13',
    llave: 'M14.5 6.2a3.6 3.6 0 0 0-4.3 4.6l-4.6 4.6 1.9 1.9 4.6-4.6a3.6 3.6 0 0 0 4.6-4.3l-2 2-1.9-.5-.5-1.9z',
    barras: 'M8 17v-3M12 17v-7M16 17V8', codigo: 'M9.5 8 5.5 12l4 4M14.5 8l4 4-4 4', sube: 'M5 16l4.5-4.5 3 3L18 9M14 9h4v4',
    voz: 'M5 10.5v3h2.5l5 3.5v-10l-5 3.5zM15.5 9.5a3.5 3.5 0 0 1 0 5', pantalla: 'M5 6.5h14v9H5zM9.5 19h5M12 15.5V19',
    vuelta: 'M17.5 9A6 6 0 0 0 6.6 8.2M6.5 15a6 6 0 0 0 10.9.8M17.8 5.5V9h-3.5M6.2 18.5V15h3.5', si: 'M6.5 12.5l3.5 3.5 7.5-8',
    probar: 'M9 7.5v9l7-4.5z', pregunta: 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01'
  };
  var DESTELLO = 'M12 2.5c.4 4.6 1.6 6.2 7 7.5-5.4 1.3-6.6 2.9-7 9.5-.4-6.6-1.6-8.2-7-9.5 5.4-1.3 6.6-2.9 7-7.5z';
  var NOMBRE = { curso: 'en curso', pendiente: 'pendiente', atorada: 'atorada', terminada: 'terminada', libre: 'descansa' };

  /* ── Montar ── */
  function montar(cont) {
    if (!cont || E.el) return;
    E.el = cont; cont.innerHTML = '';
    var cab = el('div', 'ov-cab', cont);
    E.ruta = el('nav', 'ov-ruta', cab); E.ruta.setAttribute('aria-label', 'Dónde estás');
    var ver = el('button', 'ov-ver', cab); ver.type = 'button'; ver.id = 'org-ver'; ver.textContent = 'Ver un viaje';
    ver.onclick = function () { if (!repetir()) E.ficha.innerHTML = '<small>Tu equipo</small><p>Ahora no hay un pedido viajando que se pueda repetir.</p>'; };
    E.cuentas = el('div', 'ov-cuentas', cont); E.cuentas.setAttribute('aria-live', 'polite');
    var lz = el('div', 'ov-lienzo', cont); E.capa = el('div', 'ov-capa', lz);
    E.capa.setAttribute('role', 'group'); E.capa.setAttribute('aria-label', 'Tu equipo: planetas y destellos');
    E.vistaEl = el('div', 'ov-vista', lz); E.vistaEl.hidden = true;
    E.mini = el('button', 'ov-mini', lz); E.mini.type = 'button'; E.mini.setAttribute('aria-label', 'Alma: volver a Tu equipo'); E.mini.hidden = true;
    el('span', 'ov-alma-luz', E.mini); el('span', 'ov-mini-nom', E.mini).textContent = 'ALMA';
    E.mini.onclick = function () { irA('', 'sistema'); };
    E.pista = el('div', 'ov-pista', lz); E.pista.setAttribute('aria-live', 'polite');
    E.ficha = el('div', 'ov-ficha', cont); E.ficha.setAttribute('aria-live', 'polite');
    E.ficha.innerHTML = '<small>Tu equipo</small><p>Cargando…</p>';
    gestos(lz); registrarNiveles();
    var tR = 0; w.addEventListener('resize', function () { clearTimeout(tR); tR = setTimeout(pintarNivel, 140); });
    d.addEventListener('visibilitychange', function () { if (d.hidden) parar(); else arrancar(); });
  }

  /* ── Los datos: el árbol de nodos y los destellos; lo nuevo desde la última vez viaja ── */
  function datos(sis, agentes) {
    if (!E.el || !sis || !sis.nodos) return;
    var ahora = Date.now(), prim = E.primera; E.primera = false; E.sis = sis; E.N = {}; E.ags = agentes || E.ags;
    sis.nodos.forEach(function (n) { E.N[n.k] = Object.assign({ hijos: [] }, n); });
    sis.nodos.forEach(function (n) { var p = n.padre && E.N[n.padre]; if (p) p.hijos.push(n.k); });
    if (E.foco && !E.N[E.foco]) { E.foco = ''; E.vista = 'sistema'; }
    var antes = E.visto; E.visto = {};
    sis.tareas.forEach(function (t) {
      var v = antes[t.id]; E.visto[t.id] = { en: t.en, e: t.e };
      t.nuevo = !v && (!prim || ahora - (+t.desde || 0) < 10 * 60000);   // al abrir, solo lo de los últimos 10 min viaja
      t.mueve = v && v.en !== t.en ? v.en : '';                          // cambió de planeta: viaja del de antes al nuevo
      t.acaba = t.e === 'terminada' && (v ? v.e !== 'terminada' : !prim);  // se terminó desde la última vez: brilla y se suelta
    });
    if (E.firma !== firma()) pintarNivel(); else if (E.vista === 'sistema') sincronizar();
    cuentas(); rutaPintar(); if (!E.sel) fichaResumen();
    if (!E.raf) cuadro(performance.now(), true);
  }
  function firma() { return E.foco + '|' + E.vista + '|' + visibles().join(','); }

  /* Lo que se ve en el nivel: el centro (Alma o el planeta abierto) y sus planetas alrededor */
  function visibles() { return E.sis ? E.sis.nodos.filter(function (n) { return (n.padre || '') === E.foco; }).map(function (n) { return n.k; }) : []; }
  /* En qué planeta del nivel cae un nodo (su antepasado visible); 'centro' si es el abierto o Alma; null si no está aquí */
  function visibleDe(k) {
    if (k === 'alma') return E.foco ? null : 'centro';
    var n = E.N[k], guarda = 0;
    while (n && guarda++ < 12) {
      if (n.k === E.foco) return 'centro';
      if ((n.padre || '') === E.foco) return n.k;
      n = n.padre ? E.N[n.padre] : null;
    }
    return null;
  }
  function arriba(k) { var n = E.N[k], g = 0; while (n && n.padre && g++ < 12) n = E.N[n.padre]; return n ? n.k : ''; }

  /* ── Los niveles ── */
  function nivelActual() {
    var ruta = [{ id: '', vista: 'sistema', n: 'Tu equipo' }], cad = [], n = E.N[E.foco], g = 0;
    while (n && g++ < 12) { cad.unshift({ id: n.k, vista: 'sistema', n: n.n }); n = n.padre ? E.N[n.padre] : null; }
    ruta = ruta.concat(cad);
    if (E.vista !== 'sistema') ruta.push({ id: E.foco, vista: E.vista, n: VISTA_N[E.vista] });
    return { nivel: ruta.length - 1, id: E.foco, vista: E.vista, ruta: ruta };
  }
  function irA(id, vista) {
    if (id && !E.N[id]) return false;
    var antes = firma(); E.foco = id || ''; E.vista = VISTAS.indexOf(vista) >= 0 ? vista : 'sistema'; E.apuntado = ''; E.sel = null;
    if (firma() === antes) return false;
    pintarNivel(); cuentas(); rutaPintar();
    if (E.vista === 'sistema') { if (E.foco) fichaP('centro', true); else fichaResumen(); }
    try { var det = nivelActual(); w.dispatchEvent(new CustomEvent('alma-organigrama-nivel', { detail: det })); E.el.dispatchEvent(new CustomEvent('alma-organigrama-nivel', { detail: det })); } catch (e) {}
    try { if (w.SANiveles) w.dispatchEvent(new CustomEvent('sa-niveles', { detail: ADAPTADOR.nivelActual() })); } catch (e2) {}
    return true;
  }
  function entrar(id) {
    if (id === 'centro') id = E.foco;
    if (id && E.N[id] && !(id === E.foco && E.vista === 'sistema')) return irA(id, 'sistema');
    if (!id && E.apuntado && E.vista === 'sistema') return irA(E.apuntado, 'sistema');
    var i = VISTAS.indexOf(E.vista); return i < VISTAS.length - 1 ? irA(E.foco, VISTAS[i + 1]) : false;   // un nivel más hondo del mismo
  }
  function salir() {
    var i = VISTAS.indexOf(E.vista);
    if (i > 0) return irA(E.foco, VISTAS[i - 1]);
    if (!E.foco) return false;
    return irA(E.N[E.foco] ? E.N[E.foco].padre || '' : '', 'sistema');
  }
  function apuntar(q) {
    if (E.vista !== 'sistema') return '';
    var k = '';
    if (q && typeof q === 'object' && isFinite(q.x)) {   // el más cercano a un punto de la pantalla (el índice o el dedo)
      var r = E.capa.getBoundingClientRect(), x = q.x - r.left, y = q.y - r.top, best = 1e9;
      Object.keys(PL).forEach(function (pk) { var p = PL[pk]; if (p.centro && !E.foco) return; var dd = Math.hypot(p.x - x, p.y - y) - p.r; if (dd < best && dd < 48 * E.S) { best = dd; k = p.centro ? E.foco : pk; } });
    } else if (typeof q === 'string' && (PL[q] || q === E.foco)) k = q;
    E.apuntado = k === E.foco ? '' : k;
    Object.keys(PL).forEach(function (pk) { if (PL[pk].g) PL[pk].g.classList.toggle('apuntado', pk === E.apuntado); });
    if (E.apuntado) fichaP(E.apuntado, false, true);
    return E.apuntado;
  }
  function girar(rad) { if (isFinite(rad)) { E.giro += rad; if (!E.raf) cuadro(performance.now(), true); } }
  function acercar(f) {
    if (!(f > 0) || !isFinite(f)) return;
    E.zoom = Math.max(0.7, Math.min(1.4, E.zoom * f));
    var o = E.apuntado && PL[E.apuntado] ? PL[E.apuntado] : PL.centro || { x: E.W / 2, y: E.H / 2 };
    E.capa.style.transition = 'none'; E.capa.style.transformOrigin = o.x.toFixed(0) + 'px ' + o.y.toFixed(0) + 'px';
    E.capa.style.transform = 'scale(' + E.zoom.toFixed(3) + ')';
    clearTimeout(E.tZoom);
    if (E.zoom >= 1.25) { zoomSuelta(); entrar(); return; }
    if (E.zoom <= 0.8) { zoomSuelta(); salir(); return; }
    E.tZoom = setTimeout(zoomSuelta, 600);   // da tiempo a la siguiente muesca de la rueda (cada una suma)
  }
  /* El adaptador de SANiveles (js/sa-niveles.js): los gestos de la mano usan estos niveles mientras el organigrama se ve.
     zoom(valor) es continuo, de -1 (la mano se cierra) a 1 (se abre); 0 vuelve. Entrar y salir los decide el gesto. */
  var NIVEL_SA = { sistema: 'adentro', equipo: 'organigrama', procesos: 'procesos', mapa: 'mapa' };
  var ADAPTADOR = {
    activa: function () { var r = E.el && !d.hidden && E.el.getBoundingClientRect(); return !!(r && r.width && r.bottom > 0 && r.top < (w.innerHeight || 0)); },
    nivelActual: function () {
      var n = nivelActual(), sa = !E.foco && E.vista === 'sistema' ? 'equipo' : NIVEL_SA[E.vista];
      return { nivel: sa, profundidad: n.nivel, migas: n.ruta.map(function (x) { return x.n; }), id: E.foco || null };
    },
    entrar: function (id) { return entrar(id || undefined); },
    salir: function () { return salir(); },
    apuntar: function (id) { apuntar(id || null); },
    zoom: function (valor) {
      var v = Math.max(-1, Math.min(1, +valor || 0));
      if (!v || RM || E.vista !== 'sistema') { zoomSuelta(); return; }
      var o = E.apuntado && PL[E.apuntado] ? PL[E.apuntado] : PL.centro || { x: E.W / 2, y: E.H / 2 };
      E.capa.style.transition = 'transform .08s linear'; E.capa.style.transformOrigin = o.x.toFixed(0) + 'px ' + o.y.toFixed(0) + 'px';
      E.capa.style.transform = 'scale(' + (v > 0 ? 1 + 0.45 * v : 1 + 0.25 * v).toFixed(3) + ')';
    }
  };
  function registrarNiveles() { try { if (w.SANiveles && w.SANiveles.registrar) w.SANiveles.registrar(ADAPTADOR); } catch (e) {} }
  function zoomSuelta() { E.zoom = 1; E.capa.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1)'; E.capa.style.transform = ''; }

  /* El dedo y el mouse: tocar señala (y tocar otra vez entra); arrastrar gira; pellizco o rueda acercan. */
  function gestos(lz) {
    var P = {}, ini = null, movio = false, dist0 = 0;
    lz.addEventListener('pointerdown', function (ev) {
      P[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(P);
      if (ids.length === 1) { ini = { x: ev.clientX, y: ev.clientY }; movio = false; }
      if (ids.length === 2) { var a = P[ids[0]], b = P[ids[1]]; dist0 = Math.hypot(a.x - b.x, a.y - b.y); movio = true; }
    });
    lz.addEventListener('pointermove', function (ev) {
      var p = P[ev.pointerId]; if (!p) return;
      var ids = Object.keys(P);
      if (ids.length === 2) {
        P[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
        var a = P[ids[0]], b = P[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist0 > 20 && dd > 0) { acercar(dd / dist0); dist0 = dd; }
        return;
      }
      var dx = ev.clientX - p.x;
      if (ini && Math.abs(ev.clientX - ini.x) > 10 && Math.abs(ev.clientX - ini.x) > Math.abs(ev.clientY - ini.y)) movio = true;
      if (movio && E.vista === 'sistema') girar(dx / Math.max(80, E.R));
      P[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    });
    function fin(ev) { delete P[ev.pointerId]; if (!Object.keys(P).length) ini = null; }
    lz.addEventListener('pointerup', fin); lz.addEventListener('pointercancel', fin);
    /* un toque (sin arrastre): lo decide el botón que se tocó (planeta, destello, Alma) */
    lz.addEventListener('click', function (ev) { if (movio) { ev.stopPropagation(); ev.preventDefault(); movio = false; } }, true);
    E.capa.addEventListener('click', function (ev) { if (ev.target === E.capa) { apuntar(null); elegir(null); } });
    lz.addEventListener('wheel', function (ev) { ev.preventDefault(); acercar(Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0025))); }, { passive: false });
    lz.addEventListener('dblclick', function (ev) { ev.preventDefault(); if (E.apuntado) entrar(); });
  }

  /* ── Dibujar el nivel ── */
  function medir() {
    var r = E.capa.parentNode.getBoundingClientRect();
    E.W = Math.max(260, r.width); E.H = Math.max(300, r.height);
    E.S = Math.max(0.85, Math.min(1.35, Math.min(E.W / 360, E.H / 400)));
    var top = E.foco ? 34 * E.S : 58 * E.S;   // en el primer nivel, Juan va arriba
    E.R = Math.min(E.W * 0.37, E.H * 0.4); E.RY = Math.min(E.H * 0.31, E.R * 1.02);
    E.C = { x: E.W / 2, y: Math.min(E.H - E.RY - 44 * E.S, Math.max(top + E.RY + 10 * E.S, E.H / 2 + (E.foco ? 0 : 18 * E.S))) };
  }
  function pintarNivel() {
    if (!E.capa || !E.sis) return;
    E.capa.textContent = ''; PL = {}; LUNAS = {}; E.almaLuz = null; E.firma = firma();
    medir();
    E.mini.hidden = !E.foco && E.vista === 'sistema';   // Alma siempre se ve: al centro arriba, en la esquina más adentro
    E.pista.classList.remove('on');
    if (E.vista !== 'sistema') { parar(); vistaPintar(); return; }
    E.vistaEl.hidden = true; E.capa.hidden = false;
    var vis = visibles(), ring = vis.filter(function (k) { return k !== 'juan' || E.foco; });
    if (!E.foco) {
      var al = el('button', 'ov-alma', E.capa); al.type = 'button'; al.setAttribute('aria-label', 'Alma: recibe, decide y reparte');
      E.almaLuz = el('span', 'ov-alma-luz', al); el('span', 'ov-alma-nom', al).textContent = 'ALMA';
      al.style.transform = 'translate(' + E.C.x.toFixed(1) + 'px,' + E.C.y.toFixed(1) + 'px)';
      al.onclick = function (ev) { ev.stopPropagation(); apuntar(null); elegir({ k: 'centro' }); };
      PL.centro = { k: 'centro', x: E.C.x, y: E.C.y, r: 26 * E.S, rMeta: 26 * E.S, centro: true };
    } else planeta(E.foco, true);
    vis.forEach(function (k) { planeta(k, false, ring.indexOf(k), ring.length); });
    E.capa.classList.remove('entra'); void E.capa.offsetWidth; E.capa.classList.add('entra');
    sincronizar(); cuadro(performance.now(), true); arrancar();
  }
  function lugar(k, i, n) {
    if (k === 'juan' && !E.foco) return { x: E.C.x, y: Math.max(26 * E.S, E.C.y - E.RY - 54 * E.S) };
    var a = -Math.PI / 2 + (i + 0.5) * (2 * Math.PI / Math.max(1, n)) + E.giro;
    return { x: E.C.x + E.R * Math.cos(a), y: E.C.y + E.RY * Math.sin(a) };
  }
  function radioMeta(k, centro) {
    if (centro) return 34 * E.S;
    var n = E.N[k]; if (n && n.tipo === 'persona') return 20 * E.S;
    return Math.max(14, Math.min(28, 12.5 + 5.6 * Math.sqrt(E.peso[k] || 0))) * E.S;   // más trabajo, planeta más grande
  }
  function planeta(k, centro, i, n) {
    var nd = E.N[k], q = centro ? E.C : lugar(k, i, n), c = col(nd.c);
    var g = el('button', 'ov-pl' + (centro ? ' centro' : '') + (nd.pausado ? ' pausado' : ''), E.capa); g.type = 'button'; g.setAttribute('data-nivel-id', k);   // lo que la mano puede señalar (SANiveles.objetivoEn)
    g.style.setProperty('--c', c);
    g.setAttribute('aria-label', nd.n + (centro ? ' (toca para ver más)' : ' (toca para señalarlo; otra vez, para entrar)'));
    var halo = el('span', 'ov-halo' + (nd.k === 'cuatro' ? ' cuatro' : ''), E.capa); halo.style.setProperty('--c', c);
    var cu = el('span', 'ov-cuerpo', g);
    if (nd.tipo === 'persona') el('span', 'ov-ini', cu).textContent = nd.n;
    else if (nd.ico === 'cuatro') { var s4 = svgEl('svg', { viewBox: '0 0 24 24' }, cu); [[8, 8, 'naranja'], [16, 8, 'verde'], [8, 16, 'azul'], [16, 16, 'blanco']].forEach(function (x) { svgEl('circle', { cx: x[0], cy: x[1], r: 3, fill: 'none', stroke: x[2] === 'blanco' ? '#CBC4BC' : col('cuatro-' + x[2]), 'stroke-width': 1.6 }, s4); }); }
    else if (nd.ico === 'punto') { var sp = svgEl('svg', { viewBox: '0 0 24 24' }, cu); svgEl('circle', { cx: 12, cy: 12, r: 4.2, fill: /blanco/.test(nd.c) ? '#CBC4BC' : c }, sp); }
    else if (ICO[nd.ico]) { var si = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cu); svgEl('path', { d: ICO[nd.ico] }, si); }
    else el('span', 'ov-ini', cu).textContent = String(nd.n).split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join('').toUpperCase();
    var nom = el('span', 'ov-nom', E.capa); nom.textContent = nd.n;
    var rm = radioMeta(k, centro);
    PL[centro ? 'centro' : k] = { k: k, x: q.x, y: q.y, r: rm, rMeta: rm, i: i, n: n, g: g, halo: halo, nom: nom, centro: centro, pulso: 0 };
    g.onclick = function (ev) {
      ev.stopPropagation();
      if (centro) { entrar(); return; }
      if (E.apuntado === k) entrar(k); else apuntar(k);   // señalar y, otra vez, entrar (como el zoom)
    };
  }

  /* ── Los niveles sin planetas: el equipo, cómo trabaja y su mapa (Alma sigue en la esquina) ── */
  function agentesDe(k) {
    var n = E.N[k]; if (!n) return E.ags;
    if (/^ag:/.test(k)) return E.ags.filter(function (a) { return a.id === k.slice(3); });
    var top = E.N[arriba(k)]; var ids = (n.ags || (top && top.ags) || []);
    return E.ags.filter(function (a) { return ids.indexOf(a.id) >= 0; });
  }
  function vistaPintar() {
    E.capa.hidden = true; E.vistaEl.hidden = false;
    var k = E.foco, n = E.N[k] || { n: 'Tu equipo', hijos: [] }, top = arriba(k), h = '';
    var tit = '<small>' + esc(VISTA_N[E.vista]) + '</small><h3>' + esc(n.n) + '</h3>';
    if (E.vista === 'equipo') {
      var L = [];
      if (!k) L = E.sis.nodos.filter(function (x) { return !x.padre; }).map(function (x) { return { n: x.n, d: x.tipo === 'area' ? ((x.ags || []).length + ' agente' + ((x.ags || []).length === 1 ? '' : 's')) : x.pr }; });
      else if (top === 'cuatro') L = E.sis.nodos.filter(function (x) { return x.padre === 'cuatro'; }).map(function (x) { return { n: x.n, d: (x.pasos || [])[0] || '' }; });
      else if (top === 'claudio') L = [{ n: 'Claudio', d: 'Programa, prueba y publica lo que pides; te deja su PR en el Centro de mando.' }, { n: 'Las sesiones de Claude Code', d: 'Anotan sus proyectos en el registro y aparecen aquí como destellos.' }];
      else if (top === 'juan') L = (E.N.juan.hijos || []).map(function (c) { return { n: E.N[c].n, d: E.N[c].pr }; });
      else L = agentesDe(k).map(function (a) { return { n: a.nombre, d: a.rol + (a.estado === 'pausado' ? ' · en pausa' : '') }; });
      h = tit + '<ul class="ov-lista">' + (L.length ? L.map(function (x) { return '<li><b>' + esc(x.n) + '</b><span>' + esc(x.d) + '</span></li>'; }).join('') : '<li><span>Nadie del equipo trabaja aquí todavía.</span></li>') + '</ul>';
    } else if (E.vista === 'procesos') {
      var P = [];
      if (!k) P = ['Juan pide algo (por voz, en el chat o en el Centro de mando).', 'Alma lo entiende y decide a quién le toca.', 'Se lo pasa a un área, a Los 4 o a Claudio: el destello viaja.', 'Lo trabajan; si algo espera tu sí, viaja a Juan.', 'Al terminar, el destello brilla y se suelta.'];
      else if (top === 'cuatro') P = (E.N[k].pasos && E.N[k].pasos.length ? E.N[k].pasos : E.sis.nodos.filter(function (x) { return x.padre === 'cuatro'; }).map(function (x) { return x.n + ': ' + ((x.pasos || [])[0] || ''); }));
      else if (top === 'claudio') P = ['Le pides un cambio a Claudio.', 'Trabaja en su rama y, si duda, te pregunta.', 'Abre el PR; las revisiones corren solas.', 'Con todo en verde, lo une y lo publica.', 'Si tiene banco de prueba, queda «por probar» para ti.'];
      else if (top === 'juan') P = ['Lo que espera tu sí viaja hasta aquí y orbita a Juan.', 'Decides en «Esperan tu sí» o en el Centro de mando.', 'Con tu sí, el área lo hace; con tu no, se descarta.'];
      else { var a = agentesDe(k).filter(function (x) { return x.pasos; })[0]; P = a ? String(a.pasos).split(/\s+·\s+/) : []; }
      h = tit + (P.length ? '<ol class="ov-lista pasos">' + P.slice(0, 7).map(function (x) { return '<li><span>' + esc(x) + '</span></li>'; }).join('') + '</ol>' : '<p>Todavía no tiene sus pasos escritos (el playbook de su agente).</p>');
    } else {
      var id = MAPAS[top] || MAPAS[k] || '';
      h = tit + (id ? '<p>Su mapa de procesos ya existe en Mapas: cada paso, a dónde va la información y qué hace con ella.</p><a class="ov-abrir" id="org-mapa" href="mapas.html#mapa-' + esc(id) + '">Abrir el mapa</a>'
        : '<p>Este nivel aún no tiene su mapa de procesos. Mientras tanto, «El mapa de todo» muestra cómo se conecta con lo demás.</p><a class="ov-abrir" id="org-mapa" href="mapas.html#mapa-' + MAPA_TODO + '">Abrir «El mapa de todo»</a>');
    }
    E.vistaEl.innerHTML = h + '<p class="ov-pie">' + (E.vista === 'mapa' ? 'Es el nivel más hondo.' : 'Acerca otra vez para ver más.') + ' Aleja para subir.</p>';
    E.vistaEl.classList.remove('entra'); void E.vistaEl.offsetWidth; E.vistaEl.classList.add('entra');
    E.ficha.innerHTML = '<small>' + esc(VISTA_N[E.vista]) + '</small><b>' + esc(n.n) + '</b><p>' + esc(n.pr || 'Alma y todo su equipo') + '</p>';
  }

  /* ── Las lunas del nivel: una por tarea, en su planeta visible (las de más se cuentan en la ficha) ── */
  function sincronizar() {
    var porPl = {}, vivos = {}; E.peso = {};
    E.sis.tareas.forEach(function (t) { var v = t.e !== 'terminada' && t.e !== 'libre' && visibleDe(t.en); if (v) E.peso[v] = (E.peso[v] || 0) + 1; });
    var orden = { atorada: 0, curso: 1, pendiente: 2, libre: 3, terminada: 4 };
    E.sis.tareas.slice().sort(function (a, b) { return orden[a.e] - orden[b.e]; }).forEach(function (t) {
      var pk = visibleDe(t.en); if (!pk) return;
      if (t.e === 'terminada' && (RM || (!t.acaba && !LUNAS[t.id]))) return;   // lo terminado antes solo se cuenta
      var L = porPl[pk] = porPl[pk] || [];
      if (L.length >= (pk === 'centro' ? MAX_CENTRO : MAX_LUNAS) && !LUNAS[t.id] && !/^c4:/.test(t.id)) return;   // los 4 de Los 4 siempre
      L.push(t); vivos[t.id] = 1;
      var m = LUNAS[t.id];
      if (!m) m = LUNAS[t.id] = luna(t, pk, L.length - 1);
      m.t = t;
      if (m.pl !== pk && !m.viaje && !m.ruta) { var de = m.pl; m.pl = pk; viajar(m, [de, pk]); }
      if (t.acaba && m.fin0 == null && !m.viaje) m.fin0 = E.reloj + 0.3;
      else if (t.e !== 'terminada') m.e = t.e;
      pintarEstado(m);
    });
    Object.keys(LUNAS).forEach(function (id) { var m = LUNAS[id]; if (!vivos[id] && m.fin0 == null) m.fin0 = E.reloj; });
    if (E.sel && E.sel.t && LUNAS[E.sel.t]) fichaT(LUNAS[E.sel.t]);
  }
  function luna(t, pk, idx) {
    var b = el('button', 'ov-luna', E.capa); b.type = 'button';
    var c = col(t.c || (E.N[t.en] && E.N[t.en].c) || '#F2B08F');
    var glow = el('span', 'ov-brillo', b);
    var est = [el('i', 'ov-estela', b), el('i', 'ov-estela', b), el('i', 'ov-estela', b)];
    var sv = svgEl('svg', { viewBox: '0 0 24 24', class: 'ov-star' }, b); var star = svgEl('path', { d: DESTELLO }, sv);
    var marca = el('b', 'ov-marca', b); marca.textContent = '!';
    var m = { id: t.id, t: t, pl: pk, c: c, e: t.e, anillo: Math.min(pk === 'centro' ? 2 : 1, Math.floor(idx / 3) + (t.e === 'pendiente' ? 1 : 0)),
      ang: idx * 2.1 + (hash(t.id) % 100) / 16, om: (hash(t.id + 'o') % 628) / 100, vel: (0.85 + (hash(t.id + 'v') % 30) / 100) * (hash(t.id) % 5 === 0 ? -1 : 1),
      calma: t.e === 'libre' ? 0.6 : 1, el: b, glow: glow, est: est, star: star, marca: marca, pinta: '', prev: null, fin0: null };
    b.onclick = function (ev) { ev.stopPropagation(); elegir({ t: m.id }); };
    /* lo nuevo viaja por donde pasó (de Juan a Alma y a su planeta…); lo que cambió de planeta, del de antes al nuevo */
    if (t.nuevo && t.viaje && t.viaje.length > 1) viajar(m, t.viaje.map(visibleDe));
    else if (t.mueve) viajar(m, [visibleDe(t.mueve), pk]);
    if (t.acaba && !m.viaje) m.fin0 = E.reloj + 0.3;
    return m;
  }
  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; }
  function pintarEstado(m) {
    var k = m.e; if (m.pinta === k) return; m.pinta = k;
    var atr = m.e === 'atorada', pen = m.e === 'pendiente', blanco = /blanco/.test(m.t.c || '');
    m.star.setAttribute('fill', pen ? 'none' : atr ? '#A39B94' : '#FFFDFB');
    m.star.setAttribute('stroke', pen ? m.c : blanco ? '#B9B1A8' : 'none'); m.star.setAttribute('stroke-width', pen ? 2.2 : 1);
    var gc = atr ? '#E9826A' : blanco ? '#E8ECF9' : m.c;
    m.glow.style.background = 'radial-gradient(circle, ' + gc + 'D9 0%, ' + gc + '4D 45%, transparent 70%)';
    m.est.forEach(function (x) { x.style.background = m.c; });
    m.marca.style.display = atr ? '' : 'none';
    m.el.classList.toggle('pen', pen); m.el.classList.toggle('atr', atr);
    m.el.setAttribute('aria-label', 'Destello ' + NOMBRE[m.e] + ': ' + m.t.n);
  }

  /* ── El viaje de un planeta a otro: sale por la tangente de su órbita y entra por la del otro (una curva, nunca recta) ── */
  function viajar(m, ruta) {
    var r = []; ruta.forEach(function (k) { if (k && PL[k] && r[r.length - 1] !== k) r.push(k); });
    if (r.length < 2) return;
    if (RM) { m.pl = r[r.length - 1]; m.viaje = null; m.ruta = null; return; }   // quieto: ya está donde llegó
    m.pl = r[0]; m.ruta = r.slice(1); m.viaje = null; saltar(m);
  }
  function saltar(m) {
    if (!m.ruta || !m.ruta.length) { m.ruta = null; return; }
    var a = m.ruta.shift(), de = PL[m.pl], q = lunaPos(de, m, m.ang, E.S), dir = m.vel >= 0 ? 1 : -1;
    var q2 = lunaPos(de, m, m.ang + 0.02 * dir, E.S), tx = q2.x - q.x, ty = q2.y - q.y, tl = Math.hypot(tx, ty) || 1;
    var hacia = Math.atan2(de.y - PL[a].y, de.x - PL[a].x);   // entra por el lado que mira al que lo manda
    m.viaje = { a: a, t0: E.reloj, p0: { x: q.x, y: q.y }, tan0: { x: tx / tl, y: ty / tl }, entra: hacia - m.om + (dir > 0 ? -0.9 : 0.9),
      dur: T.viaje * (0.8 + Math.min(1.1, Math.hypot(PL[a].x - de.x, PL[a].y - de.y) / (E.R * 1.6))) };
  }
  function posicion(m) {
    if (m.viaje) {
      var v = m.viaje, u = Math.min(1, (E.reloj - v.t0) / v.dur), to = PL[v.a], dir = m.vel >= 0 ? 1 : -1;
      if (!to) { m.viaje = null; return lunaPos(PL[m.pl] || PL.centro, m, m.ang, E.S); }
      var angE = v.entra + velAng(m) * (E.reloj - v.t0) * 0.5;
      var p3 = lunaPos(to, m, angE, E.S), p4 = lunaPos(to, m, angE + 0.02 * dir, E.S), tx = p4.x - p3.x, ty = p4.y - p3.y, tl = Math.hypot(tx, ty) || 1;
      var L = Math.hypot(p3.x - v.p0.x, p3.y - v.p0.y) * 0.5, k = curva(u), a1 = 1 - k;
      var b1 = { x: v.p0.x + v.tan0.x * L, y: v.p0.y + v.tan0.y * L }, b2 = { x: p3.x - tx / tl * L, y: p3.y - ty / tl * L };
      var x = a1 * a1 * a1 * v.p0.x + 3 * a1 * a1 * k * b1.x + 3 * a1 * k * k * b2.x + k * k * k * p3.x;
      var y = a1 * a1 * a1 * v.p0.y + 3 * a1 * a1 * k * b1.y + 3 * a1 * k * k * b2.y + k * k * k * p3.y;
      if (u >= 1) { m.pl = v.a; m.ang = angE; m.viaje = null; to.pulso = E.reloj || 0.001; if (m.ruta && m.ruta.length) saltar(m); else if (m.t.acaba && m.fin0 == null) m.fin0 = E.reloj + 0.4; }
      return { x: x, y: y, z: 1, oculta: false, viaja: true };
    }
    return lunaPos(PL[m.pl] || PL.centro, m, m.ang, E.S);
  }
  function velAng(m) {
    var b = 2 * Math.PI / T.vuelta * m.vel;
    if (m.e === 'pendiente') return b * 0.28;
    if (m.e === 'atorada') return b * 0.1;    // se frena y titila (Juan, banco: 2)
    if (m.e === 'libre') return b * m.calma;  // Los 4 sin trabajo: siempre en movimiento, cada vez más tranquilos
    return b;
  }

  /* ── El único bucle ── */
  function cuadro(ahora, forzar) {
    var dt = Math.min(0.1, (ahora - (E.antes || ahora)) / 1000); E.antes = ahora;
    var dr = RM || forzar ? 0 : dt * K; E.reloj += dr;
    if (dr) E.giro += dr * 2 * Math.PI / T.giro;   // los planetas giran despacio alrededor del centro (Juan, banco: B)
    var resp = curva(0.5 + 0.5 * Math.sin(E.reloj * 2 * Math.PI / CICLO));   // el pulso de la roca: todos respiran a la vez
    if (E.almaLuz) { E.almaLuz.style.opacity = (0.72 + 0.28 * resp).toFixed(2); E.almaLuz.style.transform = 'scale(' + (1 + 0.08 * resp).toFixed(3) + ')'; }
    Object.keys(PL).forEach(function (k) {
      var p = PL[k];
      if (!p.centro && !(k === 'juan' && !E.foco) && p.n) { var q = lugar(k, p.i, p.n); p.x = q.x; p.y = q.y; }
      if (!p.g) return;
      p.rMeta = radioMeta(p.k, p.centro); p.r += (p.rMeta - p.r) * Math.min(1, forzar ? 1 : dt * 3);
      p.g.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) scale(' + (p.r / 20).toFixed(3) + ')';
      var llega = p.pulso ? Math.max(0, 1 - (E.reloj - p.pulso) / 1.2) : 0;   // al llegarle un destello, su halo se enciende un momento
      var gira = p.k === 'cuatro' ? ' rotate(' + ((E.reloj * 24) % 360).toFixed(0) + 'deg)' : '';   // el arcoíris de Los 4 da la vuelta
      p.halo.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) scale(' + (p.r * (1.9 + 0.25 * resp + 0.5 * llega) / 20).toFixed(3) + ')' + gira;
      p.halo.style.opacity = Math.min(1, 0.4 + 0.35 * resp + 0.4 * llega).toFixed(2);
      p.nom.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + (p.y + p.r + 12 * E.S).toFixed(1) + 'px) translateX(-50%)';
    });
    var fuera = [], c4 = { n: 0, calmos: 0 };
    Object.keys(LUNAS).forEach(function (id) {
      var m = LUNAS[id];
      m.calma += ((m.e === 'libre' ? 0.14 : 1) - m.calma) * Math.min(1, dt * (m.e === 'libre' ? 1 / T.calma : 3));   // se tranquiliza poco a poco
      if (/^c4:/.test(id)) { c4.n++; if (m.e === 'libre' && m.calma < 0.2) c4.calmos++; }
      if (!m.viaje) m.ang += velAng(m) * dr;
      var q = posicion(m), op = 1, esc = 1;
      if (m.e === 'pendiente') op = 0.6;
      if (m.e === 'libre') op = 0.55 + 0.45 * m.calma;
      if (m.e === 'atorada') op = 0.55 + 0.45 * curva(0.5 + 0.5 * Math.sin(E.reloj * 2 * Math.PI / (CICLO * 0.7)));
      if (m.fin0 != null && (RM || (E.reloj >= m.fin0 && !m.viaje))) {   // terminada: brilla una vez y se suelta de la órbita
        var f = RM ? 1 : Math.min(1, (E.reloj - m.fin0) / T.fin); if (m.anillo0 == null) m.anillo0 = m.anillo; m.anillo = m.anillo0 + f * 3;
        op = 1 - curva(f); esc = 1 + 0.8 * Math.sin(Math.PI * Math.min(1, f * 2)); if (f >= 1) fuera.push(id);
      }
      var atras = q.z < 0 && !q.viaja;
      m.el.style.zIndex = q.viaja ? 6 : atras ? 2 : 4;
      if (q.oculta) op = 0;
      m.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) scale(' + (E.S * esc * (1 + 0.12 * q.z)).toFixed(3) + ')';
      m.el.style.opacity = (op * (atras ? 0.6 : 1)).toFixed(2);
      m.el.style.pointerEvents = q.oculta ? 'none' : '';
      m.star.parentNode.style.transform = 'rotate(' + ((E.reloj * 40 * m.vel) % 360).toFixed(0) + 'deg)';
      /* la estela: sobre su misma curva, detrás del destello (más larga cuando viaja: el paso se tiene que ver) */
      var mueve = !RM && (q.viaja || ((m.e === 'curso' || (m.e === 'libre' && m.calma > 0.4)) && m.fin0 == null));
      if (mueve && m.prev) {
        var dx = (m.prev.x - q.x) / (E.S || 1), dy = (m.prev.y - q.y) / (E.S || 1), larga = q.viaja ? 3 : 1.6;
        m.est.forEach(function (s, j) { s.style.transform = 'translate(' + (dx * (j + 1) * larga).toFixed(1) + 'px,' + (dy * (j + 1) * larga).toFixed(1) + 'px)'; s.style.opacity = (q.viaja ? 0.5 : 0.3) - j * 0.12; });
      } else m.est.forEach(function (s) { s.style.opacity = 0; });
      m.prev = q;
    });
    fuera.forEach(function (id) { var m = LUNAS[id]; if (!m) return; m.el.remove(); delete LUNAS[id]; if (E.sel && E.sel.t === id) elegir(null); });
    pistas(c4);
  }
  /* Los 4 descansando del todo: su planeta da pistas de lo que pueden hacer por Juan (CUATRO_PISTAS_), una por vez. */
  function pistas(c4) {
    var lista = (E.sis && E.sis.cuatro && E.sis.cuatro.pistas) || [], p = PL.cuatro || (E.foco === 'cuatro' ? PL.centro : null);
    var on = !!(p && lista.length && c4.n >= 4 && (c4.calmos === c4.n || (RM && c4.n)));
    if (!on) { if (E.pista.classList.contains('on')) E.pista.classList.remove('on'); E.pistaT = 0; return; }
    if (!E.pistaT || E.reloj - E.pistaT > T.pista) { E.pistaT = E.reloj || 0.001; E.pistaI = (E.pistaI + 1) % lista.length; E.pista.textContent = lista[E.pistaI]; }
    var izq = p.x > E.W / 2, x = izq ? p.x - p.r - 14 * E.S : p.x + p.r + 14 * E.S;
    E.pista.style.transform = 'translate(' + x.toFixed(0) + 'px,' + (p.y - 10).toFixed(0) + 'px)' + (izq ? ' translateX(-100%)' : '');
    E.pista.classList.add('on');
  }
  function bucle(t) { E.raf = 0; cuadro(t); if (!RM && !d.hidden) E.raf = w.requestAnimationFrame(bucle); }
  function arrancar() { if (!E.raf && !RM && !d.hidden && E.capa && E.vista === 'sistema') { E.antes = 0; E.raf = w.requestAnimationFrame(bucle); } }
  function parar() { if (E.raf) w.cancelAnimationFrame(E.raf); E.raf = 0; }

  /* ── Dónde estás, las cuentas del nivel y la ficha de lo tocado ── */
  function rutaPintar() {
    var R = nivelActual().ruta; E.ruta.textContent = '';
    R.forEach(function (x, i) {
      if (i) el('span', 'ov-sep', E.ruta).textContent = '›';
      var b = el('button', 'ov-paso' + (i === R.length - 1 ? ' aqui' : ''), E.ruta); b.type = 'button'; b.textContent = x.n;
      if (i === R.length - 1) b.setAttribute('aria-current', 'page');
      b.onclick = function () { irA(x.id, x.vista); };
    });
  }
  function delNivel() { return E.sis ? E.sis.tareas.filter(function (t) { return t.e !== 'libre' && visibleDe(t.en); }) : []; }
  function cuentas() {
    var L = delNivel(), n = function (e) { return L.filter(function (t) { return t.e === e; }).length; };
    E.cuentas.innerHTML = '<span><b>' + n('curso') + '</b>en curso</span><span><b>' + n('pendiente') + '</b>pendientes</span><span class="at"><b>' + n('atorada') + '</b>atoradas</span><span><b>' + n('terminada') + '</b>terminadas hoy</span>';
  }
  function fichaT(m) {
    var t = m.t, nd = E.N[t.en], atr = t.e === 'atorada';
    var est = m.viaje ? 'viaja a ' + (m.viaje.a === 'centro' ? (E.foco ? E.N[E.foco].n : 'Alma') : E.N[m.viaje.a].n) : NOMBRE[t.e];
    var cab = '<small' + (atr ? ' class="at"' : '') + '>Destello · ' + esc(est) + (atr ? ' · por qué' : '') + '</small><b>' + esc(t.n) + '</b>';
    var de = (t.pidio ? 'Pidió ' + esc(t.pidio) + ' · ' : '') + esc(t.pr || (nd && nd.pr) || '');
    if (atr) E.ficha.innerHTML = cab + '<p>' + esc(t.porque) + ' ' + esc(t.destraba || '') + '</p><p class="de">' + de + '</p>';
    else E.ficha.innerHTML = cab + '<p>' + esc(t.porque || (t.e === 'curso' ? 'Lo trabaja ' + (nd ? nd.n : '') + ': orbita su planeta.' : t.e === 'terminada' ? 'Listo: brilla una vez y se suelta.' : 'Espera su turno.')) + '</p><p class="de">' + de + '</p>';
  }
  function fichaP(k, abierto, apuntado) {
    if (k === 'centro' && !E.foco) {
      var va = E.sis.tareas.filter(function (t) { return t.e === 'curso'; }).length;
      E.ficha.innerHTML = '<small>Orquesta</small><b>Alma</b><p>Recibe lo que pide Juan y se lo pasa a quien le toca: un área, Los 4 o Claudio. Señala un planeta y acerca para entrar.</p><p class="de">' + va + ' en curso en todo el equipo</p>';
      return;
    }
    if (k === 'centro') k = E.foco;
    var nd = E.N[k], L = E.sis.tareas.filter(function (t) { var v = visibleDe(t.en); return t.e !== 'libre' && (v === k || (k === E.foco && v)); });   // el abierto cuenta todo lo de adentro
    var c = function (e) { return L.filter(function (t) { return t.e === e; }).length; }, at = L.filter(function (t) { return t.e === 'atorada'; })[0];
    var linea = c('curso') + ' en curso · ' + c('pendiente') + ' pendientes · ' + c('atorada') + ' atoradas';
    var nh = nd.hijos.length, pl = nh === 1 ? '' : 's';
    var sub = nh ? nh + (nd.tipo === 'claudio' ? ' proyecto' + pl : nd.tipo === 'proyecto' ? ' subproyecto' + pl : nd.tipo === 'cuatro' ? ' agente' + pl : ' planeta' + pl) + ' adentro' : '';
    var como = apuntado ? 'Para entrar: tócalo otra vez o acerca (abre los dedos o la rueda).' : abierto ? 'Acerca para ver su equipo; aleja para subir.' : sub ? 'Señálalo y acerca para entrar.' : '';
    E.ficha.innerHTML = '<small' + (at ? ' class="at"' : '') + '>' + esc((apuntado ? 'Señalado · ' : abierto ? 'Adentro · ' : 'Planeta · ') + linea) + '</small><b>' + esc(nd.n) + (nd.pausado ? ' · en pausa' : '') + '</b><p>' +
      esc(at ? 'Atorada: ' + at.n + '. ' + (at.porque || '') : (sub ? sub + '. ' : '') + (L.length && !sub ? 'En qué: ' + L.slice(0, 3).map(function (t) { return t.n; }).join(' · ') + '. ' : !sub ? 'Hoy no tiene trabajo abierto. ' : '') + como) + '</p><p class="de">' + esc(nd.pr || '') + '</p>';
  }
  function fichaResumen() {
    if (E.vista !== 'sistema') return;
    var L = delNivel(), at = L.filter(function (t) { return t.e === 'atorada'; });
    if (!at.length) { E.ficha.innerHTML = '<small>' + esc(E.foco ? E.N[E.foco].n : 'Tu equipo') + '</small><p>Nada atorado. Señala un planeta y acerca para entrar, o toca un destello para saber qué es.</p>'; return; }
    E.ficha.innerHTML = '<small class="at">' + at.length + (at.length === 1 ? ' atorada' : ' atoradas') + ' · por qué</small><p class="lista">' + at.slice(0, 3).map(function (t) { var v = visibleDe(t.en); return '<b>' + esc(v && v !== 'centro' ? E.N[v].n : E.foco ? E.N[E.foco].n : 'Alma') + ':</b> ' + esc(String(t.porque || '').split(/[:.]/)[0]); }).join('<br>') + '</p>';
  }
  function elegir(s) {
    E.sel = s;
    Object.keys(LUNAS).forEach(function (id) { LUNAS[id].el.classList.toggle('sel', !!(s && s.t === id)); });
    if (!s) fichaResumen(); else if (s.t) { if (LUNAS[s.t]) fichaT(LUNAS[s.t]); } else fichaP(s.k);
  }

  /* Repetir un viaje: el pedido más nuevo que pasó por varios planetas vuelve a hacer su camino. */
  function repetir() {
    if (!E.sis || E.vista !== 'sistema') return false;
    var L = E.sis.tareas.filter(function (t) { return t.viaje && t.viaje.length > 1 && t.e !== 'terminada' && LUNAS[t.id]; }).sort(function (a, b) { return (+b.desde || 0) - (+a.desde || 0); });
    var t = L[0]; if (!t) return false;
    viajar(LUNAS[t.id], t.viaje.map(visibleDe)); elegir({ t: t.id }); arrancar();
    return true;
  }
  function planetas() {
    var r = E.capa ? E.capa.getBoundingClientRect() : { left: 0, top: 0 };
    return Object.keys(PL).map(function (k) { var p = PL[k], id = p.centro ? (E.foco || 'alma') : k; return { id: id, n: id === 'alma' ? 'Alma' : (E.N[id] || {}).n, x: r.left + p.x, y: r.top + p.y, r: p.r }; });
  }

  var API = { montar: montar, datos: datos, repetir: repetir, apuntar: apuntar, entrar: entrar, salir: salir, girar: girar, acercar: acercar, irA: irA, planetas: planetas, lunaPos: lunaPos, lunaGeo: lunaGeo };
  Object.defineProperty(API, 'nivelActual', { get: nivelActual, enumerable: true });
  w.AlmaOrganigrama = API;
})(window);

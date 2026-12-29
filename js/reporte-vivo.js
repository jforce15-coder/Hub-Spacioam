/* ═══ REPORTE VIVO · la pieza de todos los reportes que se tocan (Juan, 27-dic-2026: «el usuario tiene que tener un componente
   gráfico […] hacer touch y ir variando todas las variables del reporte […] ya no solo un solo filtro») ═══
   Decisión 228 (docs/decisiones/228-reporte-vivo.md). El gráfico ES el control: moverlo cambia a la vez las cifras, la lista y las
   acciones, mientras el dedo se mueve. Un reporte es una descripción corta (su gráfico, 4 cifras, secciones, tabla y acciones);
   la pieza pone lo demás: puntitos y deslizar, el dedo, la hoja de detalle, el segundo sí, cargando, error y el iPad.
     SAReporteVivo.montar(nodo, { reportes: [DESC], inicio, atras, inicial }) → R
     DESC = { id, titulo, sub(E,D), estado, cargar(), grafico, lectura(E,D), limpiar(E,D), atajos(E,D), cifras(E,D),
              secciones: [{ id, t, html(E,D) }], acciones: { nombre(E,D,dato,R) }, tabla(E,D) }
     grafico = SAReporteVivo.linea({…}) · .campo({…}) · uno propio: { svg(E,D,w,h) } o { montar(nodo,api), pintar(E,D,w,h), gestos }
     R.pide · R.lleva · R.seccion · R.ir · R.recargar · R.ficha · R.cierra · R.avisa
   Lo que gasta, escribe, publica o borra (efecto) siempre pide un segundo sí: la pieza lo pone aunque la opción no lo traiga.
   Ninguna opción viene escogida, «detalle» se lee entero antes del sí y un toque repetido no cuenta (permite).
   Sin dependencias, sin red, sin guardar nada. Estilo: ds/reporte-vivo.css. Lo prueba .github/reporte-vivo.js. */
(function (raiz) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function r1(x) { return Math.round(x * 10) / 10; }
  /* Un enlace que viene de los datos: solo https o una página de aquí. Lo demás no se abre. Pura. */
  function enlace(u) { u = String(u || '').trim(); return /^https:\/\/[^\s]+$/i.test(u) || /^[a-z0-9-]+\.html([?#][^\s]*)?$/i.test(u) ? u : ''; }
  function edad(h) { return h < 1 ? 'menos de 1 h' : h < 24 ? Math.floor(h) + ' h' : h < 48 ? '1 día' : Math.floor(h / 24) + ' días'; }

  /* ── Lo que un reporte necesita para ser vivo. Lo usan montar (se niega) y la revisión .github/reporte-vivo.js. Pura. ── */
  function revisar(d) {
    var f = [], g = d && d.grafico; d = d || {};
    if (!d.id || !d.titulo) f.push('id y titulo');
    if (!g || !(typeof g.svg === 'function' || (typeof g.montar === 'function' && typeof g.pintar === 'function'))) f.push('un grafico que se toca');
    else if (g.gestos !== false && typeof g.mueve !== 'function') f.push('grafico.mueve: el dedo tiene que mover el reporte');
    if (typeof d.cifras !== 'function') f.push('cifras');
    if (typeof d.tabla !== 'function') f.push('tabla: lo mismo que el gráfico, en lista');
    if (!Array.isArray(d.secciones) || !d.secciones.length) f.push('secciones');
    if (!d.acciones || !Object.keys(d.acciones).length) f.push('acciones: al menos una que se haga ahí mismo');
    return f;
  }
  var SEGUNDO_SI = { gasta: 'Esto gasta.', escribe: 'Esto le escribe a otra persona.', publica: 'Esto se publica.', borra: 'Esto se borra.' };
  /* El segundo sí de una opción: su texto, el de su efecto o '' si no hace falta. Pura. */
  function segundoSi(o) { return o.confirma || (o.efecto ? SEGUNDO_SI[o.efecto] || 'Esto no se puede deshacer aquí.' : ''); }
  /* ¿Este toque cuenta? El segundo de un doble toque, o uno en los 600 ms de una hoja que acaba de cambiar, no. Pura. */
  var PAUSA = 600;
  function permite(f, clics, ahora) { return !(clics > 1) && ahora >= (f.desde || 0); }
  /* Una hoja con un solo enlace es un solo botón. Pura. */
  function soloEnlace(O) { return O.length === 1 && !!enlace(O[0].enlace); }

  /* ── Pintar sin tirar lo que ya está: así no se pierden el foco, el scroll ni la animación ── */
  function morf(el, h) { var t = document.createElement('template'); t.innerHTML = h; junta(el, t.content); }
  function junta(a, b) {
    var x = a.firstChild, y = b.firstChild, sx, sy, i, L;
    while (y) {
      sy = y.nextSibling;
      if (!x) a.appendChild(y);
      else {
        sx = x.nextSibling;
        if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) a.replaceChild(y, x);
        else if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; }
        else {
          L = x.attributes; for (i = L.length - 1; i >= 0; i--) if (!y.hasAttribute(L[i].name)) x.removeAttribute(L[i].name);
          L = y.attributes; for (i = 0; i < L.length; i++) if (x.getAttribute(L[i].name) !== L[i].value) x.setAttribute(L[i].name, L[i].value);
          junta(x, y);
        }
        x = sx;
      }
      y = sy;
    }
    while (x) { sx = x.nextSibling; a.removeChild(x); x = sx; }
  }

  /* ── Piezas de texto que comparten las secciones ── */
  function dato(o) { return ' data-ac="' + esc(o.ac) + '" data-d="' + esc(o.d) + '"'; }
  function barra(o) {   // { ac, d, t, f: 0 a 1, v: html, on, tenue, mal, marca: % }
    return '<button type="button" class="rv-barra' + (o.tenue ? ' tenue' : '') + '"' + dato(o) + ' aria-pressed="' + !!o.on + '"><span class="n">' + esc(o.t) + '</span><span class="riel"><i class="' + (o.mal ? 'mal' : '') + '" style="width:' + r1(lim(o.f || 0, 0, 1) * 100) + '%"></i>' +
      (o.marca ? '<u style="left:' + o.marca + '%"></u>' : '') + '</span><span class="v">' + o.v + '</span></button>';
  }
  function aviso(o) { return '<div class="rv-aviso"><div><b>' + esc(o.t) + '</b><span>' + esc(o.s) + '</span></div><button type="button" class="rv-boton"' + dato(o) + ' aria-label="' + esc((o.boton || 'Ver') + ': ' + o.t) + '">' + esc(o.boton || 'Ver') + '</button></div>'; }
  function renglon(o) { return '<button type="button" class="rv-fila' + (o.glifo ? '' : ' sin') + '"' + dato(o) + '>' + (o.glifo || '') + '<span><b>' + esc(o.t) + '</b><em>' + esc(o.s) + '</em></span>' + (o.cta ? '<span class="ir">' + esc(o.cta) + '</span>' : '<span class="r">' + esc(o.r || 'Ver') + ' ›</span>') + '</button>'; }
  /* La barra de un tema: un tramo por paso; solo se llena el que ya se cumplió (nunca un porcentaje inventado).
     { t, s, hechos, total, ahora: el nombre del paso, mal, espera, ac, d } */
  function pasos(o) {
    var h = '', n = lim(o.hechos || 0, 0, o.total), listo = n >= o.total; for (var i = 0; i < o.total; i++) h += '<i class="' + (i < n ? 'h' : i === n ? 'a' : '') + '"></i>';
    return '<button type="button" class="rv-tema' + (o.mal ? ' mal' : o.espera ? ' espera' : '') + '"' + dato(o) + '><span class="n"><b>' + esc(o.t) + '</b><em>' + n + ' de ' + o.total + '</em></span><span class="tramos" aria-hidden="true">' + h + '</span><span class="s">' + (listo ? '' : '<b>' + esc(o.ahora) + '</b>') + esc((listo ? '' : ' · ') + o.s) + '</span></button>';
  }
  var FORMAS = { punto: '<circle cx="7" cy="7" r="6"/>', pico: '<path d="M7 1l6.5 12H.5z"/>', cuadro: '<rect x="1.5" y="1.5" width="11" height="11" rx="2"/>' };
  function glifo(k, mal) { return '<svg class="fg' + (mal ? ' mal' : '') + '" viewBox="0 0 14 14" aria-hidden="true">' + (FORMAS[k] || FORMAS.punto) + '</svg>'; }

  /* ── Dibujar SVG ── */
  function texto(x, y, t, c) { return '<text x="' + r1(x) + '" y="' + r1(y) + '" class="' + (c || '') + '">' + esc(t) + '</text>'; }
  function caja(x, y, w, h, c, r, o) { return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(Math.max(0, w)) + '" height="' + r1(Math.max(0, h)) + '" class="' + c + '"' + (r ? ' rx="' + r1(r) + '"' : '') + (o != null && o !== 1 ? ' opacity="' + o + '"' : '') + '/>'; }
  function raya(x1, y1, x2, y2, c) { return '<path d="M' + r1(x1) + ' ' + r1(y1) + 'L' + r1(x2) + ' ' + r1(y2) + '" class="' + c + '"/>'; }

  /* ═══ GRÁFICO «linea»: el tiempo se arrastra, se abre con dos dedos o se toca un día ═══
     o = { dias(D) → ['AAAA-MM-DD'], ahora(D) → horas desde el primer día, carriles: [{ k, t, alto, serie(E,D,a,b) → número o null, dice(E,D,a,b), tipo }],
           marcas(E,D) → [{ h, id, tenue }], marcasDesde(D) → horas, marcasT, raro(E,D,k,dia) → bool, tocaMarca(m,E,D,R) }
     El estado lleva E.a y E.b (horas). */
  var PIE = 58;
  var DS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function dsem(d) { return DS[new Date(d + 'T12:00:00Z').getUTCDay()]; }
  function dcorto(d) { return Number(d.slice(8)) + ' ' + MS[Number(d.slice(5, 7)) - 1]; }
  /* Las fechas elegidas, como se dicen. Pura. */
  function rango(dias, a, b) {
    var n = dias.length, A = lim(Math.round(a), 0, n * 24 - 1), B = Math.max(A + 1, Math.round(b)), i = Math.floor(A / 24), j = Math.min(n - 1, Math.floor((B - 1) / 24)), h1 = A % 24, h2 = B % 24, may = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    if (!h1 && !h2) {
      if (i === j) return (i === n - 1 ? 'Hoy, ' + dsem(dias[i]) : may(dsem(dias[i]))) + ' ' + dcorto(dias[i]);
      if (j - i === 1) return may(dsem(dias[i])) + ' ' + Number(dias[i].slice(8)) + ' y ' + dsem(dias[j]) + ' ' + dcorto(dias[j]);
      return 'Del ' + (dias[i].slice(0, 7) === dias[j].slice(0, 7) ? Number(dias[i].slice(8)) : dcorto(dias[i])) + ' al ' + dcorto(dias[j]);
    }
    return i === j ? may(dsem(dias[i])) + ' ' + dcorto(dias[i]) + ', ' + h1 + ':00 a ' + (h2 || 24) + ':00' : may(dsem(dias[i])) + ' ' + Number(dias[i].slice(8)) + ', ' + h1 + ':00 a ' + dsem(dias[j]) + ' ' + Number(dias[j].slice(8)) + ', ' + (h2 || 24) + ':00';
  }
  /* La ventana de tiempo, siempre dentro de los días que hay. Pura. */
  function ventana(E, a, b, fin) { var sp = lim(b - a, 3, fin); a = lim(a, 0, fin - sp); E.a = a; E.b = a + sp; return E; }
  function linea(o) {
    /* Los carriles que caben: con poco alto se quedan los de más peso (su cifra sigue abajo). Lo que sobra es para las marcas. */
    function caben(H) {
      var L = o.carriles.slice(), pide = Math.min(62, Math.max(38, H * .18)); while (L.length > 1 && (H - pide) / L.length < 52) L.splice(L.reduce(function (m, c, i) { return (c.peso || 0) < (L[m].peso || 0) ? i : m; }, 0), 1);
      var t = L.reduce(function (s, c) { return s + c.alto; }, 0); return L.map(function (c) { return { c: c, h: (H - pide) * c.alto / t }; });
    }
    var fin = function (D) { return o.dias(D).length * 24; };
    return {
      tipo: 'linea', nombre: o.nombre || 'Fechas del reporte', valor: function (E, D) { return { pct: E.a / fin(D) * 100, t: rango(o.dias(D), E.a, E.b) }; },
      svg: function (E, D, w, h) {
        var dias = o.dias(D), FIN = fin(D), ahora = o.ahora(D), s = '', sp = E.b - E.a, x0 = 16, W = w - 32, X = function (t) { return x0 + (t - E.a) / sp * W; };
        var bin = sp <= 30 ? 1 : sp <= 84 ? 3 : sp <= 200 ? 6 : 24, H = h - PIE - 40, y = 0, i, t, M = o.marcas(E, D), dentro = M.filter(function (m) { return m.h >= E.a && m.h < E.b; });
        /* Sin horas (días viejos), una barra por día: no se inventa a qué hora pasó. */
        if (o.conHoras && E.a < o.conHoras(D)) bin = 24;
        for (t = Math.ceil(E.a / 24) * 24; t <= E.b; t += 24) if (t > E.a + .5 && t < E.b - .5 && (sp <= 200 || t % 168 === 0)) s += raya(X(t), 4, X(t), H, 'hilo');
        if (dentro.length && dentro.length <= 14) dentro.forEach(function (m) { s += raya(X(m.h), 24, X(m.h), H - 20, 'plomada'); });
        caben(H).forEach(function (Z) {
          var C = Z.c, hh = Z.h, base = y + hh - 6, top = y + 25, mx = 0, B = [];
          for (i = 0; i < FIN / bin; i++) { var v = i * bin >= ahora ? null : C.serie(E, D, i * bin, (i + 1) * bin); if (v > mx) mx = v; if ((i + 1) * bin > E.a && i * bin < E.b) B.push([i * bin, v]); }
          if (C.tipo === 'trazo') {
            var P = '', suelta = true, solos = '';
            B.forEach(function (b, k) { if (b[1] == null) { suelta = true; return; } var px = r1(X(b[0] + bin / 2)), py = r1(base - b[1] / (mx || 1) * (base - top)); P += (suelta ? 'M' : 'L') + px + ' ' + py; if (suelta && (!B[k + 1] || B[k + 1][1] == null)) solos += '<circle cx="' + px + '" cy="' + py + '" r="3" class="cla"/>'; suelta = false; });
            s += '<path d="' + P + '" class="trazo"/>' + solos;
          } else B.forEach(function (b) {
            if (!b[1]) return; var a = X(b[0]) + 1, z = X(b[0] + bin) - 1, al = Math.max(1.5, b[1] / mx * (base - top));
            s += caja(a, base - al, z - a, al, o.raro && o.raro(E, D, C.k, Math.floor(b[0] / 24)) && b[1] > mx * .3 ? 'mal' : 'cla', Math.min(3, (z - a) / 3));
          });
          s += raya(x0, base, x0 + W, base, 'hilo') + texto(x0, y + 16, C.t, 'n') + texto(x0 + W, y + 16, C.dice(E, D, E.a, E.b), 'v d');
          if (!mx) s += texto(x0 + W / 2, base - 8, 'sin dato', 'c');
          y += hh;
        });
        /* Las marcas: cada cambio a su hora */
        var hm = H - y, bm = y + hm - 6, dsd = o.marcasDesde(D);
        if (dsd == null) s += texto(x0 + W / 2, bm - 4, 'sin dato', 'c');
        else { if (E.a < dsd) { var xf = Math.min(X(dsd), x0 + W); s += caja(x0, bm - 14, xf - x0, 14, 'fondo', 3); if (xf - x0 > 150) s += texto((x0 + xf) / 2, bm - 3, 'antes no lo traje', 'c'); } dentro.forEach(function (m) { s += caja(X(m.h) - 1, bm - 14, 2.4, 14, 'cla', 1, m.tenue ? .5 : 1); }); }
        s += raya(x0, bm, x0 + W, bm, 'hilo') + texto(x0, y + 16, o.marcasT, 'n') + texto(x0 + W, y + 16, dsd == null ? '—' : String(dentro.length), 'v d');
        /* El eje */
        var paso = sp <= 14 ? 2 : sp <= 30 ? 6 : sp <= 200 ? 24 : 168;
        for (t = Math.ceil(E.a / paso) * paso; t < E.b; t += paso) { var xx = paso === 24 ? X(t + 12) : X(t); if (xx > x0 + W - 12 || (paso !== 24 && xx < x0 + 12)) continue; var dd = dias[Math.floor(t / 24)]; s += texto(xx, H + 14, paso < 24 ? t % 24 + ':00' : sp <= 200 ? (sp <= 84 ? dsem(dd) : dsem(dd).charAt(0).toUpperCase()) + ' ' + Number(dd.slice(8)) : dcorto(dd), 'c'); }
        /* Todos los días, abajo: qué parte estás viendo */
        var y2 = h - PIE, X2 = function (q) { return x0 + q / FIN * W; }, C0 = o.carriles[0], md = 0, T = dias.map(function (d, k) { var q = C0.serie(E, D, k * 24, k * 24 + 24); md = Math.max(md, q || 0); return q; });
        s += caja(X2(E.a), y2, X2(E.b) - X2(E.a), 42, 'banda', 7);
        T.forEach(function (v, k) { var al = v == null ? 1.5 : Math.max(1.5, v / (md || 1) * 26), on = k * 24 + 24 > E.a + .5 && k * 24 < E.b - .5; s += caja(X2(k * 24) + 1, y2 + 37 - al, W / dias.length - 2, al, o.raro && o.raro(E, D, '', k) ? 'mal' : 'cla', 2, on ? 1 : .42); });
        [E.a, E.b].forEach(function (q) { s += caja(X2(q) - 3, y2 + 8, 6, 26, 'asa', 3); });
        for (i = 0; i < dias.length - 5; i += 7) if (X2(i * 24) < x0 + W - 68) s += texto(X2(i * 24), h - 3, dcorto(dias[i])); s += texto(x0 + W, h - 3, 'hoy', 'd');
        return s;
      },
      baja: function (p, g, E, D) {
        var w = g.w - 32, F = fin(D); if (p.y < g.h - PIE - 4) { g.que = 'corre'; return; }
        var A = 16 + E.a / F * w, B = 16 + E.b / F * w, c = (A + B) / 2, m = Math.max(12, (B - A) / 2 - 12);
        g.que = Math.abs(p.x - c) <= m ? 'banda' : p.x < c && p.x > A - 28 ? 'izq' : p.x > c && p.x < B + 28 ? 'der' : 'pinta'; g.a = E.a; g.b = E.b; g.t0 = (p.x - 16) / w * F;
      },
      mueve: function (p, antes, g, E, D) {
        var w = g.w - 32, F = fin(D), sp = E.b - E.a, t = (p.x - g.ini.x) / w * F, z = (p.x - 16) / w * F;
        if (g.que === 'corre') { var d = -(p.x - antes.x) / w * sp; ventana(E, E.a + d, E.a + d + sp, F); }
        else if (g.que === 'banda') ventana(E, g.a + t, g.b + t, F);
        else if (g.que === 'izq') E.a = lim(g.a + t, 0, E.b - 3);
        else if (g.que === 'der') E.b = lim(g.b + t, E.a + 3, F);
        else { E.a = lim(Math.min(g.t0, z), 0, F - 3); E.b = lim(Math.max(g.t0, z), E.a + 3, F); }
      },
      pinza: function (k, c, g, E, D) { var F = fin(D), sp = lim((E.b - E.a) * k, 3, F), f = lim((c.x - 16) / (g.w - 32), 0, 1), m = E.a + (E.b - E.a) * f; ventana(E, m - sp * f, m - sp * f + sp, F); },
      suelta: function (g, E, D, R) {
        var F = fin(D), p = E.b - E.a > 20 ? 24 : 1, a = Math.round(E.a / p) * p, b = Math.round(E.b / p) * p; if (b <= a) b = a + p; if (b > F) { a -= b - F; b = F; }
        R.lleva({ a: a, b: b }, 220);
      },
      toca: function (p, g, E, D, R) {
        var w = g.w - 32, F = fin(D), dia = function (t) { var d = Math.floor(lim(t, 0, F - 1) / 24); R.lleva({ a: d * 24, b: d * 24 + 24 }); };
        if (p.y > g.h - PIE - 4) return dia((p.x - 16) / w * F);
        var t = E.a + lim((p.x - 16) / w, 0, .999) * (E.b - E.a), alto = caben(g.h - PIE - 40).reduce(function (s, c) { return s + c.h; }, 0);
        if (p.y > alto) { var m = o.marcas(E, D).filter(function (x) { return Math.abs(x.h - t) / (E.b - E.a) * w < 24; }).sort(function (a, b) { return Math.abs(a.h - t) - Math.abs(b.h - t); })[0]; if (m && o.tocaMarca) return o.tocaMarca(m, E, D, R); }
        if (E.b - E.a > 26) dia(t);
      },
      tecla: function (x, y, z, E, D) { var F = fin(D), sp = E.b - E.a, c = (E.a + E.b) / 2, q = sp > 20 ? 24 : 1; if (z) ventana(E, c - sp * (z > 0 ? .25 : 1), c + sp * (z > 0 ? .25 : 1), F); else ventana(E, E.a + (x + y) * q, E.b + (x + y) * q, F); }
    };
  }

  /* ═══ GRÁFICO «campo»: cada cosa es un punto; arriba quién la tiene, a la derecha lo que más ha esperado ═══
     El aro escoge como en el mapa de Epi: se pone con el dedo, se mueve, cambia de tamaño por su borde o con dos dedos. Tocar puntos
     suma varios; tocar el nombre de una fila la escoge entera. o = { filas: [[k, t]], puntos(D) → [{ id, fila, h, forma, mal }], visible(E,D,x) }
     El estado lleva E.aro ({x, y, r} o null), E.picks ({id: 1}) y E.fila (''). */
  var TOPE = 504, equis = function (h) { return lim(Math.log(1 + Math.max(0, h) / 4) / Math.log(1 + TOPE / 4), 0, 1); };
  function campo(o) {
    var G = { p: [], m: {} };
    var elegido = function (E, D, x) {
      if (!o.visible(E, D, x)) return false;
      if (Object.keys(E.picks).length) return !!E.picks[x.id];
      if (E.fila) return x.fila === E.fila;
      if (!E.aro) return true;
      var q = G.m[x.id]; return !!q && Math.hypot(q.x - G.cx, q.y - G.cy) <= G.R;
    };
    function acomoda(E, D, w, h) {
      var fh = (h - 22) / o.filas.length, x0 = 20, W = w - 40; G = { p: [], m: {}, w: w, h: h, W: W, x0: x0, fh: fh };
      o.filas.forEach(function (f, i) {
        var pu = [];
        o.puntos(D).filter(function (x) { return x.fila === f[0]; }).sort(function (a, b) { return a.h - b.h; }).forEach(function (it) {
          var x = x0 + equis(it.h) * W, y0 = fh * i + fh * .64, y = y0, n = 0, st = Math.min(21, fh * .26);
          while (n < 5 && pu.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 20; })) { n++; y = y0 + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * st; }
          pu.push([x, y]); G.p.push(G.m[it.id] = { it: it, x: x, y: lim(y, fh * i + 11, fh * (i + 1) - 10) });
        });
      });
      if (E.aro) { G.R = E.aro.r * Math.min(w, h * 1.1); G.cx = x0 + E.aro.x * W; G.cy = E.aro.y * (h - 22); G.ex = Math.min(G.cx + G.R * .7071, w - 14); G.ey = Math.min(G.cy + G.R * .7071, h - 36); }
      return G;
    }
    return {
      tipo: 'campo', nombre: o.nombre || 'Aro que escoge', elegido: elegido, acomoda: acomoda,
      valor: function (E) { return { pct: (E.aro ? E.aro.x : .5) * 100, t: E.aro ? 'Con el aro puesto' : 'Todo a la vista' }; },
      svg: function (E, D, w, h) {
        acomoda(E, D, w, h); var s = '', con = Object.keys(E.picks).length > 0, aro = E.aro && !con && !E.fila;
        [[6, '6 h'], [24, '1 día'], [72, '3 días'], [168, '1 sem'], [TOPE, '3 sem +']].forEach(function (t) { var x = G.x0 + equis(t[0]) * G.W; s += raya(x, 0, x, h - 22, 'hilo') + texto(x, h - 6, t[1], t[0] === TOPE ? 'd' : 'c'); }); s += texto(G.x0 - 4, h - 6, 'hoy');
        o.filas.forEach(function (f, i) { if (i) s += raya(0, G.fh * i, w, G.fh * i, 'hilo'); if (E.fila === f[0]) s += caja(0, G.fh * i + 1, w, G.fh - 2, 'banda'); });
        if (aro) s += '<path fill-rule="evenodd" class="sombra" d="M0 0H' + w + 'V' + r1(h - 22) + 'H0ZM' + r1(G.cx - G.R) + ' ' + r1(G.cy) + 'a' + r1(G.R) + ' ' + r1(G.R) + ' 0 1 0 ' + r1(2 * G.R) + ' 0a' + r1(G.R) + ' ' + r1(G.R) + ' 0 1 0 ' + r1(-2 * G.R) + ' 0Z"/><circle cx="' + r1(G.cx) + '" cy="' + r1(G.cy) + '" r="' + r1(G.R) + '" class="aro"/>';
        o.filas.forEach(function (f, i) { var n = G.p.filter(function (q) { return q.it.fila === f[0] && o.visible(E, D, q.it); }).length; s += texto(G.x0 - 4, G.fh * i + 17, f[1] + ' · ' + n, 'n'); });
        G.p.forEach(function (q) { var v = o.visible(E, D, q.it), on = v && elegido(E, D, q.it); s += '<g transform="translate(' + r1(q.x - 8.4) + ' ' + r1(q.y - 8.4) + ') scale(1.2)" class="pto' + (q.it.mal ? ' mal' : '') + '" opacity="' + (!v ? .08 : on ? 1 : .34) + '">' + (FORMAS[q.it.forma] || FORMAS.punto) + '</g>'; if (E.picks[q.it.id]) s += '<circle cx="' + r1(q.x) + '" cy="' + r1(q.y) + '" r="13" class="marca"/>'; });
        if (aro) s += '<circle cx="' + r1(G.cx) + '" cy="' + r1(G.cy) + '" r="9" class="asa"/><path d="M' + r1(G.cx - 4) + ' ' + r1(G.cy) + 'h8M' + r1(G.cx) + ' ' + r1(G.cy - 4) + 'v8" class="mas"/><circle cx="' + r1(G.ex) + '" cy="' + r1(G.ey) + '" r="9" class="asa"/>';
        return s;
      },
      baja: function (p, g, E) { g.que = E.aro && !Object.keys(E.picks).length && Math.hypot(p.x - G.ex, p.y - G.ey) < 26 ? 'borde' : 'aro'; if (E.aro) { g.r = E.aro.r; g.d = Math.max(8, Math.hypot(p.x - G.cx, p.y - G.cy)); } },
      mueve: function (p, antes, g, E) {
        E.picks = {}; E.fila = '';
        if (!E.aro) E.aro = { x: lim((p.x - G.x0) / G.W, 0, 1), y: lim(p.y / (G.h - 22), 0, 1), r: .3 };
        else if (g.que === 'borde') E.aro.r = lim(g.r * Math.hypot(p.x - G.cx, p.y - G.cy) / g.d, .07, .75);
        else { E.aro.x = lim(E.aro.x + (p.x - antes.x) / G.W, 0, 1); E.aro.y = lim(E.aro.y + (p.y - antes.y) / (G.h - 22), 0, 1); }
      },
      pinza: function (k, c, g, E) { if (!E.aro) E.aro = { x: lim((c.x - G.x0) / G.W, 0, 1), y: lim(c.y / (G.h - 22), 0, 1), r: .3 }; E.picks = {}; E.fila = ''; E.aro.r = lim(E.aro.r / k, .07, .75); },
      toca: function (p, g, E, D, R) {
        var q = G.p.filter(function (z) { return o.visible(E, D, z.it) && Math.hypot(z.x - p.x, z.y - p.y) < 22; }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[0];
        if (q) { E.fila = ''; if (E.picks[q.it.id]) delete E.picks[q.it.id]; else E.picks[q.it.id] = 1; }
        else if (p.y % G.fh < 30 && p.x < 190 && p.y < G.h - 22) { var k = o.filas[Math.floor(p.y / G.fh)][0]; E.picks = {}; E.aro = null; E.fila = E.fila === k ? '' : k; }
        else if (Object.keys(E.picks).length || E.fila) { E.picks = {}; E.fila = ''; }
        else E.aro = { x: lim((p.x - G.x0) / G.W, 0, 1), y: lim(p.y / (G.h - 22), 0, 1), r: E.aro ? E.aro.r : .3 };
        R.pide();
      },
      tecla: function (x, y, z, E) { E.picks = {}; E.fila = ''; if (!E.aro) E.aro = { x: .5, y: .2, r: .3 }; if (z) E.aro.r = lim(E.aro.r * (z > 0 ? 1.15 : .87), .07, .75); else { E.aro.x = lim(E.aro.x + x * .05, 0, 1); E.aro.y = lim(E.aro.y - y * .08, 0, 1); } }
    };
  }

  /* ═══ MONTAR ═══ */
  var X = '<button type="button" class="x" data-cierra aria-label="Cerrar"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>';
  function montar(host, cfg) {
    var REP = cfg.reportes, N = REP.length, quieto = !!(raiz.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), pag = 0, cuadro = 0, anima = 0, tragar = 0, F = null, volver = null, deshace = null, reloj = 0;
    REP.forEach(function (d) { var f = revisar(d); if (f.length) throw new Error('Reporte vivo «' + (d.id || '?') + '» incompleto: falta ' + f.join(' · ')); });
    var ST = REP.map(function (d) { return { d: d, E: d.estado || {}, D: null, seg: d.secciones[0].id, estado: 'nada', turno: 0 }; });
    host.classList.add('rv');
    var cab = host.querySelector('.rv-cab'); if (!cab) { cab = document.createElement('header'); cab.className = 'rv-cab'; host.insertBefore(cab, host.firstChild); }
    cab.insertAdjacentHTML('beforeend', '<div class="rv-tit"><h1></h1><p></p></div>' + (N > 1 ? '<div class="rv-puntos" role="tablist" aria-label="Reportes">' + REP.map(function (d, i) { return '<button type="button" role="tab" id="rv-t' + i + '" data-ir="' + i + '" aria-controls="rv-p' + i + '" aria-label="' + esc(d.titulo) + '"><i></i></button>'; }).join('') + '</div>' : ''));
    host.insertAdjacentHTML('beforeend', '<div class="rv-marco"><div class="rv-pista" style="width:' + N * 100 + '%">' + REP.map(function (d, i) {
      return '<section class="rv-pag" id="rv-p' + i + '" style="width:' + 100 / N + '%"' + (N > 1 ? ' role="tabpanel" aria-labelledby="rv-t' + i + '"' : '') + ' aria-busy="true"><div class="rv-lienzo"><div class="rv-lec"></div><div class="rv-gra" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100">' + (d.grafico.svg ? '<svg aria-hidden="true"></svg>' : '') +
        '</div><div class="rv-apoyo" role="group" aria-label="Atajos"></div></div><div class="rv-panel"><div class="rv-cifras"></div><div class="rv-segs" role="tablist" aria-label="Qué ver"></div><div class="rv-cuerpo" id="rv-c' + i + '" role="tabpanel" tabindex="-1"></div></div></section>';
    }).join('') + '</div></div><div class="rv-velo"></div><div class="rv-ficha" role="dialog" aria-modal="true" aria-labelledby="rv-ft"></div><div class="rv-brindis"><div role="status"></div><button type="button" data-deshace>Deshacer</button></div>');
    var q = function (s) { return host.querySelector(s); }, marco = q('.rv-marco'), pista = q('.rv-pista'), velo = q('.rv-velo'), hoja = q('.rv-ficha'), brin = q('.rv-brindis');
    ST.forEach(function (s, i) { s.p = q('#rv-p' + i); ['lec', 'gra', 'apoyo', 'cifras', 'segs', 'cuerpo'].forEach(function (k) { s[k] = s.p.querySelector('.rv-' + k); }); s.svg = s.gra.querySelector('svg'); if (s.d.grafico.gestos !== false) s.gra.classList.add('dedo'); });

    var R = { pide: pide, lleva: lleva, ir: ir, recargar: function (i) { return carga(ST[i == null ? pag : i], true); }, ficha: ficha, cierra: cierra, avisa: avisa, seccion: function (id) { ST[pag].seg = id; ST[pag].cuerpo.scrollTop = 0; pide(); }, estado: function (i) { return ST[i == null ? pag : i].E; }, datos: function (i) { return ST[i == null ? pag : i].D; } };
    function pide() { if (!cuadro) cuadro = requestAnimationFrame(function () { cuadro = 0; pinta(ST[pag]); }); }
    function lleva(o, ms) {
      cancelAnimationFrame(anima); var E = ST[pag].E, ks = Object.keys(o); if (quieto) { ks.forEach(function (k) { E[k] = o[k]; }); return pide(); }
      var de = {}, t0 = performance.now(); ks.forEach(function (k) { de[k] = E[k]; });
      (function paso(t) { var f = lim((t - t0) / (ms || 380), 0, 1), e = 1 - Math.pow(1 - f, 3); ks.forEach(function (k) { E[k] = de[k] + (o[k] - de[k]) * e; }); pinta(ST[pag]); if (f < 1) anima = requestAnimationFrame(paso); })(t0);
    }
    /* Cada carga lleva su turno: una respuesta vieja que llega tarde no pisa a la nueva. */
    function carga(s, fresco) {
      var t = ++s.turno; s.estado = s.D ? 'actualiza' : 'carga'; pinta(s);
      return Promise.resolve().then(function () { return s.d.cargar ? s.d.cargar(!!fresco, R) : {}; }).then(function (D) { if (t !== s.turno) return; s.D = D; s.estado = 'lista'; s.error = ''; if (s.d.alLlegar) s.d.alLlegar(s.E, D); pinta(s); }, function (e) { if (t !== s.turno) return; s.error = String((e && e.message) || 'No pude traer los datos.'); s.estado = s.D ? 'lista' : 'error'; if (s.D) avisa(s.error); pinta(s); });
    }
    function titulo() { var s = ST[pag]; q('.rv-tit h1').textContent = s.d.titulo; q('.rv-tit p').textContent = s.D ? (s.d.sub ? s.d.sub(s.E, s.D) : '') : s.estado === 'error' ? 'Sin conexión con los datos' : 'Trayendo los datos'; }
    function pinta(s) {
      var d = s.d, E = s.E, D = s.D, g = s.gra; if (s === ST[pag]) titulo();
      s.p.setAttribute('aria-busy', String(s.estado === 'carga'));
      if (!D) {
        s.p.classList.toggle('sin', true); g.setAttribute('aria-label', d.grafico.nombre || d.titulo); g.setAttribute('aria-valuenow', 0); g.setAttribute('aria-valuetext', s.estado === 'error' ? 'Sin datos' : 'Trayendo los datos');
        morf(s.cuerpo, s.estado === 'error' ? '<div class="rv-aviso"><div><b>No llegaron los datos</b><span>' + esc(s.error) + '</span></div><button type="button" class="rv-boton" data-otra>Reintentar</button></div>' : '<i class="rv-esq"></i><i class="rv-esq"></i><i class="rv-esq"></i>');
        return;
      }
      s.p.classList.remove('sin');
      /* Los atajos antes de medir: quitan alto al gráfico */
      morf(s.apoyo, (d.atajos ? d.atajos(E, D) : []).slice(0, 4).map(function (a, i) { return '<button type="button" data-atajo="' + i + '" aria-pressed="' + !!a.on + '">' + (a.forma ? glifo(a.forma) : '') + esc(a.t) + '</button>'; }).join(''));
      var w = g.clientWidth, h = g.clientHeight, L = d.lectura ? d.lectura(E, D) : { t: d.titulo, s: '' };
      if (d.grafico.svg) { if (w && h) s.svg.innerHTML = d.grafico.svg(E, D, w, h); }
      else { if (!s.puesto) { s.puesto = true; d.grafico.montar(g, { pide: pide, R: R, estado: E, datos: D }); } d.grafico.pintar(E, D, w, h); }
      if (d.lectura) L = d.lectura(E, D);   // con el gráfico ya acomodado (el aro sabe qué quedó adentro)
      morf(s.lec, '<div><b>' + esc(L.t) + '</b><span>' + esc(L.s) + '</span></div>' + (L.limpia ? '<button type="button" class="x" data-limpia>Ver todo</button>' : '') + '<button type="button" data-tabla aria-label="Ver este gráfico como lista">Lista</button>');
      var v = d.grafico.valor ? d.grafico.valor(E, D) : { pct: 50, t: L.t }; g.setAttribute('aria-label', d.grafico.nombre || d.titulo); g.setAttribute('aria-valuenow', Math.round(v.pct)); g.setAttribute('aria-valuetext', v.t + '. ' + L.t);
      morf(s.cifras, d.cifras(E, D).slice(0, 4).map(function (c) { return '<div><b>' + (c.antes ? '<small>' + esc(c.antes) + '</small>' : '') + esc(c.v) + (c.u ? '<em>' + esc(c.u) + '</em>' : '') + '</b><span>' + esc(c.t) + '</span></div>'; }).join(''));
      morf(s.segs, d.secciones.length < 2 ? '' : d.secciones.map(function (x) { return '<button type="button" role="tab" data-seg="' + esc(x.id) + '" aria-controls="' + s.cuerpo.id + '" aria-selected="' + (x.id === s.seg) + '">' + esc(x.t) + '</button>'; }).join(''));
      morf(s.cuerpo, d.secciones.filter(function (x) { return x.id === s.seg; })[0].html(E, D));
    }

    /* ── El dedo: un solo motor para todos los gráficos ── */
    ST.forEach(function (s) {
      var A = s.d.grafico; if (A.gestos === false) return;
      var el = s.gra, P = {}, g = null, pin = 0, pt = function (e) { var r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      var dos = function () { var k = Object.keys(P), a = P[k[0]], b = P[k[1]]; return { d: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)), c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; };
      el.addEventListener('pointerdown', function (e) {
        if (!s.D || e.target.closest('button') || (e.pointerType === 'mouse' && e.button)) return; cancelAnimationFrame(anima); var p = pt(e); P[e.pointerId] = p; try { el.setPointerCapture(e.pointerId); } catch (x) {}
        var n = Object.keys(P).length; if (n === 1) { g = { ini: p, t: Date.now(), w: el.clientWidth, h: el.clientHeight }; if (A.baja) A.baja(p, g, s.E, s.D); } else if (n === 2 && g) { g.va = g.dos = true; pin = dos().d; }
      });
      el.addEventListener('pointermove', function (e) {
        if (!P[e.pointerId] || !g) return; var p = pt(e), antes = P[e.pointerId];
        if (!g.va) { if (Math.hypot(p.x - g.ini.x, p.y - g.ini.y) < 6) return; g.va = true; antes = g.ini; }
        P[e.pointerId] = p; if (Object.keys(P).length > 1) { var z = dos(); if (A.pinza) A.pinza(pin / z.d, z.c, g, s.E, s.D); pin = z.d; } else if (!g.dos) A.mueve(p, antes, g, s.E, s.D); pide();
      });
      var fin = function (e) { if (!P[e.pointerId]) return; delete P[e.pointerId]; if (Object.keys(P).length || !g) return; var x = g; g = null; if (!x.va) { if (e.type === 'pointerup' && Date.now() - x.t < 700 && A.toca) { tragar = Date.now() + 350; A.toca(x.ini, x, s.E, s.D, R); } } else if (A.suelta) A.suelta(x, s.E, s.D, R); };
      el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
      el.addEventListener('wheel', function (e) { if (!s.D || !A.pinza) return; e.preventDefault(); A.pinza(Math.exp(lim(e.deltaY, -60, 60) * .004), pt(e), { w: el.clientWidth, h: el.clientHeight }, s.E, s.D); pide(); }, { passive: false });
      el.addEventListener('keydown', function (e) { if (!s.D || e.target !== el || !A.tecla) return; var k = { ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 1, 0], ArrowDown: [0, -1, 0], '+': [0, 0, 1], '=': [0, 0, 1], '-': [0, 0, -1] }[e.key]; if (!k) return; e.preventDefault(); A.tecla(k[0], k[1], k[2], s.E, s.D); pide(); });
    });

    /* ── De un reporte a otro: puntitos o deslizar ── */
    function ir(n) {
      pag = lim(n, 0, N - 1); cancelAnimationFrame(anima); pista.classList.remove('va'); pista.style.transform = 'translateX(' + -100 / N * pag + '%)';
      ST.forEach(function (s, i) { s.p.inert = i !== pag; var t = q('#rv-t' + i); if (t) t.setAttribute('aria-selected', String(i === pag)); });
      if (ST[pag].estado === 'nada') carga(ST[pag]); else pinta(ST[pag]);
      if (cfg.alCambiar) cfg.alCambiar(REP[pag].id);
    }
    if (N > 1) (function () {
      var g = null; [cab, marco].forEach(function (z) {
        z.addEventListener('pointerdown', function (e) { if (e.target.closest('.rv-gra') || (e.pointerType === 'mouse' && e.button)) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() }; });
        z.addEventListener('pointermove', function (e) { if (!g || g.id !== e.pointerId) return; var dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.va) { if (Math.hypot(dx, dy) < 8) return; if (Math.abs(dx) < Math.abs(dy) * 1.2) { g = null; return; } g.va = true; try { z.setPointerCapture(e.pointerId); } catch (x) {} pista.classList.add('va'); } if ((pag === 0 && dx > 0) || (pag === N - 1 && dx < 0)) dx *= .25; pista.style.transform = 'translateX(' + (-pag * marco.clientWidth + dx) + 'px)'; });
        var cae = function (e) { if (!g || g.id !== e.pointerId) return; var x = g; g = null; if (!x.va) return; tragar = Date.now() + 60; var dx = e.clientX - x.x, w = marco.clientWidth, v = Math.abs(dx) / Math.max(1, Date.now() - x.t); ir(pag + (e.type !== 'pointercancel' && (Math.abs(dx) > w * .3 || (v > .4 && Math.abs(dx) > 30)) ? (dx < 0 ? 1 : -1) : 0)); };
        z.addEventListener('pointerup', cae); z.addEventListener('pointercancel', cae);
      });
    })();

    /* ── La hoja de detalle ── */
    function fondo(b) { [cab, marco].concat([].slice.call(document.querySelectorAll('.rv-brindis'))).forEach(function (x) { if (x !== brin) x.inert = b; }); }
    function ficha(f) { F = f; f.i = soloEnlace(f.opciones || []) ? 0 : -1; f.desde = hoja.classList.contains('on') ? Date.now() + PAUSA : 0; f.seg = false; f.va = false; f.error = ''; pintaF(true); }
    function pintaF(nueva) {
      var f = F, O = f.opciones || [], o = O[f.i] || {}, solo = soloEnlace(O), h = '<h2 id="rv-ft">' + esc(f.titulo) + '</h2>' + (f.texto ? '<p>' + esc(f.texto) + '</p>' : '') + (f.detalle ? '<div class="rv-detalle">' + esc(f.detalle) + '</div>' : '') + (f.html || '');
      if (O.length) h += f.seg ? '<div class="rv-seguro"><b>' + esc(o.t) + '</b><span>' + esc(segundoSi(o)) + '</span></div><div class="rv-pie"><button type="button" class="rv-boton claro" data-no' + (f.va ? ' disabled' : '') + '>No todavía</button><button type="button" class="rv-boton" data-si' + (f.va ? ' disabled' : '') + '>' + (f.va ? 'Mandando…' : 'Sí, hazlo') + '</button></div>'
        : (solo ? '' : '<h3>' + esc(f.pregunta || 'Qué hacemos') + '</h3><div class="rv-ops" role="radiogroup" aria-label="' + esc(f.pregunta || 'Opciones') + '">' + O.map(function (x, i) { return '<button type="button" class="rv-opc" role="radio" data-opc="' + i + '" aria-checked="' + (i === f.i) + '"><span><b>' + esc(x.t) + '</b>' + (x.s ? '<span>' + esc(x.s) + '</span>' : '') + '</span>' + (x.recomendada ? '<i>Recomendada</i>' : '') + '</button>'; }).join('') + '</div>') + '<div class="rv-pie">' + (f.luego ? '<button type="button" class="rv-boton claro" data-luego>Luego</button>' : '') +
          (enlace(o.enlace) ? '<a class="rv-boton" href="' + esc(enlace(o.enlace)) + '">' + esc(solo ? o.t : o.boton || 'Abrir') + '</a>' : '<button type="button" class="rv-boton" data-sigue' + (f.va || f.i < 0 ? ' disabled' : '') + '>' + (f.va ? 'Mandando…' : f.i < 0 ? 'Elige una' : segundoSi(o) ? 'Seguir' : 'Listo') + '</button>') + '</div>';
      if (f.error) h += '<p class="rv-mal" role="alert">' + esc(f.error) + '</p>';
      if (nueva) { if (!hoja.classList.contains('on')) volver = document.activeElement; hoja.innerHTML = X + '<div class="rv-fc"></div>'; hoja.scrollTop = 0; }
      morf(hoja.querySelector('.rv-fc'), h); hoja.classList.add('on'); velo.classList.add('on'); fondo(true);
      if (nueva) hoja.querySelector('.x').focus({ preventScroll: true });
    }
    function cierra() { if (!hoja.classList.contains('on')) return; hoja.classList.remove('on'); velo.classList.remove('on'); fondo(false); F = null; pide(); if (volver && volver.isConnected) volver.focus({ preventScroll: true }); }
    /* «Listo» solo cuando de verdad quedó: con un error la hoja sigue abierta y lo dice. */
    function hazlo() {
      var f = F, o = f.opciones[f.i]; if (f.va) return; f.va = true; f.error = ''; pintaF();
      Promise.resolve().then(function () { return o.hacer ? o.hacer() : { ok: true }; }).then(function (r) {
        if (r && r.ok === false) throw new Error(r.error || 'No se pudo. Intenta otra vez.');
        avisa(o.listo || (r && r.respuesta) || 'Listo', o.deshacer); if (F !== f) return pide(); if (f.despues) f.despues(); else cierra();
      }).catch(function (e) { f.va = false; f.error = String((e && e.message) || 'No se pudo. Intenta otra vez.'); if (F === f) pintaF(); else avisa(f.error); });
    }
    function avisa(t, no) { brin.firstChild.textContent = t; deshace = no || null; brin.lastChild.hidden = !no; brin.classList.add('on'); clearTimeout(reloj); reloj = setTimeout(function () { brin.classList.remove('on'); }, no ? 8000 : 5000); }
    function tabla() {
      var s = ST[pag], T = s.d.tabla(s.E, s.D);
      ficha({ titulo: s.lec.querySelector('b').textContent, texto: 'Lo mismo que el gráfico, en lista.', html: '<div class="rv-tabla"><table><thead><tr>' + T.cols.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + (T.filas.map(function (f) { return '<tr>' + f.map(function (c, i) { return i ? '<td>' + esc(c) + '</td>' : '<th scope="row">' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') || '<tr><td>Nada con lo que elegiste</td></tr>') + '</tbody></table></div>' });
    }

    /* ── Los toques en botones ── */
    host.addEventListener('click', function (e) { if (Date.now() < tragar) { e.stopPropagation(); e.preventDefault(); } }, true);
    velo.addEventListener('click', cierra);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cierra(); else if (e.key === 'Enter' && e.repeat && hoja.contains(e.target)) e.preventDefault(); });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return; var a = function (k) { return b.getAttribute('data-' + k); }, s = ST[pag];
      if (a('ir') != null) return ir(+a('ir'));
      if (a('otra') != null) return carga(s, true);
      if (a('seg')) { s.seg = a('seg'); s.cuerpo.scrollTop = 0; return pide(); }
      if (a('atajo')) { s.d.atajos(s.E, s.D)[+a('atajo')].hacer(s.E, s.D, R); return pide(); }
      if (a('limpia') != null) { s.d.limpiar(s.E, s.D); return pide(); }
      if (a('tabla') != null) return tabla();
      if (a('cierra') != null) return cierra();
      if (a('deshace') != null) { if (deshace) deshace(); deshace = null; brin.classList.remove('on'); return pide(); }
      if (a('ac')) { var fn = s.d.acciones[a('ac')]; if (fn) fn(s.E, s.D, a('d'), R); return pide(); }
      if (!F || !permite(F, a('opc') != null ? 0 : e.detail, Date.now())) return;
      if (a('opc') != null) { F.i = +a('opc'); F.error = ''; return pintaF(); }
      if (a('sigue') != null) { if (segundoSi(F.opciones[F.i])) { F.seg = true; F.desde = Date.now() + PAUSA; pintaF(); hoja.scrollTop = 9999; } else hazlo(); return; }
      if (a('no') != null) { F.seg = false; return pintaF(); }
      if (a('si') != null) return hazlo();
      if (a('luego') != null) return F.luego();
    });
    var rz = 0; addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { pinta(ST[pag]); }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pide);
    ir(cfg.inicial || 0);
    return R;
  }

  raiz.SAReporteVivo = { montar: montar, linea: linea, campo: campo, revisar: revisar, segundoSi: segundoSi, permite: permite, soloEnlace: soloEnlace, rango: rango, dcorto: dcorto, ventana: ventana, equis: equis, esc: esc, enlace: enlace, edad: edad, barra: barra, aviso: aviso, renglon: renglon, pasos: pasos, glifo: glifo, lim: lim };
})(typeof window !== 'undefined' ? window : this);

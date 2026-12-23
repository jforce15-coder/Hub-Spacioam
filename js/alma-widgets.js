/* WIDGETS CON LO TUYO en la Pantalla de Alma (Juan, 22-dic-2026: «ahí deberíamos de estar poniendo diferentes widgets de
   diferentes cosas»). Dos píldoras que se turnan con «Escucha lo que pienso», la música y la frase:
   · «toca»: la decisión más urgente que te espera; «Decidir» la abre en el Centro de mando con sus opciones.
   · «avance»: por dónde va un pedido; «Ver» abre su línea de tiempo. Solo si la Isla no lo está mostrando: lo mismo no sale dos veces.
   Sin reloj ni pedidos propios: lee lo que la página ya trajo (la lista del Centro de mando y ProgresoIsla) y lo pone en el
   latido de Alma guía. Decisión 167 (docs/decisiones/167-pantalla-de-alma.md). Lo revisa .github/pantalla-alma.js. */
(function (w) {
  'use strict';
  function limpio(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    var c = s.slice(0, n - 1), i = c.lastIndexOf(' ');
    return (i > n * 0.6 ? c.slice(0, i) : c).replace(/[\s,;:.·-]+$/, '') + '…';
  }
  /* La que más urge: nivel 1 o importancia 3 primero (como el Centro de mando); luego la más nueva. vistas: las que ya abriste. */
  function toca(lista, vistas) {
    var L = (lista || []).filter(function (p) { return p && p.id && limpio(p.titulo, 80) && !(vistas && vistas[p.id]); });
    if (!L.length) return null;
    var urge = function (p) { return p.nivel === 1 || p.importancia >= 3 ? 0 : 1; };
    L = L.slice().sort(function (a, b) { return urge(a) - urge(b) || (Number(b.ts) || 0) - (Number(a.ts) || 0); });
    return { id: String(L[0].id), area: L[0].area || '', texto: 'Te toca: ' + limpio(L[0].titulo, 52) };
  }
  /* enIsla: la Isla ya lo está mostrando. Lo hecho no sale: aquí va lo que se mueve. */
  function avance(fijados, enIsla) {
    if (enIsla) return null;
    var f = (fijados || []).filter(function (x) { return x && x.id && x.etapa && x.etapa.t && !x.etapa.hecho; })[0];
    if (!f) return null;
    return { id: String(f.id), texto: limpio((f.corto ? f.corto + ': ' : '') + f.etapa.t, 60) };
  }
  var reglas = { toca: toca, avance: avance, limpio: limpio };
  if (typeof document === 'undefined') { w.AlmaWidgets = { reglas: reglas }; return; }

  var V = { atencion: [], vistas: {} };
  /* La lista del Centro de mando, tal como llegó (alma/inicio.html). «igual» = nada nuevo: se queda la de antes. */
  function pend(r) { if (r && r.ok && !r.igual) { V.atencion = r.atencion || []; V.vistas = {}; } return r; }
  function poner(P) {
    var t = w.SANav && SANav.ver ? toca(V.atencion, V.vistas) : null;
    P.poner('toca', t ? { texto: t.texto, botones: [{ id: 'decidir', t: 'Decidir' }], toca: function (b) { if (!b) return; V.vistas[t.id] = 1; SANav.ver('pend', t.id, t.area); } } : null);
    var I = w.AlmaIsla, enIsla = !!(I && I.activa && I.activa() && I.estadoDe && I.estadoDe() === 'progreso');
    var a = avance(w.ProgresoIsla && ProgresoIsla.fijados ? ProgresoIsla.fijados() : [], enIsla);
    P.poner('avance', a ? { texto: a.texto, botones: [{ id: 'ver', t: 'Ver' }], toca: function (b) { if (b) w.location.href = 'progreso.html#' + encodeURIComponent(a.id); } } : null);
  }
  w.AlmaWidgets = { reglas: reglas, pend: pend, poner: poner };
})(typeof window !== 'undefined' ? window : this);

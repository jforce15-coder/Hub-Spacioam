/* LA PANTALLA DE ALMA (Juan, 18-dic-2026: eligió A · Una pieza, con píldoras y formas combinadas en el banco «Inicio con
   widgets», registro pjmxsukras783, #1970). Arriba de la roca del inicio, UN widget a la vez que cambia de forma:
   · casi todos son PÍLDORA (la frase de Alma guía con su Moment, «Escucha lo que pienso»);
   · algunos son COMBINADOS: la música es un CÍRCULO con ▶/‖ y, pegada a él, una píldora que lo abraza (su lado izquierdo es
     cóncavo, sigue la curva del círculo; la punta derecha es redonda) con «Música sugerida» o la segunda opción.
   · Rota lento (ROTA_MS por widget, fundido y morph de ancho); ‖ la pausa y tocar un widget la pausa PAUSA_MS. Con reducir
     movimiento o Modo calma (html.calma): uno solo, quieto, el de más prioridad.
   · Orden: lo que te toca → Escucha lo que pienso → la música → el avance de un pedido → la frase de Alma guía.
   El lugar, el escondite (llamada, Tablero, órbita…) y la física los sigue poniendo js/alma-guia.js sobre #alma-guia: la
   Pantalla solo pinta lo de adentro. La música REUSA AlmaGuia.reglas.botones (una sola fuente; nunca copies esa lógica).
   Decisión 154 (docs/decisiones/154-pantalla-de-alma.md). Lo revisa .github/pantalla-alma.js.
   AlmaPantalla = { poner, quitar, pausar, pintar, ocupada, actual, reglas } */
(function (w) {
  'use strict';
  var ROTA_MS = 12000, PAUSA_MS = 60000;
  var PRIORIDAD = ['toca', 'piensa', 'musica', 'avance', 'guia'];
  var FORMAS = { musica: 'combinado' };

  /* ── Reglas puras (se prueban sin navegador) ── */
  function orden(lista) {
    return (lista || []).filter(function (x) { return x && x.id; }).slice().sort(function (a, b) {
      var pa = PRIORIDAD.indexOf(a.id), pb = PRIORIDAD.indexOf(b.id);
      return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
    });
  }
  function forma(x) { return x && (x.forma || FORMAS[x.id]) || 'pildora'; }
  /* ¿Qué widget va ahora? e = { ids: [ordenados], actual, desde, pausa (hasta cuándo; Infinity = ‖), calma } */
  function siguiente(e, ahora) {
    var ids = e.ids || [];
    if (!ids.length) return null;
    if (e.calma) return ids[0];                                   // calma o reducir movimiento: uno solo, quieto
    var i = ids.indexOf(e.actual);
    if (i < 0) return ids[0];                                     // el que estaba se fue: el de más prioridad
    if (ahora < (e.pausa || 0)) return e.actual;                  // pausada
    if (ahora - (e.desde || 0) < ROTA_MS) return e.actual;        // todavía no le toca
    return ids[(i + 1) % ids.length];
  }
  /* La música combinada: el círculo (la acción de la música) y la píldora que lo abraza (la segunda opción). Las opciones
     salen de AlmaGuia.reglas.botones con el contexto «ruta» (solo música, sin Moment): suena → Pausar + Siguiente; en
     pausa → Seguir + Sugerida; nada → la Sugerida en el círculo y su nombre en la píldora. */
  function musica(m, guia) {
    var R = guia || (w.AlmaGuia && w.AlmaGuia.reglas);
    if (!R || !R.botones) return null;
    var L = R.botones('ruta', m, false);
    if (!L.length) return null;
    var c = L[0], p = L[1] || null, icono = c.id === 'pausar' ? 'pausa' : 'play';
    var tit = String(c.t || '').replace(/^Sugerida:\s*/, '');
    var pil = p ? { id: p.id, t: p.id === 'sugerida' ? 'Música sugerida' : p.t, sub: p.id === 'sugerida' ? String(p.t).replace(/^Sugerida:\s*/, '') : '', fuente: p.fuente, n: p.n }
      : { id: c.id, t: 'Música sugerida', sub: tit, fuente: c.fuente, n: c.n };
    return { circulo: { id: c.id, t: c.t, icono: icono, n: c.n }, pildora: pil };
  }
  var reglas = { ROTA_MS: ROTA_MS, PAUSA_MS: PAUSA_MS, PRIORIDAD: PRIORIDAD, orden: orden, forma: forma, siguiente: siguiente, musica: musica };
  if (typeof document === 'undefined') { w.AlmaPantalla = { reglas: reglas }; return; }

  /* ── La pantalla ── */
  var P = { w: {}, actual: null, desde: 0, pausa: 0, html: '' };
  var RM = w.matchMedia ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function calma() { return !!(RM && RM.matches) || document.documentElement.classList.contains('calma'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ICONO = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>'
  };
  var CSS = [
    /* una sola capa: #alma-guia (alma/inicio.html) pone el lugar y el z-index; aquí solo lo de adentro */
    '.apa{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0}',
    '.apa button,.apa [role=button]{pointer-events:auto}',
    '.apa .apa-w{display:flex;align-items:center;justify-content:center;min-width:0;flex:0 1 auto;min-height:52px;transition:opacity .45s ease}',
    '.apa .apa-w.sale{opacity:0}',
    /* vidrio líquido: un solo backdrop-filter por widget, la orilla de luz y nada de borde oscuro */
    '.apa .apa-v{background:var(--vid-barra,rgba(255,255,255,.34));-webkit-backdrop-filter:var(--vid-filtro,blur(12px) saturate(1.5));backdrop-filter:var(--vid-filtro,blur(12px) saturate(1.5));box-shadow:inset 0 0 0 1px var(--vid-luz,rgba(255,255,255,.9)),var(--vid-sombra,0 14px 30px -16px rgba(20,14,40,.52));color:var(--vid-tx,#2A2652)}',
    '@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.apa .apa-v{background:rgba(255,255,255,.86)}}',
    '@media (prefers-reduced-transparency:reduce){.apa .apa-v{background:rgba(255,255,255,.94);-webkit-backdrop-filter:none;backdrop-filter:none}}',
    /* la píldora: una sola pieza que se estira (morph de ancho, no de lugar) */
    '.apa .apa-pil{display:flex;align-items:center;gap:10px;min-width:0;min-height:52px;max-width:100%;box-sizing:border-box;padding:6px 8px 6px 18px;border-radius:999px;border:0;font:inherit;text-align:left;transition:max-width .45s cubic-bezier(.22,1,.36,1),border-radius .45s cubic-bezier(.22,1,.36,1)}',
    '.apa .apa-pil.solo{padding-right:18px}',
    '.apa .apa-pil .ag-frase{margin:0;font:400 17px/1.12 Valky,"Cormorant Garamond",Georgia,serif;color:inherit;text-shadow:none;overflow:hidden;min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}',
    '.apa .ag-b{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-height:40px;min-width:44px;padding:4px 14px;border:0;border-radius:999px;font:600 13px/1.15 Montserrat,system-ui,sans-serif;flex:none;cursor:pointer}',
    '.apa .ag-b small{font-size:10px;font-weight:600;opacity:.8}',
    '.apa .ag-lleno{background:#E9826A;color:#2F2E2E}',
    '.apa .ag-b:active{transform:scale(.97)}',
    '.apa .ag-b:disabled{opacity:.6}',
    '.apa button:focus-visible{outline:2px solid var(--sa-tinta,#2F2E2E);outline-offset:2px}',
    /* el combinado: el círculo y la píldora que lo abraza (lado izquierdo cóncavo con la curva del círculo + 4 px de aire) */
    '.apa .apa-comb{display:flex;align-items:center;min-width:0}',
    '.apa .apa-c{width:52px;height:52px;border-radius:50%;border:0;display:grid;place-items:center;padding:0;flex:none;background:#E9826A;color:#2F2E2E;box-shadow:0 6px 16px -8px rgba(80,40,30,.5);cursor:pointer;position:relative;z-index:1}',
    '.apa .apa-c svg{width:22px;height:22px}',
    '.apa .apa-abraza{margin-left:-22px;min-width:0;min-height:52px;padding:6px 20px 6px 34px;border:0;border-radius:0 999px 999px 0;display:flex;flex-direction:column;justify-content:center;text-align:left;font:inherit;cursor:pointer;',
    '-webkit-mask:radial-gradient(circle 30px at -4px 50%,transparent 29.5px,#000 30px);mask:radial-gradient(circle 30px at -4px 50%,transparent 29.5px,#000 30px)}',
    '.apa .apa-abraza b{font:600 14px/1.15 Montserrat,system-ui,sans-serif;white-space:nowrap}',
    '.apa .apa-abraza span{font-size:12px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}',
    '.apa .apa-abraza small{font-size:10px;font-weight:600;opacity:.75}',
    /* ‖ : pausa la vuelta (44 px para el dedo, se ve chico) */
    '.apa .apa-pausa{width:44px;height:44px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;flex:none;background:transparent;color:var(--sa-tinta,#fff);opacity:.75;cursor:pointer}',
    '.apa .apa-pausa svg{width:14px;height:14px}',
    '.apa .apa-pausa[aria-pressed="true"]{opacity:1}',
    '@media (prefers-reduced-motion:reduce){.apa .apa-pil{transition:none}.apa .apa-w{transition:opacity .3s linear}.apa .ag-b:active{transform:none}}'
  ].join('\n');
  function estilo() {
    if (document.getElementById('apa-css')) return;
    var s = document.createElement('style'); s.id = 'apa-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  function ids() { return orden(Object.keys(P.w).map(function (k) { return P.w[k]; })).map(function (x) { return x.id; }); }
  /* poner(id, widget) suma o cambia un widget; poner(id, null) lo quita. widget = { forma?, texto, botones:[{id,t,fuente,n}],
     musica:{circulo,pildora}, toca(boton|null), etiqueta } */
  function poner(id, x) { if (!id) return; if (x) { x.id = id; P.w[id] = x; } else delete P.w[id]; }
  function quitar(id) { poner(id, null); }
  function pausar(on) { P.pausa = on === false ? 0 : (on === true ? Infinity : Date.now() + PAUSA_MS); }
  function ocupada() { return ids().length > 0; }

  function htmlDe(x, pausada, varios) {
    var h = '', b = (x.botones || []);
    if (forma(x) === 'combinado' && x.musica) {
      var c = x.musica.circulo, p = x.musica.pildora;
      h = '<div class="apa-comb"><button type="button" class="apa-c ag-b" data-id="' + esc(c.id) + '"' + (c.n != null ? ' data-n="' + (Number(c.n) | 0) + '"' : '') +
        (x.ocupado ? ' disabled' : '') + ' aria-label="' + esc(c.t) + ' (Spotify)">' + ICONO[c.icono] + '</button>' +
        '<button type="button" class="apa-abraza apa-v ag-b" data-id="' + esc(p.id) + '"' + (x.ocupado ? ' disabled' : '') + (p.n != null ? ' data-n="' + (Number(p.n) | 0) + '"' : '') + '><b>' + esc(p.t) + '</b>' +
        (p.sub ? '<span>' + esc(p.sub) + '</span>' : '') + (p.fuente ? '<small>' + esc(p.fuente) + '</small>' : '') + '</button></div>';
    } else {
      h = '<div class="apa-pil apa-v' + (b.length ? '' : ' solo') + '"' + (x.toca ? ' role="button" tabindex="0" data-id="_w"' : '') + '><p class="ag-frase" role="status" aria-live="polite">' + esc(x.texto) + '</p>' +
        b.map(function (o) { return '<button type="button" class="ag-b ag-lleno" data-id="' + esc(o.id) + '"' + (x.ocupado ? ' disabled' : '') + (o.n != null ? ' data-n="' + (Number(o.n) | 0) + '"' : '') + '><b>' + esc(o.t) + '</b>' + (o.fuente ? '<small>' + esc(o.fuente) + '</small>' : '') + '</button>'; }).join('') + '</div>';
    }
    var pz = varios && !calma() ? '<button type="button" class="apa-pausa" data-id="_pausa" aria-pressed="' + (pausada ? 'true' : 'false') + '" aria-label="' + (pausada ? 'Seguir la vuelta' : 'Pausar la vuelta') + '">' + ICONO[pausada ? 'play' : 'pausa'] + '</button>' : '';
    return '<div class="apa-w" data-w="' + esc(x.id) + '" data-forma="' + forma(x) + '">' + h + '</div>' + pz;
  }
  function enlazar(cont) {
    Array.prototype.forEach.call(cont.querySelectorAll('[data-id]'), function (b) {
      var f = function (e) {
        e.stopPropagation();
        var id = b.getAttribute('data-id');
        if (id === '_pausa') { pausar(P.pausa === Infinity ? false : true); P.html = ''; if (P.el) pintar(P.el); return; }
        pausar();   // tocar un widget lo deja quieto un rato
        var x = P.w[P.actual]; if (x && x.toca) x.toca(id === '_w' ? null : b);
      };
      b.addEventListener('click', f);
      if (b.getAttribute('role') === 'button') b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(e); } });
    });
  }
  /* Pinta el widget de ahora dentro de el (#alma-guia). Devuelve { hay, cambio } (cambio = la caja cambió de medida). */
  function pintar(el) {
    if (!el) return { hay: false, cambio: false };
    estilo(); P.el = el;
    var L = ids(), ahora = Date.now();
    var sig = siguiente({ ids: L, actual: P.actual, desde: P.desde, pausa: P.pausa, calma: calma() }, ahora);
    if (sig !== P.actual) { P.actual = sig; P.desde = ahora; }
    if (!sig) { if (P.html) { P.html = ''; el.innerHTML = ''; } return { hay: false, cambio: true }; }
    var html = htmlDe(P.w[sig], P.pausa === Infinity, L.length > 1);
    if (html === P.html) return { hay: true, cambio: false };
    var cont = el.querySelector('.apa'), viejo = cont && cont.querySelector('.apa-w'), mismo = viejo && viejo.getAttribute('data-w') === sig;
    P.html = html;
    if (!cont) { el.innerHTML = '<div class="apa"></div>'; cont = el.firstChild; }
    var poner2 = function () { cont.innerHTML = html; enlazar(cont); };
    if (viejo && !mismo && !calma()) {
      // cambio de widget: el que estaba se funde y entra el nuevo (el ancho de la píldora se estira solo con su transición)
      viejo.classList.add('sale');
      clearTimeout(P.tSale); P.tSale = setTimeout(function () { poner2(); var n = cont.querySelector('.apa-w'); if (n) { n.classList.add('sale'); void n.offsetWidth; n.classList.remove('sale'); } if (w.AlmaGuia) w.AlmaGuia.pintar(); }, 450);
    } else poner2();
    return { hay: true, cambio: true };
  }
  w.AlmaPantalla = { poner: poner, quitar: quitar, pausar: pausar, pintar: pintar, ocupada: ocupada, actual: function () { return P.actual; }, reglas: reglas };
})(window);

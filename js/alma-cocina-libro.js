/* El Libro de la Cocina (Juan, 12-dic-2026, registro pjmxktr4ze199: navegación «A · Hojear como un libro» con su versión
   y el look «A · Documental sutil»). La portada de la Cocina: hojas a pantalla completa que se pasan como un libro
   (deslizar de lado o tocar la esquina), con la esquina siempre moviéndose para que se sepa cómo seguir. Abajo, «Volver»
   y «Ver todas las recetas» (Todas las recetas: el Chef del día al frente, los tipos de cocina y, intercalados, los
   platillos según el momento del día y para cuántas personas). Las hojas:
     · portada: el Chef del día (su platillo terminado y su foto; sin foto, su monograma);
     · chef: la receta del Chef del día (el platillo y el chef invitado), que abre su ficha en el Recetario;
     · un capítulo por tipo de cocina (Recetario.CATS): el de las hamburguesas abre la receta (el documental del
       Recetario); los demás dicen «Pronto».
   Vive dentro del Recetario (#recetario, .rc), encima de su biblioteca y debajo del documental: la receta sube por
   encima del Libro y al cerrarla el Libro sigue ahí. Toda portada es la foto del platillo terminado (Decisión 043:
   Recetario.portada / fotoFinal y la foto_final del Chef del día). Un solo bucle: ninguno; lo que se mueve es CSS
   (la esquina) o una animación de una vez (pasar la hoja), y con «reducir movimiento» la esquina queda quieta y la hoja
   cambia sin girar.
   Mi cocina (Juan, 17-dic-2026; js/alma-cocina-mia.js): en el pie, las comidas del día («Desayuno · Snack rápido ·
   Almuerzo · Snack · Cena») abren el Diseñador de cocina (o.comida); arriba, «Mi cocina» (o.mia) abre las Herramientas,
   el Nivel y los Logros; y o.extra() suma hojas al libro después de la del chef (los Desayunos rápidos), cuyo botón
   (data-lb="extra") llama a o.alExtra(v). Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md).
   CocinaLibro.montar(rc, { img(k), volver(), joule(), cambio(estado), aviso(t), comidas, comida(k), mia(), extra(), alExtra(v) }) · ir(hoja) · estado() · todas(si) */
(function (w) {
  'use strict';
  var d = w.document;
  var o = {}, raiz = null, lb = null, hojasEl = null, pie = null, todasEl = null;
  var L = { hojas: [], i: 0, todas: false, pendiente: '', girando: false, coccion: null };
  /* Cada capítulo con su frase (la de las hamburguesas es la de la receta). */
  var LEMA = { carne: 'De orilla a orilla, el mismo punto.', huevos: 'La yema exacta, sin adivinar.', pollo: 'Jugoso por dentro, siempre.',
    pescado: 'Apenas cocido, nunca seco.', verduras: 'Con su color y su crujido.', postres: 'Cremosos, sin cortarse.' };
  /* Todas las recetas: el momento del día y para cuántos (las de relleno las llena después el agente que busca recetas;
     «*» es la receta con pasos, la Hamburguesa sous vide). */
  var MOMENTO = {
    desayuno: ['Huevo a 63 °C', 'Revueltos suaves', 'Pochados', 'Yemas curadas'],
    almuerzo: ['*', 'Pechuga jugosa', 'Ojo de bife', 'Zanahorias glaseadas', 'Papas cremosas'],
    cena: ['Salmón a 50 °C', 'Costillas 24 h', 'Lomo de cerdo', 'Pulpo tierno', 'Crème brûlée en frasco']
  };
  var MOMENTO_T = { desayuno: 'Para el desayuno', almuerzo: 'Para el almuerzo', cena: 'Para la cena' };
  var PERSONAS = [['Para 1 persona', ['*', 'Huevo a 63 °C', 'Salmón a 50 °C', 'Pechuga jugosa']],
    ['Para 2 personas', ['*', 'Ojo de bife', 'Atún sellado', 'Crème brûlée en frasco']],
    ['Para 3 o más', ['Costillas 24 h', 'Lomo de cerdo', 'Alitas', 'Papas cremosas']]];

  function R() { return w.Recetario || {}; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function https(u) { return /^https:\/\//.test(u || '') ? u : ''; }
  function chef() { var c = R().chef ? R().chef() : null; return c && c.hoy ? c.hoy : null; }
  function cargando() { var c = R().chef ? R().chef() : null; return !!(c && c.cargando); }
  function cats() { return (R().CATS || []).slice().sort(function (a, b) { return (b.k === 'hamb') - (a.k === 'hamb'); }); }
  function catDe(nom) { var c = null; (R().CATS || []).forEach(function (x) { if (x.r.indexOf(nom) >= 0) c = x; }); return c; }
  function colorChef(c) { return /^#[0-9A-Fa-f]{6}$/.test(c && c.color || '') ? c.color : '#4A1F1A'; }
  function reducido() { return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function momentoAhora() { var h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 17 ? 'almuerzo' : 'cena'; }
  /* El dibujo de cada tipo (Recetario.DIBUJO); las hamburguesas llevan el suyo. */
  var HAMB = '<path d="M4.5 10.5c0-3.3 3.4-6 7.5-6s7.5 2.7 7.5 6z"/><path d="M3.5 13.5h17"/><path d="M4.5 16.5h15a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5z"/>';
  function dibujo(k, col, cls) {
    var D = Object.assign({ hamb: HAMB }, R().DIBUJO || {});
    return '<span class="' + (cls || 'lb-dib') + '" style="--c:' + col + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (D[k] || D.carne || '') + '</svg></span>';
  }
  /* La foto del chef invitado: la manda el Hub en foto_chef (https); mientras no llegue, su monograma sobre su color. */
  function retrato(c, cls) {
    var f = https(c && c.foto_chef), ini = R().iniciales ? R().iniciales(c && c.chef) : '';
    return '<span class="lb-retrato ' + (cls || '') + '" style="--c:' + colorChef(c) + '">' + (f ? '<img alt="" src="' + esc(f) + '">' : '<b>' + esc(ini) + '</b>') + '</span>';
  }
  /* El platillo terminado del chef (foto_final; Decisión 043) o, sin foto, su color. */
  function platilloChef(c) {
    var f = https(c && c.foto_final);
    return '<div class="lb-foto" style="--c:' + colorChef(c) + '">' + (f ? '<img alt="" src="' + esc(f) + '">' : '') + '</div>';
  }

  /* ── Las hojas ── */
  function armar() {
    var c = chef(), l = [];
    if (c || cargando()) l.push({ k: 'portada', t: c ? c.chef : 'Chef del día' });
    if (c) l.push({ k: 'chef', t: (c.receta && c.receta.titulo) || 'Su receta' });
    (o.extra ? o.extra() || [] : []).forEach(function (x) { if (x && x.k && x.html) l.push(x); });
    cats().forEach(function (x, i) { l.push({ k: 'cap-' + x.k, t: x.k === 'hamb' ? (R().RECETA || {}).capitulo || x.n : x.n, cat: x, n: i + 1 }); });
    return l;
  }
  function hojaHtml(h) {
    var c = chef(), RE = R().RECETA || {};
    if (h.html) return h.html;   // una hoja de Mi cocina (o.extra): ya viene armada
    if (h.k === 'portada') {
      if (!c) return '<div class="lb-foto lb-espera"></div><div class="lb-velo"></div><div class="lb-txt"><span class="cap">Chef del día</span><h2 class="lb-t1">Llega en un momento</h2></div>';
      return platilloChef(c) + '<div class="lb-velo"></div><div class="lb-txt"><span class="cap">Chef del día · ' + esc(c.ciudad) + '</span>' +
        '<div class="lb-quien">' + retrato(c) + '<h2 class="lb-t1">' + esc(c.chef) + '</h2></div><p class="lb-rest">' + esc(c.restaurante) + '</p>' +
        '<p class="lb-dicho">' + esc(c.historia) + '</p><button type="button" class="btn" data-lb="sig">Ver su receta</button></div>';
    }
    if (h.k === 'chef') {
      var r = c.receta || {}, ch = [];
      if (r.temp_c) ch.push(String(r.temp_c).replace('.', ',') + ' °C'); if (r.minutos) ch.push(r.minutos >= 60 ? Math.floor(r.minutos / 60) + ' h' + (r.minutos % 60 ? ' ' + (r.minutos % 60) + ' min' : '') : r.minutos + ' min');
      if (r.pasos && r.pasos.length) ch.push(r.pasos.length + ' pasos');
      return platilloChef(c) + '<div class="lb-velo"></div><div class="lb-txt"><span class="cap">La receta del chef invitado</span><h2 class="lb-t2">' + esc(r.titulo || 'Su receta') + '</h2>' +
        '<div class="chips">' + ch.map(function (x) { return '<span class="chip">' + x + '</span>'; }).join('') + '</div>' +
        '<div class="lb-firma">' + retrato(c, 'chico') + '<span><b>' + esc(c.chef) + '</b><small>' + esc(c.restaurante) + '</small></span></div>' +
        '<button type="button" class="btn ambar" data-lb="chef">Cocinar esta</button></div>';
    }
    var x = h.cat;
    if (x.k === 'hamb') {
      return '<div class="lb-foto">' + (R().portada ? R().portada(RE, 'foto') : '') + '</div><div class="lb-velo"></div><div class="lb-txt"><span class="cap">Capítulo ' + h.n + ' · ' + esc(x.n) + '</span>' +
        '<h2 class="lb-t1">' + esc(h.t) + '</h2><p class="lb-dicho">' + esc(RE.lema || '') + '</p>' +
        '<div class="lb-receta"><b>' + esc(RE.nombre || '') + '</b><small>Con el Joule · ' + ((RE.pasos || []).length - 1) + ' pasos</small></div>' +
        '<button type="button" class="btn ambar" data-lb="receta">Abrir la receta</button></div>';
    }
    return '<div class="lb-color" style="--c:' + x.col + '">' + dibujo(x.k, x.col, 'lb-dib grande') + '</div><div class="lb-velo"></div><div class="lb-txt"><span class="cap">Capítulo ' + h.n + ' · pronto</span>' +
      '<h2 class="lb-t1">' + esc(x.n) + '</h2><p class="lb-dicho">' + esc(LEMA[x.k] || '') + '</p>' +
      '<ul class="lb-lista">' + x.r.filter(function (n) { return n !== '*'; }).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn borde" data-lb="pronto">Pronto</button></div>';
  }
  function esquina(i) {
    var s = L.hojas[i + 1];
    return s ? '<button type="button" class="lb-esquina" data-lb="sig" aria-label="Pasa la hoja: ' + esc(s.t) + '"><span>Sigue<b>' + esc(s.t) + '</b></span><i></i></button>' : '';
  }
  function hoja(i) {
    var h = L.hojas[i], el = d.createElement('section');
    el.className = 'lb-hoja lb-' + h.k.replace(/^cap-.*/, 'cap').replace(/^x-.*/, 'extra'); el.setAttribute('data-hoja', h.k);
    el.setAttribute('aria-label', h.t);
    el.innerHTML = hojaHtml(h) + esquina(i) + '<span class="lb-folio">' + (i + 1) + ' / ' + L.hojas.length + '</span>';
    return el;
  }
  function pintar(callado) {
    hojasEl.innerHTML = '';
    if (!L.hojas.length) return;
    hojasEl.appendChild(hoja(L.i));
    if (!callado) cambio();   // al montar no cuenta: dónde quedó la Cocina se lee antes (restaurar)
  }
  /* Pasar la hoja: la de ahora gira sobre su lomo (izquierda) y deja ver la siguiente; hacia atrás, la anterior vuelve
     girando encima. Con «reducir movimiento», cambia sin girar. */
  function pasar(n) {
    if (L.girando || n === L.i || n < 0 || n >= L.hojas.length) return;
    var viejo = hojasEl.firstElementChild, atras = n < L.i, nuevo = hoja(n);
    L.i = n;
    if (!viejo || reducido() || !nuevo.animate) { hojasEl.innerHTML = ''; hojasEl.appendChild(nuevo); cambio(); return; }
    L.girando = true;
    var fin = function () { if (viejo.parentNode) viejo.remove(); nuevo.style.zIndex = ''; L.girando = false; cambio(); };
    var curva = { duration: 820, easing: 'cubic-bezier(.55,.05,.25,1)' };
    if (!atras) {
      hojasEl.insertBefore(nuevo, viejo); viejo.style.zIndex = 2;
      viejo.animate([{ transform: 'rotateY(0deg)', filter: 'brightness(1)' }, { transform: 'rotateY(-100deg)', filter: 'brightness(.6)' }], curva).onfinish = fin;
    } else {
      nuevo.style.zIndex = 2; hojasEl.appendChild(nuevo);
      nuevo.animate([{ transform: 'rotateY(-100deg)', filter: 'brightness(.6)' }, { transform: 'rotateY(0deg)', filter: 'brightness(1)' }], curva).onfinish = fin;
    }
  }
  function cambio() { if (o.cambio) o.cambio(estado()); }
  function estado() { var h = L.hojas[L.i]; return { hoja: L.todas ? 'todas' : h ? h.k : '', titulo: L.todas ? 'Todas las recetas' : h ? h.t : '', todas: L.todas, i: L.i, de: L.hojas.length }; }
  /* El Chef del día llegó (o no): las hojas se arman otra vez y se queda en la misma hoja (o en la que pidió restaurar). */
  function rearmar() {
    if (!lb) return;
    var k = L.pendiente || (L.hojas[L.i] && L.hojas[L.i].k) || '';
    L.hojas = armar();
    var i = indice(k); L.i = i >= 0 ? i : 0;
    if (L.pendiente && i >= 0) L.pendiente = '';
    if (!L.girando) pintar();
    if (L.todas) pintarTodas();
  }
  function indice(k) { for (var i = 0; i < L.hojas.length; i++) if (L.hojas[i].k === k) return i; return -1; }

  /* ── Todas las recetas ── */
  function tarjeta(nom) {
    var RE = R().RECETA || {};
    if (nom === '*') return '<button type="button" class="lb-tarj con" data-lb="receta"><i>' + (R().portada ? R().portada(RE) : '') + '</i><b>' + esc(RE.nombre) + '</b><small>Con el Joule</small></button>';
    var c = catDe(nom) || { k: 'carne', col: '#4A1F1A', n: '' };
    return '<button type="button" class="lb-tarj" data-lb="pronto"><i style="--c:' + c.col + '">' + dibujo(c.k, c.col) + '<em>Pronto</em></i><b>' + esc(nom) + '</b><small>' + esc(c.n) + '</small></button>';
  }
  function fila(t, s, l) { return '<section class="lb-fila"><h3>' + t + (s ? '<small>' + s + '</small>' : '') + '</h3><div class="filaH">' + l.map(tarjeta).join('') + '</div></section>'; }
  function pintarTodas() {
    var c = chef(), m = momentoAhora(), orden = [m].concat(['desayuno', 'almuerzo', 'cena'].filter(function (x) { return x !== m; }));
    var h = '<header class="lb-tcab"><button type="button" class="lb-atras" data-lb="cerrarTodas" aria-label="Volver al libro">‹</button><h2>Todas las recetas</h2></header>';
    if (c) h += '<button type="button" class="lb-destacado" data-lb="chef">' + platilloChef(c) + '<span class="lb-velo"></span><span class="lb-dtxt"><span class="cap">Chef del día · ' + esc(c.ciudad) + '</span>' +
      '<span class="lb-quien">' + retrato(c, 'chico') + '<b>' + esc(c.chef) + '</b></span><small>' + esc((c.receta && c.receta.titulo) || c.restaurante) + '</small></span></button>';
    else if (cargando()) h += '<div class="lb-destacado lb-espera"></div>';
    h += '<section class="lb-fila"><h3>Tipos de cocina</h3><div class="filaH lb-tipos">' + cats().map(function (x) {
      return '<button type="button" data-lb="tipo" data-v="' + x.k + '">' + dibujo(x.k, x.col) + '<b>' + esc(x.n) + '</b></button>';
    }).join('') + '</div></section>';
    orden.forEach(function (k, i) {
      h += fila(MOMENTO_T[k], k === m ? 'ahora' : '', MOMENTO[k]);
      if (PERSONAS[i]) h += fila(PERSONAS[i][0], '', PERSONAS[i][1]);
    });
    todasEl.innerHTML = '<div class="lb-tscroll scroll">' + h + '</div>';
  }
  function todas(si) {
    L.todas = !!si;
    if (si) pintarTodas();
    if (si && w.SAMov && w.SAMov.cadena) w.SAMov.cadena(todasEl, '.lb-fila > .filaH');   // las tarjetas de cada fila llegan en cadena (ds/movimiento.md, regla 17; Decisión 270 (docs/decisiones/270-efectos-sutiles.md))
    lb.classList.toggle('lb-todas-on', L.todas);
    todasEl.setAttribute('aria-hidden', String(!L.todas));
    if (L.todas) todasEl.removeAttribute('inert'); else todasEl.setAttribute('inert', '');
    cambio();
  }

  /* ── Lo que se toca ── */
  function tocar(ev) {
    var b = ev.target.closest('[data-lb]'); if (!b || !lb.contains(b)) return;
    ev.stopPropagation();
    var a = b.getAttribute('data-lb'), c = chef();
    if (a === 'sig') pasar(L.i + 1);
    else if (a === 'receta') R().ir('portada');
    else if (a === 'chef') { if (c) R().ir('chef', c.dia); }
    else if (a === 'pronto') { if (o.aviso) o.aviso('Pronto: Alma está buscando estas recetas.'); }
    else if (a === 'todas') todas(true);
    else if (a === 'cerrarTodas') todas(false);
    else if (a === 'tipo') { var i = indice('cap-' + b.getAttribute('data-v')); todas(false); if (i >= 0) { L.i = i; pintar(); } }
    else if (a === 'volver') { if (o.volver) o.volver(); }
    else if (a === 'joule') { if (o.joule) o.joule(); }
    else if (a === 'comida') { if (o.comida) o.comida(b.getAttribute('data-v')); }
    else if (a === 'mia') { if (o.mia) o.mia(); }
    else if (a === 'extra') { if (o.alExtra) o.alExtra(b.getAttribute('data-v')); }
  }
  /* Deslizar de lado: la hoja siguiente o la anterior (como un libro). */
  function gestos() {
    var x0 = 0, y0 = 0, on = false;
    hojasEl.addEventListener('pointerdown', function (e) { if (e.target.closest('.filaH')) return; on = true; x0 = e.clientX; y0 = e.clientY; });
    var suelta = function (e) {
      if (!on) return; on = false;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      pasar(dx < 0 ? L.i + 1 : L.i - 1);
    };
    hojasEl.addEventListener('pointerup', suelta); hojasEl.addEventListener('pointercancel', function () { on = false; });
    d.addEventListener('keydown', function (e) {
      if (L.todas || !lb || lb.closest('[hidden]') || raiz.classList.contains('doc-on')) return;
      if (e.key === 'ArrowRight') pasar(L.i + 1); else if (e.key === 'ArrowLeft') pasar(L.i - 1);
    });
  }
  /* La cocción en curso cambia el botón de arriba: «Cocinando · faltan …» abre la Pantalla de cocción. */
  function jouleBtn() {
    var b = lb && lb.querySelector('.lb-joule'); if (!b) return;
    var e = w.AlmaCoccion && w.AlmaCoccion.estado ? w.AlmaCoccion.estado() : null, on = !!(e && e.activa);
    b.classList.toggle('on', on);
    b.lastChild.textContent = on ? (e.fase === 'termino' ? '¡Lista!' : 'Cocinando') : 'Joule';
    b.setAttribute('aria-label', on ? 'Ver la cocción' : 'Ajustes del Joule');
  }

  function montar(rc, op) {
    o = op || {}; raiz = rc;
    lb = d.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'region'); lb.setAttribute('aria-label', 'El Libro de la Cocina');
    var comidas = (o.comidas || []).map(function (x) { return '<button type="button" data-lb="comida" data-v="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('');
    if (comidas) lb.classList.add('lb-con-comidas');
    lb.innerHTML = '<div class="lb-cab"><span class="lb-marca">Cocina<small>El libro de Alma</small></span><span class="lb-cab-d">' +
      (o.mia ? '<button type="button" class="lb-mia" data-lb="mia"><span>Mi cocina</span></button>' : '') + '<button type="button" class="lb-joule" data-lb="joule"><i></i><span>Joule</span></button></span></div>' +
      '<div class="lb-hojas"></div>' +
      (comidas ? '<nav class="lb-comidas" aria-label="Comidas del día"><span>¿Qué cocinamos?</span><div class="filaH">' + comidas + '</div></nav>' : '') +
      '<div class="lb-pie"><button type="button" class="lb-volver" data-lb="volver">‹ Volver</button><button type="button" class="btn lb-vertodas" data-lb="todas">Ver todas las recetas</button></div>' +
      '<div class="lb-todas" aria-hidden="true" inert></div>';
    raiz.appendChild(lb); raiz.classList.add('lb-on');
    hojasEl = lb.querySelector('.lb-hojas'); pie = lb.querySelector('.lb-pie'); todasEl = lb.querySelector('.lb-todas');
    lb.addEventListener('click', tocar);
    gestos();
    w.addEventListener('alma-coccion', jouleBtn);
    L.hojas = armar(); pintar(true); jouleBtn();
    return lb;
  }
  /* Ir a una hoja ('portada', 'chef', 'cap-hamb'… o 'todas'), para volver donde quedó la Cocina. Si es la del chef y
     todavía no llega, se queda pendiente y se abre al llegar. */
  function ir(k) {
    if (!lb) return;
    if (k === 'todas') { todas(true); return; }
    if (L.todas) todas(false);
    var i = indice(k);
    if (i < 0) { if ((k === 'portada' || k === 'chef') && cargando()) L.pendiente = k; return; }
    L.i = i; pintar();
  }
  w.CocinaLibro = { montar: montar, ir: ir, estado: estado, todas: todas, chef: rearmar, pasar: function (n) { pasar(L.i + (n || 1)); }, MOMENTO: MOMENTO, PERSONAS: PERSONAS };
})(window);

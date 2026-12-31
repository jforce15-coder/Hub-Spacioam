/* ═══ MI COCINA (Juan, 17-dic-2026; specs/2026-12-17-cocina-disenador) ═══════════════════════════════════════════════════
   Lo nuevo de la Cocina, dentro del Recetario (#recetario, .rc), encima del Libro de la Cocina y debajo de nada más:
     · Comidas del día: «Desayuno · Snack rápido · Almuerzo · Snack · Cena» (en el pie del Libro). Cada una abre el
       Diseñador de cocina: «¿Qué se te antoja?» con texto o con la voz (SAMicrofono, js/sa-microfono.js) → el Hub
       (acción «cocina», que «disenar», apps-script/cocinamia.js) junta la comida, el antojo, las Herramientas, el Nivel
       de cocina y los dos ganchos (nutrición de Body Skills e inventario, vacíos hoy) → 3 o 4 opciones, siempre una «Más
       sana». Sin red o si el modelo contesta raro, las opciones salen del recetario local (disenarLocal) y lo dice.
     · Mis herramientas: lo que la persona tiene para cocinar (por persona, en el Hub). Se agrega con una foto (la IA
       propone nombre y tipo y la persona confirma) o a mano.
     · La receta en dos modos: la Ficha (la hoja minimalista: ingredientes en cuadrícula de fotos cenitales y pasos en
       filas de íconos) y las Historias (el paso a paso a pantalla completa, una escena por paso, como el modo historias
       del Recetario). Cómo se elige entre las dos lo decide Juan mirando el banco (MODO_RECETA: A interruptor · B la
       Ficha primero y «Empezar a cocinar» abre las Historias · C según cómo tengas el aparato). De fábrica, B.
     · Al terminar («¡Lo cociné!»), el Hub suma al Nivel de cocina y da los Logros (apps-script/logros.js) que la pieza
       del Núcleo común muestra (js/sa-logros.js).
     · Mis recetas: las que la persona cuenta (js/alma-cocina-misrecetas.js, Decisión 262 (docs/decisiones/262-mis-recetas.md)). Usan esta misma Ficha y
       estas Historias: lo que no dijo (tiempo, porciones) no se pinta, y pueden llevar su ambiente ('calle', una hamburguesería de noche).
   Las recetas de la casa están en js/alma-cocina-recetas.js (los Desayunos rápidos). Nada de marcas en esta página: los
   nombres de las herramientas de la persona vienen del Hub (son su dato) y se pintan escapados (esc).
   Un solo bucle: el temporizador del paso (setInterval) y solo mientras corre. Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md).
   CocinaMia.montar(rc, { hub, joule(receta), aviso(t), cambio() }) · comida(k) · mia() · receta(id) · desayunos() ·
   cerrar() · estado() · abierta() · video() · hojaDesayunos() · COMIDAS · MODO_RECETA */
(function (w) {
  'use strict';
  var d = w.document;
  var MODO_RECETA = 'B';
  var COMIDAS = [['desayuno', 'Desayuno'], ['snack_rapido', 'Snack rápido'], ['almuerzo', 'Almuerzo'], ['snack', 'Snack'], ['cena', 'Cena']];
  var SUGERENCIAS = {
    desayuno: ['Algo con huevo', 'Listo en 5 minutos', 'Que les guste a los niños', 'Sin azúcar'],
    snack_rapido: ['Algo dulce', 'Algo salado', 'Sin prender nada'],
    almuerzo: ['Pasta sencilla con verduras', 'Pollo jugoso', 'Algo ligero'],
    snack: ['Fruta con algo', 'Algo crujiente', 'Para compartir'],
    cena: ['Ligera', 'Sopa calientita', 'Con lo que haya']
  };
  /* Los tipos de herramienta (los mismos de apps-script/cocinamia.js CMI_TIPOS_; el check los compara). */
  var TIPOS = {
    'microondas-huevo': 'Cocedor de huevos', 'separador': 'Separador de yemas', 'silicona': 'Pieza de silicona', 'sous-vide': 'Sous vide',
    'air-fryer': 'Freidora de aire', 'olla-presion': 'Olla a presión multifunción', 'cafetera': 'Cafetera espresso', 'microondas': 'Microondas',
    'induccion': 'Placa de inducción', 'gas': 'Fuego de gas', 'horno': 'Horno', 'utensilios': 'Utensilios', 'conservacion': 'Conservación', 'otro': 'Otra herramienta'
  };
  /* Los dibujos: herramientas, acciones de los pasos y lo de siempre. Trazo de 1.6, 24 × 24. */
  var ICON = {
    'microondas-huevo': '<path d="M12 3.5c-2.6 0-4.5 3.4-4.5 6.4S9.4 14.5 12 14.5s4.5-1.6 4.5-4.6S14.6 3.5 12 3.5z"/><path d="M4.5 13.5h15l-1.6 6.2a1.5 1.5 0 0 1-1.5 1.1H7.6a1.5 1.5 0 0 1-1.5-1.1z"/>',
    'separador': '<circle cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="2.4"/><path d="M18 10h3.5"/>',
    'silicona': '<path d="M4 9h16l-1.8 9.2A2 2 0 0 1 16.2 20H7.8a2 2 0 0 1-2-1.8z"/><path d="M20 9l2.5-3.5"/>',
    'sous-vide': '<rect x="10" y="2.5" width="4" height="12" rx="1.5"/><path d="M4 11h16v6.5a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 17.5z"/>',
    'air-fryer': '<rect x="5" y="3" width="14" height="18" rx="4"/><path d="M8 12.5h8v5H8z"/><circle cx="12" cy="7.5" r="1.6"/>',
    'olla-presion': '<path d="M4 10.5h16v7a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 17.5z"/><path d="M6 10.5C6 7.5 8.7 5.5 12 5.5s6 2 6 5"/><path d="M12 5.5V3M2.5 12.5H4M20 12.5h1.5"/>',
    'cafetera': '<path d="M6 8.5h10v6.5a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z"/><path d="M16 10h1.5a2 2 0 0 1 0 4H16"/><path d="M9 3.5v2.5M13 3.5v2.5M4 21h14"/>',
    'microondas': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><rect x="5.5" y="8" width="9.5" height="8" rx="1"/><path d="M18.5 9v1M18.5 13v2.5"/>',
    'induccion': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="9" cy="12" r="3.2"/><circle cx="16.5" cy="12" r="2"/>',
    'gas': '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6.5 1 1.2 2 2 3 2.2C12 6.5 11 5 12 3z"/>',
    'horno': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18M7 5.5h1M11 5.5h1"/><rect x="6" y="11" width="12" height="7" rx="1"/>',
    'utensilios': '<path d="M12 21v-7.5"/><path d="M12 13.5c-3 0-4.5-4-4.5-6.5a4.5 4.5 0 0 1 9 0c0 2.5-1.5 6.5-4.5 6.5z"/><path d="M12 13.5C10.6 13.5 10 9 10 5.5M12 13.5c1.4 0 2-4.5 2-8"/>',
    'conservacion': '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 9.5h12M9 5.5v2M9 12.5v3"/>',
    'otro': '<circle cx="12" cy="12" r="8"/><path d="M12 8.5v7M8.5 12h7"/>',
    cortar: '<path d="M3.5 20.5L15 9l3 3-8.5 8.5z"/><path d="M15 9l3.8-4.5a1.6 1.6 0 0 1 2.2 2.2L18 12"/>',
    batir: '<path d="M12 21v-7.5"/><path d="M12 13.5c-3 0-4.5-4-4.5-6.5a4.5 4.5 0 0 1 9 0c0 2.5-1.5 6.5-4.5 6.5z"/><path d="M12 13.5C10.6 13.5 10 9 10 5.5M12 13.5c1.4 0 2-4.5 2-8"/>',
    mezclar: '<path d="M3 11.5h18a9 9 0 0 1-18 0z"/><path d="M13.5 11.5l5.5-8.5"/>',
    tapar: '<path d="M4 14h16"/><path d="M6 14a6 6 0 0 1 12 0"/><path d="M12 7.5V6"/><path d="M5 17.5h14"/>',
    pinchar: '<circle cx="9" cy="15" r="5"/><circle cx="9" cy="15" r="1.8"/><path d="M12.5 11.5L20.5 3.5"/>',
    esperar: '<path d="M7 3h10M7 21h10"/><path d="M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    voltear: '<path d="M3.5 19.5l7-7"/><rect x="11" y="4" width="8" height="8" rx="1.5" transform="rotate(45 15 8)"/><path d="M20 15.5a5 5 0 0 1-5 5"/><path d="M15 18v2.5h2.5"/>',
    servir: '<circle cx="12" cy="13" r="7.5"/><circle cx="12" cy="13" r="3.8"/>',
    untar: '<path d="M14.5 3.5l6 6-5 5-6-6z"/><path d="M9.5 8.5L4 20l11.5-5.5"/>',
    separar: '<path d="M5.5 11a6.5 6.5 0 0 1 13 0"/><circle cx="12" cy="16.5" r="3.2"/>',
    remojar: '<path d="M12 3c3 5 6 8 6 11.5a6 6 0 0 1-12 0C6 11 9 8 12 3z"/>',
    calentar: '<path d="M10 4.5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
    reloj: '<circle cx="12" cy="12.5" r="8"/><path d="M12 8.5v4l3 2M10 2.5h4"/>',
    rayo: '<path d="M13 2.5L5 14h6l-1 7.5 8-11.5h-6z"/>',
    personas: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A5 5 0 0 1 21 19.5"/>',
    hoja: '<path d="M5 19c0-9 6-14 14-14 0 8-5 14-14 14z"/><path d="M5 19l8-8"/>',
    mic: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5"/>',
    camara: '<path d="M3.5 8h3.5l2-3h6l2 3h3.5v11.5h-17z"/><circle cx="12" cy="13.5" r="3.6"/>',
    estrella: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>',
    tecnica: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.8 2.8M15.2 15.2L18 18M6 18l2.8-2.8M15.2 8.8L18 6"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>'
  };
  /* Nombres sueltos de ingredientes → su foto (para las opciones que trae el Diseñador). */
  var ALIAS = { huevo: ['huevo', 'huevos', 'clara', 'claras', 'yema'], jamon: ['jamon', 'jamón', 'pavo'], queso: ['queso', 'parmesano', 'mozzarella'], brocoli: ['brocoli', 'brócoli'],
    pan: ['pan', 'tostada', 'baguette'], harina: ['harina'], leche: ['leche'], mantequilla: ['mantequilla'], azucar: ['azucar', 'azúcar', 'miel'], sal: ['sal'],
    aceite: ['aceite'], canela: ['canela'], avena: ['avena'], platano: ['platano', 'plátano', 'banano', 'banana'], requeson: ['requeson', 'requesón', 'ricotta', 'cottage'],
    cacao: ['cacao', 'chocolate'], polvo: ['polvo de hornear', 'levadura'], tomate: ['tomate', 'tomates'] };

  var o = {}, raiz = null, cm = null, E = { base: null, vista: '', comida: '', herr: null, nivel: null, logros: [], opciones: null, nota: '', origen: '', receta: null, modo: 'ficha', paso: 0, pensando: false, antojo: '', oido: null, editar: null, foto: '' };
  var MR = null;   // Mis recetas (js/alma-cocina-misrecetas.js)
  var timer = { iv: 0, fin: 0, el: null, aro: null };

  function R() { return w.CocinaRecetas || { RECETAS: [], CON_FOTO: [], ING: {} }; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(k, cls) { return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[k] || ICON.otro) + '</svg>'; }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function comidaN(k) { for (var i = 0; i < COMIDAS.length; i++) if (COMIDAS[i][0] === k) return COMIDAS[i][1]; return 'Cocina'; }
  function aviso(t) { if (o.aviso) o.aviso(t); }
  /* Las formas de hacer una receta (js/alma-cocina-formas.js, Decisión 265 (docs/decisiones/265-formas-de-hacer-una-receta.md)): la receta que se ve es siempre la de su forma. */
  function CF(r) { return w.CocinaFormas && r && w.CocinaFormas.de(r.id).length ? w.CocinaFormas : null; }
  function conForma(r) { return CF(r) ? CF(r).aplicar(r) : r; }
  function hub(extra) {
    if (!o.hub) return Promise.resolve({ ok: false, sinSesion: true });
    return o.hub('cocina', extra).then(function (r) { return r || { ok: false }; }, function () { return { ok: false, error: 'red' }; });
  }
  /* La foto de un ingrediente (cenital, sobre blanco) o su dibujo. */
  function ingKey(n) {
    var t = norm(n); if (R().ING && R().ING[n]) return n;
    for (var k in ALIAS) if (ALIAS[k].some(function (a) { return new RegExp('(^|\\W)' + norm(a) + '(\\W|$)').test(t); })) return k;
    return '';
  }
  function ingFoto(k, nombre) {
    if (k && R().CON_FOTO.indexOf(k) >= 0) return '<img alt="" loading="lazy" src="../assets/cocina/' + k + '.jpg">';
    if (k === 'agua') return '<span class="dib">' + ico('remojar') + '</span>';
    return '<span class="dib letra">' + esc(String(nombre || '?').charAt(0).toUpperCase()) + '</span>';
  }
  /* La foto de una receta: un archivo de la casa o, en una propia, la que trajo el Hub (dataURL). */
  function fotoDe(r) { return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.foto || '') ? r.foto : '../assets/cocina/' + esc(r.foto) + '.jpg'; }
  /* El ambiente de la receta: '' el de siempre · 'calle' (Mis recetas). Prende solo al abrirla, no en cada paso. */
  function ambiente(r) { var p = r.ambiente === 'calle' ? ' calle' + (E.prende ? ' prende' : '') : ''; E.prende = false; return p; }
  /* El nombre en el letrero de la foto (r.letrero, apps-script/misrecetas.js rmiLetrero_): texto de la app, no quemado en la
     imagen. '' si la foto no trae panel o el nombre no cabe legible (menos del 5 % del ancho): entonces va en su lugar de siempre. */
  function letrero(r) {
    var l = r.letrero, n = String(r.nombre || '').length, t = l ? Math.min(l.h * .62, l.w * .92 / (n * .47)) : 0;
    if (!l || !/^data:/.test(r.foto || '') || !(t >= 5)) return '';
    return '<h2 class="fi-letrero" style="left:' + Number(l.x) + '%;top:' + Number(l.y) + '%;width:' + Number(l.w) + 'cqw;height:' + Number(l.h) + 'cqw;font-size:' + t.toFixed(2) + 'cqw;--giro:' + Number(l.a) + 'deg"><span>' + esc(r.nombre) + '</span></h2>';
  }
  function tiposPersona() { return (E.herr || []).map(function (h) { return h.tipo; }).filter(function (t, i, a) { return a.indexOf(t) === i; }); }

  /* ── Las herramientas y el nivel: del Hub. En el aparato quedan solo los TIPOS (genéricos, sin nombres ni fotos), para
     que el Diseñador sin red filtre igual por lo que la persona tiene. ── */
  function cargarHerr() {
    if (E.herr === null) { try { var c = JSON.parse(localStorage.getItem('cm_tipos') || 'null'); if (Array.isArray(c)) E.herr = c.map(function (t) { return { id: 't-' + t, tipo: String(t), nombre: TIPOS[t] || t }; }); } catch (e) {} }
    return hub({ que: 'herramientas' }).then(function (r) {
      if (r && r.ok) { E.herr = r.herramientas || []; E.nivel = r.nivel || null; try { localStorage.setItem('cm_tipos', JSON.stringify(tiposPersona())); } catch (e) {} }
      else if (E.herr === null) E.herr = [];
      return r;
    });
  }
  function cargarLogros() {
    if (!o.hub) return Promise.resolve();
    return o.hub('logros', { modulo: 'cocina' }).then(function (r) {
      if (r && r.ok) { E.logros = r.logros || []; if (r.nuevos && r.nuevos.length) avisarLogros(r.nuevos); }
    }, function () {});
  }
  /* Los logros nuevos de una tanda van juntos: SALogros los muestra en un solo C y un solo A (Juan, 17-dic-2026: «C y luego A»).
     Decisión 101 (docs/decisiones/101-aviso-de-logro-c-y-luego-a.md) */
  function avisarLogros(l) {
    if (!w.SALogros || !l || !l.length) return;
    SALogros.avisar(l, function (ids) { if (o.hub) o.hub('logros', { que: 'visto', ids: ids }); });
  }

  /* ── La pantalla: una sola a la vez dentro de .cm ── */
  function pantalla(html, cls) {
    pararTimer();
    if (E.oido) { try { E.oido.parar(); } catch (e) {} E.oido = null; }
    cm.className = 'cm on ' + (cls || '');
    cm.setAttribute('data-sp-tono', /^papel(?!.* calle)/.test(cls || '') ? 'dia' : 'noche');   // el tono del Sistema del público (ds/publico.css)
    cm.innerHTML = html;
    cm.removeAttribute('aria-hidden'); cm.removeAttribute('inert');
    var f = cm.querySelector('[data-foco]') || cm.querySelector('.cm-atras'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} }
    if (o.cambio) o.cambio(estado());
  }
  function cab(cap, titulo, atras) {
    return '<header class="cm-cab"><button type="button" class="cm-atras" data-cm="' + (atras || 'cerrar') + '" aria-label="Volver">‹</button><div><span class="cap">' + esc(cap) + '</span><h2>' + esc(titulo) + '</h2></div></header>';
  }

  /* ── El Diseñador de cocina ── (el campo no toma el foco solo: en el iPhone abriría el teclado y el encabezado se iría a la píldora) */
  function comida(k) {
    E.comida = k; E.vista = 'disenador'; E.opciones = null; E.nota = ''; E.origen = ''; E.antojo = '';
    pintarDisenador();
    cargarHerr().then(function () { if (E.vista === 'disenador') pintarHerrLinea(); });
  }
  function herrLinea() {
    var t = tiposPersona().filter(function (x) { return x !== 'conservacion'; });
    var nv = E.nivel ? ' · Nivel ' + E.nivel.n + ' · ' + esc(E.nivel.nombre) : '';
    if (E.herr === null) return 'Leyendo tus herramientas…';
    if (!t.length) return 'Todavía no tienes herramientas: <button type="button" class="cm-link" data-cm="mia">agrégalas</button> y te propongo con ellas.' + nv;
    return '<span class="cm-mini">' + t.slice(0, 8).map(function (x) { return '<i title="' + esc(TIPOS[x] || x) + '">' + ico(x) + '</i>'; }).join('') + '</span> Con tus ' + t.length + ' herramientas' + nv + ' · <button type="button" class="cm-link" data-cm="mia">ver</button>';
  }
  function pintarHerrLinea() { var p = cm.querySelector('#cm-herrlinea'); if (p) p.innerHTML = herrLinea(); }
  function tarjetaReceta(r, i, conBadge) {
    r = conForma(r);
    return '<button type="button" class="cm-op" data-cm="' + (i == null ? 'receta' : 'op') + '" data-v="' + (i == null ? esc(r.id) : i) + '">' +
      '<span class="cm-op-f">' + (r.foto ? '<img alt="" loading="lazy" src="../assets/cocina/' + esc(r.foto) + '.jpg">' : '<span class="cm-op-ic">' + (r.herramientas || []).slice(0, 2).map(function (t) { return ico(t); }).join('') + '</span>') + '</span>' +
      '<span class="cm-op-t">' + (conBadge && r.mas_sana ? '<em class="sana">' + ico('hoja') + 'Más sana</em>' : '') + '<b>' + esc(r.nombre || r.titulo) + '</b>' +
      (r.por_que ? '<small>' + esc(r.por_que) + '</small>' : '') +
      '<span class="cm-op-d">' + ico('reloj') + (r.minutos >= 60 ? Math.floor(r.minutos / 60) + ' h' + (r.minutos % 60 ? ' ' + r.minutos % 60 + ' min' : '') : r.minutos + ' min') + (r.herramientas || []).slice(0, 3).map(function (t) { return '<i>' + ico(t) + '</i>'; }).join('') + '</span></span></button>';
  }
  function resultados() {
    if (E.pensando) return '<div class="cm-pensando" role="status"><i></i><i></i><i></i><span>Diseñando tu ' + esc(comidaN(E.comida).toLowerCase()) + '…</span></div>';
    if (!E.opciones) return '';
    if (!E.opciones.length) return '<p class="cm-nota">' + esc(E.nota || 'No encontré nada con eso. Prueba con otras palabras.') + '</p>';
    return '<section class="cm-res" aria-label="Opciones"><h3>Te propongo</h3>' + (E.nota ? '<p class="cm-nota">' + esc(E.nota) + '</p>' : '') +
      E.opciones.map(function (r, i) { return tarjetaReceta(r, i, true); }).join('') + '</section>';
  }
  function pintarDisenador() {
    var k = E.comida, sug = SUGERENCIAS[k] || [];
    var des = k === 'desayuno' ? '<section class="cm-sec"><h3>Desayunos rápidos</h3><p class="cm-sub">Con tus herramientas, para los niños.</p>' + R().desayunos().map(function (r) { return tarjetaReceta(r); }).join('') + '</section>' : '';
    pantalla(cab('Diseñador de cocina', comidaN(k)) +
      '<div class="cm-scroll"><div class="cm-preg"><h3 id="cm-q">¿Qué se te antoja?</h3>' +
      '<div class="cm-campo"><textarea id="cm-antojo" rows="2" maxlength="400" aria-labelledby="cm-q" placeholder="Por ejemplo: pasta sencilla, con verduras, sin mucha salsa">' + esc(E.antojo) + '</textarea>' +
      '<button type="button" class="cm-mic" data-cm="mic" aria-label="Decirlo con la voz" aria-pressed="false">' + ico('mic') + '</button></div>' +
      '<div class="cm-chips">' + sug.map(function (s) { return '<button type="button" data-cm="sug">' + esc(s) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn ambar ancho" data-cm="disenar"' + (E.pensando ? ' disabled' : '') + '>Diseñar mi plato</button>' +
      '<p class="cm-herrlinea" id="cm-herrlinea">' + herrLinea() + '</p></div>' +
      '<div id="cm-res" aria-live="polite">' + resultados() + '</div>' + des + '</div>', 'oscura');
  }
  function pintarRes() { var r = cm.querySelector('#cm-res'); if (r) r.innerHTML = resultados(); var b = cm.querySelector('[data-cm="disenar"]'); if (b) b.disabled = E.pensando; }
  /* Las palabras que la persona NO quiere: «sin X», «alérgico a X», «no come / no quiero / no me gusta X». */
  function noQuiere(t) {
    var out = [], rx = /(?:\bsin|al[eé]rgic[oa]s? (?:a(?:l| la| los| las)?)|\bno (?:come|comemos|quiero|queremos|me gusta|le gusta|les gusta|puede comer))\s+([a-záéíóúñü]+)/gi, m;
    t = String(t || '');
    while ((m = rx.exec(t))) { var p = norm(m[1]); if (p.length > 2 && ['mucha', 'mucho', 'nada', 'tanta', 'tanto'].indexOf(p) < 0) out.push(p.replace(/(es|s)$/, '')); }
    return out;
  }
  /* Sin red o sin respuesta buena: del recetario local, con las mismas reglas (herramientas, lo que no quiere, la más sana). */
  function disenarLocal(k, antojo) {
    var tipos = tiposPersona(), no = noQuiere(antojo), quiere = norm(antojo).split(/[^a-z]+/).filter(function (x) { return x.length > 3; });
    var recs = R().RECETAS.filter(function (r) { return r.comida.indexOf(k) >= 0; });
    if (tipos.length) recs = recs.filter(function (r) { return r.herramientas.every(function (t) { return t === 'utensilios' || tipos.indexOf(t) >= 0; }) || (CF(r) && CF(r).de(r.id).some(function (f) { return CF(r).cuadra(f, tipos); })); });   // basta con una de sus formas
    recs = recs.filter(function (r) { var tx = norm(r.nombre + ' ' + r.ingredientes.map(function (i) { return i.n; }).join(' ')); return !no.some(function (x) { return tx.indexOf(x) >= 0; }); });
    var pts = function (r) { var tx = norm(r.nombre + ' ' + r.ingredientes.map(function (i) { return i.n; }).join(' ')); return quiere.filter(function (x) { return tx.indexOf(x.replace(/(es|s)$/, '')) >= 0; }).length; };
    recs = recs.slice().sort(function (a, b) { return pts(b) - pts(a) || b.salud - a.salud; }).slice(0, 4).map(function (r) { return Object.assign({}, r, { mas_sana: false }); });
    if (recs.length) { var mejor = recs.reduce(function (a, b) { return b.salud > a.salud ? b : a; }); mejor.mas_sana = true; recs.sort(function (a, b) { return b.mas_sana - a.mas_sana; }); }
    return recs;
  }
  function disenar() {
    var t = cm.querySelector('#cm-antojo'); E.antojo = t ? t.value.trim() : E.antojo;
    if (E.pensando) return;
    E.pensando = true; E.opciones = null; E.nota = ''; pintarRes();
    var k = E.comida, ant = E.antojo, listo = function (r) {
      if (E.vista !== 'disenador' || E.comida !== k) return;
      E.pensando = false;
      if (r && r.ok && Array.isArray(r.opciones) && r.opciones.length >= 3) {
        E.origen = 'hub'; E.nota = r.nota || ''; if (r.nivel) E.nivel = r.nivel;
        E.opciones = r.opciones.map(function (x, i) { return opcionAReceta(x, i); });
      } else {
        E.origen = 'local'; E.opciones = disenarLocal(k, ant);
        var por = r && r.sinSesion ? 'Sin tu cuenta' : r && r.error === 'rara' ? 'Alma no dio con opciones claras' : 'Sin conexión con Alma';
        E.nota = E.opciones.length ? por + ': te propongo de tus recetas guardadas.' + (noQuiere(ant).length ? ' Quité las que llevan ' + noQuiere(ant).join(', ') + '.' : '') :
          por + ' y no tengo recetas guardadas de ' + comidaN(k).toLowerCase() + ' con tus herramientas. Intenta de nuevo en un rato.';
      }
      pintarRes();
      var res = cm.querySelector('.cm-res'); if (res && res.scrollIntoView) { try { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
    };
    hub({ que: 'disenar', comida: k, antojo: ant }).then(listo, function () { listo(null); });
  }
  /* Una opción del Diseñador como receta: sus ingredientes buscan su foto; sus pasos, su fila de íconos. */
  function opcionAReceta(x, i) {
    var ings = (x.ingredientes || []).map(function (g) { var k = ingKey(g.n); return { k: k, n: g.n, c: g.c, foto: R().CON_FOTO.indexOf(k) >= 0 }; });
    return { id: 'dis-' + E.comida + '-' + i + '-' + norm(x.titulo).replace(/[^a-z0-9]+/g, '-').slice(0, 24), nombre: x.titulo, por_que: x.por_que, minutos: x.minutos, porciones: x.porciones,
      herramientas: x.herramientas || [], mas_sana: !!x.mas_sana, salud: x.salud, ingredientes: ings, disenada: true,
      ninos: E.comida === 'desayuno' || E.comida === 'snack' || E.comida === 'snack_rapido',
      pasos: (x.pasos || []).map(function (p) { return { t: p.t, d: p.d, herr: p.herr, pot: p.pot, tiempo: p.tiempo, ing: [] }; }),
      nota: (x.herramientas || []).indexOf('microondas') >= 0 && R().NOTA_800 ? R().NOTA_800 : '', seguridad: R().SEGURIDAD || '' };
  }
  function oir() {
    var b = cm.querySelector('[data-cm="mic"]'), t = cm.querySelector('#cm-antojo');
    if (E.oido) { try { E.oido.soltar(); } catch (e) {} return; }
    if (!w.SAMicrofono || !SAMicrofono.oir) { aviso('Aquí no puedo oírte: escríbelo.'); return; }
    var base = t.value ? t.value.trim() + ' ' : '';
    b.setAttribute('aria-pressed', 'true'); b.classList.add('on');
    E.oido = SAMicrofono.oir({ lang: 'es-ES', parciales: true, segundos: 12,
      alOir: function (txt, final) { t.value = base + txt; if (final) { E.antojo = t.value.trim(); } },
      alTerminar: function (err) {
        E.oido = null; b.setAttribute('aria-pressed', 'false'); b.classList.remove('on');
        if (err && !t.value.trim()) aviso('No te oí. Toca el micrófono otra vez o escríbelo.');
        else if (t.value.trim() && E.vista === 'disenador') disenar();
      } });
  }

  /* ── La receta: Ficha o Historias ── */
  function modoInicial() {
    if (MODO_RECETA === 'C') return w.matchMedia && w.matchMedia('(orientation: landscape)').matches ? 'ficha' : 'historia';
    return 'ficha';
  }
  function receta(r, volverA) {
    if (typeof r === 'string') r = R().de(r);
    if (!r) return;
    E.prende = true;
    E.base = r; E.receta = conForma(r); E.volver = volverA || E.vista || 'cerrar'; E.paso = 0;
    E.modo = modoInicial();
    if (E.modo === 'historia') historia(0); else ficha();
  }
  /* Otra forma: la Ficha se queda donde estaba (el dedo y el foco también); en las Historias, el paso que sigue sin repetir lo hecho. */
  function cambiarForma() {
    var antes = E.receta.forma, C = CF(E.base), s = cm.querySelector('.cm-scroll'), m = cm.querySelector('.fm-mazo'), y = s ? s.scrollTop : 0, x = m ? m.scrollLeft : 0;
    E.receta = conForma(E.base);
    if (E.vista === 'historia') { historia(E.paso >= C.forma(E.base.id, antes).pasos.length ? 0 : C.mover(E.base.id, antes, E.paso, E.receta.forma)); C.enfocar(cm.querySelector('[data-fm="abrir"]')); }
    else { ficha(); s = cm.querySelector('.cm-scroll'); m = cm.querySelector('.fm-mazo'); if (s) s.scrollTop = y; if (m) { m.scrollLeft = x; C.enfocar(m.querySelector('[aria-pressed="true"]')); } }
    if (E.vista === 'historia') aviso(C.forma(E.base.id, E.receta.forma).n + ': sigue en «' + E.receta.pasos[E.paso].t + '»');
  }
  function cambiaModo() {
    if (MODO_RECETA === 'B') return '';
    return '<div class="cm-modo" role="group" aria-label="Cómo ver la receta"><button type="button" data-cm="modo" data-v="ficha" aria-pressed="' + (E.modo === 'ficha') + '">Ficha</button><button type="button" data-cm="modo" data-v="historia" aria-pressed="' + (E.modo === 'historia') + '">Historia</button></div>';
  }
  function filaPaso(p) {
    var h = '';
    (p.ing || []).forEach(function (x) { h += '<span class="fi-ing"><i>' + ingFoto(x[0], R().ING[x[0]]) + '</i><small>' + esc(x[1]) + '</small></span>'; });
    if (p.herr) h += '<span class="fi-herr" title="' + esc(TIPOS[p.herr] || '') + '">' + ico(p.herr) + '</span>';
    if (p.pot) h += '<span class="fi-chip">' + ico('rayo') + esc(p.pot) + '</span>';
    if (p.tiempo) h += '<span class="fi-chip">' + ico('reloj') + esc(p.tiempo) + '</span>';
    return h;
  }
  function ficha() {
    var r = E.receta, C = CF(E.base); E.vista = 'ficha'; E.modo = 'ficha';
    var herrs = (r.herramientas || []).map(function (t) { return '<i title="' + esc(TIPOS[t] || t) + '">' + ico(t) + '</i>'; }).join('');
    var let_ = letrero(r);
    pantalla('<header class="fi-top"><button type="button" class="cm-atras" data-cm="volverReceta" aria-label="Volver">‹</button>' + cambiaModo() + (r.mia ? '<button type="button" class="mr-mas" data-mr="cambiar">Cambiar</button>' : '') + '</header>' +
      '<div class="cm-scroll fi"><div class="fi-hoja' + (let_ ? ' con-letrero' : '') + '">' +
      '<div class="fi-cab">' + (let_ ? '' : '<h2>' + esc(r.nombre) + '</h2>') + '<div class="fi-datos">' + (r.minutos || !r.mia ? '<span>' + ico('reloj') + r.minutos + ' min</span>' : '') + (r.porciones || !r.mia ? '<span>' + ico('personas') + (r.porciones || 1) + (r.mia ? (r.porciones === 1 ? ' porción' : ' porciones') : '') + '</span>' : '') + herrs + (r.mas_sana ? '<em class="sana">' + ico('hoja') + 'Más sana</em>' : '') + '</div></div>' +
      (r.foto ? '<div class="fi-foto"><img alt="' + esc(r.nombre) + ', ' + (r.generada ? 'foto de referencia' : 'terminado') + '"' + (r.mia ? ' data-foto-propia' : '') + ' src="' + fotoDe(r) + '">' + let_ + (r.generada ? '<small>Foto de referencia hecha con IA</small>' : '') + '</div>' : '') +
      (C ? '<h3 class="fi-t">Cómo hacerla</h3>' + C.mazo(r.id, r.forma) + C.dato(r.id, r.forma) : '') +
      '<div class="fi-menu"><h3 class="fi-t">Ingredientes</h3><ul class="fi-ings">' + r.ingredientes.map(function (g) { return '<li><i>' + ingFoto(g.k, g.n) + '</i><span><b>' + esc(g.n) + '</b><small>' + esc(g.c) + '</small></span></li>'; }).join('') + '</ul></div>' +
      (C ? '<h3 class="fi-t">Lo que usas</h3>' + C.uso(r.id, r.forma) : '') +
      '<h3 class="fi-t">Pasos</h3><ol class="fi-pasos">' + r.pasos.map(function (p, i) {
        return '<li><span class="fi-n" aria-hidden="true">' + (i + 1) + '</span><div class="fi-cuerpo"><div class="fi-fila">' + filaPaso(p) + '</div><p><b>' + esc(p.t) + '.</b> ' + esc(p.d) + '</p>' + (r.segura && i === r.seguraPaso ? '<p class="fi-segura">' + ico('calentar') + esc(r.segura) + '</p>' : '') + (C ? C.nota(r.id, r.forma, i) : '') + '</div>' + (p.acc ? '<span class="fi-acc">' + ico(p.acc) + '</span>' : '') + '</li>';
      }).join('') + '</ol>' +
      ((r.nota || r.seguridad) ? '<div class="fi-notas">' + (r.seguridad && r.ninos ? '<p>' + esc(r.seguridad) + '</p>' : '') + (r.nota ? '<p>' + esc(r.nota) + '</p>' : '') + '</div>' : '') +
      '</div></div><div class="fi-pie"><button type="button" class="btn ancho fuerte" data-cm="empezar" data-foco>' + ico('play') + 'Empezar a cocinar</button></div>', 'papel' + ambiente(r));
  }
  /* El tiempo de un paso en segundos («40″», «3′», «1 h», «2′ 30″»). */
  function segundos(t) {
    t = String(t || ''); var s = 0, m;
    if ((m = /(\d+)\s*h/.exec(t))) s += m[1] * 3600;
    if ((m = /(\d+)\s*[′']/.exec(t))) s += m[1] * 60;
    if ((m = /(\d+)\s*[″"]/.exec(t))) s += m[1] * 1;
    return s;
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2) : m) + ':' + ('0' + s % 60).slice(-2); }
  /* Las Historias con el Sistema del público (Decisión 153 (docs/decisiones/153-sistema-del-publico.md); js/sa-publico.js):
     arriba la cabecera con «Paso N de M» y sus segmentos, el paso grande (una meta por pantalla) y, si el paso tiene tiempo,
     el Aro cronómetro: al tocarlo empieza a correr y se vacía; otro toque pausa. Modo calma deja solo el paso y el aro
     ([data-calma-oculta] esconde las fotos, las etiquetas y el cambio de vista). Sin SAPublico (no cargó), lo de antes. */
  function historia(n) {
    var r = E.receta, C = CF(E.base), N = r.pasos.length, P = window.SAPublico; E.vista = 'historia'; E.modo = 'historia'; E.paso = n = Math.max(0, Math.min(N, n));
    var volver = { attrs: 'data-cm="volverReceta"', label: 'Volver a la receta' }, modo = cambiaModo();
    var cab = P ? '<div class="hi-cab">' + P.cabeza({ volver: volver, n: n, total: N, etiqueta: n === N ? 'Listo' : null, extra: modo ? '<span data-calma-oculta>' + modo + '</span>' : '' }) + '</div>'
      : '<div class="hi-barras" aria-hidden="true">' + r.pasos.map(function (p, i) { return '<i class="' + (i < n ? 'ya' : i === n ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        '<header class="hi-top"><button type="button" class="cm-atras" data-cm="volverReceta" aria-label="Volver">‹</button>' + modo + '</header>';
    var lleno = P ? 'sp-btn' : 'btn', vidrio = P ? 'sp-btn sp-vidrio' : 'btn borde';
    if (n === N) {
      pantalla(cab + '<div class="hi-fin">' + (r.foto ? '<img alt=""' + (r.mia ? ' data-foto-propia' : '') + ' src="' + fotoDe(r) + '" data-calma-oculta>' : '<span class="hi-dib" data-calma-oculta>' + ico('servir') + '</span>') +
        '<span class="cap">Listo</span><h2>' + esc(r.nombre) + '</h2><p>¡Buen provecho!</p>' +
        '<button type="button" class="' + lleno + '" data-cm="hecho" data-foco>¡Lo cociné!</button><button type="button" class="' + (P ? 'sp-btn sp-texto' : 'cm-link') + '" data-cm="ir" data-v="' + (N - 1) + '">Ver el último paso</button></div>', 'noche' + ambiente(r));
      return;
    }
    var p = r.pasos[n], s = segundos(p.tiempo), ings = (p.ing || []), conAro = P && s;
    var media = '<div class="hi-media">' + (conAro ? P.aroHTML(s, 'data-cm="timer" data-v="' + s + '" data-esencial') :
      (p.acc || p.herr ? '<span class="hi-dib" data-calma-oculta>' + ico(p.acc || p.herr) + '</span>' : '')) +
      (ings.length ? '<div class="hi-ings" data-calma-oculta>' + ings.map(function (x) { return '<span><i>' + ingFoto(x[0], R().ING[x[0]]) + '</i><small>' + esc(x[1]) + '</small></span>'; }).join('') + '</div>' : '') + '</div>';
    var chips = (p.herr ? '<span class="fi-chip">' + ico(p.herr) + esc(TIPOS[p.herr] || '') + '</span>' : '') + (p.pot ? '<span class="fi-chip">' + ico('rayo') + esc(p.pot) + '</span>' : '');
    var joule = p.herr === 'sous-vide' && r.joule ? '<button type="button" class="' + vidrio + (P ? ' sp-chico' : '') + '" data-cm="joule">Abrir el Joule · ' + r.joule.temp + ' °C</button>' : '';
    var timerViejo = !P && s ? '<button type="button" class="btn borde hi-timer" data-cm="timer" data-v="' + s + '">' + ico('reloj') + 'Empezar ' + esc(p.tiempo) + '</button>' : '';
    pantalla(cab + media +
      '<div class="hi-txt">' + (P ? '' : '<span class="cap">Paso ' + (n + 1) + ' de ' + N + '</span>') + '<h2 data-esencial>' + esc(p.t) + '</h2><p data-esencial>' + esc(p.d) + '</p>' + (C ? C.nota(r.id, r.forma, n) : '') +
      (chips ? '<div class="hi-chips" data-calma-oculta>' + chips + '</div>' : '') +
      (timerViejo || joule ? '<div class="hi-acc"' + (P ? ' data-esencial' : ' data-calma-oculta') + '>' + timerViejo + joule + '</div>' : '') +
      (C ? '<div class="hi-falta" data-calma-oculta>' + C.boton(r.id, 'fm-abre') + '</div>' : '') +
      (r.segura && n === r.seguraPaso ? '<p class="hi-seg" data-esencial>' + esc(r.segura) + '</p>' : '') +
      (n === 0 && r.seguridad && r.ninos ? '<p class="hi-seg">' + esc(r.seguridad) + '</p>' : '') + '</div>' +
      '<nav class="hi-nav"><button type="button" class="' + (P ? 'sp-redondo hi-ant' : 'btn borde') + '" data-cm="ir" data-v="' + (n - 1) + '"' + (n ? '' : ' disabled') + ' aria-label="Paso anterior">‹</button><button type="button" class="' + lleno + ' ' + (P ? 'sp-ancho' : 'ancho') + '" data-cm="ir" data-v="' + (n + 1) + '" data-foco>' + (n === N - 1 ? 'Terminar' : 'Siguiente') + '</button></nav>', 'noche' + ambiente(r));
  }
  function pararTimer() { if (timer.aro) { timer.aro.parar(); timer.aro = null; } if (timer.iv) { clearInterval(timer.iv); timer.iv = 0; } timer.el = null; }
  function tiempoListo() { try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {} aviso('¡Tiempo! Sigue con el próximo paso.'); }
  function correrTimer(b, s) {
    /* El Aro cronómetro (SAPublico.aro): el mismo toque inicia, pausa y sigue; al terminar, el aviso y la vibración de siempre. */
    if (window.SAPublico && b.classList.contains('sp-aro')) {
      timer.el = b; timer.aro = window.SAPublico.aro(b, { segundos: s, sinToque: true, alTerminar: tiempoListo });
      timer.aro.tocar(); return;
    }
    if (timer.iv) { pararTimer(); b.lastChild.textContent = 'Empezar otra vez'; return; }
    timer.fin = Date.now() + s * 1000; timer.el = b; b.classList.add('on');
    var tic = function () {
      var q = (timer.fin - Date.now()) / 1000;
      if (q <= 0) { pararTimer(); b.classList.remove('on'); b.lastChild.textContent = '¡Tiempo!'; tiempoListo(); return; }
      b.lastChild.textContent = mmss(q) + ' · toca para parar';
    };
    tic(); timer.iv = setInterval(tic, 500);
  }
  function hecho() {
    var r = E.receta, b = cm.querySelector('[data-cm="hecho"]'); if (b) { b.disabled = true; b.textContent = '¡Anotado!'; }
    hub({ que: 'hecho', receta: { id: r.id, nombre: r.nombre, herramientas: r.herramientas, tecnica: r.tecnica || '' } }).then(function (x) {
      if (x && x.ok) { if (x.nivel) E.nivel = x.nivel; avisarLogros(x.logros); if (!x.logros || !x.logros.length) aviso('Anotado en tu cocina.'); }
      else if (x && x.sinSesion) aviso('Entra con tu cuenta para guardar lo que cocinas.');
      else aviso('No pude anotarlo ahora. Lo intento la próxima vez.');
    });
  }

  /* ── Mi cocina = el Perfil de oficio de Cocina (Juan, 17-dic-2026; Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)): la forma del perfil A de Body Skills con
     las pestañas Skills · Herramientas · Logros, pintada por la pieza del Núcleo común (js/sa-perfil-oficio.js). Los datos,
     de una sola acción del Hub (perfil_oficio, apps-script/perfiloficio.js); sin ella, lo de siempre (herramientas y logros). ── */
  function mia() {
    E.vista = 'mia'; pintarMia();
    cargarPerfil().then(function () { if (E.vista === 'mia') pintarMia(); });
  }
  function cargarPerfil() {
    if (!o.hub) return cargarHerr();
    return o.hub('perfil_oficio', { modulo: 'cocina' }).then(function (r) {
      if (!r || !r.ok) return Promise.all([cargarHerr(), cargarLogros()]);
      E.perfil = r; E.herr = r.herramientas || []; E.nivel = r.nivel || E.nivel; E.logros = r.logros || [];
      try { localStorage.setItem('cm_tipos', JSON.stringify(tiposPersona())); } catch (e) {}
      avisarLogros(E.logros.filter(function (x) { return !x.visto; }));
    }, function () { return Promise.all([cargarHerr(), cargarLogros()]); });
  }
  function svgDe(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[k] || ICON.estrella) + '</svg>'; }
  function nombreReceta(id) {
    var m = MR && MR.de(id); if (m) return m;
    if (/^mia-/.test(String(id || ''))) return { nombre: 'Una receta tuya' };   // propia y todavía sin traer (o ya borrada)
    var r = R().RECETAS.filter(function (x) { return x.id === id; })[0];
    if (r) return r;
    var t = String(id || '').replace(/-/g, ' '); return { nombre: t.charAt(0).toUpperCase() + t.slice(1) };
  }
  /* La configuración del perfil (lo que se ve sale de aquí; cómo se ve, de la pieza común). */
  function perfilCfg() {
    var P = E.perfil || {}, n = E.nivel, hs = E.herr, lg = E.logros || [];
    var tiene = {}; lg.forEach(function (x) { tiene[x.clave] = 1; });
    var recetas = P.recetas || [], veces = recetas.reduce(function (s, x) { return s + (Number(x.veces) || 0); }, 0);
    var de = n ? Number(n.desde) || 0 : 0, pct = n ? (n.siguiente ? Math.max(6, Math.min(100, Math.round(100 * (n.puntos - de) / Math.max(1, n.siguiente - de)))) : 100) : 0;
    var yo = w.SASesion && SASesion.perfilRapido ? SASesion.perfilRapido() : null;
    var nombre = P.nombre || String((yo && yo.nombre) || '').split(/\s+/)[0] || 'Tú';
    var tec = (P.tecnicas || []).slice().sort(function (a, b) { return (b.aprendida ? 1 : 0) - (a.aprendida ? 1 : 0); });
    var porGanar = [];
    if (!tiene['primera-receta']) porGanar.push({ titulo: 'Tu primera receta', sub: 'Cocina cualquiera', icono: svgDe('estrella'), falta: true });
    tiposPersona().filter(function (t) { return t !== 'otro' && t !== 'conservacion' && !tiene['herr-usada:' + t]; }).slice(0, 4)
      .forEach(function (t) { porGanar.push({ titulo: 'Cocina con: ' + (TIPOS[t] || t).toLowerCase(), sub: 'Tu primera receta con ella', icono: svgDe(t), falta: true }); });
    tec.filter(function (x) { return !x.aprendida; }).slice(0, 3).forEach(function (x) { porGanar.push({ titulo: 'Aprende: ' + x.nombre.toLowerCase(), sub: 'Con una receta que la use', icono: svgDe('tecnica'), falta: true }); });
    return {
      modulo: 'cocina', marca: 'Cocina', atras: cerrar,
      /* Tu estilo (Decisión 088): lo guardado en el Hub (sin respuesta todavía, la copia del aparato) y con qué guardarlo. */
      estilo: P.estilo, temaPropio: P.tema_propio, hub: o.hub || null,
      portada: { foto: '../assets/cocina/d-poche.jpg' }, retrato: { foto: '../assets/cocina/huevo.jpg' },
      cap: 'Cocina' + (n ? ' · Nivel ' + n.n : ''), nombre: nombre,
      datos: [{ icono: svgDe('estrella'), t: (n ? n.puntos : 0) + ' puntos' }, { icono: svgDe('servir'), t: veces + (veces === 1 ? ' receta cocinada' : ' recetas cocinadas') }],
      nota: n ? n.nombre + (hs && hs.length ? '. Cocinas con ' + hs.length + (hs.length === 1 ? ' herramienta.' : ' herramientas.') : '.') : 'Leyendo tu cocina…',
      beneficio: n ? { titulo: 'Nivel ' + n.n + ' · ' + n.nombre, pct: pct, texto: n.faltan ? 'Te faltan ' + n.faltan + ' puntos para el siguiente. Cocina con una herramienta nueva o aprende una técnica.' : 'El nivel más alto. ¡Chef de casa!' } : null,
      inicial: E.pestana || 'skills', alPestana: function (id) { E.pestana = id; },
      pestanas: [
        { id: 'skills', t: 'Skills', grupos: [
          { titulo: 'Mis recetas', sub: 'Las que tú cuentas.', tarjetas: MR ? [{ titulo: 'Abrir mis recetas', sub: 'Verlas o contar una nueva', icono: svgDe('servir'), attrs: { 'data-cm': 'mias' } }] : [] },
          { titulo: 'Técnicas', sub: 'Se aprenden cocinando las recetas que las usan.', vacio: 'Leyendo…', tarjetas: tec.map(function (x) { return { titulo: x.nombre, sub: x.aprendida ? 'Aprendida' : 'Por aprender', icono: svgDe('tecnica'), falta: !x.aprendida }; }) },
          { titulo: 'Recetas que ya cocinas', sub: 'Con tres veces, la dominas.', vacio: 'Cocina una receta y aparece aquí.', tarjetas: recetas.map(function (x) {
            var r = nombreReceta(x.id), v = Number(x.veces) || 0;
            return { titulo: r.nombre, sub: (v >= 3 ? 'Dominada · ' : '') + v + (v === 1 ? ' vez' : ' veces'), foto: r.foto ? fotoDe(r) : '', icono: svgDe('servir'), attrs: r.id ? { 'data-cm': 'receta', 'data-v': r.id } : null };
          }) }
        ] },
        { id: 'herramientas', t: 'Herramientas', grupos: [
          { titulo: 'Mis herramientas', sub: 'Con ellas el Diseñador te propone qué cocinar. Toca una para cambiarla.', vacio: 'Leyendo…', tarjetas: hs === null ? [] : hs.map(function (h) {
            return { titulo: h.nombre, sub: h.usada ? 'Ya cocinaste con ella' : (TIPOS[h.tipo] || ''), foto: /^data:image\//.test(h.foto || '') ? h.foto : '', icono: svgDe(h.tipo), attrs: { 'data-cm': 'editar', 'data-v': h.id } };
          }).concat([{ titulo: 'Agregar', sub: 'con una foto o a mano', icono: svgDe('mas'), attrs: { 'data-cm': 'agregar' } }]) }
        ] },
        { id: 'logros', t: 'Logros', grupos: [
          { titulo: 'Ganados', vacio: 'Cocina una receta y aquí aparece tu primer logro.', tarjetas: lg.map(function (x) { return { titulo: x.titulo, sub: x.texto, icono: svgDe(ICON[x.icono] ? x.icono : 'estrella') }; }) },
          { titulo: 'Por ganar', vacio: 'Ganaste todos los de hoy.', tarjetas: porGanar }
        ] }
      ]
    };
  }
  function pintarMia() {
    if (!w.SAPerfilOficio) return;
    if (E.vista !== 'mia' || !cm.querySelector('.cm-perfil')) { pantalla('<div class="cm-perfil"></div>', 'oscura perfil'); E.po = SAPerfilOficio.montar(cm.querySelector('.cm-perfil'), perfilCfg()); }
    else E.po.actualizar(perfilCfg());
  }
  /* Agregar o cambiar una herramienta: con foto (la IA propone) o a mano. */
  function hojaHerr(h) {
    E.editar = h || null; E.foto = '';
    var opts = Object.keys(TIPOS).map(function (k) { return '<option value="' + k + '"' + (h && h.tipo === k ? ' selected' : '') + '>' + esc(TIPOS[k]) + '</option>'; }).join('');
    var el = d.createElement('div'); el.className = 'cm-velo';
    el.innerHTML = '<form class="cm-hoja" role="dialog" aria-modal="true" aria-label="' + (h ? 'Cambiar herramienta' : 'Agregar herramienta') + '"><h3>' + (h ? 'Cambiar herramienta' : 'Agregar herramienta') + '</h3>' +
      '<label class="cm-foto-btn">' + ico('camara') + '<span>' + (h ? 'Cambiar la foto' : 'Con una foto: la reconozco') + '</span><input type="file" accept="image/*" capture="environment" hidden></label>' +
      '<img class="cm-prev" alt="" hidden><p class="cm-est" role="status" aria-live="polite"></p>' +
      '<label>Nombre<input name="nombre" maxlength="70" autocomplete="off" value="' + esc(h ? h.nombre : '') + '" placeholder="Por ejemplo: Freidora de aire"></label>' +
      '<label>Tipo<select name="tipo">' + opts + '</select></label>' +
      '<label>Qué te deja hacer<input name="permite" maxlength="160" autocomplete="off" value="' + esc(h ? h.permite : '') + '"></label>' +
      '<div class="cm-hoja-b"><button type="submit" class="btn ambar">Guardar</button><button type="button" class="btn borde" data-h="cancelar">Cancelar</button>' +
      (h ? '<button type="button" class="cm-link peligro" data-h="quitar">Quitar</button>' : '') + '</div></form>';
    if (!h) el.querySelector('select').value = 'otro';
    cm.appendChild(el);
    var f = el.querySelector('form'), est = el.querySelector('.cm-est'), prev = el.querySelector('.cm-prev');
    var cerrarH = function () { el.remove(); };
    try { f.nombre.focus({ preventScroll: true }); } catch (e) {}
    el.addEventListener('click', function (ev) {
      if (ev.target === el) return cerrarH();
      var b = ev.target.closest('[data-h]'); if (!b) return;
      if (b.dataset.h === 'cancelar') cerrarH();
      if (b.dataset.h === 'quitar') { b.disabled = true; hub({ que: 'quitar', id: h.id }).then(function (r) { if (r && r.ok) { E.herr = r.herramientas; cerrarH(); pintarMia(); } else { b.disabled = false; est.textContent = (r && r.error) || 'No pude quitarla.'; } }); }
    });
    el.querySelector('input[type=file]').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0]; if (!file) return;
      est.textContent = 'Mirando la foto…';
      achicar(file, 640).then(function (grande) {
        prev.src = grande; prev.hidden = false;
        return achicar(file, 320).then(function (chica) { E.foto = chica; return hub({ que: 'reconocer', foto: grande }); });
      }).then(function (r) {
        if (r && r.ok && r.propuesta) {
          var p = r.propuesta; if (p.nombre && !f.nombre.value) f.nombre.value = p.nombre; else if (p.nombre && !h) f.nombre.value = p.nombre;
          f.tipo.value = TIPOS[p.tipo] ? p.tipo : 'otro'; if (p.permite && (!f.permite.value || !h)) f.permite.value = p.permite;
          est.textContent = p.seguro ? 'Creo que es esto. Revísalo y guarda.' : 'No estoy segura de qué es: escribe el nombre y elige el tipo.';
        } else est.textContent = (r && r.sinSesion) ? 'Entra con tu cuenta para reconocerla.' : (r && r.error && r.error !== 'red' ? r.error : 'No pude reconocerla. Escríbela a mano.');
      }, function () { est.textContent = 'Esa foto no la pude abrir. Prueba con otra.'; });
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nom = f.nombre.value.trim(); if (!nom) { est.textContent = 'Ponle un nombre.'; f.nombre.focus(); return; }
      var btn = f.querySelector('[type=submit]'); btn.disabled = true; est.textContent = 'Guardando…';
      var herr = { id: h ? h.id : '', nombre: nom, tipo: f.tipo.value, permite: f.permite.value.trim() }; if (E.foto) herr.foto = E.foto;
      hub({ que: 'guardar', herramienta: herr }).then(function (r) {
        if (r && r.ok) { E.herr = r.herramientas; if (r.nivel) E.nivel = r.nivel; cerrarH(); pintarMia(); avisarLogros(r.logros); }
        else { btn.disabled = false; est.textContent = r && r.sinSesion ? 'Entra con tu cuenta para guardarla.' : (r && r.error && r.error !== 'red' ? r.error : 'No pude guardarla. Revisa tu internet.'); }
      });
    });
  }
  /* Achica una foto a lado máximo px (JPEG): lo que viaja al Hub es poco. */
  function achicar(file, px) {
    return new Promise(function (ok, mal) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, px / Math.max(img.width, img.height)), c = d.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { URL.revokeObjectURL(u); mal(new Error('foto')); };
      img.src = u;
    });
  }

  /* ── Desayunos rápidos (la hoja del Libro y su lista) ── */
  function desayunos() {
    E.vista = 'desayunos';
    pantalla(cab('Para los niños', 'Desayunos rápidos') + '<div class="cm-scroll"><p class="cm-sub">Sencillos, con tus herramientas. ' + esc(R().SEGURIDAD || '') + '</p>' +
      R().desayunos().map(function (r) { return tarjetaReceta(r); }).join('') + '</div>', 'oscura');
  }
  function hojaDesayunos() {
    var l = R().desayunos(), f = l[0];
    return { k: 'x-desayunos', t: 'Desayunos rápidos', html: '<div class="lb-foto lb-blanco">' + (f ? '<img alt="" src="../assets/cocina/' + f.foto + '.jpg">' : '') + '</div><div class="lb-velo"></div>' +
      '<div class="lb-txt"><span class="cap">Capítulo · Para los niños</span><h2 class="lb-t1">Desayunos rápidos</h2><p class="lb-dicho">' + l.length + ' recetas sencillas con tus herramientas.</p>' +
      '<button type="button" class="btn ambar" data-lb="extra" data-v="desayunos">Ver los ' + l.length + '</button></div>' };
  }

  function cerrar() {
    if (!cm || !E.vista) return;
    pararTimer(); if (E.oido) { try { E.oido.parar(); } catch (e) {} E.oido = null; }
    E.vista = ''; cm.className = 'cm'; cm.innerHTML = ''; cm.setAttribute('aria-hidden', 'true'); cm.setAttribute('inert', '');
    if (o.cambio) o.cambio(estado());
  }
  function volverReceta() {
    var v = E.volver;
    if (v === 'disenador') { E.vista = 'disenador'; pintarDisenador(); }
    else if (v === 'desayunos') desayunos();
    else if (v === 'mia') mia();
    else if (v === 'mias' && MR) MR.abrir();
    else cerrar();
  }
  function tocar(ev) {
    var b = ev.target.closest('[data-cm]'); if (!b || !cm.contains(b)) return;
    var a = b.getAttribute('data-cm'), v = b.getAttribute('data-v');
    if (a === 'cerrar') cerrar();
    else if (a === 'sug') { var t = cm.querySelector('#cm-antojo'); t.value = (t.value.trim() ? t.value.trim() + ', ' : '') + b.textContent.toLowerCase(); E.antojo = t.value; t.focus(); }
    else if (a === 'disenar') disenar();
    else if (a === 'mic') oir();
    else if (a === 'op') receta(E.opciones[Number(v)], 'disenador');
    else if (a === 'receta') { if (MR && MR.de(v)) receta(MR.de(v), E.vista); else receta(v, E.vista); }
    else if (a === 'mias') { if (MR) MR.abrir('mia'); }
    else if (a === 'mia') mia();
    else if (a === 'agregar') hojaHerr(null);
    else if (a === 'editar') hojaHerr((E.herr || []).filter(function (h) { return h.id === v; })[0]);
    else if (a === 'volverReceta') volverReceta();
    else if (a === 'empezar') historia(0);
    else if (a === 'modo') { if (v === 'ficha') ficha(); else historia(E.paso || 0); }
    else if (a === 'ir') historia(Number(v));
    else if (a === 'timer') correrTimer(b, Number(v));
    else if (a === 'hecho') hecho();
    else if (a === 'joule') { if (o.joule && E.receta.joule) o.joule({ nombre: E.receta.nombre, temp: E.receta.joule.temp, minutos: E.receta.joule.min }); }
  }
  /* En las Historias: deslizar arriba o a la izquierda pasa; abajo o a la derecha regresa; las flechas del teclado también. */
  function gestos() {
    var x0 = 0, y0 = 0, on = false;
    cm.addEventListener('pointerdown', function (e) { if (E.vista !== 'historia' || e.target.closest('button')) return; on = true; x0 = e.clientX; y0 = e.clientY; });
    cm.addEventListener('pointerup', function (e) {
      if (!on) return; on = false;
      var dx = e.clientX - x0, dy = e.clientY - y0, ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < 50) return;
      historia(E.paso + ((ax > ay ? dx : dy) < 0 ? 1 : -1));
    });
    cm.addEventListener('pointercancel', function () { on = false; });
    d.addEventListener('keydown', function (e) {
      if (!E.vista) return;
      if (e.key === 'Escape') { if (cm.querySelector('.cm-velo')) cm.querySelector('.cm-velo').remove(); else if (E.vista === 'ficha' || E.vista === 'historia') volverReceta(); else if (E.vista === 'mias' && MR) MR.salir(); else cerrar(); }
      else if (E.vista === 'historia' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) historia(E.paso + (e.key === 'ArrowRight' ? 1 : -1));
    });
  }
  function estado() { return { vista: E.vista, comida: E.comida, receta: E.receta && E.vista && /ficha|historia/.test(E.vista) ? E.receta.nombre : '', paso: E.vista === 'historia' ? E.paso + 1 : 0 }; }
  /* Vio un video de cocina (el documental del Recetario): suma al Nivel de cocina, una vez por apertura. */
  function video() { if (o.hub) hub({ que: 'video' }).then(function (r) { if (r && r.nivel) E.nivel = r.nivel; }); }

  function montar(rc, op) {
    o = op || {}; raiz = rc;
    cm = d.createElement('div'); cm.className = 'cm'; cm.setAttribute('role', 'region'); cm.setAttribute('aria-label', 'Mi cocina'); cm.setAttribute('aria-hidden', 'true'); cm.setAttribute('inert', '');
    raiz.appendChild(cm);
    cm.addEventListener('click', tocar);
    if (w.CocinaFormas) w.CocinaFormas.conectar(cm, { id: function () { return E.base && /ficha|historia/.test(E.vista) ? E.base.id : ''; }, k: function () { return E.receta.forma; }, forma: cambiarForma });
    if (w.CocinaMisRecetas) {
      MR = w.CocinaMisRecetas({ E: E, cm: function () { return cm; }, pantalla: pantalla, hub: hub, esc: esc, ico: ico, aviso: aviso, achicar: achicar, foto: fotoDe, ingKey: ingKey, receta: receta, ficha: ficha, mia: mia, cerrar: cerrar, entrada: o.entrada });
      cm.addEventListener('click', MR.tocar);
    }
    cm.addEventListener('input', function (e) { if (e.target.id === 'cm-antojo') E.antojo = e.target.value; });
    cm.addEventListener('keydown', function (e) { if (e.target.id === 'cm-antojo' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); disenar(); } });
    gestos();
    if (w.SALogros) SALogros.configurar({ icono: function (k) { return ICON[k] ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>' : ''; }, nivel: function () { return E.nivel; } });
    return cm;
  }
  w.CocinaMia = { montar: montar, comida: comida, mia: mia, receta: function (id) { receta(id, E.vista || 'cerrar'); }, desayunos: desayunos, cerrar: cerrar, estado: estado,
    misRecetas: function (id, desde) { if (!MR) return; if (id) MR.abrirId(id); else MR.abrir(desde); },
    abierta: function () { return !!E.vista; }, video: video, hojaDesayunos: hojaDesayunos, disenarLocal: disenarLocal, noQuiere: noQuiere, segundos: segundos,
    COMIDAS: COMIDAS, TIPOS: TIPOS, ICON: ICON, get MODO_RECETA() { return MODO_RECETA; }, set MODO_RECETA(v) { if (/^[ABC]$/.test(v)) MODO_RECETA = v; } };
})(window);

/* ═══ UN SOLO CONTRATO PARA LAS RESPUESTAS (A2UI v1.0; Juan, 27-nov-2026, issue #1113, «C: todo de una vez») ═══════════
   Antes las opciones vivían en cinco formatos (texto con [[opciones]], viñetas, el JSON de DECISIONES, los botones de
   WhatsApp y la tarjeta de Pendientes), con dos lectores y dos íconos copiados, y la respuesta volvía como TEXTO: el Hub
   adivinaba a qué pregunta respondía (la Decisión del equipo se escribía en el chat y se volvía a leer comparando «B ·
   título» y sacando el ?conv= del texto). Ahora:
   · Alma sigue escribiendo [[opciones]] o una pregunta con viñetas (el prompt de voz no cambia). Este archivo lo convierte
     UNA sola vez (uiDeTexto_) en una superficie A2UI v1.0 { version, createSurface: { surfaceId, catalogId, components,
     dataModel } } validada contra el catálogo cerrado «Spacio AM v1» (ds/ui/catalogo-v1.json; uiValidar_). opGuardar_ la
     guarda en la columna «ui» del chat; lo que no pasa la validación se queda en texto, nunca una tarjeta rota.
   · Se pinta con un solo pintor web (js/sa-ui.js, SAUi.pintar) o con un adaptador: WhatsApp (uiAWhatsApp_: hasta 3 botones,
     de 4 a 10 una lista; fuera de las 24 h, como siempre), voz del Modo calle (uiAVoz_ y uiDeVoz_) y el texto de respaldo.
   · Toda respuesta vuelve como action { name, surfaceId, sourceComponentId, timestamp, context, userMessage } a un solo
     punto (uiAccion_): userMessage es lo que se ve como tu mensaje y context es lo que el Hub usa. Va al chat (chat.elegir),
     a la Decisión del equipo (decision.elegir y decision.otra, decisiones.js) o a Pendientes (pendiente.responder).
   · El estado («Resuelto por Ana · opción B») es un dato de la superficie (uiActualizar_), igual en cada pantalla.
   · Lo que se SIGUE (filas con su valor y su botón, no una pregunta) es la Tarjeta de datos: su raíz es TarjetaDatos, la arma
     una herramienta del Hub (tarjetadatos.js), nunca el modelo, y su botón vuelve como dato.marcar. Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md).
   Los mensajes viejos (sin «ui») se siguen leyendo con el mismo lector (chatOpciones_, aquí abajo) hasta que se vacíen.
   Revisión: .github/ui-contrato.js (lector igual al del cliente, catálogo, validación, adaptadores y rutas). */
var UI_VERSION_ = '1.0';
var UI_CATALOGO_ = 'https://hub.spacioam.com/ds/ui/catalogo-v1.json';
/* Los mismos números de ds/ui/catalogo-v1.json («limites», «iconos», «acciones»): la revisión los compara. */
var UI_LIM_ = { opcionesMin: 2, opcionesMax: 5, titulo: 90, detalle: 140, pregunta: 240, userMessage: 200, texto: 4000, grupos: 12, filas: 40, valor: 40 };
var UI_ICONOS_ = ['chat', 'x', 'calendar', 'check', 'pencil', 'file', 'clock', 'arrowUpRight'];
var UI_ACCIONES_ = ['chat.elegir', 'decision.elegir', 'decision.otra', 'pendiente.responder', 'dato.marcar', 'dato.escribir'];
var UI_SURFACE_RE_ = /^(chat|dec|pend):[\w.:@-]{1,160}$/;
var UI_LETRAS_ = ['A', 'B', 'C', 'D', 'E'];
var UI_VINETA_ = /^\s*(?:[•\-*–]|\d{1,2}[.)])\s+(.+?)\s*$/;
/* WhatsApp (Meta): botón de respuesta 20 letras, fila de lista 24 y su detalle 72, hasta 10 filas. */
var UI_WA_ = { botones: 3, filas: 10, boton: 20, fila: 24, detalle: 72, idMax: 200 };

/* ── El lector (el único del servidor): una pregunta con 2 a 5 opciones ──────────────────────────────────────────────
   Las mismas reglas de SAChat.opciones (js/sa-chat.js; la revisión compara los dos con los mismos textos):
   · bloque explícito [[opciones]] a | b | c [[/opciones]];
   · o una línea con «?» seguida (líneas en blanco permitidas) de 2 a 5 viñetas cortas («• », «- », «1.»); si la lista
     sigue tras una línea en blanco es una lista larga, no opciones.
   «Título — detalle» separa el subtítulo. Devuelve { texto (sin el bloque o sin las viñetas), pregunta, opciones:
   [{ titulo, detalle }] } o null. */
function uiOpcion_(t) {
  t = String(t || '').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim(); if (!t) return null;
  var m = t.match(/^(.+?)\s+[—–-]\s+(.+)$/), o = { titulo: (m ? m[1] : t).replace(/[.;,]$/, '').trim() };
  if (m) o.detalle = m[2].trim();
  return o.titulo ? o : null;
}
function uiLimpiarLineas_(L) { return L.join('\n').replace(/\n{3,}/g, '\n\n').trim(); }
function uiLeerOpciones_(texto) {
  texto = String(texto == null ? '' : texto).replace(/\r\n?/g, '\n'); if (!texto.trim()) return null;
  var b = texto.match(/\[\[opciones\]\]([\s\S]*?)\[\[\/opciones\]\]/i);
  if (b) {
    var ops = b[1].split(/\||\n/).map(uiOpcion_).filter(Boolean);
    if (ops.length >= UI_LIM_.opcionesMin && ops.length <= UI_LIM_.opcionesMax) {
      var antes = texto.slice(0, b.index).split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      return { texto: uiLimpiarLineas_((texto.slice(0, b.index) + '\n' + texto.slice(b.index + b[0].length)).split('\n')),
        pregunta: antes.filter(function (x) { return /\?/.test(x); }).pop() || antes.pop() || '', opciones: ops };
    }
  }
  var L = texto.split('\n');
  for (var i = 0; i < L.length; i++) {
    if (!/\?\s*:?\s*$/.test(L[i])) continue;
    var j = i + 1; while (j < L.length && !L[j].trim()) j++;
    var crudas = [], k = j;
    for (; k < L.length; k++) { var mv = L[k].match(UI_VINETA_); if (!mv) break; crudas.push(mv[1]); }
    if (crudas.length < UI_LIM_.opcionesMin || crudas.length > UI_LIM_.opcionesMax) continue;
    if (crudas.some(function (x) { return x.length > UI_LIM_.titulo; })) continue;
    var k2 = k; while (k2 < L.length && !L[k2].trim()) k2++;
    if (k2 < L.length && UI_VINETA_.test(L[k2])) continue;   // la lista sigue: es una lista larga, no opciones
    var lista = crudas.map(uiOpcion_).filter(Boolean);
    if (lista.length < UI_LIM_.opcionesMin) continue;
    return { texto: uiLimpiarLineas_(L.slice(0, i + 1).concat(L.slice(k))), pregunta: L[i].trim(), opciones: lista };
  }
  return null;
}
/* La forma de siempre ({ pregunta, opciones: [títulos] }) para Pendientes, Claudio y el Modo calle. */
/* El texto sin las opciones que lo abren (su bloque [[opciones]] o las viñetas seguidas de justo al principio). Lo usa
   repregQuitar_ (repregunta.js) al quitar una pregunta repetida: sus opciones se van con ella, las demás viñetas se quedan. */
function uiSinOpcionesDelante_(resto) {
  var r = String(resto || ''), m = r.match(/^\s*\[\[\s*opciones\s*\]\][\s\S]*$/i) || r.match(/^(?:[ \t]*\n[ \t]*(?:[-•·*]|\d+[.)])[ \t]+[^\n]*)+/);
  return m ? r.slice(m[0].length) : r;
}
function chatOpciones_(texto) {
  var o = uiLeerOpciones_(texto);
  return o ? { pregunta: o.pregunta, opciones: o.opciones.map(function (x) { return x.titulo; }) } : null;
}
/* Un aviso de una Decisión del equipo de antes de este contrato: el texto traía el bloque y el enlace a su conversación. */
function uiDecisionVieja_(texto) { return /\[\[opciones\]\]/i.test(String(texto || '')) && /\?conv=/.test(String(texto || '')); }

/* ── La superficie ──────────────────────────────────────────────────────────────────────────────────────────────────── */
function uiCorta_(t, max) {
  t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); if (t.length <= max) return t;
  var x = t.slice(0, max - 1), k = x.lastIndexOf(' ');
  return (k > max * 0.5 ? x.slice(0, k) : x).replace(/[\s,;:.\-–—]+$/, '') + '…';
}
/* Arma la Tarjeta de acción. o = { pregunta, texto, variante, datos (más campos del dataModel), opciones: [{ titulo,
   detalle, letra, icono, name, context, userMessage, campo: { etiqueta, placeholder, ruta, checks } }] }. Una opción con
   campo (P1 A) abre ese Campo dentro de la tarjeta; su userMessage es lo escrito ({ '@path': ruta }). Sin validar: quien la
   arma llama uiValidar_. */
function uiTarjeta_(surfaceId, o) {
  o = o || {};
  var hijos = [], comps = [], campos = [];
  (o.opciones || []).forEach(function (x, i) {
    var id = 'o' + (i + 1), c = { id: id, component: 'Opcion', titulo: uiCorta_(x.titulo, UI_LIM_.titulo) };
    if (x.detalle) c.detalle = uiCorta_(x.detalle, UI_LIM_.detalle);
    if (x.letra) c.letra = String(x.letra);
    if (x.icono) c.icono = x.icono;
    var um = uiCorta_(x.userMessage || x.titulo, UI_LIM_.userMessage);
    if (x.campo) {
      var f = { id: 'c' + (i + 1), component: x.campo.tipo === 'Fecha' ? 'Fecha' : 'Campo', valor: { '@path': x.campo.ruta } };
      if (x.campo.etiqueta) f.etiqueta = x.campo.etiqueta;
      if (x.campo.placeholder && f.component === 'Campo') f.placeholder = x.campo.placeholder;
      if (x.campo.checks) f['@checks'] = x.campo.checks;
      c.campo = f.id; campos.push(f); um = { '@path': x.campo.ruta };
    }
    c.action = { event: { name: x.name, context: x.context || {}, userMessage: um } };
    hijos.push(id); comps.push(c);
  });
  comps = comps.concat(campos);
  var root = { id: 'root', component: 'TarjetaAccion', children: hijos, resuelto: { '@path': '/resuelto' } };
  if (o.pregunta) root.pregunta = uiCorta_(o.pregunta, UI_LIM_.pregunta);
  if (o.variante) root.variante = o.variante;
  var datos = Object.assign({ texto: String(o.texto == null ? '' : o.texto).slice(0, UI_LIM_.texto), resuelto: '' }, o.datos || {});
  return { version: UI_VERSION_, createSurface: { surfaceId: String(surfaceId), catalogId: UI_CATALOGO_, components: [root].concat(comps), dataModel: datos } };
}
/* Texto de Alma → { texto, superficie } (superficie null si no trae opciones o no pasa el catálogo). surfaceId: «chat:<id>». */
function uiDeTexto_(texto, surfaceId) {
  var op = uiLeerOpciones_(texto); if (!op) return { texto: String(texto == null ? '' : texto), superficie: null };
  var s = uiTarjeta_(surfaceId || 'chat:nuevo', { pregunta: op.pregunta, texto: op.texto,
    opciones: op.opciones.map(function (x, i) { return { titulo: x.titulo, detalle: x.detalle, name: 'chat.elegir', context: { opcion: i + 1, titulo: uiCorta_(x.titulo, UI_LIM_.titulo) } }; }) });
  return { texto: op.texto, superficie: uiValidar_(s) ? null : s };
}

/* ── Validación: catálogo cerrado. Devuelve '' si está bien o el primer problema. ──
   Formularios (T4; Juan eligió P1 A y P2 A): una Opcion con «campo» abre ese Campo o esa Fecha dentro de la misma tarjeta
   («Otra respuesta…») con «Enviar» apagado mientras sus @checks fallen; ElegirVarias son filas con check y «Listo (N)», y
   su fila «otro» abre una Fecha dentro de la tarjeta. Las reglas @checks son las de A2UI: required, length, and, or, not. */
var UI_PROPS_ = {
  TarjetaAccion: { id: 1, component: 1, pregunta: 1, children: 1, variante: 1, resuelto: 1 },
  Opcion: { id: 1, component: 1, titulo: 1, detalle: 1, letra: 1, icono: 1, campo: 1, action: 1 },
  Campo: { id: 1, component: 1, etiqueta: 1, placeholder: 1, valor: 1, '@checks': 1 },
  Fecha: { id: 1, component: 1, etiqueta: 1, valor: 1, '@checks': 1 },
  ElegirVarias: { id: 1, component: 1, opciones: 1, valor: 1, otro: 1, otroTitulo: 1, boton: 1, action: 1, '@checks': 1 },
  TarjetaDatos: { id: 1, component: 1, titulo: 1, detalle: 1, totales: 1, children: 1, todo: 1, todoHecho: 1, nota: 1, mas: 1 },
  GrupoDatos: { id: 1, component: 1, seccion: 1, titulo: 1, detalle: 1, urgente: 1, children: 1, uso: 1, pide: 1 },
  FilaDato: { id: 1, component: 1, etiqueta: 1, valor: 1, detalle: 1, unidad: 1, cantidad: 1, boton: 1, action: 1 }
};
var UI_CHECKS_ = ['required', 'length', 'and', 'or', 'not'];
function uiEsRuta_(v) { return !!v && typeof v === 'object' && !Array.isArray(v) && typeof v['@path'] === 'string' && Object.keys(v).length === 1 && /^\/[\w/]{1,60}$/.test(v['@path']); }
/* Una condición de @checks bien escrita (solo las del catálogo). */
function uiCondOk_(c, hondo) {
  if (!c || typeof c !== 'object' || (hondo || 0) > 4) return false;
  var f = c['@call'], a = c.args || {}; if (UI_CHECKS_.indexOf(f) < 0) return false;
  if (f === 'and' || f === 'or') return Array.isArray(a.values) && a.values.length >= 1 && a.values.length <= 6 && a.values.every(function (x) { return uiCondOk_(x, (hondo || 0) + 1); });
  if (f === 'not') return uiCondOk_(a.value, (hondo || 0) + 1);
  if (!uiEsRuta_(a.value)) return false;
  if (f === 'length') return ['min', 'max'].every(function (k) { return a[k] == null || (typeof a[k] === 'number' && a[k] >= 0 && a[k] <= 4000); });
  return true;
}
function uiChecksOk_(L) {
  if (L == null) return true;
  return Array.isArray(L) && L.length <= 6 && L.every(function (x) { return x && typeof x.message === 'string' && x.message.length <= 80 && uiCondOk_(x.condition); });
}
/* Evalúa una condición con los valores ya resueltos (val(ruta) → valor). Las mismas reglas que SAUi en el cliente. */
function uiCond_(c, val) {
  var f = c['@call'], a = c.args || {};
  if (f === 'and') return a.values.every(function (x) { return uiCond_(x, val); });
  if (f === 'or') return a.values.some(function (x) { return uiCond_(x, val); });
  if (f === 'not') return !uiCond_(a.value, val);
  var v = val(a.value['@path']), n = Array.isArray(v) ? v.length : String(v == null ? '' : v).trim().length;
  if (f === 'required') return n > 0;
  return (a.min == null || n >= a.min) && (a.max == null || n <= a.max);
}
/* El primer mensaje de error de @checks, o '' si todas pasan. */
function uiChecar_(checks, val) {
  var L = checks || [];
  for (var i = 0; i < L.length; i++) if (!uiCond_(L[i].condition, val)) return L[i].message;
  return '';
}
function uiEventoOk_(ev, umOpcional) {
  if (!ev || UI_ACCIONES_.indexOf(ev.name) < 0) return 'acción fuera del catálogo: ' + String(ev && ev.name);
  if (!ev.context || typeof ev.context !== 'object' || Array.isArray(ev.context)) return 'context';
  var malCtx = Object.keys(ev.context).filter(function (k) { var v = ev.context[k]; return !(typeof v === 'string' || typeof v === 'number' || uiEsRuta_(v)); });
  if (malCtx.length) return 'context.' + malCtx[0];
  var um = ev.userMessage;
  if (um == null && umOpcional) return '';
  if (uiEsRuta_(um)) return '';
  if (typeof um !== 'string' || !um.trim() || um.length > UI_LIM_.userMessage) return 'userMessage';
  return '';
}
function uiValidar_(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'no es un objeto';
  if (s.version !== UI_VERSION_) return 'versión';
  var ks = Object.keys(s).filter(function (k) { return k !== 'version' && k !== 'createSurface'; }); if (ks.length) return 'campo de más: ' + ks[0];
  var c = s.createSurface; if (!c || typeof c !== 'object') return 'sin createSurface';
  var kc = Object.keys(c).filter(function (k) { return ['surfaceId', 'catalogId', 'components', 'dataModel'].indexOf(k) < 0; }); if (kc.length) return 'campo de más: ' + kc[0];
  if (!UI_SURFACE_RE_.test(String(c.surfaceId || ''))) return 'surfaceId';
  if (c.catalogId !== UI_CATALOGO_) return 'catálogo';
  try { if (JSON.stringify(s).length > 20000) return 'muy grande'; } catch (e) { return 'no se puede escribir'; }
  var dm = c.dataModel; if (dm != null && (typeof dm !== 'object' || Array.isArray(dm))) return 'dataModel';
  if (dm && dm.texto != null && (typeof dm.texto !== 'string' || dm.texto.length > UI_LIM_.texto)) return 'texto';
  var L = c.components; if (!Array.isArray(L) || !L.length) return 'sin componentes';
  var por = {};
  for (var i = 0; i < L.length; i++) {
    var x = L[i]; if (!x || typeof x !== 'object') return 'componente';
    if (typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || por[x.id]) return 'id repetido o vacío';
    var P = UI_PROPS_[x.component]; if (!P) return 'fuera del catálogo: ' + String(x.component);
    var mal = Object.keys(x).filter(function (k) { return !P[k]; }); if (mal.length) return 'campo fuera del catálogo: ' + x.component + '.' + mal[0];
    por[x.id] = x;
  }
  if (por.root && por.root.component === 'TarjetaDatos') return uiValidarDatos_(L, por, dm || {});
  var root = por.root; if (!root || root.component !== 'TarjetaAccion') return 'sin raíz TarjetaAccion';
  if (root.pregunta != null && (typeof root.pregunta !== 'string' || root.pregunta.length > UI_LIM_.pregunta)) return 'pregunta';
  if (root.variante != null && ['lista', 'pildoras'].indexOf(root.variante) < 0) return 'variante';
  if (root.resuelto != null && typeof root.resuelto !== 'string' && !uiEsRuta_(root.resuelto)) return 'resuelto';
  var h = root.children; if (!Array.isArray(h) || !h.length) return 'sin opciones';
  var usados = { root: 1 };
  var campoDe = function (id, tipos) {   // un Campo o una Fecha que usa una sola fila
    var f = por[id]; if (!f || tipos.indexOf(f.component) < 0 || usados[id]) return 'campo ' + id;
    usados[id] = 1;
    if (f.etiqueta != null && (typeof f.etiqueta !== 'string' || f.etiqueta.length > 60)) return 'etiqueta';
    if (f.placeholder != null && (typeof f.placeholder !== 'string' || f.placeholder.length > 80)) return 'placeholder';
    if (!uiEsRuta_(f.valor)) return 'valor del campo';
    if (!uiChecksOk_(f['@checks'])) return '@checks del campo';
    return '';
  };
  if (h.length === 1 && por[h[0]] && por[h[0]].component === 'ElegirVarias') {
    var v = por[h[0]]; usados[v.id] = 1;
    if (!Array.isArray(v.opciones) || v.opciones.length < UI_LIM_.opcionesMin || v.opciones.length > 10) return 'ElegirVarias: de 2 a 10 opciones';
    for (var q = 0; q < v.opciones.length; q++) {
      var vo = v.opciones[q];
      if (!vo || typeof vo.valor !== 'string' || !vo.valor || vo.valor.length > 60 || typeof vo.titulo !== 'string' || !vo.titulo.trim() || vo.titulo.length > UI_LIM_.titulo) return 'ElegirVarias: opción ' + (q + 1);
      if (vo.detalle != null && (typeof vo.detalle !== 'string' || vo.detalle.length > UI_LIM_.detalle)) return 'ElegirVarias: detalle ' + (q + 1);
    }
    if (!uiEsRuta_(v.valor)) return 'ElegirVarias: valor';
    if (v.otro != null) { var e0 = campoDe(v.otro, ['Fecha', 'Campo']); if (e0) return e0; }
    if (v.otroTitulo != null && (typeof v.otroTitulo !== 'string' || v.otroTitulo.length > 40)) return 'otroTitulo';
    if (v.boton != null && (typeof v.boton !== 'string' || v.boton.length > 20)) return 'boton';
    if (!uiChecksOk_(v['@checks'])) return '@checks';
    if (!v.action || Object.keys(v.action).length !== 1) return 'acción de ElegirVarias';
    var ee = uiEventoOk_(v.action.event, true); if (ee) return ee;
  } else {
    if (h.length < UI_LIM_.opcionesMin || h.length > UI_LIM_.opcionesMax) return 'de 2 a 5 opciones';
    for (var j = 0; j < h.length; j++) {
      var o = por[h[j]]; if (!o || o.component !== 'Opcion' || usados[h[j]]) return 'opción ' + (j + 1);
      usados[h[j]] = 1;
      if (typeof o.titulo !== 'string' || !o.titulo.trim() || o.titulo.length > UI_LIM_.titulo) return 'título de la opción ' + (j + 1);
      if (o.detalle != null && (typeof o.detalle !== 'string' || o.detalle.length > UI_LIM_.detalle)) return 'detalle de la opción ' + (j + 1);
      if (o.letra != null && (typeof o.letra !== 'string' || o.letra.length > 2)) return 'letra';
      if (o.icono != null && UI_ICONOS_.indexOf(o.icono) < 0) return 'ícono';
      if (o.campo != null) { var e1 = campoDe(o.campo, ['Campo', 'Fecha']); if (e1) return e1; }
      if (!o.action || Object.keys(o.action).length !== 1) return 'acción de la opción ' + (j + 1);
      var eo = uiEventoOk_(o.action.event, false); if (eo) return eo + ' (opción ' + (j + 1) + ')';
    }
  }
  if (L.some(function (x) { return !usados[x.id]; })) return 'componente suelto';
  return '';
}
/* La Tarjeta de datos (T0): raíz TarjetaDatos → GrupoDatos → FilaDato. Una fila solo se lee, o lleva «boton» y su acción
   dato.marcar con { fuente, fila }. El estado vive en los datos: hechos { idDeFila: cuándo } y fijas { idDeFila: 1 } (ya no
   se tocan). '' o el primer problema. */
var UI_USO_ = { niveles: ['bien', 'medio', 'alto'], meses: ['bien', 'tarde', 'sin'] };
function uiUsoOk_(u, txt) {
  if (u == null) return true;
  return typeof u === 'object' && Object.keys(u).every(function (k) { return ['pct', 'nivel', 'texto', 'detalle', 'hecho', 'meses'].indexOf(k) >= 0; }) && typeof u.pct === 'number' && u.pct >= 0 && u.pct <= 999 &&
    UI_USO_.niveles.indexOf(u.nivel) >= 0 && txt(u.texto, UI_LIM_.valor, true) && txt(u.detalle, UI_LIM_.detalle) && txt(u.hecho, UI_LIM_.detalle) && (u.meses == null || (Array.isArray(u.meses) && u.meses.length <= 3 && u.meses.every(function (m) { return UI_USO_.meses.indexOf(m) >= 0; })));
}
function uiPideOk_(p, txt) {
  if (p == null) return true;
  return typeof p === 'object' && Object.keys(p).every(function (k) { return ['texto', 'boton', 'fuente', 'grupo', 'nombre', 'campos'].indexOf(k) >= 0; }) && txt(p.texto, UI_LIM_.valor, true) && txt(p.boton, 20, true) && txt(p.fuente, 40, true) && txt(p.grupo, 200, true) && txt(p.nombre, UI_LIM_.valor) &&
    Array.isArray(p.campos) && p.campos.length >= 1 && p.campos.length <= 2 && p.campos.every(function (c) { return c && Object.keys(c).length === 2 && /^[a-z]{1,12}$/.test(c.id) && ['fuente', 'grupo'].indexOf(c.id) < 0 && txt(c.etiqueta, UI_LIM_.valor, true); });
}
function uiValidarDatos_(L, por, dm) {
  var r = por.root, usados = { root: 1 }, filas = 0;
  var txt = function (v, max, falta) { return v == null ? !falta : typeof v === 'string' && v.length <= max && (!falta || !!v.trim()); };
  if (!txt(r.titulo, UI_LIM_.titulo, true) || !txt(r.detalle, UI_LIM_.detalle) || !txt(r.todo, UI_LIM_.valor) || !txt(r.todoHecho, UI_LIM_.valor) || !txt(r.nota, UI_LIM_.detalle)) return 'título de la tarjeta de datos';
  if (r.mas != null && !(typeof r.mas === 'object' && Object.keys(r.mas).length === 2 && txt(r.mas.texto, UI_LIM_.valor, true) && txt(r.mas.pide, UI_LIM_.titulo, true))) return 'el enlace del final (mas)';
  if (r.totales != null && !(Array.isArray(r.totales) && r.totales.length <= 3 && r.totales.every(function (x) { return x && Object.keys(x).length === 2 && txt(x.etiqueta, UI_LIM_.valor, true) && txt(x.unidad, 8, true); }))) return 'totales';
  if (!Array.isArray(r.children) || !r.children.length || r.children.length > UI_LIM_.grupos) return 'de 1 a ' + UI_LIM_.grupos + ' grupos';
  for (var i = 0; i < r.children.length; i++) {
    var g = por[r.children[i]]; if (!g || g.component !== 'GrupoDatos' || usados[g.id]) return 'grupo ' + (i + 1);
    usados[g.id] = 1;
    if (!txt(g.seccion, UI_LIM_.valor) || !txt(g.titulo, UI_LIM_.titulo) || !txt(g.detalle, UI_LIM_.detalle) || (g.urgente != null && typeof g.urgente !== 'boolean')) return 'textos del grupo ' + (i + 1);
    if (!uiUsoOk_(g.uso, txt)) return 'la franja (uso) del grupo ' + (i + 1);
    if (!uiPideOk_(g.pide, txt)) return 'lo que se escribe (pide) del grupo ' + (i + 1);
    if (!Array.isArray(g.children)) return 'filas del grupo ' + (i + 1);
    for (var j = 0; j < g.children.length; j++) {
      var f = por[g.children[j]]; if (!f || f.component !== 'FilaDato' || usados[f.id]) return 'fila ' + (j + 1) + ' del grupo ' + (i + 1);
      usados[f.id] = 1; filas++;
      if (!txt(f.etiqueta, UI_LIM_.titulo, true) || !txt(f.valor, UI_LIM_.valor, true) || !txt(f.detalle, UI_LIM_.detalle) || !txt(f.unidad, 8) || !txt(f.boton, 20)) return 'textos de la fila ' + f.id;
      if (f.cantidad != null && (typeof f.cantidad !== 'number' || !isFinite(f.cantidad))) return 'cantidad de la fila ' + f.id;
      if (!f.boton !== !f.action) return 'la fila ' + f.id + ' lleva botón y acción, o ninguno';
      if (f.action) {
        var ev = Object.keys(f.action).length === 1 && f.action.event, e = uiEventoOk_(ev, false); if (e) return e + ' (fila ' + f.id + ')';
        if (ev.name !== 'dato.marcar' || !txt(ev.context.fuente, 40, true) || !txt(ev.context.fila, 200, true)) return 'acción de la fila ' + f.id;
      }
    }
  }
  if (!filas || filas > UI_LIM_.filas) return 'de 1 a ' + UI_LIM_.filas + ' filas';
  if (['hechos', 'fijas'].some(function (k) { return dm[k] != null && (typeof dm[k] !== 'object' || Array.isArray(dm[k])); })) return 'estado de las filas';
  return L.some(function (x) { return !usados[x.id]; }) ? 'componente suelto' : '';
}
/* La celda «ui» (texto) → la superficie, o null si no es válida. */
function uiParse_(celda) {
  if (!celda) return null;
  var s = celda; if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { return null; } }
  return uiValidar_(s) ? null : s;
}
/* Lo que hay que saber de una superficie, con los datos ya resueltos: { surfaceId, pregunta, variante, texto, resuelto,
   datos, opciones: [{ id, n, titulo, detalle, letra, icono, campo: { id, tipo, etiqueta, placeholder, ruta, checks } | null,
   accion: { name, context, userMessage } }], tabla: { … } | null (la Tarjeta de datos, uiLeerDatos_), varias: { id, opciones, ruta, otro, otroTitulo, boton, checks, accion } | null }.
   null si no es válida. */
function uiLeer_(s) {
  s = uiParse_(s); if (!s) return null;
  var c = s.createSurface, por = {}, dm = c.dataModel || {};
  c.components.forEach(function (x) { por[x.id] = x; });
  var val = function (v) { return uiEsRuta_(v) ? uiRuta_(dm, v['@path']) : v; };
  var campo = function (id) { var f = id ? por[id] : null; return f ? { id: f.id, tipo: f.component, etiqueta: f.etiqueta || '', placeholder: f.placeholder || '', ruta: f.valor['@path'], checks: f['@checks'] || [] } : null; };
  var r = por.root;
  if (r.component === 'TarjetaDatos') return { surfaceId: c.surfaceId, pregunta: '', variante: 'datos', texto: String(dm.texto || ''), resuelto: '', datos: dm, opciones: [], varias: null, tabla: uiLeerDatos_(por, dm) };
  var v0 = r.children.length === 1 && por[r.children[0]].component === 'ElegirVarias' ? por[r.children[0]] : null;
  var out = { surfaceId: c.surfaceId, pregunta: r.pregunta || '', variante: r.variante || 'lista', texto: String(dm.texto || ''), resuelto: String(val(r.resuelto) || ''), datos: dm, opciones: [], varias: null, tabla: null };
  if (v0) {
    out.varias = { id: v0.id, opciones: v0.opciones, ruta: v0.valor['@path'], otro: campo(v0.otro), otroTitulo: v0.otroTitulo || '', boton: v0.boton || 'Listo', checks: v0['@checks'] || [],
      accion: { name: v0.action.event.name, context: v0.action.event.context, userMessage: v0.action.event.userMessage || null } };
    return out;
  }
  out.opciones = r.children.map(function (id, i) { var o = por[id], ev = o.action.event;
    return { id: id, n: i + 1, titulo: o.titulo, detalle: o.detalle || '', letra: o.letra || '', icono: o.icono || '', campo: campo(o.campo), accion: { name: ev.name, context: ev.context, userMessage: ev.userMessage } }; });
  return out;
}
/* { titulo, detalle, totales, todo, todoHecho, grupos: [{ seccion, titulo, detalle, urgente, filas: [{ id, etiqueta, valor,
   detalle, unidad, cantidad, boton, fuente, fila, hecho (cuándo se marcó o ''), fija }] }] }. La misma forma en js/sa-ui.js. */
function uiLeerDatos_(por, dm) {
  var r = por.root, hechos = dm.hechos || {}, fijas = dm.fijas || {};
  return { titulo: r.titulo, detalle: r.detalle || '', totales: r.totales || [], todo: r.todo || '', todoHecho: r.todoHecho || '', nota: r.nota || '', mas: r.mas || null,
    grupos: r.children.map(function (id) { var g = por[id]; return { seccion: g.seccion || '', titulo: g.titulo || '', detalle: g.detalle || '', urgente: !!g.urgente, uso: g.uso || null, pide: g.pide || null,
      filas: g.children.map(function (k) { var f = por[k], cx = f.action ? f.action.event.context : {}; return { id: f.id, etiqueta: f.etiqueta, valor: f.valor, detalle: f.detalle || '', unidad: f.unidad || '', cantidad: f.cantidad == null ? null : f.cantidad,
        boton: f.boton || '', fuente: cx.fuente || '', fila: cx.fila || '', hecho: String(hechos[f.id] || ''), fija: !!fijas[f.id] }; }) }; }) };
}
function uiRuta_(obj, ruta) {
  var p = String(ruta || '').split('/').filter(Boolean), x = obj;
  for (var i = 0; i < p.length; i++) { if (x == null || typeof x !== 'object') return undefined; x = x[p[i]]; }
  return x;
}
/* updateDataModel sobre la misma superficie (una copia): cambios = { resuelto, estado, … } en la raíz del dataModel. */
function uiActualizar_(s, cambios) {
  s = uiParse_(s); if (!s) return null;
  var n = JSON.parse(JSON.stringify(s)); n.createSurface.dataModel = Object.assign({}, n.createSurface.dataModel || {}, cambios || {});
  return n;
}
/* «Resuelto por Ana · B» (Juan, P3 A): la misma línea en el Hub, el chat, Pendientes y WhatsApp. */
function uiResueltoTxt_(quien, opcion) {
  opcion = String(opcion || '');
  return 'Resuelto por ' + (quien || 'el equipo') + (opcion === 'otra' ? ' · otra respuesta' : opcion && opcion !== '—' ? ' · ' + opcion : '');
}
/* El servidor vuelve a revisar lo que se escribió en un campo (las mismas @checks de la tarjeta): '' o el mensaje. */
function uiRevisarCampos_(l, a) {
  if (!l || !a) return '';
  var op = l.opciones.filter(function (o) { return o.id === a.sourceComponentId; })[0];
  var campos = [], ev = null;
  if (op && op.campo) { campos.push({ ruta: op.campo.ruta, checks: op.campo.checks }); ev = op.accion; }
  if (l.varias && l.varias.id === a.sourceComponentId) { campos.push({ ruta: l.varias.ruta, checks: l.varias.checks }); if (l.varias.otro) campos.push({ ruta: l.varias.otro.ruta, checks: l.varias.otro.checks }); ev = l.varias.accion; }
  if (!ev) return '';
  /* El valor de cada ruta: el de la llave del context que la enlaza en la tarjeta. */
  var deRuta = {}; Object.keys(ev.context || {}).forEach(function (k) { var v = ev.context[k]; if (uiEsRuta_(v)) deRuta[v['@path']] = a.context[k]; });
  if (uiEsRuta_(ev.userMessage)) deRuta[ev.userMessage['@path']] = deRuta[ev.userMessage['@path']] != null ? deRuta[ev.userMessage['@path']] : a.userMessage;
  var val = function (r) { return deRuta[r]; };
  for (var i = 0; i < campos.length; i++) { var e = uiChecar_(campos[i].checks, val); if (e) return e; }
  return '';
}
/* Una acción que llega de una pantalla: solo lo que el contrato permite (nada más pasa). null si no sirve. */
function uiAccionLimpia_(a) {
  if (!a || typeof a !== 'object') return null;
  var name = String(a.name || ''), sid = String(a.surfaceId || ''), comp = String(a.sourceComponentId || ''), um = String(a.userMessage || '').trim();
  if (UI_ACCIONES_.indexOf(name) < 0 || !UI_SURFACE_RE_.test(sid) || !/^[\w-]{1,40}$/.test(comp)) return null;
  if (!um || um.length > UI_LIM_.texto) return null;
  var ctx = {}, c0 = a.context && typeof a.context === 'object' && !Array.isArray(a.context) ? a.context : {};
  Object.keys(c0).slice(0, 8).forEach(function (k) {
    var v = c0[k]; if (!/^[\w]{1,24}$/.test(k)) return;
    if (typeof v === 'number') ctx[k] = v;
    else if (typeof v === 'string') ctx[k] = v.slice(0, 3000);
    else if (Array.isArray(v)) ctx[k] = v.filter(function (x) { return typeof x === 'string'; }).slice(0, UI_LIM_.filas).map(function (x) { return x.slice(0, 200); });
  });
  return { name: name, surfaceId: sid, sourceComponentId: comp, timestamp: String(a.timestamp || new Date().toISOString()).slice(0, 40), context: ctx, userMessage: um };
}

/* ── El punto único de las respuestas (acción «uiAccion» del Hub: { accion, canal: 'app' | 'hub' }) ──────────────────
   La sesión decide quién es. Devuelve lo mismo que el camino de siempre de cada una: opEnviar ({ ok, yo, alma, … }) para el
   chat y la Decisión del equipo, pendienteResponder ({ ok, a, respuesta }) para Pendientes. */
function uiAccion_(ses, b) {
  b = b || {};
  var a = uiAccionLimpia_(b.accion); if (!a) return { ok: false, error: 'Esa opción ya no se puede usar.' };
  var canal = { app: 'app', calle: 'calle' }[String(b.canal || '')] || 'hub';
  if (a.name === 'pendiente.responder') return pendResponderAnotado_(ses, { id: a.context.id, texto: a.userMessage, canal: canal, accion: a });
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var ra = uiAccionDe_(adm, a, canal);
  return typeof chatConZona_ === 'function' ? chatConZona_(ra, adm) : ra;   // como lo escrito: ya para la pantalla y con su resumen de pasos (Decisión 147)
}
/* Lo mismo con la persona ya sabida (la sesión o el Modo calle). */
function uiAccionDe_(adm, a, canal) {
  if (a.name === 'decision.elegir' || a.name === 'decision.otra') return decisionDesdeAccion_(adm, a, canal);   // decisiones.js
  if (a.name === 'dato.escribir') return datoEscribir_(adm, a);   // tarjetadatos.js: igual que marcar
  if (a.name === 'dato.marcar') return datoMarcar_(adm, a);   // tarjetadatos.js: no pasa por el agente ni deja un mensaje
  if (a.name !== 'chat.elegir') return { ok: false, error: 'Esa opción ya no se puede usar.' };
  /* La opción exacta: la de la superficie guardada (no la que manda la pantalla); si ya no está, lo que se tocó. */
  var l = uiLeer_(uiDelMensaje_(adm.email, a.surfaceId)), op = l ? l.opciones.filter(function (o) { return o.id === a.sourceComponentId; })[0] : null;
  var mal = uiRevisarCampos_(l, a); if (mal) return { ok: false, error: mal };
  var texto = op && typeof op.accion.userMessage === 'string' ? op.accion.userMessage : a.userMessage, nota = '';
  if (op) nota = 'Tocó la opción ' + op.n + ' («' + op.titulo + '») de las que le diste' + (l.pregunta ? ' a «' + l.pregunta + '»' : '') + ': ' +
    l.opciones.map(function (o) { return o.n + '. ' + o.titulo; }).join(' · ') + '. Atiende su elección como respuesta a esa pregunta.';
  else if (l && l.varias && l.varias.id === a.sourceComponentId) nota = 'Marcó varias de las opciones que le diste' + (l.pregunta ? ' a «' + l.pregunta + '»' : '') + ': «' + a.userMessage + '». Atiende su elección como respuesta a esa pregunta.';
  /* La opción la escribió Alma: para Los 4 no es una página ni un paso de Juan. Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
  CUATRO_SUYO_TURNO_ = ''; if (canal === 'calle') AGENTE_APP_ = true;   // Modo calle: viene de la app de Alma (como chatEnviar_)
  try { return opProcesar_(adm, texto, canal, [], nota); } finally { CUATRO_SUYO_TURNO_ = null; if (canal === 'calle') AGENTE_APP_ = false; }
}
/* La superficie guardada de un mensaje del chat («chat:<id>»), de las últimas filas de esa persona (una fila de antes de
   la columna «ui» se convierte igual que al leer el chat, uiConSuperficie_). */
function uiDelMensaje_(email, surfaceId) {
  var m = String(surfaceId || '').match(/^chat:(op\d+)$/); if (!m) return null;
  var f = opFilas_(email, 120).filter(function (x) { return x.id === m[1]; })[0];
  return f ? uiConSuperficie_([f])[0].ui || null : null;
}
/* Al leer el chat: los mensajes de Alma de antes de la columna «ui» reciben su superficie aquí, con el mismo conversor. Así
   ninguna pantalla vuelve a leer [[opciones]] ni viñetas (solo lo que se dice en una llamada y aún no llega al Hub). */
function uiConSuperficie_(mensajes) {
  if (typeof datosAlDia_ === 'function') { try { mensajes = datosAlDia_(mensajes); } catch (e) { console.error('datosAlDia_: ' + e); } }   // las Tarjetas de datos, con lo marcado hasta ahora en cualquier pantalla (tarjetadatos.js)
  return (mensajes || []).map(function (m) {
    if (!m || m.de !== 'alma' || m.ui || !m.id) return m;
    var s = null; try { s = uiDeTexto_(m.texto, 'chat:' + m.id).superficie; } catch (e) {}
    return s ? Object.assign({}, m, { ui: s }) : m;
  });
}
/* La pregunta con opciones de un mensaje del chat (Pregunta sin responder, chat.js): de su superficie; sin ella (filas de
   antes), del texto. Nunca una Decisión del equipo (tiene su propia tarjeta y la resuelve cualquiera del equipo). */
function uiPreguntaDe_(m) {
  if (m && m.ui) {
    var l = uiLeer_(m.ui); if (!l || l.tabla || /^dec:/.test(l.surfaceId)) return null;
    return { pregunta: l.pregunta, opciones: l.opciones.map(function (o) { return o.titulo; }) };
  }
  if (!m || uiDecisionVieja_(m.texto)) return null;
  return chatOpciones_(m.texto);
}

/* ── Pendientes (T3): la pregunta de una tarjeta como superficie «pend:<id>». ── */
function uiPendiente_(id, pregunta, titulos) {
  var lista = (titulos || []).map(function (t) { return String(t || '').trim(); }).filter(Boolean).slice(0, UI_LIM_.opcionesMax);
  if (lista.length < UI_LIM_.opcionesMin || !id) return null;
  var s = uiTarjeta_('pend:' + String(id).slice(0, 150), { pregunta: pregunta,
    opciones: lista.map(function (t, i) { var o = uiOpcion_(t) || { titulo: t }; return { titulo: o.titulo, detalle: o.detalle, name: 'pendiente.responder', context: { id: String(id), opcion: i + 1, titulo: uiCorta_(t, UI_LIM_.titulo) }, userMessage: t }; }) });
  return uiValidar_(s) ? null : s;
}
/* La nota para quien preguntó: la opción exacta y las demás, para que no haya que adivinar. '' si la acción no es de ahí. */
function uiNotaPendiente_(a, id) {
  if (!a || a.name !== 'pendiente.responder' || String(a.context.id) !== String(id)) return '';
  return '\nEligió con un toque la opción ' + (a.context.opcion || '?') + ': «' + String(a.context.titulo || a.userMessage) + '».';
}

/* ── Voz (T5, Modo calle) ─────────────────────────────────────────────────────────────────────────────────────────────
   uiAVoz_: la superficie en una frase para el oído («¿Lo pido? La A, mándalo. La B, agregar algo. O la C, no lo envíes.»),
   sin markdown, enlaces ni etiquetas. uiDeVoz_: lo que Juan dijo («la B», «la segunda», «opción 2», «la de mándalo» o el
   título) → la misma action que tocar esa opción; cualquier otra frase (un pedido nuevo) → null. Sin la IA. */
function uiVozLimpia_(t) {
  return String(t || '').replace(/\[\[[\s\S]*?\]\]/g, ' ').replace(/https?:\/\/\S+/g, '').replace(/\*\*|__|[*`~|#>]/g, '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
}
function uiAVoz_(s) {
  var l = uiLeer_(s); if (!l || l.resuelto || l.tabla) return '';   // una Tarjeta de datos no se lee en voz alta: se dice la frase de Alma
  var ops = l.varias ? l.varias.opciones.map(function (x) { return { titulo: x.titulo }; }) : l.opciones.filter(function (o) { return !o.campo; });
  var p = uiVozLimpia_(l.pregunta), n = ops.length; if (!n) return p;
  var partes = ops.map(function (o, i) { var t = uiVozLimpia_(o.titulo).replace(/[.!?…]+$/, ''); return (i === n - 1 ? 'O la ' : 'La ') + (o.letra || UI_LETRAS_[i]) + ', ' + t.charAt(0).toLowerCase() + t.slice(1) + '.'; });
  return ((p ? p.replace(/[:\s]+$/, '') + (/[?.!…]$/.test(p) ? ' ' : '. ') : '') + partes.join(' ')).trim();
}
var UI_ORDINAL_ = { primera: 1, primero: 1, uno: 1, una: 1, '1': 1, segunda: 2, segundo: 2, dos: 2, '2': 2, tercera: 3, tercero: 3, tres: 3, '3': 3, cuarta: 4, cuarto: 4, cuatro: 4, '4': 4, quinta: 5, quinto: 5, cinco: 5, '5': 5 };
function uiVozNorm_(t) {
  return String(t || '').replace(/\(nota de la app:[^)]*\)/gi, ' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function uiDeVoz_(frase, s) {
  var l = uiLeer_(s); if (!l || l.resuelto || l.varias) return null;   // elegir varias o escribir: en la pantalla
  var t = uiVozNorm_(frase).replace(/^(oye |alma )+/, '').replace(/ (por favor|porfa|gracias)$/, '').trim();
  if (!t || t.split(' ').length > 8) return null;
  var n = 0, m;
  var sin = t.replace(/^(elijo|escojo|quiero|prefiero|me quedo con|ponle|marca|va|vamos con)\s+/, '').replace(/^(la|el|lo)\s+/, '').replace(/^(opcion|numero|letra)\s+/, '').trim();
  if ((m = sin.match(/^([a-e])$/)) && (sin !== t || /^[b-e]$/.test(t))) n = UI_LETRAS_.indexOf(m[1].toUpperCase()) + 1;   // «la B», «opción c»; una «a» suelta no cuenta
  else if (UI_ORDINAL_[sin]) n = UI_ORDINAL_[sin];
  else if (/^ultim[ao]$/.test(sin)) n = l.opciones.length;
  else {
    var titulo = sin.replace(/^(de|que dice)\s+/, '');
    var iguales = l.opciones.filter(function (o) { return uiVozNorm_(o.titulo) === titulo || uiVozNorm_(o.titulo) === t; });
    if (iguales.length === 1) n = iguales[0].n;
    /* Si no nombró ninguna: «vale», «sí, está bien» o «la que recomiendas» a una pregunta con una opción marcada «recomendada»
       es esa (Juan, 18-dic-2026, #1948: en conferencia cada «vale» volvía a traer la misma pregunta). El título va primero
       («sí» elige la opción «Sí»). Sin una sola marcada, no adivina; solo en las preguntas del chat (chat.elegir: la
       elección va al agente como respuesta), nunca en una Decisión del equipo. El sí suelto es repregAfirma_ (repregunta.js). */
    if (!n && ((typeof repregAfirma_ === 'function' && repregAfirma_(frase)) || /^(?:la |lo )?(?:que )?recomienda(?:s|da)?$/.test(sin))) {
      var rec = l.opciones.filter(function (o) { return o.accion.name === 'chat.elegir' && /recomendad/i.test(o.titulo + ' ' + (o.detalle || '')); });
      if (rec.length === 1) n = rec[0].n;
    }
  }
  var op = l.opciones[n - 1]; if (!op || op.campo) return null;
  return { name: op.accion.name, surfaceId: l.surfaceId, sourceComponentId: op.id, timestamp: new Date().toISOString(), context: op.accion.context, userMessage: op.accion.userMessage };
}
/* Modo calle (calle.js): si lo que dijo elige una opción de la última pregunta de Alma en su chat (sin respuesta suya
   después y de los últimos 30 min), la respuesta de esa acción; si no, null y sigue el camino de siempre. */
var UI_VOZ_VIGENTE_MS_ = 30 * 60000;
function uiCalleAccion_(adm, dicho) {
  var filas = opFilas_(adm.email, 6), ult = filas[filas.length - 1];
  if (!ult || ult.de !== 'alma' || !ult.ui || Date.now() - (Date.parse(ult.ts) || 0) > UI_VOZ_VIGENTE_MS_) return null;
  var a = uiDeVoz_(dicho, ult.ui); if (!a) return null;
  return uiAccionDe_(adm, a, 'calle');
}

/* ── WhatsApp (T2) ────────────────────────────────────────────────────────────────────────────────────────────────────
   uiFormaWa_ decide la forma (P4 de Juan, «A cuando son urgentes o cuando solo es una, C cuando es más de una»):
   · hasta 3 opciones: botones de respuesta, como siempre;
   · de 4 a 10, si la pregunta es urgente (nivel 1 de la lista fija de Urgencia, jornada.js) o es la única pregunta que esa
     persona tiene pendiente: la lista interactiva de WhatsApp («lista»);
   · de 4 a 10, si esa persona tiene más de una pregunta pendiente y ninguna es urgente: 3 botones con las opciones
     principales y «Ver todas» con el enlace al Hub dentro del texto («botones_enlace»; Meta no deja botones de respuesta y
     botón de enlace en el mismo mensaje);
   · más de 10, sin enlace o fuera de las 24 h: texto numerado y quien llama hace lo de siempre (plantilla y enlace).
   uiAWhatsApp_(s, o) arma el mensaje: { tipo, cuerpo, botones: [{ id, titulo }], filas: [{ id, titulo, detalle }] }.
   o = { cuerpo, sin: [acciones que no van por WhatsApp, p. ej. decision.otra, que allá es «responde a este mensaje»],
   ventana (false: pasaron las 24 h), urgente, pendientes (cuántas preguntas tiene esa persona por contestar), enlace }.
   Lo que pide escribir o elegir varias (Campo, Fecha, ElegirVarias) no va en botones: allá se responde citando el mensaje.
   El id de cada opción: «dec:<id>:<letra>» para la Decisión del equipo (el mismo de antes: los botones ya enviados siguen
   sirviendo) y «ui|<surfaceId>|<componente>» para lo demás (uiDeWhatsApp_ lo lee; nada se adivina por el título). */
function uiFormaWa_(n, o) {
  o = o || {};
  if (o.ventana === false || n < 1) return 'texto';
  if (n <= UI_WA_.botones) return 'botones';
  if (n > UI_WA_.filas) return 'texto';
  if (o.urgente || !(Number(o.pendientes) > 1)) return 'lista';
  return o.enlace ? 'botones_enlace' : 'texto';
}
function uiIdWa_(l, o) {
  if (o.accion.name === 'decision.elegir') return 'dec:' + o.accion.context.id + ':' + o.accion.context.letra;
  return ('ui|' + l.surfaceId + '|' + o.id).slice(0, UI_WA_.idMax);
}
function uiDeWhatsApp_(id) {
  var m = String(id || '').match(/^ui\|((?:chat|dec|pend):[\w.:@-]{1,160})\|([\w-]{1,40})$/);
  return m ? { surfaceId: m[1], componentId: m[2] } : null;
}
function uiAWhatsApp_(s, o) {
  o = o || {};
  var l = uiLeer_(s); if (!l || l.tabla) return null;   // la Tarjeta de datos va en texto (datosTexto_)
  var sin = o.sin || [], ops = l.opciones.filter(function (x) { return !x.campo && sin.indexOf(x.accion.name) < 0; });
  var cuerpo = String(o.cuerpo || [l.texto, l.pregunta && l.texto.indexOf(l.pregunta) < 0 ? l.pregunta : ''].filter(Boolean).join('\n\n')).slice(0, 1024);
  var boton = function (x) { return { id: uiIdWa_(l, x), titulo: uiCorta_(x.titulo, UI_WA_.boton) }; };
  var forma = l.resuelto ? 'texto' : uiFormaWa_(ops.length, o);
  if (forma === 'botones') return { tipo: 'botones', cuerpo: cuerpo, botones: ops.map(boton) };
  if (forma === 'lista') return { tipo: 'lista', cuerpo: cuerpo, boton: 'Ver opciones', filas: ops.map(function (x) { var f = { id: uiIdWa_(l, x), titulo: uiCorta_(x.titulo, UI_WA_.fila) }; if (x.detalle) f.detalle = uiCorta_(x.detalle, UI_WA_.detalle); return f; }) };
  if (forma === 'botones_enlace') return { tipo: 'botones', enlace: true, cuerpo: (cuerpo + '\n\nVer todas: ' + o.enlace).slice(0, 1024), botones: ops.slice(0, UI_WA_.botones).map(boton) };
  if (l.resuelto) return { tipo: 'texto', cuerpo: l.resuelto + '.' };
  return { tipo: 'texto', cuerpo: cuerpo + '\n\n' + ops.map(function (x) { return (x.letra || x.n) + ') ' + x.titulo; }).join('\n') };
}
/* Mensaje de lista de Meta (de 4 a 10 filas). Devuelve { ok, id } como waBotones_ (decisiones.js). */
function waLista_(wa, cuerpo, boton, filas) {
  cuerpo = acortarEnTexto_(String(cuerpo), 'whatsapp');
  var W = waCfg_(); if (!W.token || !W.phoneId) return { ok: false, error: 'falta WA_TOKEN o WA_PHONE_ID' };
  var payload = { messaging_product: 'whatsapp', to: wa, type: 'interactive', interactive: { type: 'list', body: { text: String(cuerpo).slice(0, 1024) },
    action: { button: String(boton || 'Ver opciones').slice(0, 20), sections: [{ title: 'Opciones', rows: filas.slice(0, UI_WA_.filas).map(function (f) {
      var r = { id: String(f.id).slice(0, UI_WA_.idMax), title: String(f.titulo).slice(0, UI_WA_.fila) }; if (f.detalle) r.description = String(f.detalle).slice(0, UI_WA_.detalle); return r; }) }] } } };
  var r = uf_('https://graph.facebook.com/v21.0/' + W.phoneId + '/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + W.token }, payload: JSON.stringify(payload) });
  var j = {}; try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
  if (r.getResponseCode() >= 300) { console.error('waLista_ ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300)); return { ok: false, error: (j.error && j.error.message) || 'HTTP ' + r.getResponseCode() }; }
  return { ok: true, id: s_(j.messages && j.messages[0] && j.messages[0].id) };
}
/* Manda lo que armó uiAWhatsApp_ (botones o lista). El texto lo manda quien llama, con sus reglas de siempre. */
function uiEnviarWa_(wa, w) {
  if (!w) return { ok: false, error: 'sin superficie' };
  if (w.tipo === 'botones') return waBotones_(wa, w.cuerpo, w.botones);   // decisiones.js
  if (w.tipo === 'lista') return waLista_(wa, w.cuerpo, w.boton, w.filas);
  return { ok: false, error: 'texto' };
}
/* Webhook (Código.js, waEntrante_): un botón o una fila de lista con id «ui|…». Ya no se pierde el id: la opción sale de la
   superficie guardada (el título completo, no el recorte de 20 o 24 letras de WhatsApp). Hoy solo el chat de un
   administrador manda superficies «chat:» por WhatsApp: su elección entra a Alma como su respuesta (decAlAgente_, la cola
   de su chat operativo). true = atendido. */
function uiWaEntrante_(m, wa) {
  var i = m && m.type === 'interactive' && m.interactive ? m.interactive.button_reply || m.interactive.list_reply : null;
  var x = uiDeWhatsApp_(i && i.id); if (!x) return false;
  var adm = null; try { adm = adminPorTel_(wa); } catch (e) {}
  var texto = s_(i.title);
  if (adm && /^chat:/.test(x.surfaceId)) {
    var l = uiLeer_(uiDelMensaje_(adm.email, x.surfaceId)), op = l ? l.opciones.filter(function (o) { return o.id === x.componentId; })[0] : null;
    if (op) texto = op.accion.userMessage;
  }
  if (!texto) return false;
  return decAlAgente_(wa, texto, s_(m.id));   // decisiones.js: entra como un pedido normal de su chat por WhatsApp
}

/* Un mensaje lleva una sola superficie: con Tarjeta de datos, un bloque [[opciones]] del modelo queda como viñetas. */
function uiSinBloque_(t) {
  return String(t || '').replace(/\[\[opciones\]\]([\s\S]*?)\[\[\/opciones\]\]/gi, function (_, x) { return x.split(/\||\n/).map(function (o) { return o.trim(); }).filter(Boolean).map(function (o) { return '• ' + o; }).join('\n'); });
}

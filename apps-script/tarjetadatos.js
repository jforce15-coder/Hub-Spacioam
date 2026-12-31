/* ═══ LA TARJETA DE DATOS (T0; Juan, 18-dic-2026: «Alma tiene que responder con una tarjeta cuando lo amerite») ═════════
   Cuando la respuesta son datos que se siguen (pagos, pendientes), Alma no los escribe en un párrafo: la herramienta que los
   leyó devuelve su Tarjeta de datos (superficie A2UI, ui.js) y Alma solo dice una frase. Sirve para cualquier dato con filas:
   · la herramienta llama datosPoner_(ctx, o) con su título, sus grupos y sus filas; la regla de «cuándo amerita» vive ahí;
   · agCerrarTurno_ la pasa en «ui», opGuardar_ la guarda con el mensaje y js/sa-ui.js la pinta en el Hub, el iPhone y el iPad;
   · una fila con «marca» lleva botón. Tocarlo vuelve como dato.marcar a datoMarcar_, que se lo da a la FUENTE que la armó
     (DATO_FUENTES_): la fuente revisa el permiso y guarda en su propio dato. Nunca pasa por el modelo;
   · al leer el chat, datosAlDia_ le pregunta a cada fuente cómo están sus filas: todas las pantallas dicen lo mismo.
   Sumar otro dato = una herramienta que llame datosPoner_ y, si se marca, su línea en datoFuente_.
   Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md). Revisión: .github/tus-tarjetas.js. */

/* Las fuentes que se marcan desde una tarjeta: { marcar(adm, filas, si), estado(filas) }. marcar → { ok, respuesta | error,
   estado }; estado → { fila: { hecho: cuándo o '', fija: ya no se toca, detalle, urgente, uso y pide: los de su grupo hoy (opcionales) } };
   escribir(adm, { grupo, …campos }) → { ok, grupo: { uso, pide }, respuesta | error }. Cerrado: una fuente que no está aquí no existe. */
function datoFuente_(id) {
  if (id === 'tarjetas') return { marcar: tarjMarcarFilas_, estado: tarjEstadoFilas_, escribir: tarjEscribir_ };   // tarjetas.js
  return null;
}

/* Un objeto → la superficie validada, o null. o = { titulo, detalle, totales: [{ etiqueta, unidad }], todo, todoHecho,
   grupos: [{ seccion, titulo, detalle, urgente, filas: [{ etiqueta, valor, detalle, unidad, cantidad, marca: { boton, fuente,
   fila, nombre }, hecho, fija }], uso: { pct, nivel: bien | medio | alto, texto, detalle, hecho, meses: [bien | tarde | sin] } (la franja),
   pide: { texto, boton, fuente, grupo, campos: [{ id, etiqueta }] } (un dato que falta y se escribe ahí mismo) }] }. */
function datosSuperficie_(o) {
  o = o || {};
  var grupos = [], filas = [], hechos = {}, fijas = {}, poner = function (c, k, v) { if (v != null && v !== '') c[k] = v; return c; };
  (o.grupos || []).forEach(function (g, i) {
    var c = { id: 'g' + (i + 1), component: 'GrupoDatos' };
    poner(c, 'seccion', uiCorta_(g.seccion, UI_LIM_.valor)); poner(c, 'titulo', uiCorta_(g.titulo, UI_LIM_.titulo)); poner(c, 'detalle', uiCorta_(g.detalle, UI_LIM_.detalle));
    if (g.urgente) c.urgente = true;
    datosGrupoPoner_(c, g);
    c.children = (g.filas || []).map(function (f) {
      var x = { id: 'f' + (filas.length + 1), component: 'FilaDato', etiqueta: uiCorta_(f.etiqueta, UI_LIM_.titulo), valor: uiCorta_(f.valor, UI_LIM_.valor) };
      poner(x, 'detalle', uiCorta_(f.detalle, UI_LIM_.detalle)); poner(x, 'unidad', f.unidad); if (typeof f.cantidad === 'number') x.cantidad = f.cantidad;
      if (f.marca) {
        x.boton = f.marca.boton;
        x.action = { event: { name: 'dato.marcar', context: { fuente: f.marca.fuente, fila: f.marca.fila }, userMessage: uiCorta_(f.marca.boton + ' · ' + (f.marca.nombre || f.etiqueta), UI_LIM_.userMessage) } };
      }
      if (f.hecho) hechos[x.id] = String(f.hecho);
      if (f.fija) fijas[x.id] = 1;
      filas.push(x); return x.id;
    });
    grupos.push(c);
  });
  var root = { id: 'root', component: 'TarjetaDatos', titulo: uiCorta_(o.titulo, UI_LIM_.titulo), children: grupos.map(function (g) { return g.id; }) };
  poner(root, 'detalle', uiCorta_(o.detalle, UI_LIM_.detalle)); if (o.totales && o.totales.length) root.totales = o.totales;
  poner(root, 'nota', uiCorta_(o.nota, UI_LIM_.detalle)); if (o.mas) root.mas = o.mas;
  poner(root, 'todo', o.todo); poner(root, 'todoHecho', o.todoHecho);
  var s = { version: UI_VERSION_, createSurface: { surfaceId: 'chat:nuevo', catalogId: UI_CATALOGO_, components: [root].concat(grupos, filas), dataModel: { texto: '', hechos: hechos, fijas: fijas } } };
  var mal = uiValidar_(s); if (mal) console.error('datosSuperficie_: ' + mal);
  return mal ? null : s;
}
/* La franja y lo que se pide de un grupo (null: se quita). */
function datosGrupoPoner_(c, g) { ['uso', 'pide'].forEach(function (k) { if (g[k] === undefined) return; if (g[k]) c[k] = g[k]; else delete c[k]; }); }
/* Cuándo amerita tarjeta: 2 filas o más, o una que se pueda marcar. La deja en el turno (ctx.ui) y devuelve si quedó. */
function datosPoner_(ctx, o) {
  var filas = (o.grupos || []).reduce(function (l, g) { return l.concat(g.filas || []); }, []);
  if (!ctx || !(filas.length >= 2 || filas.some(function (f) { return f.marca && !f.fija; }))) return false;
  var s = datosSuperficie_(o); if (s) ctx.ui = s;
  return !!s;
}
/* Al guardar el mensaje (opGuardar_): la tarjeta toma el id del mensaje y su frase. Otra superficie queda igual. */
function datosSellar_(s, id, texto) {
  var l = s ? uiLeer_(s) : null; if (!l || !l.tabla || l.surfaceId !== 'chat:nuevo') return s;
  var n = JSON.parse(JSON.stringify(s)); n.createSurface.surfaceId = 'chat:' + id;
  if (!n.createSurface.dataModel.texto) n.createSurface.dataModel.texto = uiSinBloque_(texto).slice(0, UI_LIM_.texto);
  return n;
}
/* La tarjeta en texto, para WhatsApp (allá no se pinta): una línea por grupo y sus filas. */
function datosTexto_(s) {
  var l = uiLeer_(s); if (!l || !l.tabla) return '';
  var sec = null;
  return l.tabla.grupos.map(function (g) {
    var cab = (g.seccion && g.seccion !== sec ? '*' + g.seccion + '*\n' : '') + [g.titulo, g.detalle].filter(Boolean).join(' · '); sec = g.seccion;
    return cab + g.filas.map(function (f) { return '\n• ' + f.etiqueta + ' ' + f.valor + (f.hecho ? ' · ' + (f.boton || 'Listo') + ' ' + f.hecho : f.detalle ? ' · ' + f.detalle : ''); }).join('') + (g.uso ? '\n' + g.uso.texto + ' · ' + g.uso.detalle : '');
  }).concat(l.tabla.nota ? [l.tabla.nota] : []).join('\n\n');
}

/* Tocó un botón de la tarjeta: context { fuente, filas (o fila), marcar: 1 | 0 } → { ok, estado: { fila: { hecho, fija } },
   respuesta | error }. No escribe en el chat ni llama al modelo. */
function datoMarcar_(adm, a) {
  var f = datoFuente_(String(a.context.fuente || '')), filas = Array.isArray(a.context.filas) ? a.context.filas : a.context.fila ? [String(a.context.fila)] : [];
  if (!f || !filas.length) return { ok: false, error: 'Ese dato ya no se puede marcar.' };
  return f.marcar(adm, filas, Number(a.context.marcar) !== 0);
}
/* Escribió en la tarjeta un dato que faltaba (el límite de una tarjeta): context { fuente, grupo, …los campos }. Como marcar: va a
   su fuente, sin escribir en el chat ni llamar al modelo. */
function datoEscribir_(adm, a) {
  var f = datoFuente_(String(a.context.fuente || '')); if (!f || !f.escribir || !a.context.grupo) return { ok: false, error: 'Ese dato ya no se puede escribir.' };
  return f.escribir(adm, a.context);
}
/* Los mensajes del chat con sus Tarjetas de datos al día: lo marcado hasta ahora y lo que ya no se toca, de su fuente (que se
   lee una vez por lectura del chat). Si la fuente no contesta, queda lo guardado. */
function datosAlDia_(mensajes) {
  var pide = {}, leidos = {};
  (mensajes || []).forEach(function (m, i) {
    if (!m || !m.ui || !m.ui.createSurface) return;
    var r = m.ui.createSurface.components[0]; if (!r || r.component !== 'TarjetaDatos') return;
    var l = uiLeer_(m.ui); if (!l) return;
    leidos[i] = []; l.tabla.grupos.forEach(function (g) { g.filas.forEach(function (f) { if (f.fuente) { leidos[i].push(f); (pide[f.fuente] = pide[f.fuente] || []).push(f.fila); } }); });
  });
  if (!Object.keys(pide).length) return mensajes;
  var est = {};
  Object.keys(pide).forEach(function (k) { var f = datoFuente_(k); try { est[k] = f ? f.estado(pide[k]) : {}; } catch (e) { console.error('datosAlDia_ ' + k + ': ' + e); est[k] = {}; } });
  return mensajes.map(function (m, i) {
    if (!leidos[i] || !leidos[i].length) return m;
    var dm = m.ui.createSurface.dataModel || {}, hechos = Object.assign({}, dm.hechos), fijas = Object.assign({}, dm.fijas);
    leidos[i].forEach(function (f) { var e = est[f.fuente][f.fila]; if (!e) return; if (e.hecho) hechos[f.id] = e.hecho; else delete hechos[f.id]; if (e.fija) fijas[f.id] = 1; else delete fijas[f.id]; });
    var n = uiActualizar_(m.ui, { hechos: hechos, fijas: fijas }); if (!n) return m;
    n.createSurface.components.forEach(function (g) {   // el texto del grupo («Vence hoy») y si va resaltado, los de hoy
      if (g.component !== 'GrupoDatos') return;
      var f = leidos[i].filter(function (x) { return g.children.indexOf(x.id) >= 0; })[0], e = f && est[f.fuente][f.fila]; if (!e) return; datosGrupoPoner_(g, e); if (e.detalle == null) return;
      g.detalle = uiCorta_(e.detalle, UI_LIM_.detalle); if (e.urgente) g.urgente = true; else delete g.urgente;
    });
    return Object.assign({}, m, { ui: n });
  });
}

/* El historial del chat de Juan sin lo de sus tarjetas, para quien NO es Juan: la llamada de su familia (vozFamilia_, voz.js) y
   el issue público (paraAlmaEjecutar_, paraalma.js). Se va el mensaje con Tarjeta de datos, el que marcó tarjetas y el que
   habla de una tarjeta o de un estado de cuenta con un monto. El límite de una tarjeta se va siempre, con número o en palabras
   («40k», «cuarenta mil»). Tampoco va la Revisión de permisos (sombrapermisos.js, temporal). */
function historialSinPrivado_(filas) {
  return (filas || []).filter(function (f) {
    var c = f && f.ui && f.ui.createSurface && f.ui.createSurface.components, t = String(f && f.texto || '');
    if (c && c[0] && c[0].component === 'TarjetaDatos') return false;
    if (typeof chatEsDesarrollo_ === 'function' && chatEsDesarrollo_(f)) return false;   // el hilo de Claudio es solo de Juan. Decisión 213 (docs/decisiones/213-un-solo-hilo-con-claudio.md)
    if ((Array.isArray(f && f.acciones) ? f.acciones : []).some(function (a) { return a && (a.tipo === 'tarjetas' || a.tipo === 'telefono'); })) return false;   // y lo que encontró en su iPhone. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md)
    if (/revisi[oó]n de permisos|entradas? cambiar[ií]an?/i.test(t)) return false;   // sombrapermisos.js, temporal
    if (/l[ií]mite/i.test(t) && /tarjeta|\bbac\b|prom[eé]rica/i.test(t)) return false;
    return !(/tarjeta|estado de cuenta|contado|m[ií]nimo|l[ií]mite|\bbac\b|promerica/i.test(t) && /\d[\d,]*\.\d{2}|\b\d{4,}\b|\d[.,]\d{3}\b|\d\s*mil\b|(?:\bQ|\$)\s?\d|\d\s*(?:quetzal|d[oó]lar)/i.test(t));
  });
}

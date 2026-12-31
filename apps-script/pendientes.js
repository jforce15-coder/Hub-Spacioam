/* ═══ PENDIENTES DE ALMA (app de Alma: botón «Pendientes») ═════════════════════════════════════════════════
   Todo lo que Alma resuelve para el administrador principal queda aquí, con su esfera (las 6 del inicio) y su proyecto,
   en vez de llegarle por WhatsApp (el WhatsApp con Alma es solo para conversar). Tres tipos:
     · atencion  «Necesita tu sí»: comprar, decidir, responder (unir no: lo hace Claudio). Se queda hasta que Juan toca «Ya está» o lo
                 resuelven en una llamada (retomar.js). Si vino de segundo plano, avisa con notificación en la app.
     · aviso     «Para leer»: información que pidió. Se va de aquí a la hora; en Notificaciones vence a los 3 días.
     · hecho     «Listo hoy»: confirma algo que ya quedó. Se va de aquí a la hora; en Notificaciones vence al día.
   Cada tarjeta se cierra sola, con su motivo, cuando su origen se resolvió o vence (pendlimpieza.js, #567).
   Entra por pendEncolar_ (cada pedido a Alma: chat, WhatsApp, llamada, segundo plano; se clasifica en procesarCola para
   no frenar la respuesta) o por pendAvisar_ (encargos, Claude, correos, entregas, programados).
   Algunos traen tarjeta (un vuelo: ruta, fecha, aerolínea, precio) y acciones («Comprar» abre la página; Juan paga ahí).
   Hoja ALMA_PENDIENTES. */
var PEND_CAB_ = ['id', 'ts', 'email', 'tipo', 'area', 'proyecto', 'titulo', 'resumen', 'detalle', 'tarjeta', 'acciones', 'estado', 'origen', 'ret_id', 'importancia', 'tema_id', 'motivo', 'repregunta', 'contexto'];   // tema_id: temas.js (#526) · motivo y repregunta: pendlimpieza.js (#567)
var PEND_HORA_ = 3600000;
var PEND_TIPOS_ = ['atencion', 'aviso', 'hecho'];

function hojaPend_() {
  var sh = hojaCrear_('ALMA_PENDIENTES', PEND_CAB_);
  if (sh.getLastColumn() < PEND_CAB_.length) sh.getRange(1, 1, 1, PEND_CAB_.length).setValues([PEND_CAB_]);
  return sh;
}
function pendFilas_(todas) {
  var sh = hojaPend_(), n = sh.getLastRow(); if (n < 2) return [];
  var ini = todas ? 2 : Math.max(2, n - 299);   // los últimos 300 bastan: lo viejo ya venció o se resolvió (todas: la corrida única)
  return sh.getRange(ini, 1, n - ini + 1, PEND_CAB_.length).getValues().map(function (v, i) {
    var o = { fila: ini + i }; PEND_CAB_.forEach(function (k, j) { o[k] = v[j]; }); o.ts = Number(o.ts) || 0; return o;
  });
}

/* ── Entrada 1: cada pedido a Alma (en cola; se clasifica en procesarCola) ── */
function pendEncolar_(adm, pedido, respuesta, canal, o) {
  if (!adm || !adm.email || !esAdminPrincipal_(adm) || !String(respuesta || '').trim()) return;
  /* Con el candado ocupado (procesarCola lo tiene toda su pasada) se esperaba 5 s y el resultado se perdía en silencio
     (25-nov-2026): ahora se espera más y, si aun así no se puede, lo de segundo plano se arma aquí mismo. */
  var soltar = candadoTomar_(20000);
  if (!soltar) {
    console.error('pendEncolar_: candado ocupado; ' + (canal === 'segundo_plano' ? 'la tarjeta se arma ya' : 'no se encola'));
    if (canal === 'segundo_plano') { try { spTarjeta_(adm, pedido, String(respuesta), { conf: !!(o && o.conf) }); } catch (e) { console.error('pendEncolar_ directo: ' + e); } }
    return;
  }
  try {
    var p = PropertiesService.getScriptProperties(), cola = []; try { cola = JSON.parse(p.getProperty('PEND_COLA') || '[]'); } catch (e) {}
    var x = { email: adm.email, pedido: String(pedido || '').slice(0, 1500), respuesta: String(respuesta).slice(0, 3500), canal: canal || '', t: Date.now() };
    if (o && o.conf) x.conf = 1;   // lo pidió en una llamada del modo conferencia
    try { var tm = temaActualId_(adm); if (tm) x.tema = tm; } catch (e) {}   // el tema del turno (temas.js)
    try { var ped = abrePedidosDe_(adm, o); if (ped.length) x.pedidos = ped; } catch (e) {}   // de qué pedidos es resultado (Alma abre, almaabre.js)
    cola.push(x);
    p.setProperty('PEND_COLA', JSON.stringify(cola.slice(-25)));
  } finally { soltar(); }
}
function pendProcesar_() {
  var p = PropertiesService.getScriptProperties(), cola = [];
  var soltar = candadoTomar_(5000); if (!soltar) return;
  try { try { cola = JSON.parse(p.getProperty('PEND_COLA') || '[]'); } catch (e) {} if (cola.length) p.deleteProperty('PEND_COLA'); } finally { soltar(); }
  cola.slice(0, 8).forEach(function (x) {
    var adm = adminPorEmail_(x.email); if (!adm) return;
    try {
      var c = pendClasificar_(x.pedido, x.respuesta, '');
      if (x.canal === 'segundo_plano' && c.tipo === 'nada') c.tipo = 'aviso';   // lo que pidió y terminó por detrás siempre deja su resultado
      pendCrear_(adm, c, { origen: x.canal, detalle: x.respuesta, push: x.canal === 'segundo_plano', conf: !!x.conf, pedidos: x.pedidos || [], tema: x.tema || '' });
    }
    catch (e) { console.error('pendProcesar_: ' + e); }
  });
}

/* ── Entrada 2: avisos que no salen de un pedido (encargos, Claude, correos…) ──
   Devuelve true si quedó en Pendientes (es el principal): entonces no se manda por WhatsApp. */
function pendAvisar_(adm, texto, o) {
  o = o || {};
  if (!adm || !adm.email || !esAdminPrincipal_(adm) || !String(texto || '').trim()) return false;
  try {
    var c = o.clasif || pendClasificar_(o.pedido || '', texto, o.fallo || '');
    if (o.tipo) c.tipo = o.tipo; if (o.area) c.area = o.area; if (o.proyecto) c.proyecto = o.proyecto;
    if (c.tipo === 'nada') c.tipo = 'aviso';
    var tema = o.tema || ''; if (!tema) { try { tema = temaActualId_(adm); } catch (e) {} }
    pendCrear_(adm, c, { origen: o.origen || '', detalle: texto, push: o.push !== false, pedidos: o.pedidos || [], tema: tema });
    return true;
  } catch (e) { console.error('pendAvisar_: ' + e); return false; }
}

/* El clasificador: esfera, proyecto, tipo y, si hay algo que comprar o reservar, la tarjeta y su enlace. */
function pendClasificar_(pedido, respuesta, fallo) {
  var proys = []; try { proys = proyFilas_().filter(function (p) { return p.estado !== 'cerrado'; }).map(function (p) { return p.proyecto; }).slice(0, 30); } catch (e) {}
  var sys = almaIdentidad_() + ' Juan es el dueño de Spacio AM (apartamentos de estadía corta en Guatemala). Le resolviste un pedido; ordénalo para su lista de pendientes.\n' +
    'tipo: "atencion" SOLO si Juan tiene que hacer algo él mismo (decidir, elegir, comprar, aprobar, responder, darte un dato, o algo falló y sin él no se puede seguir); "aviso" si es información o un resultado y no tiene que hacer nada (ante la duda entre atencion y aviso, aviso); ' +
    '"hecho" si solo confirma algo que ya quedó hecho; "nada" si es charla, un saludo o no hay resultado.\n' +
    'area (una): proposito (su trabajo: Spacio AM, apartamentos, huéspedes, equipo, proveedores, desarrollo de las apps), relaciones (familia, pareja, amigos, bodas y viajes con ellos), ' +
    'finanzas (dinero, pagos, facturas, impuestos), health (salud, ejercicio, sueño, comida), comunidad (ayudar a otros, grupos), espiritualidad (fe, calma, meditación).\n' +
    'proyecto: el nombre corto del proyecto. Si es uno de estos, escríbelo igual: ' + (proys.join(' · ') || '(ninguno)') + '. Si es de Spacio AM y no hay otro, «Spacio AM». Si no hay, "".\n' +
    'titulo: 2 a 6 palabras. resumen: 1 frase corta y simple con lo importante (cifras incluidas). aviso: cómo se lo contarías a Juan en una conversación (#509), 1 o 2 frases simples: primero qué pasó y luego qué necesita de él, con el dato clave (nombre, cifra o fecha); sin enlaces, teléfonos, correos ni códigos. importancia: 3 urgente o con dinero/fechas cercanas, 2 normal, 1 puede esperar.\n' +
    'tarjeta: si el resultado es un VUELO concreto, {"tipo":"vuelo","desde":"MAD","desde_ciudad":"Madrid","hasta":"SLC","hasta_ciudad":"Salt Lake City","fecha":"2026-12-12","aerolinea":"Delta","precio":763,"moneda":"USD","extra":"+ auto $250","alternativa":"Desde Valencia: $910"} ' +
    '(códigos IATA de 3 letras; deja "" lo que no sepas). Si es otra opción para comprar o reservar (hotel, auto, producto), {"tipo":"compra","nombre":"…","precio":0,"moneda":"USD","detalle":"…"}. Si no, null.\n' +
    'acciones: botones, máximo 2, [{"texto":"Comprar","url":"…"}], SOLO con enlaces que aparezcan en el resultado; si no hay enlace, [].\n' +
    'Responde SOLO JSON: {"tipo":"…","area":"…","proyecto":"…","titulo":"…","resumen":"…","aviso":"…","importancia":2,"tarjeta":null,"acciones":[]}';
  var usr = 'PEDIDO: ' + String(pedido || '(aviso de Alma)').slice(0, 1500) + '\n\nRESULTADO: ' + String(respuesta || '').slice(0, 3500) + (fallo ? '\n\nOJO, FALLÓ: ' + fallo : '');
  var j = null;
  try { var t = String(claude_(CFG.MODELO_CLASIFICADOR, 600, sys, usr, 0) || ''), m = /\{[\s\S]*\}/.exec(t); j = m ? JSON.parse(m[0]) : null; } catch (e) { console.error('pendClasificar_: ' + e); }
  j = j || { tipo: fallo ? 'atencion' : 'aviso', area: 'proposito', proyecto: '', titulo: tituloCorto_(pedido || respuesta, 70), resumen: String(respuesta).replace(/\s+/g, ' ').slice(0, 160), aviso: '', importancia: 2 };
  if (j.tipo !== 'nada' && PEND_TIPOS_.indexOf(j.tipo) < 0) j.tipo = 'aviso';
  if (!areaOk_(j.area)) j.area = 'proposito';
  j.importancia = Math.max(1, Math.min(3, Number(j.importancia) || 2));
  j.acciones = (Array.isArray(j.acciones) ? j.acciones : []).filter(function (a) { return a && /^https:\/\//.test(String(a.url || '')); }).slice(0, 2);
  if (j.tarjeta && j.tarjeta.tipo === 'vuelo' && !j.acciones.length) {
    var u = pendVueloUrl_(j.tarjeta); if (u) j.acciones = [{ texto: 'Comprar', url: u }];
  }
  return j;
}
/* Sin enlace en el resultado: Google Flights con la ruta y la fecha ya puestas (Juan elige la tarifa y paga ahí). */
function pendVueloUrl_(v) {
  var a = String(v.desde || '').toUpperCase(), b = String(v.hasta || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(a) || !/^[A-Z]{3}$/.test(b)) return '';
  return 'https://www.google.com/travel/flights?hl=es&curr=' + encodeURIComponent(v.moneda || 'USD') + '&q=' + encodeURIComponent('Vuelos de ' + a + ' a ' + b + (v.fecha ? ' el ' + v.fecha : '') + ' solo ida');
}

/* o.aviso: lo que el aviso de la app lleva además (tipo, titulo, datos): el resultado de Los 4 se abre solo (cuatrolanzar.js). */
function pendCrear_(adm, c, o) {
  if (!c || c.tipo === 'nada') return null;
  /* La decisión con su recomendada (mensajes.js, decisionContexto_): si trae contexto, completo o no se crea.
     Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md) */
  var ctx = null;
  if (c.contexto) { ctx = decisionContexto_(c.contexto); if (!ctx) { console.error('pendCrear_: contexto incompleto (qué pasó, el problema, qué necesito, opciones y la recomendada con su porqué) · ' + String(c.titulo || '').slice(0, 60)); return null; } }
  /* Lo que siempre debe traer (contextoaprende.js): una decisión de promesa sale solo completa (promContextoCompleto_) y
     toda decisión se revisa contra la lista de su tipo antes de entregarse. Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
  if (ctx && o && o.origen === 'promesa' && c.tipo === 'atencion' && !/^promesa/.test(ctx.tipo || '')) { console.error('pendCrear_: una decisión de promesa sin lo que pidió, lo que prometimos, la regla y su lista (promContextoCompleto_) · ' + String(c.titulo || '').slice(0, 60)); return null; }
  if (ctx && typeof contextoAntesDeEntregar_ === 'function') { try { ctx = decisionContexto_(contextoAntesDeEntregar_(ctx, { origen: o && o.origen, resumen: c.resumen, detalle: o && o.detalle, conv: c.tarjeta && c.tarjeta.envio && c.tarjeta.envio.conv })) || ctx; } catch (e) { console.error('pendCrear_ lista: ' + e); } }
  /* Lo que pide algo y llega sin contexto se arma aquí, una vez (decisionpieza.js). Si el modelo dice
     que no pide decidir nada, queda la marca sin_decision y sale en Notificaciones, pero sigue siendo «atencion»: como aviso
     se borraría en una hora, y el modelo se puede equivocar con algo serio. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
  var marca = null;
  if (!ctx && c.tipo === 'atencion' && typeof decisionOrigen_ === 'function') {
    var dor = decisionOrigen_(c, o || {}); ctx = dor.ctx; marca = dor.marca;
  }
  if (ctx) { o = Object.assign({}, o || {}); o.aviso = Object.assign({ contexto: ctx }, o.aviso || {}); }
  var it = null, av = null;   // av: el aviso que quedó para la app (fila._aviso: spTarjeta_ sabe si hace falta la red)
  /* Lo que necesita a Juan también queda como tema por retomar (Alma empieza por ahí en la próxima llamada). */
  if (c.tipo === 'atencion' && o.push) {
    try { it = retPoner_(adm, { texto: c.aviso || c.resumen, tema: c.titulo, detalle: o.detalle, importancia: c.importancia, origen: o.origen }); av = vozAvisoPoner_(adm, c.aviso || c.resumen, it && it.id, Object.assign(o.conf ? { resultado: true, conferencia: true, nivel: 1 } : { resultado: o.origen === 'segundo_plano' }, { pedidos: o.pedidos || [], origen: o.origen || '' }, o.aviso || {})); } catch (e) { console.error('pendCrear_ aviso: ' + e); }
  }
  var fila = { id: 'pd' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), ts: Date.now(), email: adm.email, tipo: c.tipo, area: c.area, proyecto: String(c.proyecto || '').slice(0, 60),
    titulo: tituloCorto_(c.titulo, 100), resumen: String(c.resumen || '').slice(0, 300), detalle: String(o.detalle || '').slice(0, 4000),
    tarjeta: c.tarjeta ? JSON.stringify(c.tarjeta) : '', acciones: JSON.stringify(c.acciones || []), estado: 'abierto', origen: o.origen || '', ret_id: it ? it.id : '', importancia: c.importancia || 2, tema_id: o.tema || '', motivo: '', repregunta: '', contexto: ctx || marca ? JSON.stringify(ctx || marca) : '' };
  /* Lo que espera a Juan es un tema (temas.js): el del turno o uno propio que se cierra cuando la tarjeta se resuelve. */
  if (c.tipo === 'atencion' && !fila.tema_id) { try { fila.tema_id = temaCrear_(adm, { tipo: 'pendiente', titulo: fila.titulo, origen: 'pendiente', origen_id: fila.id, ultimo_paso: fila.resumen.slice(0, 200), espera: 'juan' }).id; } catch (e) { console.error('pendCrear_ tema: ' + e); } }
  /* Si la hoja no se puede escribir (candado ocupado), la notificación igual sale (25-nov-2026: antes se perdía todo). */
  try {
    var soltar = candadoTomar_(10000, { lanzar: true });
    try { hojaPend_().appendRow(celdaSegura_(PEND_CAB_.map(function (k) { return fila[k]; }))); } finally { soltar(); }
  } catch (e) { console.error('pendCrear_ hoja: ' + e); fila.sin_hoja = true; }
  try { pcSucio_(); } catch (e) {}   // la tarjeta nueva se ve en la próxima consulta (pendcache.js)
  /* Lo que no pide nada (Para leer, Listo hoy) también llega a la app como notificación de nivel 3 (calle.js), con el id
     de la tarjeta; no entra al historial porque Notificaciones ya la muestra. */
  /* Solo avisa lo que TERMINÓ (segundo plano); lo demás queda en la tarjeta sin notificación (Juan, 2-nov: nada de «ya se envió»). */
  /* Lo que pidió en una llamada del modo conferencia se dice y suena siempre (nivel 1, salvo «Silencio»; Juan, 3-nov). */
  if (c.tipo !== 'atencion' && o.origen === 'segundo_plano') { try { av = vozAvisoPoner_(adm, c.aviso || c.resumen || c.titulo, fila.id, Object.assign(o.conf ? { nivel: 1, historial: false, resultado: true, conferencia: true } : { nivel: 3, historial: false, resultado: true }, { pedidos: o.pedidos || [], origen: o.origen || '' }, o.aviso || {})); } catch (e) { console.error('pendCrear_ aviso 3: ' + e); } }
  if (av) fila._aviso = av;
  return fila;
}

/* ¿Sigue en la lista? Lo de atención, hasta resolverse (o PEND_VENCE_H_.atencion: 30 días); lo demás, una hora. */
function pendVivo_(x, ahora) {
  if (String(x.estado) !== 'abierto') return false;
  return x.tipo === 'atencion' ? ahora - x.ts < PEND_VENCE_H_.atencion * 3600000 : ahora - x.ts < PEND_HORA_;
}
/* o.sinTema: la tarjeta se cierra porque Juan respondió (el tema sigue: responder no es el resultado). */
function pendResolver_(ses, id, o) {
  var admR = paraClaudePrincipalSes_(ses); if (!admR) return { ok: false, error: 'Solo el administrador principal.' };
  pcUltimaBorrar_('pend', admR);
  if (/^vg:/.test(String(id))) return vigDejarApi_(ses, String(id).slice(3));   // «Dejar de vigilar» en la tarjeta (vigilancias.js)
  if (/^pj:/.test(String(id))) return regResolver_(paraClaudePrincipalSes_(ses), String(id).slice(3));   // «Ya está» en un proyecto de una sesión (registro.js)
  var x = pendFilas_().filter(function (r) { return String(r.id) === String(id); })[0]; if (!x) return { ok: false, error: 'no existe' };
  hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('estado') + 1).setValue('resuelto'); try { pcSucio_(); } catch (e) {}
  try { hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('motivo') + 1).setValue(celdaSegura_(o && o.sinTema ? 'Juan respondió' : 'Juan: «Ya está»')); } catch (e) {}
  if (x.ret_id) { try { retResolver_(adminPorEmail_(x.email), [String(x.ret_id)]); } catch (e) {} }
  if (!(o && o.sinTema)) { try { temaTarjetaResuelta_(x); } catch (e) { console.error('temaTarjetaResuelta_: ' + e); } }   // el tema que nació de la tarjeta (temas.js)
  return { ok: true };
}
/* Cierra una tarjeta sin sesión (lo hace Alma sola, p. ej. una pregunta del chat que ya se respondió: chat.js). */
/* motivo: quién la resolvió y cómo (se ve al tocar su notificación ya resuelta, pushdestino.js); sin él, la del chat.
   Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md). */
function pendCerrar_(id, motivo) {
  var x = pendFilas_().filter(function (r) { return String(r.id) === String(id); })[0]; if (!x || String(x.estado) !== 'abierto') return false;
  hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('estado') + 1).setValue('resuelto'); try { pcSucio_(); } catch (e) {}
  try { hojaPend_().getRange(x.fila, PEND_CAB_.indexOf('motivo') + 1).setValue(celdaSegura_(String(motivo || 'ya se respondió en el chat').slice(0, 200))); } catch (e) {}
  if (x.ret_id) { try { retResolver_(adminPorEmail_(x.email), [String(x.ret_id)]); } catch (e) {} }
  try { temaTarjetaResuelta_(x); } catch (e) { console.error('temaTarjetaResuelta_: ' + e); }
  return true;
}
function pendAbierto_(id) { var x = pendFilas_().filter(function (r) { return String(r.id) === String(id); })[0]; return !!x && pendVivo_(x, Date.now()); }
/* Si un tema por retomar se resolvió en una llamada, su pendiente también. */
function pendResolverRet_(ids) {
  if (!ids || !ids.length) return;
  try { var sh = hojaPend_(), col = PEND_CAB_.indexOf('estado') + 1; pendFilas_().forEach(function (x) { if (x.ret_id && ids.indexOf(String(x.ret_id)) >= 0 && x.estado === 'abierto') { sh.getRange(x.fila, col).setValue('resuelto'); sh.getRange(x.fila, PEND_CAB_.indexOf('motivo') + 1).setValue('se resolvió como tema por retomar'); } }); } catch (e) {}
}

/* ── La lista para la app: los de Alma + lo de Claude + los cambios abiertos, por urgencia, cada uno con su Proyecto ›
   Subproyecto (ruta, proyectoruta.js; Juan, 8-dic-2026: nunca por esfera). «areas» (el conteo por esfera) queda para
   las versiones viejas de la app; las pantallas nuevas agrupan por «proyectos». ── */
var PEND_SECCION_ = { atencion: 'atencion', aviso: 'leer', hecho: 'listo' };
/* El nivel de una tarjeta, el mismo de la notificación hablada (avisoNivel_, calle.js): 1 urgente (espera tu sí y viene de un
   huésped en rojo, algo escalado o una promesa vencida) · 2 espera tu sí · 3 para leer. Lo usa el aviso del halo de la roca
   (rocaAvisoDeDatos, js/sa-nav.js). */
function pendNivel_(x) {
  if (!x || x.tipo !== 'atencion') return 3;
  return typeof CALLE_ORIGEN_URGENTE_ !== 'undefined' && CALLE_ORIGEN_URGENTE_.indexOf(String(x.origen)) >= 0 ? 1 : 2;
}
/* Todo lo de Juan (lo que Alma resolvió, lo de Claude y los cambios abiertos), cada uno con su sección. */
function pendItems_(ses, adm, noti) {
  var ahora = Date.now(), items = [];
  (typeof vigFiltrar_ === 'function' ? vigFiltrar_('pendiente', pendFilas_()) : pendFilas_()).forEach(function (x) {   // vigencia.js
    /* en Notificaciones, lo que es para leer o ya quedó listo se queda lo que dice su tipo (PEND_VENCE_H_: 3 días o 1) */
    var vivo = pendVivo_(x, ahora) || (noti && String(x.estado) === 'abierto' && x.tipo !== 'atencion' && ahora - x.ts < pendVenceH_(x) * 3600000);
    if (String(x.email).toLowerCase() !== String(adm.email).toLowerCase() || !vivo) return;
    var tj = null, ac = [], cx = null; try { tj = x.tarjeta ? JSON.parse(x.tarjeta) : null; } catch (e) {} try { ac = JSON.parse(x.acciones || '[]'); } catch (e) {}
    try { cx = x.contexto ? JSON.parse(x.contexto) : null; } catch (e) {} if (cx && !cx.pasaba) cx = null;   // una marca de decisionpieza.js no es contexto · qué pasó · el problema · la recomendada (decisionContexto_)
    /* Una pregunta que trae opciones en el texto se contesta en un toque, como la del chat (#567, js/sa-nav.js). */
    if (!tj && x.tipo === 'atencion') { var ops = pendOpcionesDe_(x); if (ops.length >= 2) tj = { tipo: 'pregunta', opciones: ops, esfera: '', subcategoria: x.proyecto || '' }; }
    items.push({ id: String(x.id), fuente: 'alma', seccion: pendEncargoSoloAvisa_(x) ? 'leer' : PEND_SECCION_[x.tipo] || 'leer', area: x.area, proyecto: x.proyecto, titulo: x.titulo, resumen: x.resumen,
      detalle: x.detalle, tarjeta: tj, acciones: ac, ts: x.ts, importancia: Number(x.importancia) || 2, resolver: x.tipo === 'atencion', responder: x.tipo === 'atencion', resultado: x.origen === 'segundo_plano',
      nivel: pendNivel_(x), origen: x.origen || '', contexto: cx || undefined, recomendada: cx && cx.recomendada ? cx.recomendada.texto : undefined });
  });
  /* Lo que Alma está vigilando (vigilancias.js): «Vigilando: …» con «Dejar de vigilar». */
  try { vigTarjetas_(adm).forEach(function (x) { items.push(x); }); } catch (e) { console.error('pendItems_ vigilancias: ' + e); }
  /* Registro de proyectos (registro.js): lo de una sesión de Claude Code que espera a Juan, una tarjeta por proyecto en su
     esfera. Lo de Claudio de la app no: ya tiene su tarjeta de microproyecto. */
  try { regTarjetas_(adm).forEach(function (x) { items.push(x); }); } catch (e) { console.error('pendItems_ proyectos: ' + e); }
  /* Lo de Claude y los cambios abiertos: Propósito · Desarrollo */
  /* Una sola vez por minuto como mucho, compartida con Notificaciones y el Modo compañero: es lo que va a GitHub (pendcache.js). */
  var claude = []; try { var rc = pcDesarrollo_(ses, adm); claude = rc && rc.ok ? rc.lista : []; } catch (e) { console.error('pendientesTodo_ claude: ' + e); }
  claude.forEach(function (p) {
    var sec = pendDesarrolloSeccion_(p);
    items.push({ id: p.id, fuente: p.pr ? 'pr' : 'claude', seccion: sec, area: 'proposito', proyecto: 'Desarrollo', titulo: p.titulo, resumen: p.resumen, etiqueta: p.fecha, estado: p.estado,
      pasos: p.pasos, pregunta: p.pregunta, original: p.original, enlaces: p.enlaces, unir: p.unir, progreso: p.progreso, ts: 0, importancia: 2, hecho: !p.pr,
      tarjeta: p.tarjeta || null, contexto: p.contexto || undefined, recomendada: p.contexto && p.contexto.recomendada ? p.contexto.recomendada.texto : undefined, ajustes: p.ajustes || null, micro: p.micro || '', modelo: p.modelo || '',
      responder: !p.pr && (p.estado === 'pregunta' || p.estado === 'fallo') });
  });
  /* Solo entra a Decidir lo que se puede decidir ahí mismo: qué pasa y sus opciones (decisionpieza.js). Lo demás, a
     Notificaciones. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
  if (typeof decisionRepartir_ === 'function') decisionRepartir_(items);
  /* Cada pregunta con opciones lleva su superficie pend:<id> (A2UI v1.0, ui.js): la pinta SAUi y su respuesta vuelve como
     action pendiente.responder con la opción exacta. Las opciones salen de su tarjeta o, si no trae, de lo que dijo Claudio. */
  items.forEach(function (it) {
    if (!it.responder) return;
    try {
      var ops = it.decision ? it.decision.opciones.map(function (o) { return o.texto; }) : it.tarjeta && it.tarjeta.tipo === 'pregunta' ? it.tarjeta.opciones || [] : [];
      if (!ops.length && it.estado === 'pregunta' && it.original) { var co = chatOpciones_(it.original); if (co) ops = co.opciones; }
      var sup = uiPendiente_(it.id, it.pregunta || it.titulo, ops); if (sup) it.ui = sup;
    } catch (e) { console.error('pendItems_ ui: ' + e); }
  });
  return items;
}
/* Desarrollo en Pendientes (Juan, 17-nov-2026, pc1794936657400): «Claudio recibe la instrucción, valida y publica
   directamente». Un cambio listo, por unir, que choca o cuya publicación falló NO es un pendiente de Juan: lo une y lo
   arregla Claudio. Solo es pendiente lo que pide algo explícito de Juan: Claudio pregunta. «Claudio no pudo» es técnico y no
   es de Juan (22-dic-2026: 39 de 46 cosas que «lo esperaban» eran eso); si lo que falta solo lo da él, llega como pregunta
   (decisionFalloTecnico_). Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md). Lo demás va a Notificaciones
   (publicado → «Listo hoy»; en trabajo, sin terminar, listo o publicando → «Para leer»). */
function pendDesarrolloSeccion_(p) {
  if (p.estado === 'pregunta') return 'atencion';
  return p.estado === 'publicado' ? 'listo' : 'leer';
}
var PEND_ORDEN_ = function (a, b) { return (b.importancia - a.importancia) || (b.ts - a.ts); };
function pendAreas_(items) {
  return AREAS_.map(function (a) { return { k: a.k, n: a.n, total: items.filter(function (x) { return x.area === a.k; }).length,
    atencion: items.filter(function (x) { return x.area === a.k && (x.seccion === 'atencion' || x.pendiente); }).length }; });
}
/* Pendientes: SOLO lo que necesita una acción de Juan (decidir, responder, comprar; unir ya no: lo hace Claudio). Las pruebas
   («por probar») van aparte, en «pruebas», sin contar (Juan, 26-nov-2026, #1063). Lo que es para leer o ya
   quedó listo es una notificación: va a notificacionesTodo_. Las claves leer/listo quedan vacías por compatibilidad. */
/* v: la huella que ya tiene la app; si nada cambió, solo { igual: true } (pendcache.js). */
/* La última lista, al instante (pcUltima_): la misma puerta que pendientesTodo_. Decisión 199 (docs/decisiones/199-el-centro-de-mando-no-cambia-solo.md) */
function pendientesUltima_(ses) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  return pcUltima_('pend', adm);
}
function pendientesTodo_(ses, v) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  return pcRespuesta_('pend', adm, v, function () {
    var items = pendItems_(ses, adm).filter(function (x) { return x.seccion === 'atencion'; }).sort(PEND_ORDEN_);
    /* Pruebas guiadas (#1063, pruebaguiada.js): aparte, en su pestaña. No entran en items, areas ni total: ni el número,
       ni el arco de esferas, ni el globo las cuentan. */
    var pruebas = { lista: [], probadas: [], total: 0 }; try { pruebas = pendPruebasDeJuan_(adm); } catch (e) { console.error('pendientesTodo_ pruebas: ' + e); }
    proyectoRutaPoner_(items.filter(function (x) { return !x.ruta; }));
    items.concat(pruebas.lista || []).forEach(pendVestir_);
    items = pendAgrupar_(items);
    var respondidas = []; try { respondidas = pendRespondidas_(); } catch (e) { console.error('pendientesTodo_ respondidas: ' + e); }
    return { ok: true, areas: pendAreas_(items), proyectos: proyectoGrupos_(items.concat(pruebas.lista || [])), total: pendParaTiTarjetas_(items).length, atencion: items, leer: [], listo: [], pruebas: pruebas, respondidas: respondidas };
  });
}
/* El CTA de cada tarjeta de «Lo que necesito de ti» (Juan, 17-dic-2026: «tiene que estar súper claro cuál es el CTA que tú
   necesitas de mí»): un verbo que dice qué hacer. Puro (lo prueba .github/pendientes-para-ti.js); la app lo pinta en grande. */
function pendCta_(x) {
  x = x || {}; var tj = x.tarjeta || {}, ops = tj.tipo === 'pregunta' ? tj.opciones || [] : [], url = ((x.acciones || [])[0] || {}).url || '';
  if (x.tipo === 'elegir') return 'Mira la prueba y elige';
  if (x.tipo_tarjeta === 'desbloquear') return /ajustes-llaves|llaves/i.test(url + ' ' + (x.resumen || '')) ? 'Pon la llave' : 'Hazlo tú';
  if (x.tipo_tarjeta === 'revisar') return 'Revisa y aprueba';
  if ((x.unir || []).length) return 'Di «une»';
  if (tj.tipo === 'vuelo' || tj.precio) return 'Decide la compra';
  if (ops.length >= 2 || x.ui) return 'Elige una';
  if (x.responder) return 'Responde';
  if (x.resolver) return 'Avísame cuando esté';
  return 'Revísalo';
}
/* Lo que pinta la tarjeta de «Para ti»: su CTA y su título corto (4 palabras o menos, en una línea, nunca con «…»:
   Juan, 17-dic-2026). Si ya trae uno (el del proyecto o el guion.titulo de la prueba), se queda; si no, tituloEnCuatro_
   del título (pruebaguiada.js, la única regla). Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md). */
function pendVestir_(x) {
  x.cta = pendCta_(x);
  /* «Ticket T-3898 listo» no dice qué es: el título corto sale de lo que se encargó (Decisión 076). */
  x.titulo_corto = x.titulo_corto && tituloValidar_(x.titulo_corto).ok ? x.titulo_corto : tituloEnCuatro_(String(x.titulo || '').replace(/^Ticket T-\w+ listo\s*·\s*(?=\S)/, ''));
  return x;
}
/* ── «Ya respondiste» (Juan, 17-dic-2026: «si yo ya tomé una decisión, ya elegí, en la tarjeta debería verse muy claro… como
   leído»): lo que Juan contestó HOY, venga de donde venga (la tarjeta, la prueba A · B · C, la voz o el chat). Una sola fuente:
   los ajustes de Juan en el registro (su respuesta, o la anotaciones.eleccion de la prueba) y, para las tarjetas de Alma y de
   Claudio, lo que pasó por pendResponderAnotado_. La app las pinta leídas con una sola pieza (pvLeida) y el número del botón
   no las cuenta. Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md). ── */
var PEND_RESP_ = 'PEND_RESPONDIDAS';
function pendDia_(ts) { return Utilities.formatDate(new Date(Number(ts) || 0), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
/* Puro: el texto grande de una respuesta. Elección de prueba: «Elegiste B · Lista»; lo demás: «Respondiste: …». */
function pendRespTexto_(a, grupos) {
  if (a.tipo === 'eleccion') {
    if (a.opcion === PRUEBA_OTRA_) return 'Pediste otra versión';
    var o = ((grupos || {})[a.grupo] || []).filter(function (z) { return z && z.k === a.opcion; })[0];
    return 'Elegiste ' + a.opcion + (o && o.t ? ' · ' + o.t : '');
  }
  var t = String(a.texto || '').replace(/^A «[^»]*»:\s*/, '').trim();
  return /^(Ya lo hice|Ya lo probé|Ya está)\.?$/.test(t) ? 'Dijiste: ' + t.replace(/\.$/, '') : 'Respondiste: ' + t.slice(0, 240);
}
function pendRespAnotar_(r) {
  try {
    var pp = PropertiesService.getScriptProperties(), hoy = pendDia_(Date.now()), l = JSON.parse(pp.getProperty(PEND_RESP_) || '[]');
    l = l.filter(function (z) { return z.id !== r.id && pendDia_(z.ts) === hoy; }).concat([r]).slice(-40);
    pp.setProperty(PEND_RESP_, JSON.stringify(l));
  } catch (e) { console.error('pendRespAnotar_: ' + e); }
}
/* Las tres puertas de una respuesta a una tarjeta (Código.js, ui.js, calle.js) pasan por aquí: responde y la anota para «Ya
   respondiste». Las del registro (pj:) no se anotan: ya quedan en sus ajustes. */
function pendResponderAnotado_(ses, b) {
  b = b || {}; var id = String(b.id || ''), x = null;
  try { if (/^mp:/.test(id)) { var mm = microLeer_(id.slice(3)); x = mm && { titulo: mm.nombre || mm.titulo, proyecto: 'Desarrollo', area: 'proposito' }; }
        else if (!/^pj:/.test(id)) x = pendFilas_().filter(function (z) { return String(z.id) === id; })[0]; } catch (e) {}
  var r = pendResponder_(ses, b);
  if (r && r.ok && x && x.titulo) pendRespAnotar_({ id: id, titulo: String(x.titulo), proyecto: x.proyecto || '', area: x.area || '', tipo: 'respuesta', respuesta: pendRespTexto_({ texto: b.texto }), ts: Date.now() });
  return r;
}
/* Lo respondido hoy, lo más nuevo primero: [{ id, titulo, titulo_corto, ruta, respuesta, tipo, ts }]. */
function pendRespondidas_() {
  var hoy = pendDia_(Date.now()), por = {};
  var pon = function (r) { if (!r || pendDia_(r.ts) !== hoy) return; if (r.quitar) { delete por[r.id]; return; } if (!por[r.id] || por[r.id].ts <= r.ts) por[r.id] = r; };
  try { JSON.parse(PropertiesService.getScriptProperties().getProperty(PEND_RESP_) || '[]').forEach(pon); } catch (e) {}
  microFilasTodas_().forEach(function (m) {
    if (m.origen !== REG_ORIGEN_SESION_) return;
    var ve = null, ruta = function () { return (ve = ve || regVista_(m)).ruta; }, grupos = {};
    ((phGuion_(m) || {}).opciones || []).forEach(function (g) { grupos[g.grupo] = g.opciones || []; });
    (m.ajustes || []).forEach(function (a) {
      if (a.de !== 'juan' || a.tipo === 'nota' || pendDia_(a.ts) !== hoy) return;
      var el = a.tipo === 'eleccion', id = (el ? 'pr:' : 'pj:') + m.id;
      if (el && !a.opcion) { pon({ id: id, quitar: true, ts: Number(a.ts) }); return; }   // la deshizo
      pon({ id: id, titulo: m.nombre, titulo_corto: el ? pruebaTituloDe_(m.guion, m.nombre) : tituloEnCuatro_(m.nombre), ruta: ruta(), tipo: el ? 'eleccion' : 'respuesta', respuesta: pendRespTexto_(a, grupos), ts: Number(a.ts) || 0 });
    });
  });
  var l = Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 20);
  proyectoRutaPoner_(l.filter(function (z) { return !z.ruta; }));
  l.forEach(function (z) { if (!z.titulo_corto) z.titulo_corto = tituloEnCuatro_(z.titulo); });
  return l;
}
/* Robot: para_juan → lo mismo que Juan ve en Pendientes › Para ti, en corto: { total, items: [{ id, cta, titulo, ruta }] }. */
function pendParaJuanRobot_() {
  var adm = agPrincipal_(); if (!adm || !adm.email) return { ok: false, error: 'sin administrador principal' };
  var items = pendItems_(null, adm).filter(function (x) { return x.seccion === 'atencion'; }).sort(PEND_ORDEN_), pr = pendPruebasDeJuan_(adm);
  proyectoRutaPoner_(items.filter(function (x) { return !x.ruta; }));
  items.concat(pr.lista || []).forEach(function (x) { pendVestir_(x); });
  var crudas = items.length + (pr.lista || []).length, l = pendParaTiTarjetas_(pendAgrupar_(items).concat(pr.lista || []));
  var ya = []; try { ya = pendRespondidas_().map(function (r) { return { id: r.id, titulo: r.titulo_corto, respuesta: r.respuesta }; }); } catch (e) {}
  return { ok: true, total: l.length, sin_agrupar: crudas, items: l, avisos: pendParaTiAvisos_(l), respondidas_hoy: ya };
}
/* ── Para ti agrupado (Juan, 17-dic-2026: que ahí esté todo lo que necesitamos de él, «ordenado, claro y fácil»; con 66
   tarjetas casi iguales no se cumplía). Decisión 076 (docs/decisiones/076-para-ti-agrupado.md). Puro: lo prueba
   .github/pendientes-para-ti.js.
   · Promesa vencida (promesadueno.js): UNA tarjeta por subproyecto, «N promesas vencidas», con cada promesa adentro y sus
     opciones: lo que se le manda a un huésped pide el sí de Juan para ese texto exacto, así que no hay «sí a todas».
   · «Ticket … listo» (segundoplano.js): UNA tarjeta por subproyecto, «N encargos listos», la lista adentro y una acción
     para todos («Ya los revisé»).
   · Red de salidas (redsalidas.js): solo la revisión más nueva; las viejas ya no dicen la verdad (y redSalidasRevisar_ las
     cierra al hacer la siguiente).
   · Dos tarjetas con el mismo título y subproyecto: juntas también, nunca dos iguales una debajo de la otra. ── */
var PEND_PARA_TI_MAX_ = 15;
/* Un encargo de segundo plano ya terminado («Ticket … listo») que solo avisa no le pide nada a Juan: va a Notificaciones
   (Leer), no a Para ti. Se queda en Para ti si su resumen pregunta o pide algo, o si quedó un borrador sin enviar (sin su
   sí, segundoplano.js) o falló. Puro. */
var PEND_PIDE_ALGO_ = /\?|borrador|no sali[óo]|no (pude|se pudo|se envi)|fall[óo]|error|necesito|tu s[ií]\b|confirm|decid|elig|elij|aprueb|autoriz|revisa(r|lo|la)?\b|responde|¿/i;
var PEND_SIN_SI_ = /borrador|no sali[óo] nada|¿\s*(?:te |se |le )?(?:lo|la|los|las) (?:env[ií]o|mando)|fall[óo]|no pude/i;
function pendEncargoSoloAvisa_(x) {
  if (x.tipo !== 'atencion' || x.origen !== 'segundo_plano' || !/^Ticket T-/.test(String(x.titulo || ''))) return false;
  var tj = null; try { tj = x.tarjeta ? (typeof x.tarjeta === 'string' ? JSON.parse(x.tarjeta) : x.tarjeta) : null; } catch (e) {}
  if (tj && tj.tipo === 'pregunta' && (tj.opciones || []).length >= 2) return false;
  return !PEND_PIDE_ALGO_.test(String(x.resumen || '')) && !PEND_SIN_SI_.test(String(x.detalle || '').slice(0, 1500));
}   // más tarjetas sueltas que esto y para_juan avisa: algo se repite sin agrupar
function pendGrupoDe_(x) {
  var sub = (x.ruta && x.ruta.texto) || x.proyecto || '';
  if (x.origen === 'promesa') return { k: 'promesa|' + sub, tipo: 'promesa' };
  if (x.origen === 'segundo_plano' && /^Ticket T-/.test(String(x.titulo || ''))) return { k: 'encargo|' + sub, tipo: 'encargo' };
  return { k: 'igual|' + (x.titulo_corto || x.titulo) + '|' + sub, tipo: 'igual' };
}
function pendAgrupar_(items) {
  var sal = items.filter(function (x) { return x.origen === 'red_salidas'; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); })[0];
  var l = items.filter(function (x) { return x.origen !== 'red_salidas' || x === sal; }), n = {};
  l.forEach(function (x) { var k = pendGrupoDe_(x).k; n[k] = (n[k] || 0) + 1; });
  l.forEach(function (x) {
    var g = pendGrupoDe_(x), c = n[g.k]; if (c < 2) { delete x.grupo; return; }
    x.grupo = { k: g.k, n: c, titulo: g.tipo === 'promesa' ? c + ' promesas vencidas' : g.tipo === 'encargo' ? c + ' encargos listos' : x.titulo_corto,
      cta: g.tipo === 'promesa' ? 'Elige en cada una' : g.tipo === 'encargo' ? 'Revísalos' : 'Revísalas', todas: g.tipo === 'encargo' ? 'Ya los revisé' : '' };
  });
  return l;
}
/* Lo que Juan ve: una tarjeta por grupo (con sus ids) y las sueltas. */
function pendParaTiTarjetas_(l) {
  var out = [], por = {};
  l.forEach(function (x) {
    var ruta = x.ruta && x.ruta.texto || '';
    if (!x.grupo) { out.push({ id: x.id, cta: x.cta, titulo: x.titulo_corto || x.titulo, ruta: ruta }); return; }
    if (por[x.grupo.k]) { por[x.grupo.k].ids.push(x.id); return; }
    out.push(por[x.grupo.k] = { id: 'g:' + x.grupo.k, cta: x.grupo.cta, titulo: x.grupo.titulo, ruta: ruta, n: x.grupo.n, ids: [x.id] });
  });
  return out;
}
/* La pirámide: avisa si hay más de PEND_PARA_TI_MAX_ tarjetas sueltas o dos con el mismo título y subproyecto. */
function pendParaTiAvisos_(t) {
  var av = [], vistos = {}, sueltas = t.filter(function (x) { return !x.n; }).length;
  if (sueltas > PEND_PARA_TI_MAX_) av.push(sueltas + ' tarjetas sueltas en Para ti (más de ' + PEND_PARA_TI_MAX_ + '): agrupa lo que se repite en pendAgrupar_.');
  t.forEach(function (x) { var k = x.titulo + '|' + x.ruta; if (vistos[k]) av.push('Dos tarjetas iguales: «' + x.titulo + '» en ' + (x.ruta || 'sin subproyecto') + '.'); vistos[k] = 1; });
  return av;
}
/* Cierra las tarjetas abiertas de un origen, salvo una (la red de salidas: la revisión nueva reemplaza a las viejas). */
function pendReemplazar_(origen, salvo, motivo) {
  var sh = hojaPend_(), ce = PEND_CAB_.indexOf('estado') + 1, cm = PEND_CAB_.indexOf('motivo') + 1, n = 0;
  pendFilas_().forEach(function (x) {
    if (x.origen !== origen || String(x.estado) !== 'abierto' || String(x.id) === String(salvo || '')) return;
    sh.getRange(x.fila, ce).setValue('resuelto'); sh.getRange(x.fila, cm).setValue(celdaSegura_(motivo)); n++;
    if (x.ret_id) { try { retResolver_(adminPorEmail_(x.email), [String(x.ret_id)]); } catch (e) {} }
    try { temaTarjetaResuelta_(x); } catch (e) {}
  });
  if (n) { try { pcSucio_(); } catch (e) {} }
  return n;
}
/* Lo que Juan tiene que probar en Pendientes (Juan, 17-dic-2026: «quiero quitar de ahí todas las pruebas de cosas que ya se
   implementaron; solo las pruebas de ABC»): solo las de elegir que de verdad lo esperan, las mismas de pruebas_para_juan
   (pruebahistorial.js). Las de producto no entran: las prueban los bots después de unir. Decisión 075. */
function pendPruebasDeJuan_(adm) {
  var t = pruebaTarjetas_(adm), pj = pruebasParaJuan_(), si = {};
  ((pj && pj.pruebas) || []).forEach(function (x) { si['pr:' + x.id] = x.tipo || 'elegir'; });
  var lista = (t.lista || []).filter(function (p) { return si[p.id] === 'elegir'; });
  lista.forEach(function (p) { p.tipo = 'elegir'; });
  return { lista: lista, probadas: t.probadas || [], total: lista.length };
}
/* Notificaciones (la campana): lo que no pide nada —para leer, ya listo, lo que Claude está trabajando o publicando— y
   el historial de avisos de Alma (3 días), cada uno en su esfera. Los avisos de algo que sí pide acción se marcan
   «pendiente» y llevan a Pendientes. `lista` sigue igual para las versiones viejas de la página. */
function notificacionesTodo_(ses, v) {
  var quien = vozWebAdmin_(ses); if (!quien) return { ok: false, error: 'usuario' };
  return pcRespuesta_('noti', quien, v, function () { return notificacionesArmar_(ses); });
}
function notificacionesArmar_(ses) {
  var base = vozNotificaciones_(ses); if (!base.ok) return base;
  var adm = paraClaudePrincipalSes_(ses), items = [];
  if (adm) {
    pendItems_(ses, adm, true).filter(function (x) { return x.seccion !== 'atencion'; }).forEach(function (x) {
      items.push({ id: String(x.id), ts: x.ts || Date.now(), area: x.area, proyecto: x.proyecto || '', titulo: x.titulo || '', texto: x.resumen || '', estado: x.estado || '',
        detalle: x.detalle || x.original || '', responder: x.responder || undefined, resolver: x.resolver || undefined, resolver_texto: x.resolver_texto || undefined, enlaces: x.enlaces || [], fuente: x.fuente, enlace: ((x.acciones || [])[0] || {}).url || '' });
    });
    var porRet = {}, ahora = Date.now(), filas = pendFilas_(), rets = []; filas.forEach(function (r) { if (r.ret_id) porRet[String(r.ret_id)] = r; porRet[String(r.id)] = r; });   // la re-pregunta lleva el id de la tarjeta
    try { rets = retLeer_(adm); } catch (e) {}
    (base.lista || []).forEach(function (a) {
      var r = porRet[String(a.id)];
      /* nivel: el mismo de la notificación hablada (avisoNivel_, calle.js): 1 urgente · 2 pide algo de Juan · 3 aviso. Lo usa el halo de la roca (sa-nav.js). */
      items.push({ id: 'av:' + a.id + ':' + a.ts, ts: a.ts, area: r ? r.area : '', proyecto: r ? String(r.proyecto || '') : '', titulo: r ? String(r.titulo || '') : '', texto: a.texto,
        pendiente: !!(r && r.tipo === 'atencion' && pendVivo_(r, ahora)), fuente: 'aviso', nivel: typeof avisoNivel_ === 'function' ? avisoNivel_(a, rets, filas) : Number(a.nivel) || 3 });
    });
  }
  items.sort(function (a, b) { return b.ts - a.ts; });
  proyectoRutaPoner_(items.filter(function (x) { return !x.ruta; }));
  return { ok: true, lista: base.lista, items: items, areas: pendAreas_(items), proyectos: proyectoGrupos_(items), total: items.length };
}

/* «Responder» en una tarjeta que necesita algo de Juan. Lo de Claude (una pregunta o algo que falló) le llega a Claude como
   seguimiento, con lo que pidió y lo que respondió; lo de Alma lo atiende Alma como un mensaje del chat, con la tarjeta de
   contexto. En los dos casos la tarjeta se cierra: lo que siga aparece como una tarjeta nueva. */
function pendResponder_(ses, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  var texto = String(b.texto || '').trim(), id = String(b.id || ''); if (!texto || !id) return { ok: false, error: 'faltan datos' };
  if (b.huella && !chatsVigente_(ses, id, b.huella)) return { ok: false, cambio: true, error: 'Esto cambió. Míralo otra vez antes de decidir.' };   // se contesta lo que se vio (chatsHuella_, chats.js)
  pcUltimaBorrar_('pend', adm);
  /* Con la action de su tarjeta (uiAccion_, ui.js): la opción exacta, no un texto que haya que adivinar. */
  var notaUi = uiNotaPendiente_(b.accion, id);
  /* La tarjeta de un microproyecto (#374): una opción o «Responder» a lo que Claude preguntó es un ajuste del mismo
     microproyecto y le llega a Claude con el historial (microproyectos.js). */
  if (/^mp:/.test(id)) {
    var mSuelto = microLeer_(id.slice(3));
    if (microSiSueltoConOpciones_(mSuelto, texto)) return { ok: false, error: 'Claudio te preguntó con opciones: toca una (' + mSuelto.opciones.slice(0, 5).join(' · ') + ') o escribe tu respuesta.' };
    return microResponder_(adm, id.slice(3), texto);
  }
  if (/^pj:/.test(id)) return regResponder_(adm, id.slice(3), texto, b);   // un proyecto de una sesión de Claude Code (registro.js)
  var x = pendFilas_().filter(function (r) { return String(r.id) === id; })[0];
  /* El canal del chat: «app» por defecto; el Hub manda «hub» y el modo calle (calle.js, respuesta hablada a una notificación) «calle». */
  var canal = { hub: 'hub', calle: 'calle' }[String(b.canal || '')] || 'app';
  if (x) {
    /* Lo que manda algo afuera (un huésped, una reseña) se contesta una sola vez: ya resuelta, no se repite. Decisión 199 (docs/decisiones/199-el-centro-de-mando-no-cambia-solo.md) */
    if (/^(promesa|amenidad|resenas)$/.test(String(x.origen)) && String(x.estado) === 'resuelto') return { ok: false, error: 'Esa ya quedó resuelta.' };
    /* «No puedo decidir, me falta X» (o «ya no me traigas X»), escrito, en Otra respuesta o con voz: X entra a la lista de
       ese tipo de decisión y la misma decisión vuelve completa (contextoaprende.js). Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
    var pide = x.tipo === 'atencion' && String(x.estado) === 'abierto' && typeof contextoPideFalta_ === 'function' ? contextoPideFalta_(texto) : null;
    if (pide) { var rCtx = contextoFaltaRecibida_(ses, adm, x, pide); if (rCtx) return rCtx; }
    /* Una pregunta de la vara («cerrada»: ¿A o B?): la respuesta vuelve a quien preguntó, sin un turno de Alma (vara.js).
       Decisión 020 (docs/decisiones/020-la-vara-con-puntaje.md) */
    if (x.origen === 'vara') return varaRespondida_(ses, x, texto, b.accion);
    /* Una promesa vencida o el aviso de una amenidad cerrada: «Sí, mándalo» manda el texto; otra cosa es el dato que faltaba
       (promesadueno.js, amenidades.js). Decisión 050 (docs/decisiones/050-promesas-con-dueno.md) */
    if ((x.origen === 'promesa' || x.origen === 'amenidad') && typeof promTarjetaRespondida_ === 'function') {
      var rPm = (typeof amenTarjetaRespondida_ === 'function' ? amenTarjetaRespondida_(ses, adm, x, texto) : null) || promTarjetaRespondida_(ses, adm, x, texto);
      if (rPm) return rPm;
    }
    /* La respuesta pública de una reseña difícil: publicar, otra versión, no responder, o la suya (resenas.js).
       Decisión 168 (docs/decisiones/168-resenas-dificiles-se-responden-solas.md) */
    if (x.origen === 'resenas' && typeof resenaTarjetaRespondida_ === 'function') { var rRs = resenaTarjetaRespondida_(ses, adm, x, texto); if (rRs) return rRs; }
    /* Un borrador para Claude sin enviar (chat.js): «Mándalo», «Agregar algo» o «No lo envíes» desde la tarjeta. */
    if (x.origen === 'claude_borrador') {
      var rb = chatBorradorTurno_(adm, null, texto, canal, { desdeTarjeta: true });
      if (rb) { try { pendResolver_(ses, id, { sinTema: true }); } catch (e) {} return { ok: true, a: 'alma', respuesta: rb.alma && rb.alma.texto || '' }; }
    }
    /* Una pregunta sin responder del chat (chat.js): es la respuesta a esa pregunta, en el mismo chat. */
    var nota = x.origen === 'pregunta'
      ? 'Juan responde desde el Centro de mando a la pregunta que le dejaste en este chat: «' + String(x.detalle || x.titulo).slice(0, 1500) + '»\nAtiende su respuesta como respuesta a esa pregunta.'
      : 'Juan responde desde el Centro de mando a esta tarjeta tuya: «' + x.titulo + '». ' + (x.resumen || '') + (x.detalle ? '\nLo que habías dicho: ' + String(x.detalle).slice(0, 1500) : '') +
        '\nAtiende su respuesta como siguiente paso de ese tema.';
    nota += notaUi; nota = envioSinMarca_(nota);
    /* Las opciones que armó el modelo dicen qué hacer, no aprueban un texto. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
    var cxR = null; try { cxR = JSON.parse(String(x.contexto || 'null')); } catch (e) {}
    var armada = typeof decisionEsArmada_ === 'function' && decisionEsArmada_(cxR, texto);
    if (armada) nota = ENVIO_ARMADA_FRASE_ + ' Haz lo que dice, pero no es su sí a ningún mensaje, pago ni borrado: si hay que escribirle a alguien, muéstrale primero el texto exacto y espera su sí.\n' + nota;
    if (x.tema_id) { try { nota += temaNotaTarjeta_(String(x.tema_id)); } catch (e) {} }   // un pedido de socio: escribirle y cerrar al resolverse (temas.js)
    /* La respuesta de Juan a un socio queda en su tema («espera: alma») antes del turno: si Alma no le escribe, la tarjeta
       vuelve (socioresponde.js). Decisión 017 (docs/decisiones/017-socios-siempre-respuesta.md). */
    if (x.tema_id) { try { socioJuanRespondio_(String(x.tema_id), texto); } catch (e) { console.error('socioJuanRespondio_: ' + e); } }
    /* Pendientes vive en la app de Alma: su respuesta entra a su Chat con Alma con canal «app» (el Hub puede mandar «hub»). */
    var r; if (armada) { ENVIO_ARMADA_TURNO_ = true; envioArmadaRecordar_(texto); }   // el freno de envíos lo mira (envioArmadaTurno_, envioconfirma.js)
    try { r = opProcesar_(adm, texto, canal, [], nota, x.tema_id ? { tema: String(x.tema_id), por: 'tarjeta' } : null); } finally { ENVIO_ARMADA_TURNO_ = false; }
    if (!r.ok) return r;
    try { pendResolver_(ses, id, { sinTema: true }); } catch (e) {}
    var out = { ok: true, a: 'alma', respuesta: r.alma && r.alma.texto || '' };
    if (r.conversar) out.conversar = true;
    if (r.seguira) out.seguira = true;
    if (r.borrador) out.borrador = r.borrador;
    return out;
  }
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'), v = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, PARA_CLAUDE_CAB_.length).getValues() : [];
  var c = v.filter(function (r) { return String(r[0]) === id; })[0]; if (!c) return { ok: false, error: 'Ya no encuentro esa tarjeta.' };
  if (c[15]) { var rm = microResponder_(adm, String(c[15]), texto); if (rm.ok) paraClaudeMarcar_(id, 'hecho', 'Juan respondió en el Centro de mando'); return rm; }
  var rc = paraClaudeCrear_(adm, { titulo: tituloCorto_('Respuesta: ' + c[6], 100), app: c[3] || 'Otro', tipo: c[4] || 'mejora', prioridad: c[5] || 'normal',
    que_quiere: texto + '\n\nEs la respuesta de Juan (desde el Centro de mando) a lo que le dijiste sobre «' + c[6] + '».\nLO QUE PIDIÓ: ' + String(c[7] || '').slice(0, 2500),
    privado: 'LO QUE RESPONDISTE: ' + String(c[11] || '').slice(0, 3000) });
  if (!rc.ok) return rc;
  paraClaudeMarcar_(id, 'hecho', 'Juan respondió en el Centro de mando');
  return { ok: true, a: 'claude', respuesta: rc.claude ? 'Listo, quedó tu respuesta.' : rc.nota || '' };
}
/* La nota de voz de «Responder»: llega en base64 y vuelve en texto, para que Juan la vea antes de enviarla. */
function pendNota_(ses, b) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal.' };
  if (!b.audio || String(b.audio).length > 12000000) return { ok: false, error: 'La nota está vacía o es muy larga.' };
  var t = transcribir_(Utilities.newBlob(Utilities.base64Decode(String(b.audio)), String(b.mime || 'audio/mp4').split(';')[0], 'nota'));
  return t ? { ok: true, texto: t } : { ok: false, error: 'No te entendí. ¿La grabas otra vez o la escribes?' };
}


/** Título que nunca se corta a mitad de frase: si pasa del largo, se corta en la última palabra entera y lleva «…». */
function tituloCorto_(t, max) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  var c = t.slice(0, max), i = c.lastIndexOf(' ');
  return (i > max * 0.5 ? c.slice(0, i) : c).replace(/[\s,;:.\-–—]+$/, '') + '…';
}

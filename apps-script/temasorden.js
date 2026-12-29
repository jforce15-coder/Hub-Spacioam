/* ═══ RECLASIFICACIÓN DE TEMAS DE NOCHE (#1102 T6; Juan, 27-nov-2026) ═════════════════════════════════════════════
   Juan: «luego de un tiempo determinado, automáticamente, Alma regresa, revisa y reclasifica. Algunas veces se puede meter
   a algún proyecto o algún proceso o departamento dentro de la empresa».
   · Una vez al día, de noche (de 1:00 a 5:00 en Guatemala), desde aprender() (el disparador de cada hora; sin disparador
     nuevo). Revisa los temas CHICOS del administrador principal: abiertos, nacidos en las últimas 48 h y con TOR_CHICO_
     mensajes o menos en su chat.
   · Una sola llamada al modelo rápido con SOLO nombres (los temas chicos, los demás temas vivos, los proyectos abiertos del
     Registro y los equipos de Alma), nunca los textos. Para cada tema chico decide: quedarse, juntarse con otro tema,
     ligarse a un proyecto o ligarse a un proceso o departamento (Operaciones, Huéspedes, Finanzas, Crecimiento, Marketing,
     Mantenimiento, Mejora, Desarrollo). Tope: TOR_TOPE_DIA_ llamadas al día.
   · Nunca borra: «juntar» cambia el tema_id de sus mensajes (ALMA_OPERATIVO y ALMA_WHATSAPP) al tema destino y cierra el
     chico con su resultado («Alma lo juntó con …»). Cada movida queda en ALMA_TEMAS_MOVIDOS con los mensajes que tocó; el
     chat muestra «Alma lo movió de A a B» bajo cada uno (chatHilo_) y «Deshacer» los regresa y reabre el tema
     (torDeshacer_, solo lo que sigue en el destino). Ligar a un proyecto o a un equipo no mueve mensajes: queda anotado.
   · Robot de solo lectura temas_movidos { dias }. */

var TOR_CAB_ = ['id', 'ts', 'tipo', 'de_id', 'de_titulo', 'a_id', 'a_titulo', 'op_ids', 'wa_filas', 'deshecho', 'por'];
var TOR_VENTANA_H_ = 48, TOR_CHICO_ = 3, TOR_LOTE_ = 25, TOR_TOPE_DIA_ = 1, TOR_HORAS_ = [1, 5], TOR_FILAS_ = 1500;
var TOR_TIPOS_ = { quedar: 1, juntar: 1, proyecto: 1, equipo: 1 };

function torHoja_() { return hojaCrear_('ALMA_TEMAS_MOVIDOS', TOR_CAB_); }
function torFilas_() {
  var sh = torHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, TOR_CAB_.length).getValues().map(function (r, i) {
    var o = { fila: i + 2 }; TOR_CAB_.forEach(function (k, j) { o[k] = r[j] == null ? '' : r[j]; });
    ['id', 'tipo', 'de_id', 'de_titulo', 'a_id', 'a_titulo', 'deshecho', 'por'].forEach(function (k) { o[k] = String(o[k]); });
    try { o.op_ids = JSON.parse(String(r[7] || '[]')) || []; } catch (e) { o.op_ids = []; }
    try { o.wa_filas = JSON.parse(String(r[8] || '[]')) || []; } catch (e) { o.wa_filas = []; }
    o.ts = Number(o.ts) || temaTsMs_(o.ts); return o;
  });
}
/* Para el chat: { id de mensaje: { id de la movida, texto «Alma lo movió de A a B» } } de lo que no se deshizo. */
function torPorMensaje_() {
  var m = {}; torFilas_().forEach(function (f) { if (f.tipo !== 'juntar' || f.deshecho) return; f.op_ids.forEach(function (id) { m[id] = { id: f.id, texto: torTexto_(f) }; }); }); return m;
}
/* Los temas ligados a un proyecto o a un equipo (lo último que no se deshizo): { tema_id: «Proyecto · X» }. */
function torLigados_() {
  var m = {}; torFilas_().forEach(function (f) { if ((f.tipo === 'proyecto' || f.tipo === 'equipo') && !f.deshecho) m[f.de_id] = (f.tipo === 'proyecto' ? 'Proyecto · ' : 'Equipo · ') + f.a_titulo; }); return m;
}
function torTexto_(f) { return 'Alma lo movió de «' + f.de_titulo + '» a «' + f.a_titulo + '»'; }

/* La respuesta de la IA → [{ i, accion, a }] (a: el número del tema, el número del proyecto o el nombre del equipo). */
function torLeerRespuesta_(t) {
  var m = String(t || '').match(/\[[\s\S]*\]/); if (!m) return [];
  var a = []; try { a = JSON.parse(m[0]); } catch (e) { return []; }
  return (Array.isArray(a) ? a : []).filter(function (x) { return x && x.i != null && TOR_TIPOS_[String(x.accion)]; }).map(function (x) { return { i: Number(x.i), accion: String(x.accion), a: x.a == null ? '' : String(x.a) }; });
}
/* Pura (se prueba en .github/temas-orden.js): de lo que dijo la IA, qué se hace. chicos/temas/proyectos: [{ id, nombre }];
   equipos: ['Operaciones', …]. Nunca junta un tema consigo mismo, ni con uno que también se va, ni dos veces el mismo. */
function torPlan_(resp, chicos, temas, proyectos, equipos) {
  var plan = [], vanse = {};
  resp.forEach(function (r) { if (r.accion === 'juntar' && chicos[r.i - 1]) vanse[chicos[r.i - 1].id] = 1; });
  var hecho = {};
  resp.forEach(function (r) {
    var c = chicos[r.i - 1]; if (!c || hecho[c.id] || r.accion === 'quedar') return;
    if (r.accion === 'juntar') {
      var t = temas[Number(r.a) - 1]; if (!t || t.id === c.id || vanse[t.id]) return;
      plan.push({ tipo: 'juntar', de: c, a: t });
    } else if (r.accion === 'proyecto') {
      var p = proyectos[Number(r.a) - 1]; if (!p) return;
      plan.push({ tipo: 'proyecto', de: c, a: p });
    } else if (r.accion === 'equipo') {
      var e = (equipos || []).filter(function (x) { return momNorm_(x) === momNorm_(r.a); })[0]; if (!e) return;
      plan.push({ tipo: 'equipo', de: c, a: { id: momNorm_(e), nombre: e } });
    }
    hecho[c.id] = 1;
  });
  return plan;
}
function torPreguntar_(chicos, temas, proyectos, equipos) {
  var lista = function (l) { return l.map(function (x, i) { return (i + 1) + '. ' + x.nombre + (x.esfera ? ' (' + x.esfera + ')' : ''); }).join('\n') || '(ninguno)'; };
  USO_DET_ = 'temas de noche'; USO_REF_ = '';
  var r = '';
  try {
    r = claude_(CFG.MODELO_CLASIFICADOR, 1200, JSON.stringify({
      rol: 'Ordenas los temas que Alma lleva con el administrador de Spacio AM.',
      tarea: 'Para cada TEMA CHICO, decide si se queda solo, se junta con un tema existente, se liga a un proyecto o se liga a un equipo.',
      contexto: 'Solo tienes los nombres. Un tema chico tiene pocos mensajes de los últimos 2 días.',
      pasos: ['Junta solo si es claramente el mismo asunto que otro tema.', 'Liga a un proyecto si es parte de ese proyecto.', 'Liga a un equipo si es trabajo de ese proceso o departamento.', 'Si dudas, se queda.'],
      restricciones: ['Nunca juntes temas de personas o apartamentos distintos.', 'Equipos válidos: ' + equipos.join(', ') + '.'],
      formato_de_respuesta: 'Solo un arreglo JSON: [{"i":1,"accion":"quedar|juntar|proyecto|equipo","a":"número del tema o del proyecto, o el nombre del equipo"}].'
    }), 'TEMAS CHICOS:\n' + lista(chicos) + '\n\nTEMAS:\n' + lista(temas) + '\n\nPROYECTOS:\n' + lista(proyectos), 0) || '';
  } catch (e) { console.error('torPreguntar_: ' + e); }
  finally { USO_DET_ = ''; }
  return torLeerRespuesta_(r);
}

/* Las filas de una hoja (las últimas TOR_FILAS_) que llevan ese tema: OP → ids; WA → número de fila y msg_id. */
function torFilasDeTema_(sh, cab, temaId, admin) {
  var n = sh.getLastRow(); if (n < 2) return [];
  var desde = Math.max(2, n - TOR_FILAS_ + 1), cT = cab.indexOf('tema_id'), cI = cab.indexOf('id'), cU = cab.indexOf('usuario'), cM = cab.indexOf('msg_id'), out = [];
  sh.getRange(desde, 1, n - desde + 1, cab.length).getValues().forEach(function (r, i) {
    if (String(r[cT] || '') !== temaId || (cU >= 0 && admin && String(r[cU]) !== admin)) return;
    out.push({ fila: desde + i, id: cI >= 0 ? String(r[cI]) : '', msg: cM >= 0 ? String(r[cM] || '') : '' });
  });
  return out;
}
function torJuntar_(de, a, por) {
  var shO = hojaOp_(), shW = hojaWA_(), cO = OP_CAB_.indexOf('tema_id') + 1, cW = WA_CAB_.indexOf('tema_id') + 1;
  var fO = torFilasDeTema_(shO, OP_CAB_, de.id, de.admin), fW = torFilasDeTema_(shW, WA_CAB_, de.id, '');
  fO.forEach(function (x) { shO.getRange(x.fila, cO).setValue(a.id); });
  fW.forEach(function (x) { shW.getRange(x.fila, cW).setValue(a.id); });
  var t = temaLeer_(de.id); if (t) temaCerrar_(t, 'Alma lo juntó con «' + a.nombre + '»');
  return { op_ids: fO.map(function (x) { return x.id; }), wa_filas: fW.map(function (x) { return [x.fila, x.msg]; }) };
}
function torAnotar_(tipo, de, a, mov, por) {
  var id = 'mv' + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
  torHoja_().appendRow([id, Date.now(), tipo, de.id, celdaTexto_(de.nombre), a.id, celdaTexto_(a.nombre), JSON.stringify((mov && mov.op_ids) || []), JSON.stringify((mov && mov.wa_filas) || []), '', por || 'Alma']);
  return id;
}

/* La pasada: o = { forzar (fuera de horario o ya hecha hoy), ahora, seco (solo dice el plan) }. */
function torSiToca_() {
  var ahora = Date.now(), h = +Utilities.formatDate(new Date(ahora), CFG.TZ, 'H'), dia = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  if (h < TOR_HORAS_[0] || h >= TOR_HORAS_[1]) return null;
  var P = PropertiesService.getScriptProperties(); if (P.getProperty('TOR_DIA') === dia) return null;
  P.setProperty('TOR_DIA', dia);
  return temasReclasificar_({ ahora: ahora });
}
function temasReclasificar_(o) {
  o = o || {}; var ahora = o.ahora || Date.now(), dia = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd'), P = PropertiesService.getScriptProperties();
  var cuenta = {}; try { cuenta = JSON.parse(P.getProperty('TOR_CUENTA') || '{}') || {}; } catch (e) {}
  if (cuenta.dia !== dia) cuenta = { dia: dia, llamadas: 0 };
  if (cuenta.llamadas >= TOR_TOPE_DIA_ && !o.seco) return { ok: true, salto: 'tope del día' };
  var jefe = chatPrincipal_(); if (!jefe) return { ok: false, error: 'sin principal' };
  TEMA_MEMO_ = null;
  var filas = opFilas_(jefe.email, 3000), n = {}; filas.forEach(function (f) { if (f.tema) n[f.tema] = (n[f.tema] || 0) + 1; });
  var nom = chatTemaNombres_(), esf = {}; chatTemasDe_(filas, nom).forEach(function (t) { esf[t.id] = t.esfera; });
  var mios = temaFilas_().filter(function (t) { return t.admin === jefe.email && t.estado === 'abierto' && nom[t.id]; });
  var chicos = mios.filter(function (t) { return ahora - t.creado < TOR_VENTANA_H_ * 3600000 && (n[t.id] || 0) >= 1 && (n[t.id] || 0) <= TOR_CHICO_; }).slice(-TOR_LOTE_)
    .map(function (t) { return { id: t.id, nombre: nom[t.id], esfera: esf[t.id] || '', admin: t.admin }; });
  if (!chicos.length) return { ok: true, chicos: 0, plan: [] };
  var temas = mios.filter(function (t) { return temaVivo_(t, ahora); }).sort(function (a, b) { return b.actualizado - a.actualizado; }).slice(0, 40)
    .map(function (t) { return { id: t.id, nombre: nom[t.id], esfera: esf[t.id] || '' }; });
  var proyectos = []; try { proyectos = regLista_({}).slice(0, 40).map(function (p) { return { id: p.id, nombre: String(p.nombre || '').slice(0, 80) }; }).filter(function (p) { return p.nombre; }); } catch (e) { console.error('torProyectos: ' + e); }
  var equipos = (typeof EQS_ !== 'undefined' ? EQS_ : []).map(function (e) { return e.n; });
  var resp = torPreguntar_(chicos, temas, proyectos, equipos);
  cuenta.llamadas++; P.setProperty('TOR_CUENTA', JSON.stringify(cuenta));
  var plan = torPlan_(resp, chicos, temas, proyectos, equipos);
  var hechos = plan.map(function (x) { return { tipo: x.tipo, de: x.de.nombre, a: x.a.nombre }; });
  if (o.seco) return { ok: true, chicos: chicos.length, plan: hechos, aplicado: false };
  plan.forEach(function (x) {
    try { var mov = x.tipo === 'juntar' ? torJuntar_(x.de, x.a) : null; torAnotar_(x.tipo, x.de, x.a, mov, 'Alma'); } catch (e) { console.error('temasReclasificar_ ' + x.tipo + ': ' + e); }
  });
  console.log('temasReclasificar_: ' + JSON.stringify({ chicos: chicos.length, movidas: plan.length }));
  return { ok: true, chicos: chicos.length, plan: hechos, aplicado: true };
}

/* «Deshacer»: los mensajes que siguen en el destino vuelven al tema de antes y ese tema se reabre. */
function torDeshacer_(id, por) {
  var f = torFilas_().filter(function (x) { return x.id === id; })[0];
  if (!f) return { ok: false, error: 'No encuentro esa movida.' };
  if (f.deshecho) return { ok: true, ya: true };
  if (f.tipo === 'juntar') {
    var shO = hojaOp_(), cO = OP_CAB_.indexOf('tema_id') + 1, cI = OP_CAB_.indexOf('id');
    var ids = {}; f.op_ids.forEach(function (x) { ids[x] = 1; });
    var n = shO.getLastRow(), desde = Math.max(2, n - TOR_FILAS_ * 2 + 1);
    if (n >= 2) shO.getRange(desde, 1, n - desde + 1, OP_CAB_.length).getValues().forEach(function (r, i) { if (ids[String(r[cI])] && String(r[cO - 1]) === f.a_id) shO.getRange(desde + i, cO).setValue(f.de_id); });
    var shW = hojaWA_(), cW = WA_CAB_.indexOf('tema_id') + 1, cM = WA_CAB_.indexOf('msg_id');
    f.wa_filas.forEach(function (x) { var r = shW.getRange(x[0], 1, 1, WA_CAB_.length).getValues()[0]; if (String(r[cW - 1]) === f.a_id && String(r[cM] || '') === String(x[1] || '')) shW.getRange(x[0], cW).setValue(f.de_id); });
    TEMA_MEMO_ = null; var t = temaLeer_(f.de_id);
    if (t && t.estado === 'cerrado') { t.estado = 'abierto'; t.resultado = ''; t.cerrado = ''; t.actualizado = Date.now(); temaGuardar_(t); }
  }
  torHoja_().getRange(f.fila, TOR_CAB_.indexOf('deshecho') + 1, 1, 2).setValues(celdaSegura_([[new Date().toISOString(), String(por || '').slice(0, 60)]]));
  return { ok: true };
}

/* Robot de solo lectura: temas_movidos { dias ≤ 14 }. */
function torRobot_(b) {
  var dias = Math.max(1, Math.min(14, Number(b && b.dias) || 3)), desde = Date.now() - dias * 86400000, c = {}; try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty('TOR_CUENTA') || '{}'); } catch (e) {}
  return { ok: true, dias: dias, llamadas: c, movidas: torFilas_().filter(function (f) { return f.ts >= desde; }).map(function (f) {
    return { id: f.id, ts: new Date(f.ts).toISOString(), tipo: f.tipo, de: f.de_titulo, a: f.a_titulo, mensajes: f.op_ids.length + f.wa_filas.length, deshecho: f.deshecho || '' };
  }) };
}

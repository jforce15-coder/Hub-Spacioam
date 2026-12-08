/* ═══ LA LISTA DE ALMA (issue #1036; Juan, 25-nov-2026) ═══════════════════════════════════════════════════════════
   «Una lista viva de todo lo que requiere la atención del usuario: mensajes, notificaciones, decisiones y lo importante…
   Alma no avisa de todo. Solo menciona lo que esté más alto de la lista. El usuario la puede consultar cuando quiera. Alma
   la puede recorrer: esta es la lista, vamos con el primero.»
   UNA lista por administrador (listaArmar_), sin internet ni IA al armarla, que junta y liga (por ret_id y tema_id, y por
   la conversación del huésped) lo que hoy vivía repetido en hasta 4 lugares:
     · las tarjetas «Necesita tu sí» de Pendientes (pendFilas_, como pendItems_) y, para el principal, lo de Desarrollo que
       le pregunta algo (pcDesarrollo_, la misma caché de un minuto);
     · los temas por retomar (VOZ_RET) que no tienen ya su tarjeta;
     · las decisiones del equipo abiertas (DECISIONES) y las promesas al huésped abiertas o vencidas.
   Todo pasa antes por la Vigencia (vigFiltrar_): lo que ya no tiene sentido no entra. La respuesta se guarda 20 s con su
   huella, como Pendientes (pcRespuesta_, pendcache.js).
   PUNTAJE (Gmail y Horvitz: el costo de demorar), en código y nunca en el prompt:
     P = 100 × (0.35·Plazo + 0.25·Importancia + 0.15·Espera + 0.15·Área + 0.10·Novedad) × Afinidad
     Plazo max(0, 1 − horas_al_plazo/48), 1 si venció · Importancia nivel 1 = 1, 2 = 0.6, 3 = 0.2, + 0.2 con dinero o reseña
     en riesgo · Espera min(1, horas esperando/24) · Área operativo 1, administrativo 0.5, financiero 0.4 · Novedad
     2^(−horas/12) desde lo último que pasó · Afinidad 0.7 a 1.3, aprendida por persona y tipo (listaAprender_), y nunca
     baja un nivel 1 ni un plazo vencido.
   CUATRO SALIDAS (Linear): hacer · posponer (vuelve antes si hay actividad nueva) · pasar a alguien («esperando a…») ·
   descartar con motivo. Resuelto = hecho, decidido, pasado a alguien o descartado: escucharlo no lo resuelve. Nada sale a
   nadie: pasar a alguien deja la marca, y escribirle es otro pedido con su confirmación de siempre.
   CUÁNDO HABLA ALMA (listaDecir_): solo al final de una interacción y solo en el Modo calle o en conferencia (la app lo
   decide, MomentoAviso; aquí llega en vozAvisos con b.ahora): como mucho 1, con P ≥ LISTA_UMBRAL_, no dicho en
   LISTA_DICHO_H_ horas ni pospuesto. Con el mood Urgencia (jornada.js), la urgencia primero y siempre (sin umbral ni pausa
   de 4 h; a lo mucho una vez cada LISTA_URG_MIN_). En el descanso, solo nivel 1.
   RECORRIDO («¿qué tengo pendiente?», listaInstantanea_, sin IA): el total por área, el primero con sus datos y sus
   salidas, y así; el orden queda congelado (solo entra arriba un nivel 1 nuevo) y cada LISTA_SEGUIMOS_ pregunta «¿seguimos?».
   Pantalla: alma/lista.html (Tablero | Lista, recordado por persona). Robots: lista_ver. Check: .github/lista.js. */

var LISTA_PESOS_ = { plazo: 0.35, importancia: 0.25, espera: 0.15, area: 0.15, novedad: 0.10 };
var LISTA_AREAS_ = { operativo: 1, administrativo: 0.5, financiero: 0.4 };
var LISTA_AREA_NOMBRE_ = { operativo: 'Operativo', administrativo: 'Administrativo', financiero: 'Financiero' };
var LISTA_ORDEN_AREA_ = ['operativo', 'administrativo', 'financiero'];
var LISTA_IMP_ = { 1: 1, 2: 0.6, 3: 0.2 };
/* Juan, 25-nov-2026 («A»): una decisión del equipo sin movimiento por más de 24 h baja a nivel 2 y Alma ya no la dice
   sola (queda «callada»); sigue en La lista y la pasada de Vigencia de cada hora la revisa. */
var LISTA_DEC_VIEJA_H_ = 24;
var LISTA_UMBRAL_ = 60, LISTA_DICHO_H_ = 4, LISTA_URG_MIN_ = 30, LISTA_SEGUIMOS_ = 3, LISTA_REC_MIN_ = 30, LISTA_MAX_ = 40;
var LISTA_AFIN_ = [0.7, 1.3];
var LISTA_APRENDE_ = { hacer: 0.05, pasar: 0.02, posponer: -0.03, descartar: -0.06 };
var LISTA_RIESGO_RX_ = /reembols|devoluci[oó]n|refund|cobr|pago|factur|dinero|dep[oó]sito|multa|rese[ñn]a|review|calificaci[oó]n|estrellas/i;
var LISTA_FINANZAS_RX_ = /factur|pago|cobr|reembols|dinero|banco|transferencia|impuesto|\bisr\b|\biva\b|n[oó]mina|presupuesto|gasto|ingreso|dep[oó]sito|liquidaci[oó]n|estado de cuenta/i;
var LISTA_ADMIN_RX_ = /desarrollo|claude|claudio|proyecto|socio|contrato|documento|permiso|llave|cuenta de|usuario|plantilla|reporte|equipo de|cambio|unir|pr\b/i;
var LISTA_POSPONER_H_ = 3;
/* Juan, 8-dic-2026 («Sí»): un socio que espera la respuesta de Juan va arriba de La lista, por encima de las promesas
   vencidas (ese día las primeras ~40 eran promesas vencidas y la tarjeta del socio quedaba enterrada). La marca es la
   tarjeta abierta con origen «socio» (socioConsultaJuan_ o la vuelta de socioDeudasRevisar_, socioresponde.js), nunca el
   texto: es nivel 1, no baja a nivel 2 con las horas y deja de serlo cuando Juan la contesta (la tarjeta se cierra).
   Solo cambia el ORDEN: la voz la trata como antes (nivel 2 y su puntaje de nivel 2, listaVozDe_), así que no suma avisos
   ni «esto es urgente», y la Urgencia de la jornada no la cuenta (CALLE_ORIGEN_URGENTE_ no cambia).
   Decisión 017 (docs/decisiones/017-socios-siempre-respuesta.md). Check: .github/socios-respuesta.js. */
var LISTA_SOCIO_ORIGEN_ = 'socio';
function listaSocioEspera_(x) { return !!x && x.tipo === 'atencion' && String(x.origen || '') === LISTA_SOCIO_ORIGEN_; }
/* Lo que cuenta para hablar (listaDecir_): el socio arriba se dice como antes, con nivel 2 y su puntaje de nivel 2. */
function listaVozDe_(x) { return x && x.socio ? { P: Number(x.Pvoz) || 0, nivel: 2 } : { P: x ? x.P : 0, nivel: x ? x.nivel : 3 }; }

/* ── El estado de cada administrador (pospuestos, pasados, dichos, vista, afinidad): una propiedad, ≤ 9 KB. ── */
function listaClave_(adm) { return 'LISTA_' + (typeof jornadaClave_ === 'function' ? jornadaClave_(adm) : String(adm.email).replace(/\W/g, '').slice(0, 16)); }
function listaEst_(adm) {
  var e = {}; try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty(listaClave_(adm)) || '{}') || {}; } catch (x) {}
  ['pos', 'pas', 'dicho', 'afin', 'des'].forEach(function (k) { e[k] = e[k] || {}; });
  return e;
}
function listaEstGuardar_(adm, e) {
  var ahora = Date.now(), dia = 86400000;
  Object.keys(e.pos).forEach(function (k) { if (e.pos[k].hasta < ahora - dia) delete e.pos[k]; });
  Object.keys(e.pas).forEach(function (k) { if (e.pas[k].ts < ahora - 14 * dia) delete e.pas[k]; });
  Object.keys(e.dicho).forEach(function (k) { if (e.dicho[k] < ahora - dia) delete e.dicho[k]; });
  Object.keys(e.des).forEach(function (k) { if (e.des[k].ts < ahora - 7 * dia) delete e.des[k]; });
  var s = JSON.stringify(e);
  while (s.length > 8500) { var ks = Object.keys(e.des).concat(Object.keys(e.pas)); if (!ks.length) break; delete e.des[ks[0]]; delete e.pas[ks[0]]; s = JSON.stringify(e); }
  PropertiesService.getScriptProperties().setProperty(listaClave_(adm), s);
}

/* ── El área (operativo primero, luego administrativo y financiero) ── */
function listaArea_(x) {
  var t = String(x.titulo || '') + ' ' + String(x.detalle || '') + ' ' + String(x.proyecto || '');
  if (x.esfera === 'finanzas' || LISTA_FINANZAS_RX_.test(t) && x.fuente !== 'promesa' && x.fuente !== 'decision') return 'financiero';
  if (x.fuente === 'desarrollo' || x.proyecto === 'Desarrollo' || (x.esfera && x.esfera !== 'proposito')) return 'administrativo';
  if (x.fuente === 'promesa' || x.fuente === 'decision') return 'operativo';
  return LISTA_ADMIN_RX_.test(t) && !/hu[ée]sped|llegada|salida|limpieza|check|reserva|apartamento|c[oó]digo/i.test(t) ? 'administrativo' : 'operativo';
}

/* ── El puntaje (puro: se prueba solo) → { P, partes, af } ── */
function listaPuntaje_(it, ahora, afin) {
  ahora = ahora || Date.now();
  var hPlazo = it.vence ? (it.vence - ahora) / 3600000 : null;
  var plazo = hPlazo === null ? 0 : hPlazo <= 0 ? 1 : Math.max(0, 1 - hPlazo / 48);
  var imp = Math.min(1, (LISTA_IMP_[it.nivel] || 0.6) + (it.riesgo ? 0.2 : 0));
  var espera = it.espera ? Math.min(1, Math.max(0, (ahora - it.espera) / 3600000 / 24)) : 0;
  var area = LISTA_AREAS_[it.area] || 0.5;
  var nov = Math.pow(2, -Math.max(0, (ahora - (it.actividad || it.creado || ahora)) / 3600000) / 12);
  var af = Math.max(LISTA_AFIN_[0], Math.min(LISTA_AFIN_[1], Number(afin) || 1));
  if ((it.nivel === 1 || plazo === 1) && af < 1) af = 1;   // el aprendizaje nunca baja un nivel 1 ni un plazo vencido
  var base = 100 * (LISTA_PESOS_.plazo * plazo + LISTA_PESOS_.importancia * imp + LISTA_PESOS_.espera * espera + LISTA_PESOS_.area * area + LISTA_PESOS_.novedad * nov);
  return { P: Math.round(base * af), af: Math.round(af * 100) / 100, partes: { plazo: Math.round(plazo * 100) / 100, importancia: Math.round(imp * 100) / 100, espera: Math.round(espera * 100) / 100, area: area, novedad: Math.round(nov * 100) / 100 } };
}
/* «Por qué va primero», en palabras simples, de lo que más pesa. */
function listaPorque_(it, ahora) {
  var p = it.partes || {}, r = [];
  if (it.vence) r.push(p.plazo >= 1 ? 'ya venció' : it.vence - ahora < 24 * 3600000 ? 'vence en ' + listaHoras_(it.vence - ahora) : '');
  if (it.socio) r.push('un socio te está esperando');
  else if (it.nivel === 1) r.push('es urgente (nivel 1)');
  if (it.riesgo) r.push('hay dinero o una reseña en juego');
  if (p.espera >= 0.25) r.push('espera hace ' + listaHoras_(ahora - it.espera));
  if (p.novedad >= 0.8) r.push('es nuevo');
  r.push(LISTA_AREA_NOMBRE_[it.area].toLowerCase());
  return r.filter(Boolean).slice(0, 3).join(' · ');
}
function listaHoras_(ms) { var m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + ' min' : m < 2880 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' días'; }
function listaMs_(x) { if (typeof x === 'number') return x; var t = Date.parse(String(x || '')); return isNaN(t) ? Number(x) || 0 : t; }

/* ── Las fuentes → elementos { id, fuente, fid, titulo, detalle, nivel, vence, creado, espera, actividad, conv, url,
   tipo (para aprender), riesgo, esfera, proyecto, ret, tema, huesped, propiedad } ── */
function listaFuentes_(adm, o) {
  o = o || {}; var out = [], ahora = Date.now(), ppal = esAdminPrincipal_(adm), email = String(adm.email).toLowerCase();
  /* La ficha de la voz (o.hasta, guardia 7-dic-2026, pc1796658549005): cada fuente revisa el plazo antes de empezar y apunta
     sus ms en o.pasos; con o.seco, vigFiltrar_ no cierra nada (sin escribir ni candado: eso lo hace la pasada de cada hora). */
  var vence = function () { if (o.hasta && Date.now() > o.hasta) { o.cortada = true; return true; } return false; };
  var paso = function (k, t) { if (o.pasos) o.pasos[k] = (o.pasos[k] || 0) + (Date.now() - t); };
  var vo = function (x) { if (o.seco) { x = x || {}; x.seco = true; } return x; }, tf;
  if (vence()) return out;
  tf = Date.now();
  var urgOrig = typeof CALLE_ORIGEN_URGENTE_ !== 'undefined' ? CALLE_ORIGEN_URGENTE_ : ['rojo', 'escalado', 'promesa'];
  /* 1 · Tarjetas «Necesita tu sí» (las mismas de Pendientes). */
  var pends = []; try { pends = pendFilas_(); } catch (e) { console.error('lista pend: ' + e); }
  var suyas = pends.filter(function (x) { return String(x.email).toLowerCase() === email && x.tipo === 'atencion' && pendVivo_(x, ahora); });
  if (typeof vigFiltrar_ === 'function') suyas = vigFiltrar_('pendiente', suyas, vo());
  var rets = {}, temas = {};
  suyas.forEach(function (x) {
    if (x.ret_id) rets[String(x.ret_id)] = 1; if (x.tema_id) temas[String(x.tema_id)] = 1;
    var origen = String(x.origen || ''), conv = typeof vigConvDe_ === 'function' ? vigConvDe_(String(x.detalle || '') + ' ' + String(x.resumen || '')) : '', socio = listaSocioEspera_(x);
    out.push({ id: 'pd:' + x.id, fuente: 'pendiente', fid: String(x.id), titulo: String(x.titulo || x.resumen || '').slice(0, 120), detalle: String(x.resumen || '').slice(0, 300), socio: socio,
      nivel: socio || urgOrig.indexOf(origen) >= 0 ? 1 : 2, creado: x.ts, espera: x.ts, actividad: x.ts, tipo: 'pend:' + (origen || 'otro'),
      esfera: String(x.area || ''), proyecto: String(x.proyecto || ''), ret: String(x.ret_id || ''), tema: String(x.tema_id || ''), conv: conv });
  });
  paso('r_pend', tf);
  /* 2 · Lo de Desarrollo que le pregunta algo (solo el principal; la caché de un minuto de Pendientes). */
  if (vence()) return out;
  tf = Date.now();
  if (ppal && o.ses !== false) {
    try { var rc = pcDesarrollo_(o.ses || { email: adm.email }, adm); (rc && rc.ok ? rc.lista : []).filter(function (p) { return pendDesarrolloSeccion_(p) === 'atencion'; }).forEach(function (p) {
      out.push({ id: 'dv:' + p.id, fuente: 'desarrollo', fid: String(p.id), titulo: String(p.titulo || '').slice(0, 120), detalle: String(p.pregunta || p.resumen || '').slice(0, 300), nivel: 2,
        creado: ahora - 3600000, actividad: ahora - 3600000, tipo: 'desarrollo', esfera: 'proposito', proyecto: 'Desarrollo' }); }); } catch (e) { console.error('lista desarrollo: ' + e); }
  }
  paso('r_dev', tf);
  /* 3 · Temas por retomar sin tarjeta. */
  if (vence()) return out;
  tf = Date.now();
  try {
    var rl = retLeer_(adm); if (typeof vigFiltrar_ === 'function') rl = vigFiltrar_('retomar', rl, vo({ adm: adm }));
    rl.forEach(function (x) {
      if (rets[String(x.id)]) return;
      out.push({ id: 'rt:' + x.id, fuente: 'retomar', fid: String(x.id), titulo: (retTema_(x) || String(x.texto)).slice(0, 120), detalle: String(x.texto || '').slice(0, 300),
        nivel: Number(x.imp) >= 3 && ahora - x.ts < 24 * 3600000 ? 1 : Number(x.imp) <= 1 ? 3 : 2, creado: x.ts, actividad: x.ult || x.ts, tipo: 'retomar:' + (x.origen || 'otro'), esfera: 'proposito', ret: String(x.id) });
    });
  } catch (e) { console.error('lista retomar: ' + e); }
  paso('r_ret', tf);
  /* 4 · Decisiones del equipo abiertas y promesas al huésped (lo operativo de todos los administradores). */
  if (vence()) return out;
  tf = Date.now();
  var porConv = {};
  try {
    var dD = decFilas_(), decs = typeof vigFiltrar_ === 'function' ? vigFiltrar_('decision', dD.filas, vo()) : dD.filas;
    decs.filter(function (f) { return f.estado === 'abierta'; }).forEach(function (f) {
      var c = {}; try { c = JSON.parse(f.contexto || '{}') || {}; } catch (e) {}
      var t = listaMs_(f.creado), urg = /rojo|escal|urgen|emergen/i.test(String(f.origen || '') + ' ' + String(f.motivo || ''));
      /* El motivo a veces es una clave interna («urgente_sin_solucion»): entonces, lo que pasó en palabras. */
      var mot = /^[a-z0-9_]+$/.test(String(f.motivo || '')) ? String(c.texto || '').replace(/\s+/g, ' ').slice(0, 80) || 'un caso de huésped' : String(f.motivo || 'un caso de huésped');
      var it = { id: 'dc:' + f.id, fuente: 'decision', fid: String(f.id), titulo: 'Decidir: ' + mot.slice(0, 100), detalle: String(c.texto || '').slice(0, 240),
        nivel: urg && !(ahora - t > LISTA_DEC_VIEJA_H_ * 3600000) ? 1 : 2, callada: ahora - t > LISTA_DEC_VIEJA_H_ * 3600000, creado: t, espera: t, actividad: t, conv: String(f.resId || ''), url: decEnlace_(f.resId), tipo: 'decision', huesped: jornadaPilaL_(c.huesped), propiedad: String(c.propiedad || '').slice(0, 30) };
      porConv[it.conv] = it; out.push(it);
    });
  } catch (e) { console.error('lista decisiones: ' + e); }
  paso('r_dec', tf);
  if (vence()) return out;
  tf = Date.now();
  try {
    var dP = promFilas_(), proms = typeof vigFiltrar_ === 'function' ? vigFiltrar_('promesa', dP.filas, vo({ sh: dP.sh, filas: dP.filas })) : dP.filas;
    proms.filter(function (f) { return promViva_(f) && !(typeof promEsInterna_ === 'function' && promEsInterna_(f)); }).forEach(function (f) {
      var t = listaMs_(f.creada), v = listaMs_(f.vence), venc = f.estado === 'vencida';
      var d = porConv[String(f.conv_id)];
      if (d) { d.vence = Math.min(d.vence || Infinity, v || Infinity); if (d.vence === Infinity) d.vence = 0; if (venc && !d.callada) d.nivel = 1; d.detalle = (d.detalle + ' · Promesa (' + promTipoNombre_(f) + '): ' + String(f.que || '')).slice(0, 300); return; }   // la misma conversación: un solo elemento
      out.push({ id: 'pr:' + f.id, fuente: 'promesa', fid: String(f.id), titulo: (venc ? 'Promesa vencida' : 'Promesa') + ' · ' + promTipoNombre_(f) + ': ' + String(f.que || '').slice(0, 100), detalle: String(f.texto || '').slice(0, 240),
        nivel: venc ? 1 : 2, vence: v, creado: t, espera: t, actividad: t, conv: String(f.conv_id || ''), url: decEnlace_(f.conv_id), tipo: 'promesa:' + (f.tipo || 'otro'),
        huesped: jornadaPilaL_(f.huesped), propiedad: String(f.propiedad || '').slice(0, 30) });
    });
  } catch (e) { console.error('lista promesas: ' + e); }
  paso('r_prom', tf);
  out.forEach(function (it) { it.area = listaArea_(it); it.riesgo = LISTA_RIESGO_RX_.test(it.titulo + ' ' + it.detalle); });
  /* Permisos por rol: el principal ve todo; los demás, lo operativo y lo administrativo, sin lo personal ni Desarrollo. */
  /* Lo privado de una conversación (familia, esferas personales, marca del principal, correos) pasa por la puerta única (privado.js). */
  if (!ppal) out = out.filter(function (it) { return it.area !== 'financiero' && it.fuente !== 'desarrollo' && (!it.esfera || it.esfera === 'proposito') && (!it.conv || privadoPuedeVer_(adm, it.conv)); });
  return out;
}
function jornadaPilaL_(n) { return typeof jornadaPila_ === 'function' ? jornadaPila_(n) : String(n || '').split(/\s+/)[0]; }

/* ── La lista → { ok, items (por P), areas, total, cerradas (Vigencia, 24 h), vista, ts } ── */
function listaArmar_(adm, o) {
  o = o || {}; var ahora = Date.now(), e = listaEst_(adm);
  var its = listaFuentes_(adm, o), visibles = [], esperando = [];
  if (o.cortada) return { ok: true, cortada: true, items: [], areas: [], total: 0 };   // la ficha de la voz no alcanzó (o.hasta)
  its.forEach(function (it) {
    var pos = e.pos[it.id];
    if (pos && pos.hasta > ahora && !(it.actividad > pos.desde)) { it.pospuesto = new Date(pos.hasta).toISOString(); if (!o.todos) return; }   // vuelve antes con actividad nueva
    var pas = e.pas[it.id]; if (pas) { it.esperando = pas.a; esperando.push(it); if (!o.todos) return; }
    var s = listaPuntaje_(it, ahora, e.afin[it.tipo]); it.P = s.P; it.partes = s.partes; it.af = s.af;
    if (it.socio) it.Pvoz = listaPuntaje_(Object.assign({}, it, { nivel: 2 }), ahora, e.afin[it.tipo]).P;   // para la voz, como antes (listaVozDe_)
    it.porque = listaPorque_(it, ahora);
    visibles.push(it);
  });
  visibles.sort(function (a, b) { return ((b.socio ? 1 : 0) - (a.socio ? 1 : 0)) || (b.P - a.P) || (a.nivel - b.nivel) || (LISTA_ORDEN_AREA_.indexOf(a.area) - LISTA_ORDEN_AREA_.indexOf(b.area)); });
  visibles = visibles.slice(0, LISTA_MAX_);
  var areas = LISTA_ORDEN_AREA_.map(function (k) { return { k: k, n: LISTA_AREA_NOMBRE_[k], total: visibles.filter(function (x) { return x.area === k; }).length }; });
  var cerr = (typeof vigCerradosLeer_ === 'function' ? vigCerradosLeer_() : []).filter(function (x) { return ahora - x.ts < 24 * 3600000; }).slice(-12).reverse()
    .map(function (x) { return { fuente: x.fuente, id: x.id, texto: String(x.texto || '').slice(0, 120), motivo: String(x.motivo || '').replace(/^Alma lo cerró:\s*/, ''), ts: x.ts }; });
  /* Con plazo ya vencido no se lee la Urgencia: lee la bandeja y las tarjetas y se comía 4-7 s fuera del plazo (guardia 7-dic-2026, parte 2). */
  var urg = []; if (!(o.hasta && Date.now() > o.hasta)) { try { urg = typeof jornadaUrgencias_ === 'function' ? jornadaUrgencias_(adm) : []; } catch (x) {} }
  return { ok: true, items: visibles.map(listaPublico_), areas: areas, total: visibles.length, esperando: esperando.map(listaPublico_).slice(0, 10),
    cerradas: cerr, urgencia: urg.length ? { texto: urg[0].texto, por: urg[0].por } : null, vista: e.vista || 'tablero', umbral: LISTA_UMBRAL_ };
}
/* La misma lista para la voz, la app y el recorrido: guardada LISTA_CACHE_S_ y vieja en cuanto algo cambia (pcSucio_). */
var LISTA_CACHE_S_ = 60;
function listaRapida_(adm) {
  var c = CacheService.getScriptCache(), k = 'lista_c_' + listaClave_(adm), g = {}; try { g = c.getAll([k, 'pc_sucio']) || {}; } catch (e) {}
  var s = null; try { s = g[k] ? JSON.parse(g[k]) : null; } catch (e) {}
  if (s && s.t > (Number(g.pc_sucio) || 0)) return s.l;
  var l = listaArmar_(adm, { ses: false });
  try { var t = JSON.stringify({ t: Date.now(), l: l }); if (t.length < 95000) { c.put(k, t, LISTA_CACHE_S_); c.put(listaVozClave_(adm), t, LISTA_VOZ_S_); } } catch (e) {}
  return l;
}
/* ── La lista para la VOZ (compuerta de la voz híbrida 30-nov, segunda ronda: «muéstrame los pendientes» tardó 8,3 s en
   armarse dentro de la respuesta rápida, y lo dijo con códigos y paréntesis). La llamada la arma al empezar (retFicha_ →
   listaFicha_ → listaRapida_) y la voz la usa LISTA_VOZ_S_ mientras nada cambie (pc_sucio, como la de un minuto); solo si
   no está, se arma. El chat y WhatsApp siguen con la lista fresca. ── */
var LISTA_VOZ_S_ = 900;
function listaVozClave_(adm) { return 'lista_v_' + listaClave_(adm); }
/* La de la caché (sin armar) o null. */
function listaVozCache_(adm) {
  var c = CacheService.getScriptCache(), k = listaVozClave_(adm), g = {}; try { g = c.getAll([k, 'pc_sucio']) || {}; } catch (e) { return null; }
  var s = null; try { s = g[k] ? JSON.parse(g[k]) : null; } catch (e) {}
  return s && s.t > (Number(g.pc_sucio) || 0) ? s.l : null;
}
function listaParaVoz_(adm) { return listaVozCache_(adm) || listaRapida_(adm); }
/* Un título dicho en voz: sin paréntesis, sin códigos (HM2K8X, conv_…, #1036), sin enlaces ni números largos. Pura. */
function listaHablable_(t) {
  var sinCodigo = function (w) {
    var n = w.replace(/^[^\wÁÉÍÓÚÑáéíóúñ#]+|[^\wÁÉÍÓÚÑáéíóúñ]+$/g, '');
    if (!n) return true;
    if (/^#\d/.test(n) || /_/.test(n)) return false;                                   // #1036, conv_…
    if (/\d/.test(n) && /[A-Za-z]/.test(n) && n.length >= 6) return false;             // HM2K8XQ4Z (B7 o 3B sí se dicen)
    if (/^\d{6,}$/.test(n.replace(/[-.]/g, ''))) return false;                          // un número de reserva o un teléfono
    return true;
  };
  return String(t || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/[·•|—–]/g, ', ')
    .split(/\s+/).filter(sinCodigo).join(' ')
    .replace(/\s+([,.;:])/g, '$1').replace(/([,;:])(\s*[,;:])+/g, '$1').replace(/^[\s,.;:]+|[\s,;:]+$/g, '').replace(/\s+(?:de|del|a|al|en|con|para|y)$/i, '').trim();
}
/* El total por área en voz: «3 operativos y 2 administrativos». */
function listaAreasHabladas_(areas) {
  var p = (areas || []).filter(function (a) { return a.total; }).map(function (a) { var n = String(a.n || '').toLowerCase(); return a.total + ' ' + (a.total === 1 ? n : n + 's'); });
  return p.length > 1 ? p.slice(0, -1).join(', ') + ' y ' + p[p.length - 1] : p.join('');
}
/* Para el prompt corto de la voz (vozfluida.js): lo más alto de La lista, solo si ya está en la caché (nunca la arma). */
function listaVozResumen_(adm) {
  var l = null; try { l = listaVozCache_(adm); } catch (e) { l = null; }
  if (!l || !l.items) return '';
  if (!l.items.length) return '\nLA LISTA (pendientes de este administrador): no tiene nada pendiente.';
  return '\nLA LISTA (pendientes de este administrador, ' + l.total + ': ' + listaAreasHabladas_(l.areas) + '; el primero es el más urgente): ' +
    l.items.slice(0, 3).map(function (x, i) { return (i + 1) + '. ' + listaHablable_(x.titulo) + (x.huesped ? ', de ' + listaHablable_(x.huesped) : '') + (x.propiedad ? ' en ' + listaHablable_(x.propiedad) : ''); }).join('; ') + '.';
}
/* Lo que sale del Hub (a la pantalla o al robot): sin el texto largo ni datos de contacto. */
function listaPublico_(it) {
  return { id: it.id, fuente: it.fuente, titulo: it.titulo, detalle: String(it.detalle || '').replace(/\+?\d[\d\s().-]{7,}\d/g, '').slice(0, 240), area: it.area, nivel: it.nivel, P: it.P, porque: it.porque,
    partes: it.partes, af: it.af, vence: it.vence ? new Date(it.vence).toISOString() : '', creado: it.creado ? new Date(it.creado).toISOString() : '', url: it.url || '',
    huesped: it.huesped || '', propiedad: it.propiedad || '', pospuesto: it.pospuesto || '', esperando: it.esperando || '', riesgo: !!it.riesgo, callada: !!it.callada,
    socio: !!it.socio, Pvoz: it.socio ? it.Pvoz : undefined };
}

/* ── Las 4 salidas. → { ok, … }. o: { hasta (posponer, ISO), a (pasar: a quién), motivo (descartar) } ── */
function listaSalida_(adm, id, salida, o) {
  o = o || {}; id = String(id || ''); salida = String(salida || '');
  if (['hacer', 'posponer', 'pasar', 'descartar'].indexOf(salida) < 0) return { ok: false, error: 'salida' };
  var it = listaFuentes_(adm, { ses: false }).filter(function (x) { return x.id === id; })[0];
  if (!it && /^dv:/.test(id)) it = { id: id, fuente: 'desarrollo', fid: id.slice(3), tipo: 'desarrollo' };   // lo de Desarrollo no se lee aquí (va a GitHub)
  if (!it) return { ok: false, error: 'Ya no encuentro ese pendiente (quizá ya se resolvió).' };
  var e = listaEst_(adm), quien = String(adm.nombre || 'Juan').split(/\s+/)[0], motivo = '';
  if (salida === 'posponer') {
    var h = o.hasta ? listaMs_(o.hasta) : Date.now() + LISTA_POSPONER_H_ * 3600000; if (!(h > Date.now())) return { ok: false, error: 'Elige una hora que todavía no pasó.' };
    e.pos[id] = { hasta: h, desde: Date.now() };
  } else if (salida === 'pasar') {
    var a = String(o.a || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!a) return { ok: false, error: '¿A quién se lo paso?' };
    e.pas[id] = { a: a, ts: Date.now() }; motivo = quien + ' se lo pasó a ' + a;
    if (it.fuente === 'pendiente' || it.fuente === 'retomar') listaCerrarFuente_(adm, it, motivo, e);
  } else {
    motivo = salida === 'hacer' ? quien + ': hecho' : quien + ' lo descartó' + (o.motivo ? ': ' + String(o.motivo).replace(/\s+/g, ' ').slice(0, 120) : '');
    listaCerrarFuente_(adm, it, motivo, e);
  }
  listaAprender_(e, it.tipo, salida);
  delete e.dicho[id];
  listaEstGuardar_(adm, e);
  try { pcSucio_(); } catch (x) {}
  return { ok: true, id: id, salida: salida, motivo: motivo };
}
/* Hecho o descartado: se cierra en su fuente con su motivo (y se puede reabrir: vigReabrir_). */
function listaCerrarFuente_(adm, it, motivo, e) {
  if (it.fuente === 'pendiente') { var x = pendFilas_().filter(function (r) { return String(r.id) === it.fid; })[0]; if (x) pendCerrarCon_(x, 'resuelto', motivo); }
  else if (it.fuente === 'retomar') { var c = retLeer_(adm).filter(function (r) { return String(r.id) === it.fid; })[0]; if (c) e.des[it.id] = { ts: Date.now(), copia: c }; retResolver_(adm, [it.fid]); }
  else if (it.fuente === 'promesa') { var d = promFilas_(), f = d.filas.filter(function (r) { return r.id === it.fid; })[0]; if (f) { promCerrar_(d.sh, f, /hecho/.test(motivo) ? 'cumplida' : PROM_NO_APLICA_, motivo, '', String(adm.nombre || 'Juan').slice(0, 60) + ' (La lista)'); try { promInboxSync_(f.conv_id, d.filas); } catch (x) {} } }
  else if (it.fuente === 'decision') decisionCerrar_(it.conv, String(adm.nombre || 'Juan').split(/\s+/)[0] + ' · ' + motivo.slice(0, 60));
  else if (it.fuente === 'desarrollo') e.pas[it.id] = { a: 'Claudio', ts: Date.now() };   // lo de Desarrollo lo cierra Claudio: aquí solo sale de la lista
  if (it.fuente !== 'retomar' && it.fuente !== 'desarrollo') e.des[it.id] = { ts: Date.now(), fuente: it.fuente, fid: it.fid };
}
/* Reabrir lo que Alma cerró por vigencia o lo que se descartó aquí. */
function listaReabrir_(adm, fuente, id) {
  var e = listaEst_(adm), k = Object.keys(e.des).filter(function (x) { return x === id || e.des[x].fid === id; })[0];
  if (k && e.des[k].copia) { var c = e.des[k].copia; retCambiar_(adm, function (l) { if (!l.some(function (y) { return y.id === c.id; })) l.push(c); }); delete e.des[k]; listaEstGuardar_(adm, e); try { pcSucio_(); } catch (x) {} return { ok: true }; }
  if (k) { fuente = e.des[k].fuente; id = e.des[k].fid; delete e.des[k]; listaEstGuardar_(adm, e); }
  delete e.pas[String(id)]; return vigReabrir_(fuente, id);
}

/* ── Aprendizaje suave (por persona y por tipo): cada salida mueve la afinidad un poco, entre 0.7 y 1.3. Lo que se
   hace sube, lo que se descarta baja; nunca baja un nivel 1 ni un plazo vencido (listaPuntaje_). ── */
function listaAprender_(e, tipo, salida) {
  if (!tipo || !LISTA_APRENDE_[salida]) return;
  var a = Number(e.afin[tipo]) || 1;
  a = a + LISTA_APRENDE_[salida];
  e.afin[tipo] = Math.round(Math.max(LISTA_AFIN_[0], Math.min(LISTA_AFIN_[1], a)) * 100) / 100;
}

/* ── Lo que la app dice al terminar una interacción (vozAvisos con b.ahora). → aviso { id, texto, nivel, lista } o null ── */
function listaDecir_(adm, o) {
  o = o || {};
  if (!adm || !adm.email || String(PropertiesService.getScriptProperties().getProperty('LISTA_DECIR') || '1') === '0') return null;
  var ahora = Date.now(), e = listaEst_(adm), l = o.lista || listaRapida_(adm), fase = typeof jornadaFase_ === 'function' ? jornadaFase_(adm).fase : '';
  var ya = o.ids || {}, cand = null, urg = l.urgencia;
  if (urg) {
    var ku = 'urg:' + String(urg.texto).slice(0, 60);
    if (!(e.dicho[ku] > ahora - LISTA_URG_MIN_ * 60000)) cand = { id: ku, texto: urg.texto, nivel: 1, urgencia: true };
  }
  if (!cand && !urg) {
    var top = (l.items || []).filter(function (x) { var v = listaVozDe_(x); return !ya[x.id] && !ya[x.id.slice(3)] && !x.callada && v.P >= LISTA_UMBRAL_ && !(e.dicho[x.id] > ahora - LISTA_DICHO_H_ * 3600000) && (fase !== 'descanso' || v.nivel === 1); })[0];
    if (top) cand = { id: top.id, texto: listaFrase_(top), nivel: listaVozDe_(top).nivel };
  }
  if (!cand || (fase === 'descanso' && cand.nivel !== 1)) return null;
  e.dicho[cand.id] = ahora; listaEstGuardar_(adm, e);
  /* Nivel 1: avisoHablarDe_ antepone «esto es urgente». La urgencia se dice tal cual y pregunta si lo ven ahora. */
  var x = String(cand.texto).replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, ''), frase = (cand.urgencia ? x.charAt(0).toUpperCase() + x.slice(1) : 'Tenemos pendiente ' + x) + '.';
  /* El id lleva su tanda de LISTA_DICHO_H_ horas: la app no repite un id que ya dijo, y pasada la pausa puede volver. La
     respuesta («sí, lo vemos») llega a su tarjeta de Pendientes o al chat con lo que era (calleAviso_). */
  var idAviso = 'ls:' + cand.id + ':' + Math.floor(ahora / (LISTA_DICHO_H_ * 3600000));
  return { id: idAviso, ts: ahora, texto: frase + (o.sinPregunta ? '' : cand.urgencia ? ' ¿Lo vemos ahora?' : ' ¿Lo retomamos?'), nivel: cand.nivel === 1 ? 1 : 2, lista: true };
}

/* «Tenemos pendiente …»: lo que sigue, dicho como persona (con quién y dónde si se sabe). */
function listaFrase_(x) {
  var resto = String(x.titulo || '').replace(/^(Decidir|Promesa vencida|Promesa):\s*/, ''), quien = x.huesped ? ' (' + x.huesped + (x.propiedad ? ', ' + x.propiedad : '') + ')' : '';
  if (x.fuente === 'decision') return 'una decisión del equipo' + quien + ': ' + resto;
  if (x.fuente === 'promesa') return (x.nivel === 1 ? 'una promesa vencida' : 'una promesa') + quien + ': ' + resto;
  return (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(resto) && !/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+\s+[A-ZÁÉÍÓÚÑ(]/.test(resto) ? resto.charAt(0).toLowerCase() + resto.slice(1) : resto) + quien;
}
/* ── Para la ficha de la voz (retFicha_): lo más alto, sin abrir con ello. ── */
function listaFicha_(adm, o) {
  var l = null;
  try {
    if (o && o.hasta) {   // la ficha de la voz (retFichaVoz_): la copia de la voz o armada con plazo y sin escribir
      l = listaVozCache_(adm);
      if (!l) {
        l = listaArmar_(adm, { ses: false, seco: true, hasta: o.hasta, pasos: o.pasos || null });
        if (l && l.cortada) return { cortada: true };
        try { var t = JSON.stringify({ t: Date.now(), l: l }); if (t.length < 95000) { var c = CacheService.getScriptCache(); c.put('lista_c_' + listaClave_(adm), t, LISTA_CACHE_S_); c.put(listaVozClave_(adm), t, LISTA_VOZ_S_); } } catch (e) {}
      }
    } else l = listaRapida_(adm);
  } catch (e) { console.error('listaFicha_: ' + e); return null; }
  if (!l || !l.items.length) return null;
  var porArea = l.areas.filter(function (a) { return a.total; }).map(function (a) { return a.total + ' ' + a.n.toLowerCase(); }).join(', ');
  var bloque = '\n\nLA LISTA DE ALMA (' + l.total + ': ' + porArea + '). NUNCA abras con un pendiente ni lo saques tú: al terminar, la app lo dice si toca. Si pregunta qué tiene pendiente, usa secretaria con «¿Qué tengo pendiente?» y sigue el recorrido (uno a la vez, con sus datos; hacer, posponer, pasar a alguien o descartar).\n' +
    l.items.slice(0, 3).map(function (x, i) { return (i + 1) + ') ' + x.titulo + (x.huesped ? ' (' + x.huesped + (x.propiedad ? ', ' + x.propiedad : '') + ')' : '') + ' — ' + x.porque; }).join('\n');
  return { id: '', total: l.total, saludo: '', bloque: bloque };
}

/* ── El recorrido, sin IA (respuestas instantáneas: chat, WhatsApp, Modo calle y la voz por secretaria) ──
   Estado en la caché (LISTA_REC_MIN_): { ids (orden congelado), i, vistos }. → { texto, acciones, tipo, esfera, subcategoria } o null */
var LISTA_EMPEZAR_RX_ = /^(?:(?:dime|dame|revisa|revisame|ver|vamos con|repasemos|recorramos|recorre|muestrame|ensename)\s+)?(?:que (?:tengo|hay|tenemos) pendientes?|que pendientes (?:tengo|hay|tenemos)|(?:mis|los) pendientes|(?:el |mi )?(?:listado|lista) de (?:mis |los )?pendientes|la lista(?: de alma)?|mi lista|que hay en (?:la|mi) lista|que me toca|que me falta)(?: de hoy| hoy| ahora)?$/;
var LISTA_SIGUIENTE_RX_ = /^(?:(?:ok|bueno|listo|vale|perfecto|ya)\s+)?(?:el )?(?:siguiente|que sigue|sigue|otro|pasa al siguiente|al siguiente|next|y el siguiente|cual sigue)$/;
var LISTA_SEGUIR_RX_ = /^(?:si|si seguimos|seguimos|sigamos|claro|dale|va|adelante|continua|continuemos|sigue)$/;
var LISTA_PARAR_RX_ = /^(?:no|ya no|basta|para|terminamos|termina|luego|despues|despues seguimos|luego seguimos|eso es todo|ya esta bien|dejalo ahi|por ahora no)$/;
var LISTA_HECHO_RX_ = /^(?:ya (?:esta|lo hice|quedo|se hizo|lo resolvi)|hecho|listo(?: ya)?|resuelto|ya)$/;
var LISTA_POSPONER_RX_ = /^(?:posponlo|pospon(?:er)?(?:lo)?|dejalo para (?:despues|luego|mas tarde|manana)|mas tarde|despues lo vemos|luego lo vemos|para manana|manana)$/;
var LISTA_DESCARTAR_RX_ = /^(?:descartalo|descarta(?:lo)?|borralo|quitalo|ya no aplica|no importa|olvidalo)(?: (?:porque|por que|ya que) (.+))?$/;
var LISTA_PASAR_RX_ = /^(?:pasaselo|pasalo|pasale(?:lo)?|delegalo|dejaselo|que lo vea|que lo resuelva|asignaselo) (?:a )?(.{2,40})$/;
var LISTA_DIA_RX_ = /^(?:de )?que (?:hablamos|hemos hablado|vimos|platicamos) hoy$|^resumen de (?:hoy|nuestro dia)$|^que paso hoy$/;
function listaRecClave_(adm) { return 'lista_rec_' + listaClave_(adm); }
function listaRecLeer_(adm) { try { return JSON.parse(CacheService.getScriptCache().get(listaRecClave_(adm)) || 'null'); } catch (e) { return null; } }
function listaRecGuardar_(adm, r) { try { if (r) CacheService.getScriptCache().put(listaRecClave_(adm), JSON.stringify(r), LISTA_REC_MIN_ * 60); else CacheService.getScriptCache().remove(listaRecClave_(adm)); } catch (e) {} }
/* o.soloLeer (la compuerta de la voz híbrida, vozhibrida.js): dice lo mismo pero no guarda el recorrido ni toca uno a
   medias (nada de hecho, posponer, descartar o pasar). */
function listaInstantanea_(adm, texto, canal, o) {
  if (!adm || !adm.email) return null;
  var soloLeer = !!(o && o.soloLeer);
  var s = typeof instNorm_ === 'function' ? instNorm_(texto) : String(texto || '').toLowerCase().trim(); if (!s || s.length > 120) return null;
  var voz = canal === 'llamada' || canal === 'calle', r = listaRecLeer_(adm), m;
  var salida = function (t) { return { texto: t, acciones: [], tipo: 'lista', esfera: 'Propósito', subcategoria: 'La lista de Alma' }; };
  if (LISTA_DIA_RX_.test(s) && typeof jornadaFicha_ === 'function') {
    var d = jornadaDiaLeer_(adm), f = jornadaFase_(adm), fi = jornadaFicha_(adm, {});
    if (!d || d.dia !== f.dia) { try { d = jornadaResumir_(adm, { forzar: !d || d.dia !== f.dia }); } catch (e) { d = null; } }
    if (!d || !d.r) return null;   // sin resumen: la IA lee la ficha del día
    return salida('Hoy (' + d.hora + '):\n' + d.r + (fi && fi.partes.otros && !voz ? '\nCon otros: lo tienes en la ficha de la bandeja.' : ''));
  }
  if (LISTA_EMPEZAR_RX_.test(s)) {
    var l = voz ? listaParaVoz_(adm) : listaArmar_(adm, {}); if (!l.items.length) { if (!soloLeer) listaRecGuardar_(adm, null); return salida('No tienes nada pendiente en La lista.' + (l.cerradas.length ? ' Hoy cerré ' + l.cerradas.length + ' sola' + (l.cerradas.length === 1 ? '' : 's') + ' porque ya no aplicaban.' : '')); }
    r = { ids: l.items.map(function (x) { return x.id; }), i: 0, n: 0, ts: Date.now(), datos: {} };
    l.items.forEach(function (x) { r.datos[x.id] = { t: x.titulo, d: x.detalle, h: x.huesped, p: x.propiedad, q: x.porque, a: x.area, n: x.nivel }; });
    var porArea = l.areas.filter(function (a) { return a.total; }).map(function (a) { return a.total + ' ' + a.n.toLowerCase(); }).join(', ');
    if (!soloLeer) listaRecGuardar_(adm, r);
    return salida((voz ? 'Tienes ' + l.total + (l.total === 1 ? ' pendiente' : ' pendientes') + (l.areas ? ': ' + listaAreasHabladas_(l.areas) : '') + '. ' : 'Tienes ' + l.total + ' (' + porArea + '). ') + listaRecItem_(r, voz));
  }
  if (soloLeer || !r || !r.ids || !r.ids.length) return null;   // sin recorrido activo, lo demás no es para La lista
  var actual = r.ids[r.i];
  if (r.preguntaSeguir) {
    if (LISTA_SEGUIR_RX_.test(s)) { r.preguntaSeguir = false; listaRecGuardar_(adm, r); return salida(listaRecItem_(r, voz)); }
    if (LISTA_PARAR_RX_.test(s)) { listaRecGuardar_(adm, null); return salida('Perfecto, lo dejamos aquí. Quedan ' + (r.ids.length - r.i) + ' en La lista.'); }
    return null;
  }
  if (LISTA_PARAR_RX_.test(s)) { listaRecGuardar_(adm, null); return salida('Perfecto, lo dejamos aquí. Quedan ' + (r.ids.length - r.i) + ' en La lista.'); }
  var hecho = '';
  if (LISTA_SIGUIENTE_RX_.test(s)) hecho = '';
  else if (LISTA_HECHO_RX_.test(s)) { var x1 = listaSalida_(adm, actual, 'hacer'); hecho = x1.ok ? 'Listo, quedó hecho. ' : ''; }
  else if (LISTA_POSPONER_RX_.test(s)) { var x2 = listaSalida_(adm, actual, 'posponer', /manana/.test(s) ? { hasta: listaMananaIso_(adm) } : {}); hecho = x2.ok ? 'Lo pospuse. ' : ''; }
  else if ((m = LISTA_DESCARTAR_RX_.exec(s))) { var x3 = listaSalida_(adm, actual, 'descartar', { motivo: m[1] || '' }); hecho = x3.ok ? 'Descartado. ' : ''; }
  else if ((m = LISTA_PASAR_RX_.exec(s))) { var x4 = listaSalida_(adm, actual, 'pasar', { a: m[1] }); hecho = x4.ok ? 'Quedó esperando a ' + m[1] + '. ' : ''; }
  else return null;   // «hazlo», «¿de qué se trata?»: la IA, con el recorrido en su turno (listaRecTurno_)
  r.i++; r.n++;
  listaRecNivel1_(adm, r);
  if (r.i >= r.ids.length) { listaRecGuardar_(adm, null); return salida(hecho + 'Eso era todo: La lista quedó al día.'); }
  if (r.n % LISTA_SEGUIMOS_ === 0) { r.preguntaSeguir = true; listaRecGuardar_(adm, r); return salida(hecho + 'Van ' + r.n + '. Quedan ' + (r.ids.length - r.i) + '. ¿Seguimos?'); }
  listaRecGuardar_(adm, r);
  return salida(hecho + listaRecItem_(r, voz));
}
function listaRecItem_(r, voz) {
  var id = r.ids[r.i], x = (r.datos || {})[id] || {};
  /* En voz: sin paréntesis, sin códigos y sin el «por qué» con sus puntos (al oído no se siguen); los datos, en palabras. */
  if (voz) {
    var t = listaHablable_(x.t) || 'un pendiente', h = listaHablable_(x.h), pr = listaHablable_(x.p);
    return (r.i ? 'El ' + (r.i + 1) + ': ' : 'El primero: ') + t + (h ? ', de ' + h : '') + (pr ? ' en ' + pr : '') + '. ¿Lo hacemos, lo pospongo o lo descarto?';
  }
  var quien = x.h ? ' (' + x.h + (x.p ? ', ' + x.p : '') + ')' : '';
  return 'El ' + (r.i + 1) + ' de ' + r.ids.length + ': ' + String(x.t || 'un pendiente') + quien + '.' + (!voz && x.d ? ' ' + String(x.d).slice(0, 200) : '') + (x.q ? ' Está arriba porque ' + x.q + '.' : '') +
    (voz ? ' ¿Lo hacemos, lo pospongo o lo descarto?' : ' ¿Lo hacemos, lo pospongo, se lo paso a alguien o lo descarto?');
}
/* Durante el recorrido el orden no cambia: solo entra arriba (en el lugar que sigue) un nivel 1 nuevo. */
function listaRecNivel1_(adm, r) {
  try {
    var nuevos = listaRapida_(adm).items.filter(function (x) { return x.nivel === 1 && r.ids.indexOf(x.id) < 0; });
    nuevos.slice(0, 2).forEach(function (x) { r.ids.splice(r.i, 0, x.id); r.datos[x.id] = { t: x.titulo, d: x.detalle, h: x.huesped, p: x.propiedad, q: x.porque, a: x.area, n: x.nivel }; });
  } catch (e) {}
}
function listaMananaIso_(adm) {
  var tz = typeof jornadaZona_ === 'function' ? jornadaZona_(adm) : CFG.TZ, hoy = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd').split('-').map(Number);
  var d = new Date(Date.UTC(hoy[0], hoy[1] - 1, hoy[2] + 1, 9));
  var off = Number(Utilities.formatDate(d, tz, 'H')) - 9;   // 9:00 de su zona
  return new Date(d.getTime() - off * 3600000).toISOString();
}
/* En el turno de la IA (opAgente_): en qué va el recorrido, para «hazlo» o «¿de qué se trata?». '' si no hay. */
function listaRecTurno_(adm) {
  var r = listaRecLeer_(adm); if (!r || !r.ids || !r.ids[r.i]) return '';
  var x = (r.datos || {})[r.ids[r.i]] || {};
  return '\n\nRECORRIDO DE LA LISTA (vas en el ' + (r.i + 1) + ' de ' + r.ids.length + '): ' + String(x.t || '') + (x.h ? ' (' + x.h + (x.p ? ', ' + x.p : '') + ')' : '') + '. ' + String(x.d || '').slice(0, 200) +
    ' Si te pide hacerlo, hazlo con tus herramientas; si es otra cosa, atiéndela y el recorrido sigue cuando diga «siguiente».';
}

/* ── La pantalla (acción «lista», sesión del administrador): { op: 'ver' | 'salida' | 'reabrir' | 'vista', v } ── */
function listaApi_(ses, b) {
  b = b || {};
  var adm = typeof chatSesAdm_ === 'function' ? chatSesAdm_(ses) : null;
  if (!adm || !adminsOp_().some(function (a) { return a.email === adm.email; })) return { ok: false, error: 'Inicia sesión con tu cuenta de administrador para ver La lista.' };
  var op = String(b.op || 'ver');
  if (op === 'ver') return pcRespuesta_('lista', adm, b.v, function () { return listaArmar_(adm, { ses: ses }); });
  if (op === 'salida') return listaSalida_(adm, b.id, b.salida, { hasta: b.hasta, a: b.a, motivo: b.motivo });
  if (op === 'reabrir') { var r = listaReabrir_(adm, String(b.fuente || ''), String(b.id || '')); try { pcSucio_(); } catch (e) {} return r; }
  if (op === 'vista') { var e = listaEst_(adm); e.vista = b.vista === 'lista' ? 'lista' : 'tablero'; listaEstGuardar_(adm, e); try { pcSucio_(); } catch (x) {} return { ok: true, vista: e.vista }; }
  return { ok: false, error: 'op' };
}
/* Robot lista_ver { email?, n, todos }: la lista de un administrador (el principal por defecto), con P y por qué. */
function listaRobot_(b) {
  b = b || {}; var adm = b.email ? adminPorEmail_(b.email) : chatPrincipal_(); if (!adm) return { ok: false, error: 'sin administrador' };
  var l = listaArmar_(adm, { todos: !!b.todos }), n = Math.max(1, Math.min(40, Number(b.n) || 12));
  return { ok: true, admin: String(adm.nombre || '').split(/\s+/)[0], total: l.total, areas: l.areas, urgencia: l.urgencia ? l.urgencia.por : '', cerradas_24h: l.cerradas.length, vista: l.vista,
    decir: (function () { var e = listaEst_(adm), top = l.items.filter(function (x) { return listaVozDe_(x).P >= LISTA_UMBRAL_; })[0]; return top ? { id: top.id, P: top.P, dicho_hace_min: e.dicho[top.id] ? Math.round((Date.now() - e.dicho[top.id]) / 60000) : null } : null; })(),
    items: l.items.slice(0, n).map(function (x) { return { id: x.id, fuente: x.fuente, area: x.area, nivel: x.nivel, socio: !!x.socio, P: x.P, partes: x.partes, af: x.af, porque: x.porque, titulo: b.textos ? x.titulo : String(x.titulo).slice(0, 40) }; }) };
}

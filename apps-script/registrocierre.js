/* ═══ CIERRE AUTOMÁTICO DE PROYECTOS (Juan, 17-dic-2026)
   Decisión 074 (docs/decisiones/074-cierre-automatico-de-proyectos.md). ═══════════════════════════════════════════════
   «El cierre de proyectos debería ser automático. Debe ser un proceso que Alma analice y determine si las acciones tomadas
   dentro de ese proyecto ameritan que se cierre, y lo debería de cerrar en automático.» Y (17-dic-2026): en el Centro de mando solo
   las pruebas de elegir (A · B · C), no las de producto: lo ya unido lo prueban los bots después de unir.
   Una sola función (regCierreAuto_), cada hora desde la Rutina de cada hora (rutinahora.js), sin disparador nuevo:
   1. Señales baratas, sin IA (regCierreMotivo_, pura; la prueba .github/cierre-proyectos.js):
      · «por probar» de producto (no de elegir) cuyo cambio ya está unido → cerrado;
      · lo que Juan eligió (A · B · C) o contestó, con un «unido» de la sesión DESPUÉS de su respuesta → cerrado;
      · en trabajo o listo de una sesión, con sus PR/issues de «dónde» ya unidos o cerrados (o un «unido» en su historial),
        sin movimiento en 1 día y sin nada pendiente en «qué falta» → cerrado;
      · listo de una sesión que no espera a nadie, sin nada pendiente, 1 día quieto → cerrado;
      · otro proyecto más nuevo del mismo Proyecto › Subproyecto con casi el mismo nombre → cerrado (reemplazado).
   2. Lo dudoso (quieto 3 días o más, sin señal) va a un juicio corto de IA barata: 10 por vuelta, una vez cada 6 h, nunca el
      mismo dos veces si no cambió; si no está segura (85 de 100), no cierra.
   Nunca: lo que espera a Juan con una pregunta, pasos o algo que revisar; una prueba de elegir que Juan no ha elegido; lo
   que una sesión tocó hoy; en pausa, bloqueado, espera externa o a Claudio; lo que Juan reabrió (30 días).
   Al cerrar: estado «cerrado» (los de Claudio de la app: su microproyecto cerrado), una línea con el porqué y lo de antes
   («antes: por probar/Juan») y UN aviso por tanda en Notificaciones con «Reabrir» (alma/proyectos.html?reabrir=<tanda>,
   regCierreReabrir_, que lo deja como estaba). Nada se borra. RCZ_APAGADO = 1 (Propiedades del script) lo apaga. */
var RCZ_IA_MAX_ = 10, RCZ_IA_CADA_H_ = 6, RCZ_IA_SEGURO_ = 85, RCZ_GH_MAX_ = 15, RCZ_NO_DIAS_ = 30, RCZ_TANDAS_ = 6;
var RCZ_TXT_ = 'Alma lo cerró sola';
var RCZ_PROTEGE_ = ['en pausa', 'bloqueado', 'espera externa', 'espera a Claudio'];
var RCZ_UNIDO_RE_ = /\b(unid[oa]s?|publicad[oa]s?|subid[oa]s? a testflight|squash)\b/i, RCZ_NO_UNIDO_RE_ = /\b(no|sin|a[uú]n no|todav[ií]a no)\s+(est[aá]\s+|fue\s+)?unid/i;
/* Lo que aún queda por hacer (más allá de probar): RCZ_PEND_RE_ siempre; RCZ_FALTA_RE_, además, en lo que no es una prueba. */
var RCZ_PEND_RE_ = /\b(pendientes?|quedan|queda por|faltan?|sin construir|propuesta|fase [2-9]|t[2-9]|rebanadas?|siguientes?)\b/i;
var RCZ_FALTA_RE_ = /\b(sigue|seguir|leer|tickets?|despu[eé]s|ma[nñ]ana|luego|cuando llegue|arreglando|construir)\b/i;
function regCierrePend_(t) { return RCZ_PEND_RE_.test(String(t || '').replace(/(falta:\s*)?(que juan )?(lo )?(prueb|probar)[^·.]*/gi, ' ')); }

function regCierreUnido_(t) { t = String(t || ''); return RCZ_UNIDO_RE_.test(t) && !RCZ_NO_UNIDO_RE_.test(t); }
function regCierreDia_(ts) { return Utilities.formatDate(new Date(ts), CFG.TZ, 'yyyy-MM-dd'); }
/* Las palabras con contenido de un nombre (para «reemplazado»). */
function regCierrePalabras_(n) { return regNorm_(n).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(function (w) { return w.length > 2; }); }
function regCierreParecido_(a, b) {
  var x = regCierrePalabras_(a), y = regCierrePalabras_(b); if (x.length < 2 || y.length < 2) return 0;
  var com = x.filter(function (w) { return y.indexOf(w) >= 0; }).length; return com / Math.max(x.length, y.length);
}

/* ── El porqué de cerrar (pura): { cerrar: motivo } · { duda: true } · null (se queda). c: { ahora, hoy, gh: {url: 'unido'|'cerrado'|'abierto'}, no: {id: ts},
   nuevos: [{ id, nombre, ruta, creado }] } ── */
function regCierreMotivo_(p, m, c) {
  if (!p || REG_FIN_.indexOf(p.estado) >= 0 || (c.no || {})[p.id]) return null;
  if (REG_TIPOS_JUAN_.indexOf(p.tipo) >= 0 || RCZ_PROTEGE_.indexOf(p.estado) >= 0) return null;   // espera a Juan con algo que contestar, o lo lleva otro
  if (p.quien_espera === 'Juan' && p.estado !== 'por probar') return null;                           // espera a Juan aunque sin pregunta clara: no se cierra solo
  var aj = (m && m.ajustes) || [], app = p.origen !== REG_ORIGEN_SESION_, ahora = c.ahora;
  var ult = aj.length ? Number(aj[aj.length - 1].ts) || 0 : Number(p.actualizado) || 0, quieto = (ahora - Math.max(ult, 0)) / 864e5;
  var deSesion = aj.filter(function (a) { return a.de !== 'juan'; }), uS = deSesion.length ? Number(deSesion[deSesion.length - 1].ts) || 0 : 0;
  if (quieto < 2 / 24) return null;                                                                   // recién tocado
  if (!app && p.estado === 'en trabajo' && uS && regCierreDia_(uS) === c.hoy) return null;            // una sesión trabaja en él hoy
  /* Lo de Juan: su elección o respuesta. Desde ahí, solo un «unido» posterior lo cierra. */
  var an = pruebaAnotaciones_(m || {}), tJ = 0;
  Object.keys(an.eleccion).forEach(function (k) { tJ = Math.max(tJ, Number(an.eleccion[k].ts) || 0); });
  aj.forEach(function (a) { if (a.de === 'juan' && !a.tipo && /^A «/.test(String(a.texto || ''))) tJ = Math.max(tJ, Number(a.ts) || 0); });
  var tU = 0; deSesion.forEach(function (a) { if (regCierreUnido_(a.texto) && !regCierrePend_(a.texto)) tU = Math.max(tU, Number(a.ts) || 0); });   // «unido» sin «quedan…» en la misma línea
  var g = phGuion_(m || {}), elegir = pruebaTipo_(g) === 'elegir';
  if (elegir && !tJ) return null;                                                                     // A · B · C sin elegir: lo decide Juan
  if (!app && quieto >= 1 && /^Juan dijo «Ya (lo probé|está)»/.test(String(p.que_falta || ''))) return { cerrar: 'Juan ya dijo que lo probó o que ya está' };
  var pend = regCierrePend_(p.que_falta);
  if (tJ) return tU > tJ && !pend ? { cerrar: 'Juan ya eligió o contestó y después quedó unido' } : null;   // si no, lo construye la sesión
  /* Sus enlaces de GitHub (PR o issue): todos cerrados y alguno unido, o todos cerrados sin unir. */
  var gh = (p.donde || []).map(function (d) { return /github\.com\/[^\/]+\/[^\/]+\/(pull|issues)\/\d+/.test(d.url) ? (c.gh || {})[d.url] || '?' : null; }).filter(Boolean);
  var ghCerrado = gh.length && gh.every(function (e) { return e === 'unido' || e === 'cerrado'; }), ghUnido = ghCerrado && gh.indexOf('unido') >= 0;
  var unido = app ? m && m.estado === MICRO_ESTADOS_.unido : ghUnido || !!tU, falta = pend || RCZ_FALTA_RE_.test(String(p.que_falta || ''));
  if (p.estado === 'por probar') return unido && !pend ? { cerrar: 'su cambio ya está unido; las pruebas de producto las hacen los bots después de unir' } : quieto >= 3 && !app ? { duda: true } : null;
  if (app) return null;                                                                               // lo demás de Claudio de la app lo lleva su microproyecto
  if (quieto >= 1 && !falta && (ghUnido || (tU && (!gh.length || ghCerrado)))) return { cerrar: 'sus cambios ya se unieron y no quedaba nada pendiente' };
  if (quieto >= 1 && !falta && ghCerrado) return { cerrar: 'sus cambios o su issue ya se cerraron' };
  if (quieto >= 1 && !falta && p.estado === 'listo' && !p.quien_espera) return { cerrar: 'estaba listo y no esperaba a nadie' };
  var otro = (c.nuevos || []).filter(function (x) { return x.id !== p.id && x.ruta === p.ruta.texto && x.creado > (Number(m && m.creado) || 0) && regCierreParecido_(x.nombre, p.nombre) >= 0.8; })[0];
  if (otro && quieto >= 1) return { cerrar: 'lo reemplazó «' + String(otro.nombre).slice(0, 60) + '»' };
  return quieto >= 3 ? { duda: true } : null;
}

/* El estado de un PR o issue de GitHub (la API de issues sirve para los dos), con caché: lo cerrado no cambia. Sin «pedir»,
   solo la caché. */
function regCierreGh_(url, pedir) {
  var x = /github\.com\/([^\/]+)\/([^\/]+)\/(?:pull|issues)\/(\d+)/.exec(url); if (!x) return '';
  var ca = CacheService.getScriptCache(), k = 'rczgh_' + x[1] + '_' + x[2] + '_' + x[3], h = ca.get(k); if (h || !pedir) return h || '';
  var j = paraClaudeGh_('/repos/' + x[1] + '/' + x[2] + '/issues/' + x[3]); if (!j) return '';
  var e = j.state !== 'closed' ? 'abierto' : j.pull_request ? (j.pull_request.merged_at ? 'unido' : 'cerrado') : 'cerrado';
  ca.put(k, e, e === 'abierto' ? 3600 : 21600); return e;
}

/* El juicio de IA para lo dudoso: solo cierra lo que el historial muestra hecho y entregado, con 85 de 100 o más. */
function regCierreIa_(lista) {
  if (!lista.length) return [];
  var sys = JSON.stringify({ rol: 'Revisor del registro de proyectos de Spacio AM', tarea: 'Decidir si cada proyecto ya está terminado y se puede cerrar',
    restricciones: ['Cierra solo si el historial muestra que lo pedido ya se construyó y se entregó (unido, publicado, enviado) y no queda nada por hacer.',
      'Si falta una parte, una prueba de elegir, una respuesta de Juan o algo que hacer, no se cierra.', 'Ante la duda, no se cierra.'],
    formato_de_respuesta: 'Solo JSON: {"proyectos":[{"id":"…","cerrar":true|false,"seguro":0-100,"por_que":"una frase corta en español"}]}' });
  var usr = lista.map(function (x) {
    return JSON.stringify({ id: x.p.id, nombre: x.p.nombre, estado: x.p.estado, que_falta: String(x.p.que_falta || '').slice(0, 160),
      historial: ((x.m && x.m.ajustes) || []).slice(-4).map(function (a) { return (a.de === 'juan' ? 'Juan: ' : 'Sesión: ') + String(a.texto || '').slice(0, 220); }) });
  }).join('\n');
  var t = ''; try { t = String(claude_(CFG.MODELO_CLASIFICADOR, 900, sys, usr, 0) || ''); } catch (e) { console.error('regCierreIa_: ' + e); return []; }
  var j = null; try { j = JSON.parse((/\{[\s\S]*\}/.exec(t) || ['{}'])[0]); } catch (e) { return []; }
  return ((j && j.proyectos) || []).filter(function (r) { return r && r.cerrar === true && Number(r.seguro) >= RCZ_IA_SEGURO_ && r.id; })
    .map(function (r) { return { id: String(r.id), motivo: 'revisé su historial: ' + String(r.por_que || 'ya estaba terminado').replace(/\s+/g, ' ').slice(0, 140) }; });
}

function regCierreProp_(P, k) { try { return JSON.parse(P.getProperty(k) || '{}') || {}; } catch (e) { return {}; } }

/* ── La vuelta: decide, cierra en una tanda y avisa una vez. o: { ensayo, ahora, hasta, sin_ia } ── */
function regCierreAuto_(o) {
  o = o || {};
  var P = PropertiesService.getScriptProperties(); if (P.getProperty('RCZ_APAGADO') === '1' && !o.ensayo) return { apagado: true };
  var ahora = o.ahora || Date.now(), hasta = o.hasta || ahora + 40000, no = regCierreProp_(P, 'RCZ_NO');
  Object.keys(no).forEach(function (k) { if (ahora - no[k] > RCZ_NO_DIAS_ * 864e5) delete no[k]; });
  MICRO_LEIDAS_ = null;
  var filas = microFilasTodas_(), porId = {}; filas.forEach(function (m) { porId[m.id] = m; });
  var todas = filas.map(regVista_), abiertas = todas.filter(regAbierto_);
  var nuevos = todas.filter(function (p) { return p.origen === REG_ORIGEN_SESION_; }).map(function (p) { return { id: p.id, nombre: p.nombre, ruta: p.ruta.texto, creado: Number(porId[p.id].creado) || 0 }; });
  /* GitHub: solo los enlaces de lo que podría cerrarse, con tope por vuelta (la caché cubre las siguientes). */
  var gh = {}, permite = true, pedidos = 0; try { permite = cupoPermite_('fondo'); } catch (e) {}
  abiertas.forEach(function (p) {
    if (p.origen !== REG_ORIGEN_SESION_ || REG_TIPOS_JUAN_.indexOf(p.tipo) >= 0) return;
    (p.donde || []).forEach(function (d) {
      if (gh[d.url] || !/github\.com\/[^\/]+\/[^\/]+\/(pull|issues)\/\d+/.test(d.url)) return;
      var e = regCierreGh_(d.url, false);
      if (!e && permite && pedidos < RCZ_GH_MAX_ && Date.now() < hasta) { pedidos++; e = regCierreGh_(d.url, true); }
      if (e) gh[d.url] = e;
    });
  });
  var c = { ahora: ahora, hoy: regCierreDia_(ahora), gh: gh, no: no, nuevos: nuevos }, cerrar = [], dudas = [];
  abiertas.forEach(function (p) {
    var r = null; try { r = regCierreMotivo_(p, porId[p.id], c); } catch (e) { console.error('regCierreMotivo_ ' + p.id + ': ' + e); }
    if (r && r.cerrar) cerrar.push({ id: p.id, motivo: r.cerrar }); else if (r && r.duda) dudas.push({ p: p, m: porId[p.id] });
  });
  /* Lo dudoso: la IA barata, con tope, cada 6 h, sin repetir lo que no cambió. */
  var vistos = regCierreProp_(P, 'RCZ_IA_VISTOS'), ia = [];
  var nuevosDudas = dudas.filter(function (x) { return vistos[x.p.id] !== x.p.actualizado; }).slice(0, RCZ_IA_MAX_);
  if (!o.sin_ia && !o.ensayo && nuevosDudas.length && permite && ahora - (Number(P.getProperty('RCZ_IA_TS')) || 0) > RCZ_IA_CADA_H_ * 36e5 && Date.now() < hasta) {
    P.setProperty('RCZ_IA_TS', String(ahora));
    ia = regCierreIa_(nuevosDudas);
    nuevosDudas.forEach(function (x) { vistos[x.p.id] = x.p.actualizado; });
    var ks = Object.keys(vistos); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (k) { delete vistos[k]; });
    P.setProperty('RCZ_IA_VISTOS', JSON.stringify(vistos));
    var ids = nuevosDudas.map(function (x) { return x.p.id; }); ia = ia.filter(function (x) { return ids.indexOf(x.id) >= 0; });
    cerrar = cerrar.concat(ia);
  }
  var out = { ok: true, ensayo: !!o.ensayo, revisados: abiertas.length, cerrar: cerrar.length, dudosos: dudas.length - ia.length, por_ia: ia.length, github: pedidos,
    lista: cerrar.map(function (x) { return { id: x.id, nombre: (porId[x.id] || {}).nombre, motivo: x.motivo }; }) };
  if (o.ensayo) { out.dudas = dudas.map(function (x) { return { id: x.p.id, nombre: x.p.nombre, estado: x.p.estado }; }); return out; }
  P.setProperty('RCZ_NO', JSON.stringify(no));
  if (!cerrar.length) return out;
  out.cerrados = regCierreAplicar_(cerrar, 'c' + ahora.toString(36), P);
  return out;
}

/* Cierra con el candado y la lectura fresca, deja la tanda para Reabrir y avisa una vez. o: { texto (quién lo cerró, en el
   historial; de fábrica «Alma lo cerró sola»), sinAviso } — Cerrar del aviso «Sin avance en 24 h» (registroquieto.js) lo
   cierra Juan y ya tiene su respuesta. Decisión 170 (docs/decisiones/170-nada-se-queda-callado-24-h.md) */
function regCierreAplicar_(cerrar, tanda, P, o) {
  o = o || {};
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { console.error('regCierreAplicar_: ' + e); return 0; }
  var hechos = [];
  try {
    MICRO_LEIDAS_ = null;
    var porId = {}; microFilasTodas_().forEach(function (m) { porId[m.id] = m; });
    cerrar.forEach(function (x) {
      var m = porId[x.id]; if (!m) return;
      var v = regVista_(m); if (REG_FIN_.indexOf(v.estado) >= 0 || REG_TIPOS_JUAN_.indexOf(v.tipo) >= 0) return;
      var app = m.origen !== REG_ORIGEN_SESION_, antes = (app ? m.estado : regEstadoNorm_(m.estado)) + '/' + (app ? '' : m.quien_espera || '');
      if (app) { m.estado = MICRO_ESTADOS_.cerrado; m.opciones = []; m.ultima_pregunta = ''; }
      else { m.estado = 'cerrado'; m.quien_espera = ''; m.accion = null; }
      m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: (o.texto || RCZ_TXT_) + ' (tanda ' + tanda + '): ' + x.motivo + ' · antes: ' + antes }]);
      microGuardar_(m); hechos.push({ id: m.id, nombre: m.nombre, motivo: x.motivo });
    });
  } finally { try { if (soltar) soltar(); } catch (e) {} }
  if (!hechos.length) return 0;
  var t = regCierreProp_(P, 'RCZ_TANDAS'); t[tanda] = { ts: Date.now(), ids: hechos.map(function (h) { return h.id; }) };
  Object.keys(t).sort(function (a, b) { return t[b].ts - t[a].ts; }).slice(RCZ_TANDAS_).forEach(function (k) { delete t[k]; });
  try { P.setProperty('RCZ_TANDAS', JSON.stringify(t)); } catch (e) { console.error('RCZ_TANDAS: ' + e); }
  if (!o.sinAviso) { try { regCierreAvisar_(hechos, tanda); } catch (e) { console.error('regCierreAvisar_: ' + e); } }
  return hechos.length;
}

/* UN aviso por tanda en Notificaciones (para leer, sin sonido), con «Reabrir». */
function regCierreAvisar_(hechos, tanda) {
  var jefe = chatPrincipal_(); if (!jefe) return false;
  var n = hechos.length, titulo = 'Cerré sola ' + n + (n === 1 ? ' proyecto terminado' : ' proyectos terminados');
  var lineas = [titulo + '. Si alguno no estaba terminado, toca Reabrir y queda como estaba.', ''];
  hechos.slice(0, 8).forEach(function (h) { lineas.push('· ' + h.nombre + ': ' + h.motivo + '.'); });
  if (n > 8) lineas.push('· …y ' + (n - 8) + ' más (en Proyectos, «Con lo hecho»).');
  return pendAvisar_(jefe, lineas.join('\n'), { origen: 'cierre_proyectos', push: false, clasif: { tipo: 'aviso', area: 'proposito', proyecto: 'Spacio AM', titulo: titulo,
    resumen: lineas[0], aviso: titulo + '.', importancia: 1, tarjeta: null, acciones: [{ texto: 'Reabrir', url: REG_PAGINA_ + '?reabrir=' + tanda }] } });
}

/* Reabrir una tanda (alma/proyectos.html?reabrir=<tanda>, solo el principal): cada uno vuelve a como estaba y no se vuelve a
   cerrar solo en 30 días. */
function regCierreReabrir_(tanda) {
  tanda = String(tanda || '').replace(/[^a-z0-9]/g, '').slice(0, 20); if (!tanda) return 0;
  var P = PropertiesService.getScriptProperties(), no = regCierreProp_(P, 'RCZ_NO'), n = 0, marca = '(tanda ' + tanda + '):';
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return 0; }
  try {
    MICRO_LEIDAS_ = null;
    microFilasTodas_().forEach(function (m) {
      var a = (m.ajustes || []).filter(function (x) { return String(x.texto || '').indexOf(marca) > 0; }).slice(-1)[0]; if (!a) return;
      var app = m.origen !== REG_ORIGEN_SESION_, ya = app ? m.estado === MICRO_ESTADOS_.cerrado : regEstadoNorm_(m.estado) === 'cerrado'; if (!ya) return;
      var an = /antes: ([^\/·]+)\/([^·]*)$/.exec(String(a.texto)); if (!an) return;
      m.estado = an[1].trim(); if (!app) m.quien_espera = an[2].trim();
      m.ajustes = m.ajustes.concat([{ ts: Date.now(), de: 'juan', texto: 'Reabierto: no estaba terminado. Alma no lo vuelve a cerrar sola en ' + RCZ_NO_DIAS_ + ' días.' }]);
      microGuardar_(m); no[m.id] = Date.now(); n++;
    });
  } finally { try { if (soltar) soltar(); } catch (e) {} }
  P.setProperty('RCZ_NO', JSON.stringify(no));
  return n;
}

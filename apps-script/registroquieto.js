/* ═══ NADA SE QUEDA CALLADO 24 H (Juan, 18-dic-2026; Decisión 170 (docs/decisiones/170-nada-se-queda-callado-24-h.md)) ═════
   Juan: «algunos se van quedando como en ejecución y nunca tenemos un update». La regla que aprobó: si algo pasa 24 h sin
   avance, se le avisa sin que pregunte. No es prosa en un prompt: lo hace esta revisión, una vez al día, desde la Rutina de
   cada hora (rutinahora.js, paso 3d), sin disparador nuevo.
   1. Elige (regQuietoElegir_, pura; la prueba .github/registro-quieto.js): los proyectos abiertos del registro que alguien
      está haciendo (en trabajo, espera a Claudio, o de Claudio de la app «en trabajo» o «listo para unir») y llevan
      RQZ_HORAS_ h o más sin una línea nueva ni un cambio. Fuera: lo que espera a Juan (ya está en el Centro de mando y una
      decisión de más de 24 h calla, La jornada de Alma), por probar, en pausa, bloqueado, espera externa y lo terminado.
   2. Sin duplicar: de cada proyecto se guarda en RQZ_AVISADOS el momento quieto por el que ya se avisó; vuelve a salir solo
      si se movió y después se volvió a quedar quieto otras 24 h.
   3. UN aviso por día (tipo proyecto_quieto, avisotexto.js), con el contexto: «Sin avance en 24 h: X» (y cuántos más), la
      lista y dónde verla. Es de los que piden algo (MENSAJE_ACCION_, mensajes.js; Decisión 117): sus respuestas rápidas son
      Ver (abre su renglón, con la lista) · Reintentar · Cerrar, y «Después» lo pospone como cualquier mensaje.
   4. La respuesta (regQuietoResponder_, desde mensajeResponder_):
      · Reintentar: lo de Claudio de la app (o lo que una sesión ya le pasó, «mp:») vuelve a salir a Claude como ajuste del
        mismo trabajo (paraClaudeCrear_); lo de una sesión vuelve a la fila de la sesión automática (colasesion.js).
      · Cerrar: se cierran con la tanda de siempre (regCierreAplicar_, registrocierre.js), así que «Reabrir» los deja como
        estaban.
   RQZ_APAGADO = 1 (Propiedades del script) lo apaga. Robot: proyectos_quietos { ensayo: true por defecto }. */
var RQZ_HORAS_ = 24, RQZ_LISTA_MAX_ = 8, RQZ_HORA_ = 8;
var RQZ_AVISADOS_ = 'RQZ_AVISADOS', RQZ_TANDAS_P_ = 'RQZ_TANDAS', RQZ_DIA_ = 'RQZ_DIA';
var RQZ_REINTENTO_ = 'Juan pidió reintentar: este trabajo llevaba más de 24 h sin avance. Lee el historial, termínalo o di en una línea qué lo traba.';

/* Puro (lo prueba .github/registro-quieto.js). filas: las del registro (microFilasTodas_); avisados: { id: momento quieto ya
   avisado }. → [{ id, nombre, app, desde, horas }], lo más quieto primero. */
function regQuietoElegir_(filas, ahora, avisados, horas) {
  var lim = (Number(horas) || 24) * 3600000, av = avisados || {};
  var norm = function (t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
  var activosApp = ['en trabajo', 'listo para unir'], activosSes = ['en trabajo', 'espera a claudio'];
  var out = [];
  (filas || []).forEach(function (m) {
    if (!m || !m.id) return;
    var app = m.origen !== 'sesion_claude_code', e = norm(m.estado), q = norm(m.quien_espera);
    if ((app ? activosApp : activosSes).indexOf(e) < 0) return;
    if (!app && q === 'juan') return;                                  // espera a Juan: ya está en el Centro de mando
    var ult = Number(m.actualizado) || 0;
    (Array.isArray(m.ajustes) ? m.ajustes : []).forEach(function (a) { ult = Math.max(ult, Number(a && a.ts) || 0); });
    if (!ult || ahora - ult < lim) return;
    if (Number(av[m.id]) === ult) return;                              // ya se avisó por este mismo rato quieto
    out.push({ id: String(m.id), nombre: String(m.nombre || 'Proyecto'), app: app, desde: ult, horas: Math.floor((ahora - ult) / 3600000) });
  });
  return out.sort(function (a, b) { return a.desde - b.desde; });
}

function regQuietoProp_(P, k) { try { return JSON.parse(P.getProperty(k) || '{}') || {}; } catch (e) { return {}; } }

/* La vuelta del día. o: { ensayo, ahora, forzar }. Una vez al día, desde las RQZ_HORA_ de la mañana (Guatemala). */
function regQuietoRevisar_(o) {
  o = o || {};
  var P = PropertiesService.getScriptProperties(), ahora = o.ahora || Date.now();
  if (P.getProperty('RQZ_APAGADO') === '1' && !o.ensayo) return { apagado: true };
  var hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd'), hora = Number(Utilities.formatDate(new Date(ahora), CFG.TZ, 'H'));
  if (!o.ensayo && !o.forzar && (P.getProperty(RQZ_DIA_) === hoy || hora < RQZ_HORA_)) return { ok: true, hoy: false };
  MICRO_LEIDAS_ = null;
  var avisados = regQuietoProp_(P, RQZ_AVISADOS_), quietos = regQuietoElegir_(microFilasTodas_(), ahora, avisados, RQZ_HORAS_);
  var out = { ok: true, ensayo: !!o.ensayo, quietos: quietos.length, lista: quietos.slice(0, RQZ_LISTA_MAX_).map(function (x) { return { id: x.id, nombre: x.nombre, horas: x.horas }; }) };
  if (o.ensayo) return out;
  if (!quietos.length) { P.setProperty(RQZ_DIA_, hoy); return out; }
  var tanda = 'q' + ahora.toString(36), toma = quietos.slice(0, RQZ_LISTA_MAX_);
  var jefe = chatPrincipal_(); if (!jefe) return out;
  /* Solo se marca «ya avisé» (el día y lo avisado) si el aviso de verdad quedó puesto (avisoPonerPuesto_): si no quedó, la
     Rutina lo vuelve a intentar la hora siguiente, sin IA. */
  var ap = avisoPonerPuesto_(jefe, 'proyecto_quieto', { nombres: toma.map(function (x) { return x.nombre; }), total: quietos.length, dias: Math.max(1, Math.floor(quietos[0].horas / 24)), enlace: REG_PAGINA_ },
    'rq:' + tanda, { nivel: 2, contexto: { pasaba: 'Llevan más de 24 h sin avance y nadie te había avisado.' } });
  if (!ap.puesto) { out.no_puesto = true; return out; }
  P.setProperty(RQZ_DIA_, hoy);
  /* Lo avisado no vuelve a salir hasta que se mueva; la tanda guarda qué ids toman Reintentar y Cerrar. */
  toma.forEach(function (x) { avisados[x.id] = x.desde; });   // lo que no cupo sale mañana
  var ks = Object.keys(avisados); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (k) { delete avisados[k]; });
  P.setProperty(RQZ_AVISADOS_, JSON.stringify(avisados));
  var t = regQuietoProp_(P, RQZ_TANDAS_P_); t[tanda] = { ts: ahora, ids: toma.map(function (x) { return x.id; }) };
  Object.keys(t).sort(function (a, b) { return t[b].ts - t[a].ts; }).slice(7).forEach(function (k) { delete t[k]; });
  P.setProperty(RQZ_TANDAS_P_, JSON.stringify(t));
  out.aviso = 'rq:' + tanda;
  return out;
}

/* Reintentar o Cerrar desde el aviso (mensajeResponder_, mensajes.js). null si la opción no es de este aviso. */
function regQuietoResponder_(adm, avisoId, opcion) {
  if (opcion !== 'Reintentar' && opcion !== 'Cerrar') return null;
  if (typeof esAdminPrincipal_ === 'function' && !esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal atiende este aviso.' };
  var m = /^rq:(q[a-z0-9]{3,20})$/.exec(String(avisoId || '')); if (!m) return null;
  /* Un solo toque: la tanda se toma con el candado y se borra antes de actuar, así dos toques a la vez no reintentan ni cierran
     dos veces. El candado se suelta antes de cerrar (regCierreAplicar_ toma el suyo). */
  var P = PropertiesService.getScriptProperties(), soltar = null, tanda = null;
  try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: 'Estoy ocupada; tócalo otra vez en un momento.' }; }
  try {
    var t = regQuietoProp_(P, RQZ_TANDAS_P_); tanda = t[m[1]];
    if (tanda && (tanda.ids || []).length) { delete t[m[1]]; P.setProperty(RQZ_TANDAS_P_, JSON.stringify(t)); }
  } finally { try { if (soltar) soltar(); } catch (e) {} }
  if (!tanda || !(tanda.ids || []).length) return { ok: false, error: 'Ese aviso ya se atendió.' };
  if (opcion === 'Cerrar') {
    var n = regCierreAplicar_(tanda.ids.map(function (id) { return { id: id, motivo: 'llevaba más de 24 h sin avance' }; }), m[1], P, { texto: 'Juan lo cerró', sinAviso: true });
    return { ok: true, dice: n ? 'Cerré ' + n + (n === 1 ? ' proyecto' : ' proyectos') + '. Si alguno no estaba terminado, en Proyectos puedes reabrirlo.' : 'Ya estaban cerrados.' };
  }
  var hechos = 0;
  MICRO_LEIDAS_ = null;
  /* Solo lo que sigue quieto de verdad: el aviso vive días y en ese rato algo pudo unirse, cerrarse o pasar a esperar a Juan
     (relanzarlo abriría un PR y un gasto nuevos). Se vuelve a pasar la fila fresca por la misma regla, sin lo ya avisado. */
  var sigueQuieto = function (f) { return regQuietoElegir_([f], Date.now(), {}, RQZ_HORAS_).length > 0; };
  microFilasTodas_().filter(function (f) { return tanda.ids.indexOf(f.id) >= 0 && sigueQuieto(f); }).forEach(function (f) {
    var mp = /^mp:(.+)$/.exec(String(f.sesion || '')), micro = f.origen !== REG_ORIGEN_SESION_ ? f.id : mp ? mp[1] : '';
    try {
      if (micro) {
        var r = paraClaudeCrear_(adm, { micro: micro, titulo: f.nombre, app: 'Otro', tipo: 'mejora', prioridad: 'normal', sinChat: true, que_quiere: RQZ_REINTENTO_ });
        if (r && r.ok) hechos++;
        return;
      }
      colaSesionGuardar_(f.id, function (x) {
        if (!sigueQuieto(x)) return false;   // se movió mientras tanto: no se reabre
        x.estado = 'en trabajo'; x.quien_espera = 'sesión'; x.sesion = '';
        x.ajustes = (x.ajustes || []).concat([{ ts: Date.now(), de: 'juan', texto: RQZ_REINTENTO_ }]);
        return true;
      });
      hechos++;
    } catch (e) { console.error('regQuietoResponder_ ' + f.id + ': ' + e); }
  });
  return { ok: true, dice: hechos ? 'Volví a poner ' + hechos + (hechos === 1 ? ' trabajo' : ' trabajos') + ' en marcha; te aviso solo cuando avancen o se traben.' : 'No pude reintentar ninguno; siguen en Proyectos.' };
}

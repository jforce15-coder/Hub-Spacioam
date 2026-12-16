/* ═══ REPORTE DE LA OPERACIÓN (Juan, 7-dic-2026: «todos los días tengamos indicadores del día anterior, cómo estuvo el día
   anterior, y al final de mes tengamos un indicador de la operación de cómo estuvo el mes») ═══════════════════════════════
   Cada mañana (ROP_HORA_, Guatemala) el Hub arma el reporte de AYER y el día 1 el del MES que cerró. Aparecen en Centro de
   mando › Reportes › Spacio AM › Operación (los reportes de siempre «operacion-dia» y «operacion-mes», reportes.js).
   Spec: specs/2026-12-07-reporte-operacion/.
   · Los números los cuenta el código, una función pura por indicador (sin IA, se prueban con dobles en
     .github/reporte-operacion.js). Cada uno devuelve { id, titulo, n, partes, det, nota } o, si su fuente no contestó o no
     existe, { n: null, sin: 'por qué' }: el reporte dice «sin dato todavía», nunca un cero inventado.
   · La IA escribe solo el análisis corto de arriba (una llamada al día y otra al mes, el modelo barato). Si su texto trae un
     número que no está en el reporte, se descarta (ropAnalisisLimpio_) y la página sale sin análisis.
   · Fuentes: cancelaciones de Hospitable por el día en que se cancelaron (agCancelaciones_); la bandeja (ALMA_INBOX) para
     quién espera respuesta; cada mensaje del huésped y lo que hizo Alma (ALMA_LOG); las promesas (ALMA_PROMESAS); las
     consultas y si reservaron (ALMA_MSG_INQ); la programación de Epi (Copia de Epi) y sus formularios de limpieza y
     reportes de daños (getAll light y getReport).
   · Cada día queda en ALMA_OPERACION_DIAS (los números y su detalle, en JSON); el mes suma sus días y se compara con el
     anterior. Las páginas no vencen (repPaginaGuardar_): los reportes se guardan para siempre (Juan, 7-dic-2026).
   · No corre dentro de aprender (ya hace mucho): aprender solo programa un disparador de una vez (reporteOperacion) y el
     armado va en su propia ejecución. Si falla, la hora siguiente lo vuelve a programar (hasta ROP_ULTIMA_H_).
   · Alma no le escribe a nadie al armarlo. Solo el administrador principal lo ve (Reportes ya es solo suyo).
   · La semana (16-dic-2026, pedido pc1797453190519): reporte_operacion suma los días guardados de un rango (7 por defecto),
     compara con el anterior y escribe bien · mal · fallas con código; página sin IA. */
var ROP_HOJA_ = 'ALMA_OPERACION_DIAS';
var ROP_CAB_ = ['periodo', 'tipo', 'creado', 'datos', 'pagina'];
var ROP_HORA_ = 7;          // a qué hora (Guatemala, CFG.TZ) se arma el de ayer; el del mes, el día 1 a la misma hora
var ROP_ULTIMA_H_ = 22;     // si falla, se reintenta cada hora hasta esta
var ROP_TARDE_MIN_ = 60;    // «respondido tarde» = después de esto; «sin respuesta» = a la hora del reporte nadie contestó y lleva más que esto
var ROP_LISTA_H_ = 15;      // una limpieza está «a tiempo» si su formulario se llenó antes de esta hora (la entrada del huésped)
var ROP_DET_MAX_ = 15;      // filas de detalle por indicador (el día); el mes guarda hasta 40
var ROP_DANIOS_MAX_ = 10;   // reportes de daños que se abren uno por uno en Epi
var ROP_ZONA_MS_ = -6 * 3600000;   // Guatemala, sin horario de verano (igual que isoDe_)
var ROP_ID_DIA_ = 'operacion-dia', ROP_ID_MES_ = 'operacion-mes';
var ROP_PROP_ = 'ROP_HECHO';        // { dia: 'AAAA-MM-DD' (el último hoy en que salió), prog: ts del disparador }
var ROP_MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var ROP_DIAS_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/* Qué cuenta como queja de limpieza en lo que escribió el huésped (español e inglés). */
var ROP_QUEJA_LIMPIEZA_RE_ = /\bsuci[oa]s?\b|suciedad|cabellos?\b|\bpelos\b|manchad|manchas?\b|mal olor|huele (mal|feo|a humedad)|cucaracha|hormigas|chinche|no (est[aá]|estaba) limpi|sin limpiar|no (limpiaron|la limpiaron|lo limpiaron)|(lleno|llena|hay|hab[ií]a|con) (de )?polvo|(dejaron|hab[ií]a|hay|encontr[eéa]\w*) basura|\bdirty\b|not clean|unclean|\bhair\b|\bstains?\b|smells?\b|cockroach|\bbugs?\b|\bants\b|dusty/i;
/* Lo que hizo Alma cuando el huésped no podía entrar (ALMA_LOG, accion; Código.js). */
var ROP_ENTRAR_ACCION_ = [
  [/^emergencia/i, 'Se usó el código de emergencia', 3],
  [/^c[oó]digo pendiente|^c[oó]digo: sigue sin enviarse/i, 'Pidió su código y no lo tenía', 2]
];
var ROP_ENTRAR_TEXTO_RE_ = /no (puedo|podemos|pude|pudimos) (entrar|ingresar|abrir)|no (abre|abri[oó]) la puerta|el c[oó]digo no (funciona|sirve|abre)|c[oó]digo incorrecto|cerradura|can'?t (get in|open|enter)|cannot (get in|open|enter)|locked out|code (doesn'?t|does not|isn'?t|is not) work/i;
/* Daño grave por lo que dice la descripción (además de «Hay que reemplazar» en Epi). */
var ROP_GRAVE_RE_ = /inund|fuga|goter|incendi|fuego|quemad|cortocircuito|el[eé]ctric|chinche|plaga|vidrio roto|espejo roto|destru|no funciona|no sirve|no enciende|robad|robo\b|falta(n)? (la|el|los|las) (tv|televisor|refri|microondas)/i;
var ROP_PREGUNTA_RE_ = /\?|^\s*(qu[eé]|c[oó]mo|cu[aá]ndo|d[oó]nde|cu[aá]l(es)?|cu[aá]nto|me (puede|podr[ií]a)|is there|are there|do you|can i|can we|could you|where|when|how|what|which)\b/i;

/* ── Pequeñas (puras) ─────────────────────────────────────────────────────────────────────────────────────────────── */
function ropDiaIni_(dia) { return Date.parse(String(dia).slice(0, 10) + 'T00:00:00-06:00'); }
function ropDiaDe_(ms) { return new Date(ms + ROP_ZONA_MS_).toISOString().slice(0, 10); }
function ropHoraDe_(ms) { var d = new Date(ms + ROP_ZONA_MS_); return d.getUTCHours() + d.getUTCMinutes() / 60; }
function ropHHMM_(ms) { return new Date(ms + ROP_ZONA_MS_).toISOString().slice(11, 16); }
function ropMasDias_(dia, n) { return new Date(Date.parse(String(dia).slice(0, 10) + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
function ropEnDia_(ms, dia) { var a = ropDiaIni_(dia); return ms >= a && ms < a + 864e5; }
/* Una hora como la guardan las hojas: Date, ms, ISO o «AAAA-MM-DD HH:mm» de Guatemala (ALMA_LOG). → ms o 0. */
function ropTs_(v) {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return isNaN(v) ? 0 : (v < 1e11 ? 0 : v);
  var x = String(v == null ? '' : v).trim(); if (!x) return 0;
  if (/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(x)) x = x.replace(' ', 'T') + (x.length === 16 ? ':00' : '') + '-06:00';
  else if (/^\d{4}-\d\d-\d\d$/.test(x)) x += 'T00:00:00-06:00';
  var t = Date.parse(x); return isNaN(t) ? 0 : t;
}
function ropNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
function ropClaveProp_(t) { return ropNorm_(t).replace(/[^a-z0-9]/g, ''); }
function ropCorto_(t, n) { var s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return s.length > (n || 90) ? s.slice(0, (n || 90) - 1) + '…' : s; }
/* Solo el nombre de pila; un número o un correo no es un nombre. */
function ropPila_(n) { var t = String(n || '').trim(); if (!t || /@|\d{4,}/.test(t)) return ''; return t.split(/\s+/)[0].slice(0, 20); }
/* Un pedacito de lo que escribió el huésped, sin números largos, correos ni enlaces. */
function ropPedazo_(t) { return ropCorto_(String(t || '').replace(/https?:\/\/\S+/g, '[enlace]').replace(/[^\s@]+@[^\s@]+/g, '[correo]').replace(/\+?\d[\d\s-]{5,}\d/g, '[número]'), 110); }
function ropMin_(m) { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); }
function ropInd_(id, titulo, n, partes, det, nota) {
  return { id: id, titulo: titulo, n: n, partes: (partes || []).filter(function (p) { return p && p.k; }), det: (det || []).slice(0, ROP_DET_MAX_), mas: Math.max(0, (det || []).length - ROP_DET_MAX_), nota: nota || '' };
}
function ropSin_(id, titulo, razon) { return { id: id, titulo: titulo, n: null, partes: [], det: [], mas: 0, sin: razon || 'sin dato todavía', nota: '' }; }
/* Conversación de un huésped o de una consulta (no del equipo, un proveedor ni la familia). */
function ropEsHuesped_(o) {
  var id = String((o && o.conv_id) || ''), tipo = String((o && o.tipo) || '');
  if (/^(reserva|consulta|huesped)$/.test(tipo)) return true;
  if (tipo) return false;
  return /^inq:/.test(id) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id);
}

/* ── 1 · Cancelaciones (Hospitable, por el día en que se cancelaron). res: lo de agCancelaciones_ o { error }. ── */
function ropCancelaciones_(res) {
  var T = 'Cancelaciones';
  if (!res || res.error || !Array.isArray(res.cancelaciones)) return ropSin_('cancelaciones', T, 'Hospitable no contestó' + (res && res.error ? ' (' + ropCorto_(res.error, 60) + ')' : ''));
  var L = res.cancelaciones, plat = {};
  L.forEach(function (c) { var p = String(c.plataforma || 'otra').toLowerCase(); plat[p] = (plat[p] || 0) + 1; });
  return ropInd_('cancelaciones', T, L.length, Object.keys(plat).sort().map(function (k) { return { k: k.charAt(0).toUpperCase() + k.slice(1), n: plat[k] }; }),
    L.map(function (c) { return { p: c.propiedad || '(sin propiedad)', t: [ropPila_(c.huesped), 'entraba el ' + String(c.entrada || '').slice(0, 10), c.codigo ? 'reserva ' + c.codigo : ''].filter(Boolean).join(' · ') }; }));
}

/* ── 2 · Huéspedes sin respuesta (la bandeja: último mensaje del huésped y el nuestro). inbox: filas de ALMA_INBOX. ──
   Escribió ayer. Sin respuesta: a la hora del reporte lo último sigue siendo suyo, no está marcado «no requiere respuesta» y
   lleva más de ROP_TARDE_MIN_. Tarde: le contestamos, pero después de ROP_TARDE_MIN_. Solo el último mensaje de cada
   conversación (lo que guarda la bandeja). */
function ropSinRespuesta_(inbox, dia, ahora) {
  var T = 'Huéspedes sin respuesta';
  if (!Array.isArray(inbox)) return ropSin_('sin_respuesta', T, 'no pude leer la bandeja');
  var lim = ROP_TARDE_MIN_ * 60000, escribieron = 0, sin = [], tarde = [];
  inbox.forEach(function (o) {
    if (!ropEsHuesped_(o)) return;
    var ug = ropTs_(o.ultimo_guest_ts) || (o.ultimo_de === 'guest' ? ropTs_(o.ultimo_ts) : 0); if (!ug || !ropEnDia_(ug, dia)) return;
    escribieron++;
    var uh = ropTs_(o.ultimo_host_ts), nr = ropTs_(o.no_requiere), quien = { p: o.propiedad || '(sin propiedad)', n: ropPila_(o.huesped) };
    if (nr && nr >= ug) return;
    if (uh >= ug) { if (uh - ug > lim) tarde.push({ p: quien.p, t: [quien.n, 'escribió a las ' + ropHHMM_(ug), 'le contestamos en ' + ropMin_((uh - ug) / 60000)].filter(Boolean).join(' · ') }); return; }
    if (ahora - ug > lim) sin.push({ p: quien.p, t: [quien.n, 'escribió a las ' + ropHHMM_(ug), 'sigue sin respuesta'].filter(Boolean).join(' · ') });
  });
  return ropInd_('sin_respuesta', T, sin.length,
    [{ k: 'Escribieron ayer', n: escribieron }, { k: 'Siguen sin respuesta', n: sin.length }, { k: 'Respondidos tarde (más de ' + ROP_TARDE_MIN_ + ' min)', n: tarde.length }],
    sin.concat(tarde), 'Cuenta el último mensaje de cada conversación.');
}

/* ── 3 · Preguntas sin contestar. log: filas de ALMA_LOG (fecha, reservation_id, pregunta, accion, propiedad, huesped);
   inbox; prom: filas de ALMA_PROMESAS. Una pregunta del huésped de ayer sin ningún mensaje nuestro después, o a la que solo
   le prometimos y la promesa venció. Una por conversación (la última pregunta). ── */
function ropPreguntas_(log, inbox, prom, dia) {
  var T = 'Preguntas sin contestar';
  if (!Array.isArray(log)) return ropSin_('preguntas', T, 'no pude leer los mensajes de ayer');
  var porConv = {}, inb = {};
  (inbox || []).forEach(function (o) { inb[String(o.conv_id)] = o; });
  log.forEach(function (r) {
    var conv = String(r.reservation_id || ''), ts = ropTs_(r.fecha);
    if (!conv || /^op:/.test(conv) || /^(DATO|ERROR)$/i.test(String(r.nivel || '')) || !ts || !ropEnDia_(ts, dia)) return;
    if (!ROP_PREGUNTA_RE_.test(String(r.pregunta || ''))) return;
    var envio = /^ENVIADO/i.test(String(r.accion || ''));
    var x = porConv[conv];
    if (!x || ts >= x.ts) porConv[conv] = { conv: conv, ts: ts, texto: r.pregunta, envio: envio, p: r.propiedad, n: r.huesped };
  });
  var sinNada = [], soloPromesa = [], total = 0;
  Object.keys(porConv).forEach(function (k) {
    var x = porConv[k], o = inb[k]; total++;
    var uh = o ? ropTs_(o.ultimo_host_ts) : 0, nr = o ? ropTs_(o.no_requiere) : 0;
    if (nr && nr >= x.ts) return;
    var prV = (prom || []).filter(function (f) { return String(f.conv_id) === k && f.estado === 'vencida' && ropTs_(f.creada) >= x.ts - 10 * 60000; })[0];
    var p = x.p || (o && o.propiedad) || '(sin propiedad)', n = ropPila_(x.n || (o && o.huesped));
    if (prV) { soloPromesa.push({ p: p, t: [n, 'preguntó: «' + ropPedazo_(x.texto) + '»', 'le prometimos y no cumplimos'].filter(Boolean).join(' · ') }); return; }
    if (!x.envio && uh < x.ts) sinNada.push({ p: p, t: [n, 'preguntó a las ' + ropHHMM_(x.ts) + ': «' + ropPedazo_(x.texto) + '»', 'nadie le contestó'].filter(Boolean).join(' · ') });
  });
  return ropInd_('preguntas', T, sinNada.length + soloPromesa.length,
    [{ k: 'Conversaciones con preguntas ayer', n: total }, { k: 'Sin ninguna respuesta', n: sinNada.length }, { k: 'Solo prometimos y la promesa venció', n: soloPromesa.length }],
    sinNada.concat(soloPromesa));
}

/* ── 4 · Promesas al huésped hechas ayer y cómo quedaron (estados de promesas.js). ── */
function ropPromesas_(prom, dia) {
  var T = 'Promesas a huéspedes';
  if (!Array.isArray(prom)) return ropSin_('promesas', T, 'no pude leer las promesas');
  var tipoN = function (f) { return typeof promTipoNombre_ === 'function' ? promTipoNombre_(f) : String(f.tipo || 'Confirmación'); };
  var c = { atiempo: 0, tarde: 0, vencida: 0, abierta: 0, noaplica: 0 }, det = [], vencieronAyer = 0;
  prom.forEach(function (f) {
    if (f.estado === 'vencida' && ropEnDia_(ropTs_(f.vence), dia)) vencieronAyer++;
    if (!ropEnDia_(ropTs_(f.creada), dia)) return;
    var p = f.propiedad || '(sin propiedad)', n = ropPila_(f.huesped), que = tipoN(f) + ': ' + ropCorto_(f.que, 70);
    if (f.estado === 'cumplida') {
      var a = ropTs_(f.cerrada_ts), v = ropTs_(f.vence);
      if (a && v && a > v) { c.tarde++; det.push({ p: p, t: [n, que, 'cumplida tarde'].filter(Boolean).join(' · ') }); } else c.atiempo++;
    } else if (f.estado === 'vencida') { c.vencida++; det.unshift({ p: p, t: [n, que, 'venció sin cumplirse'].filter(Boolean).join(' · ') }); }
    else if (f.estado === 'abierta') { c.abierta++; det.push({ p: p, t: [n, que, 'todavía en plazo'].filter(Boolean).join(' · ') }); }
    else c.noaplica++;
  });
  var total = c.atiempo + c.tarde + c.vencida + c.abierta + c.noaplica;
  return ropInd_('promesas', T, total, [{ k: 'Cumplidas a tiempo', n: c.atiempo }, { k: 'Cumplidas tarde', n: c.tarde }, { k: 'Sin cumplir (vencidas)', n: c.vencida },
    { k: 'Todavía en plazo', n: c.abierta }, { k: 'Ya no aplica', n: c.noaplica }, { k: 'Vencieron ayer sin cumplirse (de cualquier día)', n: vencieronAyer }], det);
}

/* ── 5 · Problemas para entrar: lo que hizo Alma (ALMA_LOG: código pendiente, código de emergencia, alerta roja por no poder
   entrar) y las promesas de acceso que vencieron ayer. Una por conversación, con el motivo más fuerte. ── */
function ropSinEntrar_(log, prom, dia) {
  var T = 'Problemas para entrar';
  if (!Array.isArray(log)) return ropSin_('sin_entrar', T, 'no pude leer los mensajes de ayer');
  var por = {};
  var poner = function (conv, motivo, peso, p, n, ts) { var x = por[conv]; if (!x || peso > x.peso) por[conv] = { motivo: motivo, peso: peso, p: p || (x && x.p) || '(sin propiedad)', n: n || (x && x.n) || '', ts: ts }; };
  log.forEach(function (r) {
    var conv = String(r.reservation_id || r.codigo || ''), ts = ropTs_(r.fecha), acc = String(r.accion || '');
    if (!conv || !ts || !ropEnDia_(ts, dia)) return;
    for (var i = 0; i < ROP_ENTRAR_ACCION_.length; i++) if (ROP_ENTRAR_ACCION_[i][0].test(acc)) { poner(conv, ROP_ENTRAR_ACCION_[i][1], ROP_ENTRAR_ACCION_[i][2], r.propiedad, ropPila_(r.huesped), ts); return; }
    if (/^ROJO/i.test(acc) && ROP_ENTRAR_TEXTO_RE_.test(String(r.pregunta || ''))) poner(conv, 'Alerta roja: no podía entrar', 4, r.propiedad, ropPila_(r.huesped), ts);
  });
  (prom || []).forEach(function (f) {
    if (f.estado !== 'vencida' || String(f.tipo || '') !== 'acceso' || !ropEnDia_(ropTs_(f.vence), dia)) return;
    poner(String(f.conv_id), 'Promesa de acceso vencida', 1, f.propiedad, ropPila_(f.huesped), ropTs_(f.vence));
  });
  var L = Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.peso - a.peso || a.ts - b.ts; }), cuenta = {};
  L.forEach(function (x) { cuenta[x.motivo] = (cuenta[x.motivo] || 0) + 1; });
  return ropInd_('sin_entrar', T, L.length, ['Alerta roja: no podía entrar', 'Se usó el código de emergencia', 'Pidió su código y no lo tenía', 'Promesa de acceso vencida'].map(function (k) { return { k: k, n: cuenta[k] || 0 }; }),
    L.map(function (x) { return { p: x.p, t: [x.n, x.motivo, 'a las ' + ropHHMM_(x.ts)].filter(Boolean).join(' · ') }; }),
    'Si de verdad se quedó afuera: sin dato todavía (la cerradura no le avisa al Hub).');
}

/* ── 6 · Huéspedes con problemas de limpieza: se quejaron (ALMA_LOG) o llegaron con la limpieza tarde o sin hacer (Epi). ──
   sched: la programación de Epi (o null si Epi no contestó); forms: formularios de limpieza de Epi (o null). */
function ropLimpiezaHuesped_(log, sched, forms, dia) {
  var T = 'Huéspedes con problemas de limpieza';
  if (!Array.isArray(log) && !Array.isArray(sched)) return ropSin_('limpieza_huesped', T, 'no pude leer los mensajes ni Epi');
  var quejas = {}, det = [];
  (log || []).forEach(function (r) {
    var conv = String(r.reservation_id || ''), ts = ropTs_(r.fecha);
    if (!conv || !ts || !ropEnDia_(ts, dia) || quejas[conv] || !ROP_QUEJA_LIMPIEZA_RE_.test(String(r.pregunta || ''))) return;
    quejas[conv] = 1; det.push({ p: r.propiedad || '(sin propiedad)', t: [ropPila_(r.huesped), 'se quejó: «' + ropPedazo_(r.pregunta) + '»'].filter(Boolean).join(' · ') });
  });
  var llegadas = 0, notaEpi = '';
  if (Array.isArray(sched) && Array.isArray(forms)) {
    var hechas = ropFormsDelDia_(forms, dia);
    ropProgramadas_(sched, dia).forEach(function (s) {
      if (!s.entradaHoy) return;
      var f = hechas.por[ropClaveProp_(s.propiedad)];
      if (!f) { llegadas++; det.push({ p: s.propiedad, t: 'Llegaba un huésped y la limpieza no tiene formulario' }); return; }
      var h = ropHoraDe_(Number(f.createdAt) || 0);
      if (h >= ROP_LISTA_H_) { llegadas++; det.push({ p: s.propiedad, t: 'Llegaba un huésped y la limpieza quedó lista a las ' + ropHHMM_(Number(f.createdAt)) }); }
    });
  } else notaEpi = 'Las llegadas con la limpieza tarde: sin dato todavía (Epi no contestó).';
  var nq = Object.keys(quejas).length;
  return ropInd_('limpieza_huesped', T, nq + llegadas, [{ k: 'Se quejaron de la limpieza', n: Array.isArray(log) ? nq : null }, { k: 'Llegaron con la limpieza tarde o sin hacer', n: notaEpi ? null : llegadas }], det, notaEpi);
}

/* Lo programado en Epi ese día: limpiezas vivas (no canceladas). */
function ropProgramadas_(sched, dia) {
  return (sched || []).filter(function (s) { return s && String(s.fecha || '').slice(0, 10) === dia && /limpi/i.test(String(s.tipo || 'limpieza')) && !/cancel/i.test(String(s.estado || '')); });
}
/* Los formularios de limpieza de ese día (no los reportes de daños), por propiedad (el primero que se llenó). */
function ropFormsDelDia_(forms, dia) {
  var L = (forms || []).filter(function (r) { return r && String(r.fecha || '').slice(0, 10) === dia && /limpi/i.test(String(r.categoria || '')) && !/da[ñn]o/i.test(String(r.categoria || '')); });
  var por = {}; L.forEach(function (r) { var k = ropClaveProp_(r.propiedad); if (!por[k] || Number(r.createdAt) < Number(por[k].createdAt)) por[k] = r; });
  return { lista: L, por: por };
}

/* ── 7 · El equipo de limpieza: programadas (Epi), hechas (formulario lleno), a tiempo (antes de ROP_LISTA_H_), las que
   faltaron, la revisión de calidad y cada persona. vendors: [{ id, email, name }] de la Copia de Epi. ── */
function ropEquipoLimpieza_(sched, forms, vendors, dia) {
  var T = 'Equipo de limpieza';
  if (!Array.isArray(forms)) return ropSin_('equipo_limpieza', T, 'Epi no contestó');
  var F = ropFormsDelDia_(forms, dia), prog = Array.isArray(sched) ? ropProgramadas_(sched, dia) : null;
  var nombreDe = function (s) {
    var v = (vendors || []).filter(function (x) { return (s.vendorId && String(x.id) === String(s.vendorId)) || (s.vendorEmail && String(x.email).toLowerCase() === String(s.vendorEmail).toLowerCase()); })[0];
    return (v && v.name) || String(s.vendorRaw || '') || 'sin persona';
  };
  var aTiempo = 0, correccion = 0, aprobadas = 0, per = {}, det = [];
  F.lista.forEach(function (r) {
    var quien = String(r.reportadoPor || '').trim() || '(sin nombre)', h = ropHoraDe_(Number(r.createdAt) || 0), ok = !!Number(r.createdAt) && h < ROP_LISTA_H_;
    var q = String(r.qaStatus || ''), x = per[quien] || (per[quien] = { n: 0, ok: 0, corr: 0 });
    x.n++; if (ok) { x.ok++; aTiempo++; }
    if (/correccion|corregido/i.test(q)) { x.corr++; correccion++; } else if (/aprobad/i.test(q)) aprobadas++;
  });
  var faltan = [];
  if (prog) prog.forEach(function (s) { if (!F.por[ropClaveProp_(s.propiedad)]) faltan.push({ p: s.propiedad, t: 'Programada con ' + nombreDe(s) + ' y sin formulario' }); });
  Object.keys(per).sort(function (a, b) { return per[b].n - per[a].n || a.localeCompare(b); }).forEach(function (k) {
    var x = per[k]; det.push({ p: k, t: x.n + (x.n === 1 ? ' limpieza' : ' limpiezas') + ' · ' + x.ok + ' a tiempo' + (x.corr ? ' · ' + x.corr + ' con corrección' : '') });
  });
  return ropInd_('equipo_limpieza', T, F.lista.length, [{ k: 'Programadas', n: prog ? prog.length : null }, { k: 'Hechas (formulario lleno)', n: F.lista.length },
    { k: 'A tiempo (antes de las ' + ROP_LISTA_H_ + ':00)', n: aTiempo }, { k: 'Faltaron (sin formulario)', n: prog ? faltan.length : null },
    { k: 'Calidad aprobada', n: aprobadas }, { k: 'Con corrección de calidad', n: correccion }], faltan.concat(det),
    prog ? '' : 'Las programadas: sin dato todavía (no hay copia de la programación de Epi).');
}

/* ── 8 · Daños encontrados ayer (los «Reporte de Daños» de Epi). danRep: [{ propiedad, fecha, reportadoPor, descripcion,
   danios: [{ desc, origen, reparacion }] o null (si no se pudo abrir: se lee la descripción «Daño 1: … | Daño 2: …») }]. ── */
function ropDanioGrado_(d) {
  var rep = String((d && d.reparacion) || ''), desc = String((d && d.desc) || '');
  if (/reemplaz/i.test(rep) || ROP_GRAVE_RE_.test(desc)) return 'grave';
  if (/reparar/i.test(rep)) return 'leve';
  return 'sin';
}
function ropDanios_(danRep, dia) {
  var T = 'Daños encontrados';
  if (!Array.isArray(danRep)) return ropSin_('danios', T, 'Epi no contestó');
  var c = { grave: 0, leve: 0, sin: 0 }, huesped = 0, det = [];
  danRep.filter(function (r) { return r && String(r.fecha || '').slice(0, 10) === dia; }).forEach(function (r) {
    var L = Array.isArray(r.danios) && r.danios.length ? r.danios
      : String(r.descripcion || '').split('|').map(function (s) { return { desc: s.replace(/^\s*da[ñn]o \d+:\s*/i, '').trim() }; }).filter(function (d) { return d.desc; });
    L.forEach(function (d) {
      var g = ropDanioGrado_(d); c[g]++;
      if (/hu[eé]sped/i.test(String(d.origen || ''))) huesped++;
      var nom = { grave: 'Grave', leve: 'Leve', sin: 'Sin clasificar' }[g];
      det.push({ p: r.propiedad || '(sin propiedad)', t: [nom + ': ' + ropCorto_(d.desc, 90), d.reparacion, d.origen, r.reportadoPor ? 'lo reportó ' + ropPila_(r.reportadoPor) : ''].filter(Boolean).join(' · '), g: g });
    });
  });
  det.sort(function (a, b) { return ({ grave: 0, sin: 1, leve: 2 })[a.g] - ({ grave: 0, sin: 1, leve: 2 })[b.g]; });
  return ropInd_('danios', T, c.grave + c.leve + c.sin, [{ k: 'Graves', n: c.grave }, { k: 'Leves', n: c.leve }, { k: 'Sin clasificar', n: c.sin }, { k: 'Los dejó el huésped', n: huesped }],
    det.map(function (d) { return { p: d.p, t: d.t }; }), 'Grave = «Hay que reemplazar» en Epi o agua, fuego, electricidad, plagas o algo que ya no funciona; leve = «Se puede reparar».');
}

/* ── 9 · Consultas y cuántas reservaron (ALMA_MSG_INQ: al reservar, sus filas pasan al id de la reserva). Una consulta entra
   por el día de su primer mensaje; «reservó» = a la hora del reporte ya no es «inq:». desde y hasta: días AAAA-MM-DD. ── */
function ropConsultas_(msgs, inbox, desde, hasta) {
  var T = 'Consultas convertidas en reserva';
  if (!Array.isArray(msgs)) return ropSin_('consultas', T, 'no pude leer las consultas');
  var a = ropDiaIni_(desde), b = ropDiaIni_(hasta) + 864e5, ini = {}, prop = {};
  (inbox || []).forEach(function (o) { prop[String(o.conv_id)] = o.propiedad; });
  msgs.forEach(function (r) { var id = String(r.conv_id || ''), t = ropTs_(r.created); if (!id || !t) return; if (!ini[id] || t < ini[id]) ini[id] = t; });
  var en = Object.keys(ini).filter(function (k) { return ini[k] >= a && ini[k] < b; }), si = en.filter(function (k) { return !/^inq:/.test(k); });
  var pct = en.length ? Math.round(si.length * 100 / en.length) : null;
  var ind = ropInd_('consultas', T, pct, [{ k: 'Consultas nuevas', n: en.length }, { k: 'Ya reservaron', n: si.length }, { k: 'Todavía no', n: en.length - si.length }],
    si.map(function (k) { return { p: prop[k] || '(sin propiedad)', t: 'reservó · la consulta llegó el ' + ropDiaDe_(ini[k]) }; }),
    en.length ? 'Una consulta puede reservar días después: el % del mes es el que vale.' : 'No llegaron consultas nuevas.');
  ind.pct = true; ind.base = { total: en.length, si: si.length };
  return ind;
}

/* Todo el día (puro): f = { cancel, inbox, log, prom, msgs, sched, vendors, forms, danios }; cada una null si no se pudo. */
function ropDiaCompleto_(f, dia, ahora) {
  f = f || {};
  return { tipo: 'dia', periodo: dia, generado: new Date(ahora).toISOString(), ind: [
    ropCancelaciones_(f.cancel), ropSinRespuesta_(f.inbox, dia, ahora), ropPreguntas_(f.log, f.inbox, f.prom, dia), ropPromesas_(f.prom, dia),
    ropSinEntrar_(f.log, f.prom, dia), ropLimpiezaHuesped_(f.log, f.sched, f.forms, dia), ropEquipoLimpieza_(f.sched, f.forms, f.vendors, dia),
    ropDanios_(f.danios, dia), ropConsultas_(f.msgs, f.inbox, dia, dia)] };
}

/* ── El mes (puro): suma los días guardados (dias: [rep del día]) y compara con el anterior (antes: [rep del día]).
   consultas: el indicador de consultas ya calculado para todo el mes (y consultasAntes, el del mes anterior). ── */
function ropSumar_(dias) {
  var por = {}, orden = [];
  (dias || []).slice().sort(function (a, b) { return String(a.periodo).localeCompare(String(b.periodo)); }).forEach(function (d) {
    (d.ind || []).forEach(function (x) {
      var s = por[x.id]; if (!s) { s = por[x.id] = { id: x.id, titulo: x.titulo, n: null, partes: [], det: [], mas: 0, nota: x.nota || '', conDato: 0, sinDato: 0, pct: x.pct }; orden.push(x.id); }
      if (x.n == null) { s.sinDato++; return; }
      s.conDato++; s.n = (s.n || 0) + Number(x.n);
      (x.partes || []).forEach(function (p) {
        var q = s.partes.filter(function (y) { return y.k === p.k; })[0]; if (!q) { q = { k: p.k, n: null }; s.partes.push(q); }
        if (p.n != null) q.n = (q.n || 0) + Number(p.n);
      });
      var dd = String(d.periodo).slice(8, 10);
      (x.det || []).forEach(function (e) { if (s.det.length < 40) s.det.push({ p: e.p, t: 'día ' + Number(dd) + ' · ' + e.t }); else s.mas++; });
      s.mas += Number(x.mas || 0);
    });
  });
  return orden.map(function (k) { var s = por[k]; if (!s.conDato) s.sin = 'sin dato todavía'; return s; });
}
function ropMesDe_(mes, dias, antes, consultas, consultasAntes) {
  var ind = ropSumar_(dias).filter(function (x) { return x.id !== 'consultas'; });
  if (consultas) ind.push(consultas);
  var prev = {};
  ropSumar_(antes).forEach(function (x) { if (x.n != null && x.id !== 'consultas') prev[x.id] = x.n; });
  if (consultasAntes && consultasAntes.n != null) prev.consultas = consultasAntes.n;
  var d0 = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).getUTCDate();
  ind.forEach(function (x) {
    if (x.id in prev && x.n != null) x.antes = prev[x.id];
    /* Las que pesan por porcentaje se recalculan del total, no se suman. */
    if (x.id === 'equipo_limpieza' && x.n) { var at = (x.partes.filter(function (p) { return /^A tiempo/.test(p.k); })[0] || {}).n; if (at != null) x.nota = Math.round(at * 100 / x.n) + ' % a tiempo en el mes.'; }
  });
  return { tipo: 'mes', periodo: mes, dias: (dias || []).length, diasMes: d0, diasAntes: (antes || []).length, ind: ind, top: ropTop_(ind) };
}
/* Por propiedad: dónde se repitió más (los detalles que nombran una propiedad). */
function ropTop_(ind) {
  var cuenta = {};
  (ind || []).forEach(function (x) { if (/^(sin_respuesta|preguntas|sin_entrar|limpieza_huesped|danios|cancelaciones)$/.test(x.id)) (x.det || []).forEach(function (e) { if (e.p && e.p.charAt(0) !== '(') cuenta[e.p] = (cuenta[e.p] || 0) + 1; }); });
  return Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a] || a.localeCompare(b); }).slice(0, 5).map(function (k) { return { p: k, n: cuenta[k] }; });
}

/* ── La semana o un rango (pura): como el mes, sobre los días guardados entre desde y hasta (AAAA-MM-DD), comparado con
   el mismo largo justo antes. Lo bien, lo mal y las fallas los escribe el código con números que ya están en ind. ── */
function ropSemanaDe_(desde, hasta, dias, antes, consultas, consultasAntes) {
  dias = dias || []; antes = antes || [];
  var rango = [], d = desde;
  while (d <= hasta && rango.length < 62) { rango.push(d); d = ropMasDias_(d, 1); }
  var hay = {}; dias.forEach(function (r) { hay[String(r.periodo)] = 1; });
  var faltan = rango.filter(function (x) { return !hay[x]; });
  var ind = ropSumar_(dias).filter(function (x) { return x.id !== 'consultas'; });
  if (consultas) ind.push(consultas);
  var prev = {};
  ropSumar_(antes).forEach(function (x) { if (x.n != null && x.id !== 'consultas') prev[x.id] = x.n; });
  if (consultasAntes && consultasAntes.n != null) prev.consultas = consultasAntes.n;
  ind.forEach(function (x) {
    if (x.id in prev && x.n != null) x.antes = prev[x.id];
    if (x.id === 'equipo_limpieza' && x.n) { var at = (x.partes.filter(function (p) { return /^A tiempo/.test(p.k); })[0] || {}).n; if (at != null) x.nota = Math.round(at * 100 / x.n) + ' % a tiempo en la semana.'; }
  });
  var frase = function (x) { return x.titulo + ': ' + x.n + (x.antes != null ? ' (antes ' + x.antes + ')' : '') + (x.n === 0 ? ' · ninguno en ' + dias.length + ' días' : ''); };
  var bien = [], mal = [], fallas = [];
  ind.forEach(function (x) {
    if (x.n == null || x.id === 'cancelaciones') return;   // cancelaciones: neutra, solo su número
    var tono = ropTono_(x), hayAntes = x.antes != null && x.n !== x.antes;
    var mejoro = hayAntes && (x.id === 'consultas' ? x.n > x.antes : x.n < x.antes), empeoro = hayAntes && !mejoro;
    if (tono === 'mal' || (empeoro && tono !== 'bien')) mal.push(frase(x) + (mejoro ? ' · mejoró, pero todavía hay' : ''));
    else if (tono === 'bien' || mejoro) bien.push(frase(x));
  });
  var det = function (id, re) { var x = ind.filter(function (y) { return y.id === id; })[0]; return ((x && x.det) || []).filter(function (e) { return !re || re.test(e.t); }); };
  [['sin_entrar'], ['danios', /grave/i], ['promesas', /venci/i], ['sin_respuesta'], ['limpieza_huesped']].forEach(function (q) {
    det(q[0], q[1]).forEach(function (e) { if (fallas.length < 12) fallas.push(e.p + ' · ' + e.t); });
  });
  if (faltan.length) fallas.push('Sin reporte guardado: ' + faltan.join(', '));
  ind.forEach(function (x) { if (x.n == null) fallas.push(x.titulo + ' sin dato todavía'); });
  return { tipo: 'semana', periodo: desde + '/' + hasta, desde: desde, hasta: hasta, dias: dias.length, diasPeriodo: rango.length, diasAntes: antes.length,
    faltan: faltan, ind: ind, top: ropTop_(ind), bien: bien, mal: mal, fallas: fallas };
}

/* ── El análisis (la única IA): números del reporte → 3 a 5 frases simples. El texto no puede traer un número que no
   esté en el reporte (ropAnalisisLimpio_); si lo trae, se descarta. ── */
function ropNumeros_(rep) {
  var s = {};
  var add = function (v) { if (v == null || v === '') return; String(v).replace(/\d+/g, function (m) { s[String(Number(m))] = 1; return m; }); };
  (rep.ind || []).forEach(function (x) { add(x.n); add(x.antes); (x.partes || []).forEach(function (p) { add(p.n); add(p.k); }); add(x.nota); add(x.titulo); if (x.base) { add(x.base.total); add(x.base.si); } });
  add(rep.periodo); add(rep.dias); add(rep.diasMes); add(ROP_TARDE_MIN_); add(ROP_LISTA_H_);
  (rep.top || []).forEach(function (t) { add(t.n); add(t.p); });
  (rep.ind || []).forEach(function (x) { (x.det || []).forEach(function (e) { add(e.p); }); });
  if (rep.tipo === 'dia') { var d = new Date(Date.parse(rep.periodo + 'T12:00:00Z')); add(d.getUTCDate()); }
  return s;
}
function ropAnalisisLimpio_(texto, rep) {
  var t = String(texto || '').replace(/[*#_`>]/g, '').replace(/\s+\n/g, '\n').trim();
  if (!t) return '';
  var ok = ropNumeros_(rep), malo = false;
  t.replace(/\d+(?:[.,]\d+)?/g, function (m) { var n = String(Number(m.replace(',', '.'))); if (!ok[n] && !ok[m]) malo = true; return m; });
  return malo ? '' : t.slice(0, 1200);
}
/* Lo que la IA recibe: solo números, partes y propiedades (nunca nombres de huéspedes ni lo que escribieron). */
function ropParaIA_(rep) {
  return JSON.stringify({ periodo: rep.periodo, tipo: rep.tipo, dias_con_dato: rep.dias, dias_del_mes: rep.diasMes, donde_se_repitio: rep.top,
    indicadores: (rep.ind || []).map(function (x) {
      return { indicador: x.titulo, numero: x.n == null ? 'sin dato todavía' : x.n + (x.pct ? ' %' : ''), mes_anterior: x.antes, partes: (x.partes || []).map(function (p) { return p.k + ': ' + (p.n == null ? 'sin dato' : p.n); }),
        propiedades: (x.det || []).map(function (e) { return e.p; }).filter(function (p, i, a) { return p && a.indexOf(p) === i; }).slice(0, 6), nota: x.nota || undefined };
    }) });
}
/* El rol (quién es Alma) sale de la fuente única (almaIdentidad_, persona.js) al llamar; aquí solo lo de este reporte. */
var ROP_PROMPT_ = {
  rol: 'Le escribes al administrador principal de Spacio AM (apartamentos de estadía corta en Guatemala) el análisis de su reporte.',
  tarea: 'Escribe el análisis corto del Reporte de la operación: lo importante de los números que recibes.',
  contexto: 'Los números ya los contó el sistema y son exactos. Tú solo los lees y dices qué significan.',
  pasos: ['Lee los indicadores.', 'Elige lo 2 o 3 más importantes: primero lo que salió mal (huéspedes sin respuesta, promesas sin cumplir, problemas para entrar, daños graves, limpiezas que faltaron), después lo que salió bien.', 'Si hay mes anterior, di si mejoró o empeoró.', 'Termina con una sola cosa concreta para mejorar.'],
  restricciones: ['De 3 a 5 frases, en español simple, como explicándole a un niño.', 'Usa solo los números que recibes, escritos con cifras, tal cual. No calcules números nuevos ni porcentajes nuevos.', 'Un indicador «sin dato todavía» no es un cero: no lo cuentes como bueno ni como malo.', 'Sin listas, sin títulos, sin negritas, sin emojis.', 'No inventes causas que no estén en los datos.'],
  formato_de_respuesta: 'Solo el párrafo, sin saludo ni despedida.'
};
function ropAnalisis_(rep) {
  try {
    if (typeof claude_ !== 'function') return '';
    var p = Object.assign({}, ROP_PROMPT_);
    try { if (typeof almaIdentidad_ === 'function') p.rol = almaIdentidad_() + ' ' + ROP_PROMPT_.rol; } catch (e) {}
    var t = claude_(CFG.MODELO_CLASIFICADOR, 500, JSON.stringify(p), ropParaIA_(rep), 0.2);
    return ropAnalisisLimpio_(t, rep);
  } catch (e) { console.error('ropAnalisis_: ' + e); return ''; }
}

/* ── La página (pura): análisis arriba y una tarjeta por indicador; tocarla abre su detalle. ── */
function ropEsc_(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function ropFechaLarga_(dia) { var d = new Date(Date.parse(dia + 'T12:00:00Z')); return ROP_DIAS_[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + ROP_MESES_[d.getUTCMonth()] + ' de ' + d.getUTCFullYear(); }
function ropNombreMes_(mes) { return ROP_MESES_[Number(mes.slice(5, 7)) - 1] + ' de ' + mes.slice(0, 4); }
function ropDiaMes_(dia) { return Number(dia.slice(8, 10)) + ' de ' + ROP_MESES_[Number(dia.slice(5, 7)) - 1]; }
function ropTitulo_(rep) {
  if (rep.tipo === 'semana') return 'Operación del ' + (rep.desde.slice(0, 7) === rep.hasta.slice(0, 7) ? Number(rep.desde.slice(8, 10)) : ropDiaMes_(rep.desde)) + ' al ' + ropDiaMes_(rep.hasta);
  return rep.tipo === 'mes' ? 'Operación de ' + ropNombreMes_(rep.periodo) : 'Operación del ' + ropFechaLarga_(rep.periodo); }
/* Qué tan mal está (para el color): 'mal', 'ojo' o 'bien'. */
function ropTono_(x) {
  if (x.n == null) return 'sin';
  if (x.id === 'consultas') return x.n >= 30 ? 'bien' : x.n >= 15 ? 'ojo' : 'mal';
  if (x.id === 'promesas') { var v = (x.partes.filter(function (p) { return /^Sin cumplir/.test(p.k); })[0] || {}).n; return v ? 'mal' : x.n ? 'bien' : 'neutro'; }
  if (x.id === 'equipo_limpieza') { var fa = (x.partes.filter(function (p) { return /^Faltaron/.test(p.k); })[0] || {}).n; return fa ? 'mal' : 'bien'; }
  if (x.id === 'danios') { var g = (x.partes.filter(function (p) { return p.k === 'Graves'; })[0] || {}).n; return g ? 'mal' : x.n ? 'ojo' : 'bien'; }
  return x.n ? (x.id === 'cancelaciones' ? 'ojo' : 'mal') : 'bien';
}
function ropHtml_(rep, analisis) {
  var sem = rep.tipo === 'semana';
  var titulo = ropTitulo_(rep), sub = sem ? rep.dias + ' de ' + rep.diasPeriodo + ' días con reporte' + (rep.diasAntes ? ' · comparado con los ' + rep.diasPeriodo + ' días anteriores' : ' · sin período anterior para comparar') : rep.tipo === 'mes' ? rep.dias + ' de ' + rep.diasMes + ' días con reporte' + (rep.diasAntes ? ' · comparado con el mes anterior' : ' · sin mes anterior para comparar') : 'Lo que pasó ayer en la operación';
  var tarjetas = (rep.ind || []).map(function (x) {
    var tono = ropTono_(x), num = x.n == null ? '—' : x.n + (x.pct ? ' %' : '');
    var cmp = x.antes != null && x.n != null ? '<span class="cmp">antes ' + ropEsc_(x.antes + (x.pct ? ' %' : '')) + '</span>' : '';
    var partes = x.n == null ? '<p class="sin">Sin dato todavía: ' + ropEsc_(x.sin || '') + '</p>'
      : '<ul class="partes">' + (x.partes || []).map(function (p) { return '<li><span>' + ropEsc_(p.k) + '</span><b>' + (p.n == null ? 'sin dato' : ropEsc_(p.n)) + '</b></li>'; }).join('') + '</ul>';
    var det = (x.det || []).length ? '<details><summary>Ver detalle (' + (x.det.length + (x.mas || 0)) + ')</summary><ul class="det">' + x.det.map(function (e) { return '<li><b>' + ropEsc_(e.p) + '</b><span>' + ropEsc_(e.t) + '</span></li>'; }).join('') +
      (x.mas ? '<li class="mas">y ' + x.mas + ' más</li>' : '') + '</ul></details>' : '';
    return '<section class="ind ' + tono + '" data-ind="' + x.id + '"><header><h2>' + ropEsc_(x.titulo) + '</h2><div class="num">' + ropEsc_(num) + cmp + '</div></header>' + partes +
      (x.nota ? '<p class="nota">' + ropEsc_(x.nota) + '</p>' : '') + det + '</section>';
  }).join('');
  var top = rep.top && rep.top.length ? '<section class="ind neutro"><header><h2>Dónde se repitió</h2></header><ul class="partes">' + rep.top.map(function (t) { return '<li><span>' + ropEsc_(t.p) + '</span><b>' + t.n + '</b></li>'; }).join('') + '</ul></section>' : '';
  var lista = function (clase, t, L) { return '<section class="ind ' + clase + '"><header><h2>' + t + '</h2></header><ul class="partes">' + ((L || []).length ? L.map(function (f) { return '<li><span>' + ropEsc_(f) + '</span></li>'; }).join('') : '<li><span>Nada esta vez.</span></li>') + '</ul></section>'; };
  var an = sem ? '<div class="g" style="margin-bottom:14px">' + lista('bien', 'Lo que salió bien', rep.bien) + lista('mal', 'Lo que salió mal', rep.mal) + lista('neutro', 'Fallas a revisar', rep.fallas) + '</div>' : analisis ? '<p class="an">' + ropEsc_(analisis).replace(/\n+/g, '<br>') + '</p>' : '<p class="an vacio">El análisis corto no salió esta vez; los números de abajo sí están completos.</p>';
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + ropEsc_(titulo) + '</title><style>' +
    ':root{--f:#F6F3EE;--c:#fff;--t:#3E3F3F;--s:#7A7672;--l:#E7E1D8;--mal:#C8553D;--ojo:#D99A3A;--bien:#5B8C6A;--k:#E9826A}' +
    '@media(prefers-color-scheme:dark){:root{--f:#1C1B1A;--c:#26241F;--t:#EEE9E2;--s:#A9A39B;--l:#3A3631}}' +
    '*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}' +
    'main{max-width:720px;margin:0 auto;padding:20px 16px 40px}.eti{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--k);font-weight:700}' +
    'h1{font-size:22px;line-height:1.2;margin:4px 0 2px}.sub{color:var(--s);margin:0 0 14px;font-size:13px}' +
    '.an{background:var(--c);border-radius:16px;padding:14px 16px;margin:0 0 14px;border-left:4px solid var(--k)}.an.vacio{color:var(--s);font-size:13px}' +
    '.g{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:620px){.g{grid-template-columns:1fr 1fr}}' +
    '.ind{background:var(--c);border-radius:16px;padding:12px 14px;border-top:4px solid var(--l)}.ind.mal{border-top-color:var(--mal)}.ind.ojo{border-top-color:var(--ojo)}.ind.bien{border-top-color:var(--bien)}' +
    '.ind header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}h2{font-size:14px;margin:0;font-weight:600}' +
    '.num{font-size:28px;font-weight:700;white-space:nowrap}.cmp{display:block;font-size:11px;font-weight:500;color:var(--s);text-align:right}' +
    '.ind.mal .num{color:var(--mal)}.ind.bien .num{color:var(--bien)}.ind.sin .num{color:var(--s)}' +
    'ul{list-style:none;margin:6px 0 0;padding:0}.partes li{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:2px 0;border-bottom:1px dashed var(--l)}.partes li:last-child{border:0}' +
    '.sin,.nota{font-size:12px;color:var(--s);margin:6px 0 0}details{margin-top:8px}summary{cursor:pointer;font-size:13px;color:var(--k);font-weight:600}' +
    '.det li{font-size:13px;padding:6px 0;border-bottom:1px solid var(--l)}.det li b{display:block;font-weight:600}.det li span{color:var(--s)}.det .mas{color:var(--s)}' +
    'footer{color:var(--s);font-size:11px;margin-top:16px}' +
    '</style></head><body><main><div class="eti">Spacio AM › Operación</div><h1>' + ropEsc_(titulo) + '</h1><p class="sub">' + ropEsc_(sub) + '</p>' + an +
    '<div class="g">' + tarjetas + top + '</div><footer>Los números los cuenta el Hub con Hospitable, la bandeja, las promesas y Epi. «Sin dato todavía» quiere decir que esa fuente no contestó o todavía no existe: nunca es un cero. Respondido tarde = más de ' + ROP_TARDE_MIN_ + ' min; limpieza a tiempo = antes de las ' + ROP_LISTA_H_ + ':00.</footer></main></body></html>';
}

/* ── Las fuentes (con internet y hojas). Cada una en su try: la que falla queda null y su indicador dice «sin dato». ── */
function ropInbox_() {
  var sh = ssAlma_().getSheetByName('ALMA_INBOX'), n = sh ? sh.getLastRow() : 0;
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, INBOX_CAB_.length).getValues().map(function (v) { var o = {}; INBOX_CAB_.forEach(function (k, i) { o[k] = v[i]; }); return o; });
}
/* ALMA_LOG desde un día: por bloques desde el final hasta pasar ese día (como mucho 12 000 filas). */
function ropLog_(desde) {
  var sh = hoja_(CFG.TAB_LOG), n = sh ? sh.getLastRow() : 0; if (n < 2) return [];
  var w = sh.getLastColumn(), h = sh.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); });
  var a = ropDiaIni_(desde), out = [], fin = n, bloque = 1500;
  while (fin >= 2 && out.length < 12000) {
    var ini = Math.max(2, fin - bloque + 1), v = sh.getRange(ini, 1, fin - ini + 1, w).getValues(), viejo = false;
    for (var i = v.length - 1; i >= 0; i--) { var o = {}; h.forEach(function (k, j) { o[k] = v[i][j]; }); var t = ropTs_(o.fecha); if (t && t < a) { viejo = true; continue; } out.push(o); }
    if (viejo) break;
    fin = ini - 1;
  }
  return out;
}
/* Formularios de Epi de los últimos días (getAll light) y, de los reportes de daños de ese día, su detalle (getReport). */
function ropEpi_(dia) {
  var dias = Math.max(3, Math.ceil((Date.now() - ropDiaIni_(dia)) / 864e5) + 2);
  var j = epiPost_('getAll', { light: true, days: dias }), reps = ((j.data || j).reports) || [];
  var dan = reps.filter(function (r) { return r && /da[ñn]o/i.test(String(r.categoria || '')) && String(r.fecha || '').slice(0, 10) === dia; });
  dan.slice(0, ROP_DANIOS_MAX_).forEach(function (r) {
    try { var g = epiPost_('getReport', { id: r.id }), rep = (g.data || g).report; if (rep && Array.isArray(rep.danios)) r.danios = rep.danios.map(function (d) { return { desc: String(d.desc || ''), origen: String(d.origen || ''), reparacion: String(d.reparacion || '') }; }); }
    catch (e) { console.error('ropEpi_ getReport: ' + e); }
  });
  return { forms: reps, danios: dan };
}
function ropFuentesDia_(dia) {
  var f = {}, intenta = function (k, fn) { try { f[k] = fn(); } catch (e) { f[k] = null; console.error('reporte operación · ' + k + ': ' + e); } };
  intenta('cancel', function () { return agCancelaciones_(dia, dia); });
  intenta('inbox', ropInbox_);
  intenta('log', function () { return ropLog_(dia); });
  intenta('prom', function () { return promFilas_().filas; });
  intenta('msgs', function () { return leerTablaHoja_(ssAlma_().getSheetByName('ALMA_MSG_INQ')); });
  intenta('snap', function () { return epiSnap_(); });
  f.sched = f.snap && Array.isArray(f.snap.schedules) ? f.snap.schedules : null;
  f.vendors = f.snap && Array.isArray(f.snap.vendors) ? f.snap.vendors : [];
  intenta('epi', function () { return ropEpi_(dia); });
  f.forms = f.epi ? f.epi.forms : null; f.danios = f.epi ? f.epi.danios : null;
  return f;
}

/* ── Guardar y entregar ── */
function ropHoja_() { return hojaCrear_(ROP_HOJA_, ROP_CAB_); }
function ropFilas_() { return agFilas_(ropHoja_(), ROP_CAB_); }
function ropRepDe_(fila) { try { return JSON.parse(fila.datos); } catch (e) { return null; } }
function ropGuardarFila_(rep, pag) {
  var ya = ropFilas_().filter(function (r) { return r.periodo === rep.periodo && r.tipo === rep.tipo; })[0], datos = JSON.stringify(rep);
  if (datos.length > 49000) { rep.ind.forEach(function (x) { x.mas = (x.mas || 0) + Math.max(0, (x.det || []).length - 5); x.det = (x.det || []).slice(0, 5); }); datos = JSON.stringify(rep); }
  agGuardar_(ropHoja_(), ROP_CAB_, { fila: ya && ya.fila, periodo: rep.periodo, tipo: rep.tipo, creado: new Date().toISOString(), datos: datos, pagina: pag || '' });
}
function ropEntregar_(rep, analisis) {
  var titulo = ropTitulo_(rep), pag = repPaginaGuardar_(agPrincipal_(), titulo, ropHtml_(rep, analisis), 'sistema');
  ropGuardarFila_(rep, pag);
  repEntregar_({ id: rep.tipo === 'mes' ? ROP_ID_MES_ : ROP_ID_DIA_, titulo: rep.tipo === 'mes' ? 'Operación del mes' : 'Operación de ayer', proyecto: 'Spacio AM', tema: 'Operación',
    pedido: 'Reporte de la operación (lo arma el Hub con código; Juan, 7-dic-2026)', origen: 'sistema', periodo: rep.periodo,
    nombre: rep.tipo === 'mes' ? ropNombreMes_(rep.periodo).replace(/^./, function (c) { return c.toUpperCase(); }) : ropFechaLarga_(rep.periodo).replace(/^./, function (c) { return c.toUpperCase(); }) }, pag);
  return pag;
}
function ropArmarDia_(dia) {
  var rep = ropDiaCompleto_(ropFuentesDia_(dia), dia, Date.now());
  var pag = ropEntregar_(rep, ropAnalisis_(rep));
  return { ok: true, periodo: dia, pagina: pag, rep: rep };
}
function ropArmarMes_(mes) {
  var ini = mes + '-01', fin = ropMasDias_(ropMasDias_(ini, 32).slice(0, 7) + '-01', -1), antesMes = ropMasDias_(ini, -1).slice(0, 7);
  var F = ropFilas_().filter(function (r) { return r.tipo === 'dia'; });
  var de = function (m) { return F.filter(function (r) { return String(r.periodo).slice(0, 7) === m; }).map(ropRepDe_).filter(Boolean); };
  var msgs = null, inbox = null;
  try { msgs = leerTablaHoja_(ssAlma_().getSheetByName('ALMA_MSG_INQ')); } catch (e) { console.error('ropArmarMes_ msgs: ' + e); }
  try { inbox = ropInbox_(); } catch (e) {}
  var antes = de(antesMes);
  var rep = ropMesDe_(mes, de(mes), antes, ropConsultas_(msgs, inbox, ini, fin), antes.length ? ropConsultas_(msgs, inbox, antesMes + '-01', ropMasDias_(ini, -1)) : null);
  rep.generado = new Date().toISOString();
  var pag = ropEntregar_(rep, ropAnalisis_(rep));
  return { ok: true, periodo: mes, pagina: pag, rep: rep };
}

/* Con fuentes: la semana (o un rango de hasta 31 días) sobre los días ya guardados. No regenera los que faltan (los lista). */
function ropArmarSemana_(desde, hasta) {
  var re = /^\d{4}-\d\d-\d\d$/;
  hasta = String(hasta || '').trim() || ropMasDias_(ropDiaDe_(Date.now()), -1);
  desde = String(desde || '').trim() || ropMasDias_(hasta, -6);
  if (!re.test(desde) || !re.test(hasta)) return { ok: false, error: 'desde y hasta: AAAA-MM-DD' };
  if (desde > hasta) return { ok: false, error: 'desde tiene que ser antes de hasta.' };
  var largo = Math.round((Date.parse(hasta + 'T12:00:00Z') - Date.parse(desde + 'T12:00:00Z')) / 864e5) + 1;
  if (largo > 31) return { ok: false, error: 'Máximo 31 días; para un mes entero está el reporte del mes.' };
  var aHasta = ropMasDias_(desde, -1), aDesde = ropMasDias_(desde, -largo);
  var F = ropFilas_().filter(function (r) { return r.tipo === 'dia'; });
  var de = function (a, b) { return F.filter(function (r) { var p = String(r.periodo).slice(0, 10); return p >= a && p <= b; }).map(ropRepDe_).filter(Boolean); };
  var msgs = null, inbox = null, cons = null, consA = null;
  try { msgs = leerTablaHoja_(ssAlma_().getSheetByName('ALMA_MSG_INQ')); } catch (e) { console.error('ropArmarSemana_ msgs: ' + e); }
  try { inbox = ropInbox_(); } catch (e) {}
  var antes = de(aDesde, aHasta);
  try { cons = ropConsultas_(msgs, inbox, desde, hasta); } catch (e) {}
  try { if (antes.length) consA = ropConsultas_(msgs, inbox, aDesde, aHasta); } catch (e) {}
  var rep = ropSemanaDe_(desde, hasta, de(desde, hasta), antes, cons, consA);
  rep.generado = new Date().toISOString();
  var pag = repPaginaGuardar_(agPrincipal_(), ropTitulo_(rep), ropHtml_(rep, ''), 'sistema');
  return { ok: true, desde: desde, hasta: hasta, dias_con_reporte: rep.dias, faltan: rep.faltan, bien: rep.bien, mal: rep.mal, fallas: rep.fallas,
    ind: rep.ind.map(function (x) { return { id: x.id, titulo: x.titulo, n: x.n, antes: x.antes, sin: x.sin, partes: x.partes }; }), top: rep.top,
    abrir: CFG.HUB_URL + '/alma/pagina.html?id=' + pag, nota: 'Repite estas cifras tal cual; no calcules otras. Pega el enlace.' };
}

/* ── Cuándo: aprender (cada hora) programa un disparador de una vez; el armado corre en su propia ejecución. ── */
function ropEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(ROP_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function ropEstadoPoner_(o) { PropertiesService.getScriptProperties().setProperty(ROP_PROP_, JSON.stringify(o)); }
/* ¿Toca programarlo? (pura) hoy: 'AAAA-MM-DD' de Guatemala; h: la hora; est: ROP_HECHO. */
function ropToca_(hoy, h, est, ahora) {
  est = est || {};
  if (h < ROP_HORA_ || h > ROP_ULTIMA_H_ || est.dia === hoy) return false;
  return !(est.prog && ahora - est.prog < 50 * 60000);   // ya hay uno programado en esta hora
}
function ropSiToca_(ahora) {
  ahora = ahora || Date.now();
  var hoy = ropDiaDe_(ahora), est = ropEstado_();
  if (!ropToca_(hoy, Math.floor(ropHoraDe_(ahora)), est, ahora)) return false;
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'reporteOperacion'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('reporteOperacion').timeBased().after(60000).create();
  } catch (e) { console.error('ropSiToca_: ' + e); return false; }
  est.prog = ahora; ropEstadoPoner_(est);
  return true;
}
/* El disparador: el de ayer y, el día 1, el del mes que cerró. Lo que ya está hecho no se repite. */
function reporteOperacion() {
  try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'reporteOperacion'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) {}
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('reporteOperacion');
  var ahora = Date.now(), hoy = ropDiaDe_(ahora), ayer = ropMasDias_(hoy, -1), F = ropFilas_();
  var ya = function (p, t) { return F.some(function (r) { return r.periodo === p && r.tipo === t; }); };
  if (!ya(ayer, 'dia')) ropArmarDia_(ayer);
  if (hoy.slice(8, 10) === '01') { var mes = ayer.slice(0, 7); if (!ya(mes, 'mes')) ropArmarMes_(mes); }
  ropEstadoPoner_({ dia: hoy, prog: 0 });
}

/* Robot reporte_operacion: { dia: 'AAAA-MM-DD' } o { mes: 'AAAA-MM' } lo arma ya (otra vez, si existía: reemplaza su
   entrega); { ver: true } con dia: solo los números, sin guardar; { desde, hasta } o { semana: true }: el de un rango (ropArmarSemana_). Devuelve solo números (sin detalle ni nombres). */
function ropRobot_(b) {
  b = b || {};
  var corto = function (rep) { return (rep.ind || []).map(function (x) { return { id: x.id, n: x.n, sin: x.sin, partes: x.partes }; }); };
  if (b.desde || b.hasta || b.semana) return ropArmarSemana_(b.desde, b.hasta);
  if (b.mes) { if (!/^\d{4}-\d\d$/.test(String(b.mes))) return { ok: false, error: 'mes: AAAA-MM' }; var rm = ropArmarMes_(String(b.mes)); return { ok: true, periodo: rm.periodo, pagina: rm.pagina, dias: rm.rep.dias, ind: corto(rm.rep) }; }
  var dia = String(b.dia || ropMasDias_(ropDiaDe_(Date.now()), -1));
  if (!/^\d{4}-\d\d-\d\d$/.test(dia)) return { ok: false, error: 'dia: AAAA-MM-DD' };
  if (b.ver) { var rv = ropDiaCompleto_(ropFuentesDia_(dia), dia, Date.now()); return { ok: true, periodo: dia, ind: corto(rv) }; }
  var r = ropArmarDia_(dia);
  return { ok: true, periodo: dia, pagina: r.pagina, abrir: CFG.HUB_URL + '/alma/pagina.html?id=' + r.pagina, ind: corto(r.rep) };
}

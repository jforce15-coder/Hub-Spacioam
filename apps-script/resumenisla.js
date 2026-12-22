/* ═══ EL RESUMEN DE LA ISLA (Juan, 14-dic-2026: en el banco «El ritmo de los avisos del día» eligió la C · Resumen) ═══════
   Dos veces al día la isla le junta a Juan lo que hoy no llega a ella: a las 8 («Resumen de la mañana») y a las 18
   («Resumen de la tarde»), en SU zona (jornadaZona_; nunca en Descanso). Sale callado: sin sonido ni vibración (pushapp.js,
   «passive»), con la app cerrada como notificación sin sonido y con la app abierta como un estado de la isla del inicio
   (js/resumen-isla.js). Lo urgente y lo que pide algo NO espera al resumen: sigue saliendo al momento (Decisión 117).
   · resumenIslaArmar_ es la ÚNICA que decide qué renglones lleva: pura, sin Google, la prueba .github/resumen-isla.js.
     Como mucho RESUMEN_ISLA_MAX_ renglones, sin IA, en este orden y solo si hay algo:
       paso       «Lo que pasó»: cuántos avisos para leer desde el resumen anterior y el más reciente → Notificaciones.
       atender    «Por atender»: cuántos avisos piden algo (no los repite) → la ventanita del primero.
       viene      «Lo que viene»: el próximo evento de hoy o mañana con su hora → el camino (si trae lugar) o el evento.
       sugerencia mañana un Moment, tarde la Música.
     La sugerencia sola no es un resumen: sin paso, atender ni viene no sale nada (nunca un resumen vacío).
   · resumenIslaRonda_ lo arma desde aprender() (el disparador de cada hora): acepta la franja si la hora local es la suya
     y lo guarda ANTES de avisar (RESUMEN_ISLA_P_), así dos disparos no lo mandan dos veces.
   · La página lo pide con «resumen_isla» (vigente RESUMEN_ISLA_VIVE_MIN_ minutos; tocarlo lo marca visto y no vuelve).
   Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md) */
var RESUMEN_ISLA_HORAS_ = { manana: 8, tarde: 18 };
var RESUMEN_ISLA_MAX_ = 4, RESUMEN_ISLA_VIVE_MIN_ = 120, RESUMEN_ISLA_P_ = 'RESUMEN_ISLA_';
var RESUMEN_ISLA_TITULO_ = { manana: 'Resumen de la mañana', tarde: 'Resumen de la tarde' };
var RESUMEN_ISLA_ORDEN_ = ['paso', 'atender', 'viene', 'sugerencia'];

/* La franja de una hora local (con decimales): 'manana' de 8 a 10, 'tarde' de 18 a 20; '' en cualquier otra. Dos horas de
   margen: el disparador de cada hora se corre de minuto o se salta una; la clave del día impide que salga dos veces. */
var RESUMEN_ISLA_MARGEN_H_ = 2;
function resumenIslaFranja_(h) {
  h = Number(h);
  for (var k in RESUMEN_ISLA_HORAS_) if (h >= RESUMEN_ISLA_HORAS_[k] && h < RESUMEN_ISLA_HORAS_[k] + RESUMEN_ISLA_MARGEN_H_) return k;
  return '';
}
function resumenIslaLimpio_(s, n) { return typeof avisoCorto_ === 'function' ? avisoCorto_(s, n) : String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }

/* franja + d → { franja, titulo, renglones: [{ que, texto, boton: { texto, abrir: { t, … } } }] } o null.
   d: { avisos: [{ titulo, ts }] (para leer, desde el resumen anterior), atender: n, evento: { t, hora, manana, lugar, enlace } | null } */
function resumenIslaArmar_(franja, d) {
  if (!RESUMEN_ISLA_TITULO_[franja]) return null;
  d = d || {};
  var r = [], av = (Array.isArray(d.avisos) ? d.avisos : []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  if (av.length) {
    var ult = resumenIslaLimpio_(av[0].titulo, 44);
    r.push({ que: 'paso', texto: av.length === 1 ? (ult ? 'Pasó: «' + ult + '»' : 'Pasó 1 cosa') : 'Pasaron ' + av.length + ' cosas' + (ult ? '; la última: «' + ult + '»' : ''),
      boton: { texto: 'Ver', abrir: { t: 'noti' } } });
  }
  var n = Math.max(0, Math.floor(Number(d.atender) || 0));
  if (n) r.push({ que: 'atender', texto: n === 1 ? '1 cosa por atender' : n + ' cosas por atender', boton: { texto: 'Ver', abrir: { t: 'atender' } } });
  var ev = d.evento;
  if (ev && ev.t && ev.hora) {
    var lugar = resumenIslaLimpio_(ev.lugar, 200);
    r.push({ que: 'viene', texto: (ev.manana ? 'Mañana a las ' : 'A las ') + ev.hora + ': «' + resumenIslaLimpio_(ev.t, 44) + '»',
      boton: lugar ? { texto: 'Ver el camino', abrir: { t: 'camino', lugar: lugar } } : { texto: 'Ver', abrir: ev.enlace ? { t: 'enlace', url: String(ev.enlace) } : { t: 'agenda' } } });
  }
  if (!r.length) return null;   // la sugerencia sola no es un resumen
  r.push(franja === 'manana'
    ? { que: 'sugerencia', texto: 'Un Moment para empezar el día', boton: { texto: 'Hacer un Moment', abrir: { t: 'moment' } } }
    : { que: 'sugerencia', texto: 'Música para cerrar el día', boton: { texto: 'Poner música', abrir: { t: 'musica' } } });
  r = r.filter(function (x) { return x.texto && x.boton && x.boton.texto; })
    .sort(function (a, b) { return RESUMEN_ISLA_ORDEN_.indexOf(a.que) - RESUMEN_ISLA_ORDEN_.indexOf(b.que); }).slice(0, RESUMEN_ISLA_MAX_);
  return { franja: franja, titulo: RESUMEN_ISLA_TITULO_[franja], renglones: r };
}

/* Lo que dice el aviso (avisotexto.js, «resumen_isla»): la frase la arma avisoTexto_ y, debajo, sus renglones «Qué: valor». */
var RESUMEN_ISLA_ETIQUETA_ = { paso: 'Lo que pasó', atender: 'Por atender', viene: 'Lo que viene', sugerencia: 'Sugerencia' };
/* Las cosas del resumen: sus renglones sin la sugerencia (como mucho 3; la sugerencia no es una cosa que pasó). */
function resumenIslaCosas_(r) { return r.renglones.filter(function (x) { return x.que !== 'sugerencia'; }); }
function resumenIslaAviso_(r) {
  var c = resumenIslaCosas_(r);
  return { franja: r.franja, n: c.length, lineas: c.map(function (x) { return { k: RESUMEN_ISLA_ETIQUETA_[x.que], v: x.texto }; }) };
}

function resumenIslaK_(adm) { return RESUMEN_ISLA_P_ + retClave_(adm).slice(8); }
/* { clave: 'yyyymmdd_franja', ts, resumen, visto } del último resumen de ese administrador. */
function resumenIslaUltimo_(adm) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(resumenIslaK_(adm)) || 'null'); } catch (e) { return null; } }

/* Los datos del resumen, ya leídos de lo que el Hub tiene (el historial de avisos y la agenda en caché). */
function resumenIslaDatos_(adm, ahora) {
  ahora = ahora || Date.now();
  var ult = resumenIslaUltimo_(adm), desde = Math.max(ahora - 16 * 3600000, (ult && ult.ts) || 0);   // desde el resumen anterior (de 18 a 8 son 14 h)
  var avisos = [], atender = 0;
  try { atender = mensajesPorAtender_(adm).length; } catch (e) { console.error('resumenIsla atender: ' + e); }
  /* Lo que pasó: solo lo que se lee (ni lo que pide algo, ni el avance, que va en su línea de tiempo: Decisión 117). */
  mensajeHistorial_(adm).forEach(function (a) {
    if (a.prueba || a.decide || mensajeIsla_(a, a.ctx) !== '') return;
    if (a.ts > desde) avisos.push({ titulo: a.titulo || a.texto, ts: a.ts });
  });
  return { avisos: avisos, atender: atender, evento: resumenIslaEvento_(adm, ahora) };
}
/* El próximo evento con hora de hoy o mañana (diaAgenda_, tudia.js: el calendario en caché). Solo el principal. */
function resumenIslaEvento_(adm, ahora) {
  if (typeof diaAgenda_ !== 'function' || !esAdminPrincipal_(adm)) return null;
  var ag = null; try { ag = diaAgenda_(); } catch (e) { return null; }
  var evs = (ag && ag.eventos) || []; if (!evs.length) return null;
  var tz = jornadaZona_(adm), hoy = Utilities.formatDate(new Date(ahora), tz, 'yyyy-MM-dd');
  var e = evs.filter(function (x) { return x && !x.todo && Date.parse(x.ini) > ahora; }).sort(function (a, b) { return Date.parse(a.ini) - Date.parse(b.ini); })[0];
  if (!e) return null;
  var ini = Date.parse(e.ini);
  return { t: e.t, hora: horaPantalla_(ini, tz), manana: Utilities.formatDate(new Date(ini), tz, 'yyyy-MM-dd') !== hoy, lugar: e.lugar || '', enlace: e.eid || '' };
}

/* Desde aprender(): el resumen de la franja, una vez por día y franja, para el principal. o: { ahora, forzar: 'manana'|'tarde' }
   (forzar: lo arma sin mirar la hora ni guardarlo; es para el robot). → el resumen, o null. */
function resumenIslaRonda_(o) {
  o = o || {};
  var adm = chatPrincipal_(); if (!adm) return null;
  var ahora = o.ahora || Date.now(), f = jornadaFase_(adm, ahora);
  if (o.forzar) return resumenIslaArmar_(o.forzar, resumenIslaDatos_(adm, ahora));
  if (f.fase === 'descanso') return null;
  var franja = resumenIslaFranja_(f.h); if (!franja) return null;
  var clave = f.dia.replace(/-/g, '') + '_' + franja, ult = resumenIslaUltimo_(adm);
  if (ult && ult.clave === clave) return null;   // ya salió hoy en esta franja
  var r = resumenIslaArmar_(franja, resumenIslaDatos_(adm, ahora));
  /* Se guarda ANTES de avisar: si otro disparo llega mientras tanto, ve la clave y no lo repite. */
  PropertiesService.getScriptProperties().setProperty(resumenIslaK_(adm), JSON.stringify({ clave: clave, ts: ahora, resumen: r, visto: false }));
  if (!r) return null;
  /* privado: el push (OneSignal y la pantalla bloqueada) lleva solo la frase con la cuenta; los renglones se leen en la app. */
  avisoPoner_(adm, 'resumen_isla', resumenIslaAviso_(r), 'resumen-' + clave, { nivel: 3, privado: true, sinVoz: true });   // sinVoz: callado, Alma no lo dice en voz alta
  return r;
}

/* La página (hub, con sesión): { resumen } vigente y sin ver, o null. { visto: true } lo marca visto. Solo el principal. */
function resumenIslaApi_(ses, b) {
  if (!ses) return { ok: false, error: 'sesion' };   // nunca con la llave vieja del Hub: solo con la sesión
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  if (!esAdminPrincipal_(adm)) return { ok: true, resumen: null };
  /* el de prueba del robot (guardar), si está vigente, va primero; se guarda aparte */
  var kp = resumenIslaK_(adm) + '_P', up = null; try { up = JSON.parse(PropertiesService.getScriptProperties().getProperty(kp) || 'null'); } catch (e) {}
  if (up && up.resumen && !up.visto && Date.now() - Number(up.ts || 0) < RESUMEN_ISLA_VIVE_MIN_ * 60000) {
    if (b && b.visto) { up.visto = true; PropertiesService.getScriptProperties().setProperty(kp, JSON.stringify(up)); return { ok: true, resumen: null }; }
    return { ok: true, resumen: Object.assign({ id: 'resumen-' + up.clave }, up.resumen) };
  }
  var u = resumenIslaUltimo_(adm), vivo = !!(u && u.resumen && !u.visto && Date.now() - Number(u.ts || 0) < RESUMEN_ISLA_VIVE_MIN_ * 60000);
  if (b && b.visto && u && u.resumen) { u.visto = true; PropertiesService.getScriptProperties().setProperty(resumenIslaK_(adm), JSON.stringify(u)); return { ok: true, resumen: null }; }
  /* Tocó su notificación (id «resumen-<clave>»): ese resumen, aunque ya pasó su hora o lo vio. */
  if (b && b.id && u && u.resumen && String(b.id) === 'resumen-' + u.clave) return { ok: true, resumen: Object.assign({ id: 'resumen-' + u.clave }, u.resumen) };
  return { ok: true, resumen: vivo ? Object.assign({ id: 'resumen-' + u.clave }, u.resumen) : null };
}
/* Robot resumen_isla { forzar: 'manana'|'tarde', guardar? }: cómo saldría ahora, sin avisar (con guardar, queda vigente para probarlo). Sin forzar: el último guardado. */
function resumenIslaRobot_(b) {
  var f = b && RESUMEN_ISLA_TITULO_[b.forzar] ? b.forzar : '';
  if (f) {
    var r = resumenIslaRonda_({ forzar: f }), adm0 = chatPrincipal_();
    /* guardar: lo deja vigente (sin avisar a nadie) para probarlo en la isla del inicio */
    /* aparte del real (su clave y su hora no se tocan: la ronda no lo repite y «lo que pasó» sigue contando desde el real) */
    if (b.guardar && r && adm0) PropertiesService.getScriptProperties().setProperty(resumenIslaK_(adm0) + '_P', JSON.stringify({ clave: 'prueba_' + f, ts: Date.now(), resumen: r, visto: false }));
    return { ok: true, forzado: true, guardado: !!(b.guardar && r), resumen: r };
  }
  var adm = chatPrincipal_(), u = adm ? resumenIslaUltimo_(adm) : null;
  return { ok: true, ultimo: u ? { clave: u.clave, ts: u.ts, visto: !!u.visto, resumen: u.resumen } : null };
}

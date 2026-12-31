/* ═══ LA SALIDA DEL SEGUNDO PLANO (Juan, 25-nov-2026) ═══════════════════════════════════════════════════════════════
   «Le pedí a Alma: revisa cómo estuvieron los ingresos de anoche… Me dice “estoy trabajando en eso” y se va por una
   eternidad, y nunca regresa: la notificación de voz nunca me dice que ya está listo.»
   Lo que pasó el 25-nov (Modo calle en conferencia, 11:21 UTC): el pedido pasó a segundo plano, Juan preguntó «¿alguna
   noticia?» y se lanzó OTRO trabajo igual; los dos terminaron (11:26 y 11:28) con su respuesta en el chat, pero:
     · iOS cerró la app a media llamada (última señal 11:23:41, robot anillo → cortes) y la volvió a abrir en segundo plano
       a las 11:37: la app recogió los avisos (vozAvisos), no podía hablar (sin Modo calle, conferencia ni la app a la
       vista) y los soltó; el Hub ya los había sacado de la cola. Nadie los dijo nunca.
     · el push no sale: faltan ONESIGNAL_IOS_APP_ID y ONESIGNAL_IOS_KEY (robot inventario_ws), así que con la app cerrada
       no hay notificación que la despierte;
     · la tarjeta y su aviso dependían de varios saltos que, si fallaban (candado ocupado en pendEncolar_, la hoja en
       pendCrear_), se perdían en silencio.
   Ahora hay UNA sola salida para lo que termina en segundo plano por voz (vozSeguirPronto en retomar.js y
   vozSecProcesar_ en voz.js): spSalida_. Hace, en orden y sin depender de otra cola: el anillo, el tema, la tarjeta en
   Pendientes con su notificación (spTarjeta_) y, si la tarjeta o su aviso fallan, el aviso igual (la red). Todo con su
   traza (spTraza_, robot segundo_plano_traza: ids, pasos y tiempos, sin textos). El aviso va corto y para decirlo
   (spHablable_: sin markdown, enlaces ni listas).
   POR DECIR (spPorDecir_, desde vozAvisos): lo que terminó en segundo plano y la app recogió cuando NO podía hablar
   (b.ahora = false: app dormida, sin Modo calle ni conferencia) queda guardado SP_POR_DECIR_H_ horas y vuelve en la primera
   pregunta en que sí puede (b.ahora = true): así se dice aunque el Modo calle o la llamada ya hayan terminado. La app no
   arma otra notificación si la primera sigue en el centro (siNoEsta) y no lo dice dos veces (avisos_dichos).
   ESTADO EN VEZ DE OTRO TRABAJO (spEstado_): «¿alguna noticia?», «¿cómo va?», «¿ya está?» mientras algo sigue por detrás
   contesta en qué va (el paso de su anillo, orbita.js) sin la IA y sin lanzar otro; el mismo pedido repetido tampoco se
   trabaja dos veces (spMismoPedido_, también en vozSeguirGuardar_). Recién terminado, dice su aviso.
   Check con dobles: .github/segundo-plano-salida.js. */

var SP_SALIDA_ = null;          // mientras una salida corre: { texto } (agCerrarTurno_ deja aquí el resultado en vez de encolarlo)
var SP_TRAZA_MAX_ = 30;         // las últimas salidas en la traza (caché de 6 h)
var SP_POR_DECIR_H_ = 6;        // lo que no se pudo decir espera esto, como la cola de avisos
var SP_POR_DECIR_MAX_ = 8;
var SP_ULTIMO_MIN_ = 15;        // «¿alguna noticia?» recién terminado: dice su aviso hasta estos minutos después
/* CUÁNDO SE DICE (Juan, 25-nov-2026, confirmado): «Alma solo puede notificar cuando está en modo conferencia o modo calle, y
   debe notificar después de una interacción o de un periodo de silencio. En modo conferencia debe esperar respuesta; en modo
   calle solo da las notificaciones, sin esperar respuesta.» La app lo decide (alma-app MomentoAviso.swift); el Hub le manda
   el silencio en vozAvisos (aviso_silencio_s): SP_SILENCIO_S_ de fábrica, la propiedad AVISO_SILENCIO_S lo cambia (5 a 300).
   b.ahora (la app nueva) ya es «en Modo calle o conferencia»: fuera de ahí lo terminado queda por decir. En la calle la frase
   va sin pregunta (vozAvisos → avisoHablarDe_ con sinPregunta). */
var SP_SILENCIO_S_ = 30;
function spSilencioS_() {
  var n = NaN; try { n = Number(PropertiesService.getScriptProperties().getProperty('AVISO_SILENCIO_S')); } catch (e) {}
  return n >= 5 && n <= 300 ? n : SP_SILENCIO_S_;
}

/* Ticket (Juan, 10-dic-2026: «trabajo largo con ticket: te aviso cuando termine»). Un código corto para reconocer el
   trabajo de fondo: sale en el chat al cortarse («… (ticket T-C123) …», voz.js) y en el título de la tarjeta del Centro de mando al
   terminar («Ticket T-C123 listo · …»). En voz no se dice (spHablable_ no lo lleva). id: el de vozSeguirGuardar_ (retomar.js). */
function spTicket_(id) {
  var a = String(id || '').replace(/^ya:/, '').replace(/[^A-Za-z0-9]/g, '');
  return a ? 'T-' + a.slice(-4).toUpperCase() : '';
}

/* ── La salida ──
   o: { pedido, r ({ respuesta, hechas, fallo, avisado }), conf, orbs, tema, tel, id, t_guardado, t_inicio, herramientas,
        prueba (sin tarjeta ni WhatsApp: el robot) } → la traza de esta salida. */
/* Lo de las tarjetas de Juan (r.privado, lo marca tarjHerramienta_): el resultado entero queda en su chat; en el anillo, el
   tema, la tarjeta del Centro de mando y el aviso (OneSignal, la pantalla bloqueada, la voz) va solo este texto fijo.
   Decisión 131 (docs/decisiones/131-tarjetas-sin-ia.md) */
var SP_PRIVADO_ = 'Ya tengo lo de tus tarjetas. Está en tu chat con Alma.', SP_PRIVADO_PEDIDO_ = 'Tus tarjetas', SP_PRIVADO_FALLO_ = 'No pude terminar lo de tus tarjetas. Pídemelo otra vez.';
function spSalida_(adm, o) {
  o = o || {};
  if (o.pedido && typeof envioSinMarca_ === 'function') o = Object.assign({}, o, { pedido: envioSinMarca_(o.pedido) });   // la marca de un pedido guardado o de una opción armada no se le muestra
  /* Lo que se busca en su iPhone todavía no está: el aviso solo le pide abrir la app. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md) */
  var enTel = !!(o.r && (o.r.hechas || []).some(function (h) { return h && h.tipo === 'telefono' && !h.sin_app; }));
  if (enTel && !o.r.fallo) {
    o = Object.assign({}, o, { pedido: TELB_TITULO_, r: { privado: true, respuesta: TELB_ABRE_, hechas: [], fallo: '', avisado: o.r.avisado, sin_si: o.r.sin_si } });
    if (SP_SALIDA_) SP_SALIDA_.texto = '';
  } else if (o.r && o.r.privado) {
    o = Object.assign({}, o, { pedido: SP_PRIVADO_PEDIDO_, r: { privado: true, respuesta: o.r.fallo ? SP_PRIVADO_FALLO_ : SP_PRIVADO_, hechas: [], fallo: o.r.fallo ? 'no se terminó' : '', avisado: o.r.avisado, sin_si: o.r.sin_si } });
    if (SP_SALIDA_) SP_SALIDA_.texto = '';
  }
  var t0 = Date.now(), r = o.r || {}, orbs = (o.orbs || []).filter(Boolean);
  var tr = { t: new Date(t0).toISOString(), id: String(o.id || ''), orb: orbs[0] || '', pasos: [] };
  if (o.t_guardado) tr.espera_s = Math.round(((o.t_inicio || t0) - o.t_guardado) / 1000);   // del corte a que empezó (el disparador)
  if (o.t_inicio) tr.trabajo_s = Math.round((t0 - o.t_inicio) / 1000);
  if (o.herramientas) tr.herramientas = o.herramientas;
  if (r.fallo) tr.fallo = String(r.fallo).slice(0, 120);
  var paso = function (k) { tr.pasos.push(k); };
  try { if (!o.prueba) { orbitaTermina_(adm.email, orbs, r.fallo, r); paso('anillo'); } } catch (e) { paso('anillo falló'); console.error('orbitaTermina_: ' + e); }
  if (!o.prueba) { try { if (complSobrante_(adm.email, orbs, r.fallo)) paso('complemento de vuelta'); } catch (e) { console.error('complSobrante_: ' + e); } }   // el dato que llegó tarde vuelve como pedido. Decisión 176 (docs/decisiones/176-las-conversaciones-se-hablan.md)
  if (o.tema && !o.prueba) { try { temaSumarResultado_(adm, o.tema, r); paso('tema'); } catch (e) { console.error('temaSumarResultado_: ' + e); } }   // el hilo dice que ya salió (temas.js, #583)
  var texto = spSinMarkdown_((SP_SALIDA_ && SP_SALIDA_.texto) || spConHechas_(r));
  if (!o.prueba && !esAdminPrincipal_(adm)) {   // otro administrador: su WhatsApp, como siempre (voz.js)
    try { vozSecAvisar_(o.tel, adm, r, o.pedido, orbs); paso('otro administrador'); } catch (e) { console.error('vozSecAvisar_: ' + e); }
    return spTraza_(tr, t0);
  }
  if (!o.prueba) { try { vozTrabajando_(adm, -1); } catch (e) {} }
  if (r.avisado) { paso('ya avisado (el envío no salió)'); return spTraza_(tr, t0); }   // vozEnvioFallo_ ya dejó su tarjeta
  /* Decisión 054 (docs/decisiones/054-encargo-en-espera.md): si la llamada de donde salió todavía lo espera, el resultado se dice dentro de ella
     aunque no sea conferencia (la app lo deja pasar solo con encargo en espera; si ya colgó, queda la notificación). */
  var enLlamada = false; try { enLlamada = !!(o.conv && CacheService.getScriptCache().get('vozsigue_' + o.conv)); if (o.conv) { CacheService.getScriptCache().remove('vozsigue_' + o.conv); CacheService.getScriptCache().put('vozsigue_fin_' + o.conv, String(Date.now()), VOZ_SIGUE_TTL_S_); } } catch (e) {}   // vozsigue_fin_: el resumen de la llamada sabe si colgó esperándolo (vozSigueHubo_, #2452)
  if (enLlamada) paso('en la llamada');
  if (enLlamada && o.t_guardado) tr.en_llamada_s = Math.round((Date.now() - o.t_guardado) / 1000);   // del corte a que el resultado quedó listo para decirse en la llamada (luego la app espera un silencio)
  var a = spTarjeta_(adm, o.pedido, texto, { fallo: r.fallo || '', conf: !!o.conf || enLlamada, orbs: orbs, tema: o.tema || '', prueba: !!o.prueba, sin_si: o.sin_si || r.sin_si || '', ticket: spTicket_(o.id), privado: !!r.privado, titulo: enTel && r.privado && !r.fallo ? TELB_TITULO_ : '' });
  if (o.sin_si || r.sin_si) tr.sin_si = 1;   // algo quedó como borrador: faltó su sí (envioconfirma.js)
  a.pasos.forEach(paso);
  tr.tipo = a.tipo; tr.aviso = a.aviso_id; tr.tarjeta = a.tarjeta_id; tr.hablable = a.hablable;
  if (a.aviso_id) { try { spUltimoGuardar_(adm, { orb: orbs[0] || '', nombre: spNombreDe_(adm, orbs[0]), aviso: a.texto }); } catch (e) {} }
  return spTraza_(tr, t0);
}
/* La respuesta con lo que quedó hecho (lo mismo que agCerrarTurno_ deja para Pendientes), si no vino por SP_SALIDA_. */
function spConHechas_(r) {
  r = r || {};
  var h = (r.hechas || []).map(function (x) { return (x.resumen || x.tipo) + (x.error ? ' (falló: ' + x.error + ')' : ''); });
  return String(r.respuesta || '').trim() + (h.length ? '\n\nHecho: ' + h.join('; ') : '');
}

/* La tarjeta en Pendientes y su notificación, que no se puede perder: si la tarjeta o su aviso fallan, el aviso sale igual.
   → { tipo, tarjeta_id, aviso_id, texto (lo que se dirá), hablable, pasos } */
function spTarjeta_(adm, pedido, texto, o) {
  o = o || {};
  var out = { tipo: '', tarjeta_id: '', aviso_id: '', texto: '', hablable: false, pasos: [] }, c = null;
  if (o.privado) { c = { tipo: 'aviso', area: 'finanzas', proyecto: '', titulo: o.titulo || SP_PRIVADO_PEDIDO_, resumen: texto, aviso: texto, importancia: 2, acciones: [] }; out.pasos.push('privado'); }   // sin IA y sin lo que pidió
  else try { c = pendClasificar_(pedido, texto, o.fallo || ''); out.pasos.push('clasificado'); } catch (e) { out.pasos.push('clasificar falló'); console.error('spTarjeta_ clasificar: ' + e); }
  if (!c) c = { tipo: o.fallo ? 'atencion' : 'aviso', area: 'proposito', proyecto: '', titulo: tituloCorto_(pedido || texto, 70), resumen: spHablable_(texto).slice(0, 160), aviso: '', importancia: 2, acciones: [] };
  if (o.fallo) c.tipo = 'atencion';
  if (o.ticket) c.titulo = 'Ticket ' + o.ticket + ' listo · ' + String(c.titulo || '');   // solo el título: el aviso hablable no lo lleva
  if (c.tipo === 'nada' || PEND_TIPOS_.indexOf(c.tipo) < 0) c.tipo = 'aviso';   // lo que pidió y terminó por detrás siempre deja su resultado
  c.aviso = spHablable_(c.aviso || '') || spHablable_(c.resumen || '') || spHablable_(vozAvisoCorto_(texto)) || 'Ya terminé lo que me pediste.';
  /* Sin su sí (envioconfirma.js): nada salió, quedó un borrador; la tarjeta pide su atención y el aviso le pregunta. */
  if (o.sin_si) { c.tipo = 'atencion'; if (!ENVIO_LO_ENVIO_RE_.test(c.aviso)) c.aviso = c.aviso.replace(/[\s.]*$/, '') + '. No salió nada: ¿lo envío?'; }
  out.tipo = c.tipo; out.texto = c.aviso;
  var fila = null;
  if (!o.prueba) {
    try { fila = pendCrear_(adm, c, { origen: 'segundo_plano', detalle: texto, push: true, conf: !!o.conf, pedidos: o.orbs || [], tema: o.tema || '', aviso: o.privado ? { privado: true } : {} }); if (fila) out.pasos.push('tarjeta'); }
    catch (e) { out.pasos.push('tarjeta falló'); console.error('spTarjeta_ tarjeta: ' + e); }
  }
  out.tarjeta_id = fila ? String(fila.id) : '';
  var av = fila && fila._aviso;
  if (av) out.pasos.push('aviso');
  else {
    /* La red: el aviso sale aunque la tarjeta (o su aviso) no salieran. Con el id de la tarjeta, si la hay (así la app la abre). */
    var id = fila ? String(fila.ret_id || fila.id) : 'sp' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    var op = Object.assign(o.conf ? { nivel: 1, resultado: true, conferencia: true } : { resultado: true }, { pedidos: o.orbs || [], origen: 'segundo_plano', historial: c.tipo === 'atencion' }, o.privado ? { privado: true } : {});
    if (o.prueba) { op.sinVoz = true; op.historial = false; }   // la prueba del robot no gasta ElevenLabs ni deja historial
    for (var i = 0; i < 2 && !av; i++) {
      try { av = vozAvisoPoner_(adm, c.aviso, id, op); } catch (e) { console.error('spTarjeta_ aviso: ' + e); if (!i) { try { Utilities.sleep(1500); } catch (x) {} } }
    }
    out.pasos.push(av ? 'aviso por la red' : 'el aviso NO quedó');
  }
  out.aviso_id = av ? String(av.id) : '';
  out.hablable = !!c.aviso && !/[*#`|]|https?:\/\/|\n/.test(c.aviso);
  return out;
}

/* ── Corto y para decirlo: sin markdown, enlaces, separadores ni viñetas ── */
function spSinMarkdown_(t) {
  return String(t == null ? '' : t).replace(/\r\n?/g, '\n')
    .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1')
    .replace(/^\s*(?:-{3,}|\*{3,}|_{3,}|={3,})\s*$/gm, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g, function (m, a, b) { return a || b; })
    .replace(/`+/g, '').replace(/\n{3,}/g, '\n\n').trim();
}
function spHablable_(t) {
  return spSinMarkdown_(t).replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/^\s*(?:[-•·*]|\d+[.)])\s+/gm, '')
    .replace(/[*_#>|`~]/g, '').replace(/([.:;!?…])?[ \t]*\n+\s*/g, function (m, p) { return p ? p + ' ' : '. '; }).replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim().slice(0, 400);
}

/* ── La traza (robot segundo_plano_traza): ids, pasos y tiempos; nunca el pedido ni la respuesta ── */
function spTraza_(tr, t0) {
  tr.ms = Date.now() - (t0 || Date.now());
  try {
    var c = CacheService.getScriptCache(), l = []; try { l = JSON.parse(c.get('sp_traza') || '[]') || []; } catch (e) {}
    l.push(tr); c.put('sp_traza', JSON.stringify(l.slice(-SP_TRAZA_MAX_)), 21600);
  } catch (e) { console.error('spTraza_: ' + e); }
  try { console.log('segundo plano: ' + JSON.stringify(tr)); } catch (e) {}
  return tr;
}
function spTrazaLeer_() { try { return JSON.parse(CacheService.getScriptCache().get('sp_traza') || '[]') || []; } catch (e) { return []; } }

/* ── Por decir (vozAvisos, con el candado de la cola ya tomado) ──
   mios: lo que se lleva de la cola. b.ahora (la app nueva lo manda siempre): ¿puede decirlo ahora? → la lista que se entrega. */
function spPorDecir_(p, adm, mios, b) {
  b = b || {}; mios = mios || [];
  if (typeof b.ahora !== 'boolean' || !adm || !adm.email) return mios;   // una app vieja: como siempre
  var d = {}; try { d = JSON.parse(p.getProperty('VOZ_POR_DECIR') || '{}') || {}; } catch (e) {}
  var ahora = Date.now(), antes = d[adm.email] || [], guard = antes.filter(function (a) { return a && a.id && ahora - Number(a.ts || 0) < SP_POR_DECIR_H_ * 3600000; });
  var ids = {}; mios.forEach(function (a) { if (a) ids[String(a.id)] = 1; });
  if (b.ahora === true) {
    var otra = guard.filter(function (a) { return !ids[String(a.id)]; }).map(function (a) { return Object.assign({}, a, { otra_vez: true }); });
    mios = otra.concat(mios); guard = [];
  } else {
    var ya = {}; guard.forEach(function (a) { ya[String(a.id)] = 1; });
    mios.forEach(function (a) { if (a && a.resultado && !a.prueba && !ya[String(a.id)]) guard.push(a); });
    guard = guard.slice(-SP_POR_DECIR_MAX_);
  }
  if (guard.length !== antes.length || guard.some(function (a, i) { return a !== antes[i]; })) {
    if (guard.length) d[adm.email] = guard; else delete d[adm.email];
    if (Object.keys(d).length) p.setProperty('VOZ_POR_DECIR', JSON.stringify(d)); else p.deleteProperty('VOZ_POR_DECIR');
  }
  return mios;
}
function spPorDecirCuantos_(adm) {
  try { var d = JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_POR_DECIR') || '{}') || {}; return (d[adm.email] || []).length; } catch (e) { return 0; }
}

/* ── «¿Alguna noticia?» mientras sigue por detrás, o el mismo pedido otra vez ──
   Lo dicho sin la nota de la app (fluidaPedido_). → { hablar, por } o null (sigue el camino de siempre). Sin IA ni hojas. */
var SP_ESTADO_RE_ = /^(?:(?:oye|y|alma|bueno|entonces|hola|ey)\s+)*(?:(?:hay|tienes|tenemos)\s+)?(?:(?:alguna|algo\s+de|que)\s+)?(?:noticia|noticias|novedad|novedades)(?:\s+(?:hay|de\s+eso|sobre\s+eso|de\s+lo\s+que\s+te\s+pedi))?(?:\s+alma)?$|^(?:(?:oye|y|alma|bueno|entonces|ey)\s+)*(?:como\s+(?:va|vas|vamos)(?:\s+(?:con\s+)?(?:eso|lo\s+que\s+te\s+pedi|lo\s+de\s+antes))?|en\s+que\s+(?:vas|va)(?:\s+con\s+eso)?|ya\s+(?:esta|estas|quedo|terminaste|acabaste|lo\s+tienes|tienes\s+algo)(?:\s+(?:eso|lo\s+que\s+te\s+pedi))?|sigues\s+(?:en\s+eso|trabajando(?:\s+en\s+eso)?)|terminaste)(?:\s+alma)?$/;
function spPideEstado_(texto) {
  var n = calleNorm_(fluidaPedido_(texto)); if (!n || n.split(' ').length > 9) return false;
  return SP_ESTADO_RE_.test(n);
}
/* ¿Es el mismo pedido? Igual (sin la nota, sin «Alma», sin signos) o casi igual por palabras (vozEnvioParecido_, voz.js). */
function spMismoPedido_(a, b) {
  var na = calleNorm_(fluidaPedido_(a)).replace(/^(?:alma|oye)\s+/, ''), nb = calleNorm_(fluidaPedido_(b)).replace(/^(?:alma|oye)\s+/, '');
  if (!na || !nb) return false;
  if (na === nb) return true;
  try { return vozEnvioParecido_(na, nb) >= 0.85; } catch (e) { return false; }
}
/* ¿El mismo encargo dicho otra vez? spMismoPedido_ o uno contiene al otro (normalizados, con al menos 30 letras). Lo usan la
   secretaria (vozficha.js) y los encargos a Claudio (claudiofondo.js). Guardia 7-dic-2026 (pc1796658549005). */
function pedidoParecido_(a, b) {
  if (spMismoPedido_(a, b)) return true;
  var na = calleNorm_(a), nb = calleNorm_(b), corto = na.length <= nb.length ? na : nb, largo = corto === na ? nb : na;
  return corto.length >= 30 && largo.indexOf(corto) >= 0;
}
/* Lo que sigue en segundo plano para él (los anillos, orbita.js): de la voz, en curso y de los últimos 15 min. */
/* El pedido «en fila»: vozSeguirGuardar_ lo deja aquí y vozSeguirPronto crea su anillo unos segundos después (guardia
   18-dic-2026, Decisión 070). Una clave por persona, 10 min. */
function spFilaClave_(email) { return 'sp_fila_' + orbitaClave_(email); }
function spEnCurso_(adm) {
  var l = []; try { l = orbitaLeer_(adm.email, false); } catch (e) {}
  var ahora = Date.now();
  try {
    var f = JSON.parse(CacheService.getScriptCache().get(spFilaClave_(adm.email)) || '[]') || [];
    (Array.isArray(f) ? f : []).forEach(function (x) {
      if (x && x.id && ahora - Number(x.desde || 0) < ORBITA_VIVO_MS_ && !l.some(function (y) { return y && y.id === x.id; })) l.push(x);
    });
  } catch (e) {}
  return l.filter(function (x) { return x && x.estado === 'en_curso' && (x.fuente || 'segundo_plano') === 'segundo_plano' && ahora - Number(x.desde || 0) < ORBITA_VIVO_MS_; })
    .concat(typeof iaColaEsperan_ === 'function' ? iaColaEsperan_(adm.email).filter(function (x) { return !l.some(function (y) { return y && y.id === x.id; }); }) : []);   // y lo que quedó a medias y espera a que vuelva la IA. Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
}
/* o (la llamada): { palabras: () => lo que dijo Juan (texto lo redactó la voz), voz: true si no es la app }. */
function spEstado_(adm, texto, o) {
  if (!adm || !adm.email) return null;
  var pide = spPideEstado_(texto), curso = spEnCurso_(adm);
  var igual = curso.filter(function (x) { return spMismoPedido_(x.pedido || x.texto || '', texto); })[0] || null;
  if (!pide && !igual) return null;
  var nuevo = igual && !pide && typeof complNuevo_ === 'function' ? complNuevo_(igual.pedido || igual.texto, texto) : '';
  if (nuevo) {   // el mismo pedido con algo nuevo: se suma, no se tira (complementos.js, Decisión 176)
    var sm = complSumar_(adm, igual.id, nuevo, { palabras: o && o.palabras ? o.palabras() : fluidaPedido_(texto), voz: !!(o && o.voz) });
    return sm.ok ? { hablar: sm.frase, por: 'dato sumado al pedido en proceso' } : null;
  }
  if (curso.length) {
    var x = igual || curso[curso.length - 1], min = Math.max(1, Math.round((Date.now() - Number(x.desde || Date.now())) / 60000));
    var nom = spNombreCorto_(x.nombre), paso = String(x.paso || '').toLowerCase();
    if (!paso || paso === 'en fila') paso = 'empezando';
    var que = nom ? 'lo de ' + nom : 'lo que me pediste', va = 'voy ' + paso + ' desde hace ' + min + (min === 1 ? ' minuto' : ' minutos');
    var h = igual && !pide ? 'Ya estoy en eso, ' + que + ': ' + va + '. Te aviso apenas esté.' : 'Sigo con ' + que + ', ' + va + '. Te aviso apenas esté.';
    return { hablar: h, por: igual && !pide ? 'el mismo pedido sigue en segundo plano' : 'pregunta de estado' };
  }
  if (!pide) return null;
  var u = spUltimoLeer_(adm);
  if (u && u.aviso && Date.now() - Number(u.t || 0) < SP_ULTIMO_MIN_ * 60000) return { hablar: 'Ya terminé' + (u.nombre ? ' lo de ' + spNombreCorto_(u.nombre) : '') + ': ' + u.aviso, por: 'recién terminado' };
  return null;
}
function spNombreCorto_(n) { n = String(n || '').replace(/[«»"]/g, '').trim(); return n ? n.charAt(0).toLowerCase() + n.slice(1) : ''; }
function spNombreDe_(adm, orb) {
  if (!orb) return '';
  try { var x = orbitaLeer_(adm.email, true).filter(function (y) { return y.id === orb; })[0]; return x ? String(x.nombre || '') : ''; } catch (e) { return ''; }
}
function spUltimoClave_(adm) { return 'sp_ult_' + retClave_(adm).slice(8); }
function spUltimoGuardar_(adm, u) { u.t = Date.now(); CacheService.getScriptCache().put(spUltimoClave_(adm), JSON.stringify(u), SP_ULTIMO_MIN_ * 60); }
function spUltimoLeer_(adm) { try { return JSON.parse(CacheService.getScriptCache().get(spUltimoClave_(adm)) || 'null'); } catch (e) { return null; } }

/* ── Robot ──
   segundo_plano_traza → las últimas salidas (sin textos), la cola, lo por decir y si el push puede salir.
   segundo_plano_prueba { texto? } → la salida completa con un administrador de prueba (sin tarjeta, sin WhatsApp, sin
   gastar ElevenLabs): el aviso queda, la app «dormida» lo recoge y no lo puede decir, y vuelve cuando sí puede. Se limpia. */
function spRobotTraza_() {
  var p = PropertiesService.getScriptProperties(), jefe = agPrincipal_(), cola = [];
  try { cola = JSON.parse(p.getProperty('VOZ_SEGUIR') || '[]') || []; } catch (e) {}
  var push = { llaves: !!pushAppLlaves_(), listo: !!(jefe && pushAppListos_()[pushAppClave_(jefe)]) };
  return { ok: true, salidas: spTrazaLeer_(), en_cola: cola.length, por_decir: jefe ? spPorDecirCuantos_(jefe) : 0, en_curso: jefe ? spEnCurso_(jefe).length : 0, push: push,
    falta: push.llaves ? (push.listo ? '' : 'la app todavía no dijo que su push está listo') : 'faltan ONESIGNAL_IOS_APP_ID y ONESIGNAL_IOS_KEY (Ajustes → Llaves): con la app cerrada no hay notificación' };
}
function spRobotPrueba_(b) {
  b = b || {};
  var adm = { email: 'prueba-segundo-plano@spacioam.invalid', nombre: 'Prueba', tels: [], principal: false };
  var texto = String(b.texto || '**Anoche llegaron 3 huéspedes.**\n\n---\n\n· Uno no ha mandado el registro.\n· Los otros dos entraron sin problema.').slice(0, 2000);
  var p = PropertiesService.getScriptProperties(), out = { ok: true };
  var limpiar = function () {
    var soltar = candadoTomar_(10000, { lanzar: true });
    try {
      ['VOZ_AVISOS', 'VOZ_POR_DECIR'].forEach(function (k) { var t = {}; try { t = JSON.parse(p.getProperty(k) || '{}') || {}; } catch (e) {} if (t[adm.email]) { delete t[adm.email]; if (Object.keys(t).length) p.setProperty(k, JSON.stringify(t)); else p.deleteProperty(k); } });
    } finally { soltar(); }
  };
  try {
    SP_SALIDA_ = { texto: texto };
    var tr = spSalida_(adm, { pedido: 'Revisa cómo estuvieron los ingresos de anoche (prueba del robot)', r: { respuesta: texto, hechas: [] }, prueba: true, id: 'prueba' });
    out.salida = { pasos: tr.pasos, tipo: tr.tipo, aviso: !!tr.aviso, hablable: tr.hablable };
    var dormida = vozAvisosTomar_(adm, { ahora: false });
    out.app_dormida = { recibio: dormida.length, guardado_por_decir: spPorDecirCuantos_(adm) };
    var despierta = vozAvisosTomar_(adm, { ahora: true });
    out.app_despierta = { recibio: despierta.length, otra_vez: despierta.filter(function (a) { return a.otra_vez; }).length, por_decir_despues: spPorDecirCuantos_(adm) };
    var a = despierta[0] || dormida[0];
    if (a) { var s = vozAvisoSalida_(a, [], [], 'Juan'); out.dira = { hablar: s.hablar, nivel: s.nivel, resultado: s.resultado, sin_markdown: !/[*#`|]/.test(s.hablar) }; }
    out.listo = !!(tr.aviso && dormida.length && despierta.length && out.app_despierta.otra_vez && !out.app_despierta.por_decir_despues);
  } catch (e) { out.ok = false; out.error = String(e).slice(0, 200); }
  finally { SP_SALIDA_ = null; try { limpiar(); } catch (e) { out.limpieza = String(e).slice(0, 120); } }
  return out;
}

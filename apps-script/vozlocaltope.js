/* ═══ GUARDIA: LA SECRETARIA EN EL RESPALDO DE VOZ LOCAL (Juan, 26-nov-2026, microproyecto «Guardia: la voz de respaldo», #1069) ══════════
   El 26-nov ElevenLabs no arrancó (sin créditos) y Juan siguió con el respaldo de voz local (Kokoro + Hub). Cada turno de la
   secretaria (acción calle) tardó 10,6-19,7 s y la primera palabra llegó a los 22-32 s. voz_traza decía: herr 8,7 s por
   buscar_reservas y 5 s por ver_conversacion, prep 4-4,9 s (tema hasta 2,2 s, guardar 1,4 s, adapt 1,4 s) y un «resto»
   de 5,8-7,8 s que no se sabía en qué se iba. Lo que se hizo (solo en un turno de voz con plazo: AG_MS_ y AGENTE_PLAZO_;
   el chat, WhatsApp y el segundo plano siguen igual):
     1. EL RESTO, DESGLOSADO: calleMs_ deja en voz_traza d.resto_det con lo que no es ni la IA ni las herramientas: prep (lo de
        antes del modelo), jev (el portero del camino rápido), uso (anotar el uso de la IA en la hoja, una vez por vuelta),
        cierre (agCerrarTurno_), receta (aprender la receta), post (lo de opProcesar_ después del agente, paso por paso en
        d.post_det: cerrar, variar, guardar_alma) y otro (lo que falta para llegar al resto). También d.br (las partes de
        buscar_reservas: bandeja, hoja, vivo), que ya se medía pero no salía en la traza de la calle.
     2. BUSCAR_RESERVAS CON TOPE: lo que se pregunta en vivo a Hospitable (el estado de cada reserva y su conversación si no
        está en la bandeja) corre solo mientras la búsqueda no pasa de VR_BR_TOPE_MS_ (3,5 s) y para las primeras
        VR_BR_VIVOS_ (3, no 5). Lo que no alcanzó sale con el estado de la hoja Reservas y la nota «estado de la hoja».
     3. VER_CONVERSACION DE LA COPIA: si la copia fresca (1 min) no está, pero la de respaldo (6 h) tiene el último mensaje
        que la bandeja conoce (ultimo_ts y compañía, con VR_HILO_MARGEN_MS_ de margen), se usa esa copia sin ir a
        Hospitable (hiloGuardado_). Con un mensaje nuevo en la bandeja, se lee en vivo como siempre. Las promesas abiertas se
        leen solo las de esa conversación (antes se repasaba la vigencia de todas en cada llamada).
     4. LA ADAPTACIÓN DESPUÉS: el bloque de adaptación (adaptBloque_: cuenta el mensaje en ALMA_ADAPTACION y aprende el
        estilo, dos hojas) sale de la copia de VR_ADAPT_S_ (30 min) y lo de contar y aprender queda en ADAPT_COLA para la
        próxima pasada (vrAdaptCola_, procesarCola). Sin copia, se arma como siempre y se guarda.
   PARTE 2 (26-nov-2026, llamada de 14:36-14:43 UTC ya con lo de arriba): 6 de 9 turnos pasaron de 15 s (hasta 34,8 s).
   br.hoja seguía en ~6 s (leer la hoja Reservas entera y buscar en todas sus filas) y enviar_a_huesped tardó 12,6 s
   dentro del turno. Lo que se hizo (también solo en voz):
     5. LA HOJA RESERVAS DE UNA COPIA: vozReservas_ (vozlectura.js) lee en voz la copia en caché (vrReservasCopia_) con las
        filas recientes (salida desde hace VR_RES_DIAS_ días o sin fecha), en trozos y como tabla (cabecera + filas; las
        fechas vuelven a ser Date). Vale VR_RES_FRESCA_S_; la pasada (procesarCola, vrReservasRefrescar_) la renueva cada
        VR_RES_REFRESCO_S_ mientras la voz la usó en las últimas VR_RES_USO_S_. Si con la copia no sale nada (una reserva
        vieja), se lee la hoja entera una vez (vrReservasCompletar_) y se busca otra vez: nunca se pierde un resultado.
     6. ENVIAR A UN HUÉSPED, POR DETRÁS (solo si ya no cabe; 2-dic-2026: si cabe, sale en el turno): en el Modo calle, si
        enviar_a_huesped va a salir de verdad (no es borrador y Juan dio su sí o su orden: envioFreno_ vacío) y al plazo le
        quedan menos de VR_ENVIO_EN_TURNO_MS_, el turno pasa a segundo plano antes de enviarlo (vrEnvioAlFondo_)
        y Alma dice CALLE_ENVIANDO_ («Lo estoy enviando. Sale en 2 minutos…»): nunca «enviado» antes de tiempo. El
        segundo plano lo envía con el mismo juez (las palabras de Juan se guardan al cortar) y avisa si salió o no.
   PARTE 3 (30-nov-2026, ronda de guardia de 15:24-15:35 UTC): turnos de 13-33 s; buscar_reservas 2-3 veces por turno
   (6,2 / 4,3 / 3,2 s), br.hoja 12-13 s con br_tope, y la prep llegó a 8 s (filas 5,4 s). Lo que se hizo (solo en voz):
     7. LA COPIA DE RESERVAS, COMPRIMIDA (gzip + base64, trozos de VR_RES_TROZO_): con todas las columnas no cabía en los 30
        trozos y no se guardaba nunca; si aún no cabe, voz_traza dice res_grande.
     8. UNA BÚSQUEDA, UNA VEZ POR TURNO (vozlectura.js): las palabras de cada fila se normalizan una vez (vozBqPalabras_),
        la misma búsqueda de reservas se reusa (vozBusqueda_; buscar_reservas y enviar_a_huesped la comparten) y la misma
        llamada a buscar_reservas devuelve el resultado de hace un momento (vozBrRepetida_). bqBuscar_ (buscar.js) normaliza
        la búsqueda una sola vez y guarda el sonido de cada palabra. voz_traza: br_n, br_memo y br.leer.
     9. EL HISTORIAL DEL CHAT SIN LA LECTURA HONDA (opFilas_, Código.js): en voz, si la cola de la hoja ya trae VR_FILAS_VOZ_
        filas de la persona, no se leen las 3000 de atrás (voz_traza filas_hondo cuando sí). Y las filas de otras personas
        ya no se convierten (acciones y ui) antes de filtrarlas, en ningún canal.
   PARTE 5 (3-dic-2026, llamadas de 21:49-21:55 UTC, ya con lo de arriba): turnos de 15,5-22,7 s; en el de 17 s el resto fue
   8,6 s y de eso «otro» 4,5 s sin nombre; la ficha antes de llamar tardó 12,7 y 24,2 s (i_jornada 8 y 14,7 s). Lo que se hizo:
     18. LOS TRAMOS SIN NOMBRE: vrTramo_ mide en ms.tramos lo propio de cada tramo (sin lo de adentro que ya se mide, vrMedido_)
         y resto_det los trae por nombre: entrada (calle_ antes del agente: el estado de segundo plano, la prueba guiada, la
         opción por voz…), rapido (el camino rápido sin Jev ni la IA), bucle (entre vueltas: repreguntas, plazos, el armado de
         resultados), respuesta (calleRespuesta_) y seguira (pasar a segundo plano). «otro» queda para lo que de verdad sobra.
     19. LA BANDEJA DE LA JORNADA, CON RESPALDO (jornada.js): jornadaBandeja_ (bandejaPersonas_, 5-14 s) vale 2 min; en voz
         (la ficha y el turno de la calle) sin la copia fresca se usa la de respaldo (JORNADA_RESPALDO_S_) con los minutos al
         día, y la pasada la renueva (jornadaBandejaRefrescar_). La ficha trae cada parte de la Jornada en i_j_*.
   Check con dobles: .github/voz-local-tope.js. */
var VR_FILAS_VOZ_ = 24;             // el agente usa las últimas 24 filas de las 6 h (agente.js): con eso, sin la lectura honda
var VR_BR_TOPE_MS_ = 3500;          // buscar_reservas en voz: lo en vivo corre solo hasta aquí (ms desde que empezó la búsqueda)
var VR_BR_VIVOS_ = 3;               // y para las primeras 3 reservas (fuera de la voz, 5)
var VR_HILO_MARGEN_MS_ = 60000;     // la copia de respaldo vale si su último mensaje está a menos de esto de lo último que vio la bandeja
var VR_ADAPT_S_ = 1800;             // la copia del bloque de adaptación (s)
var VR_ADAPT_COLA_MAX_ = 20;
var VR_RES_DIAS_ = 120;             // la copia de Reservas: filas con salida desde hace 120 días (o sin fecha)
var VR_RES_FRESCA_S_ = 1800;        // la copia vale 30 min
var VR_RES_REFRESCO_S_ = 600;       // la pasada la renueva cada 10 min
var VR_RES_USO_S_ = 21600;          // mientras la voz la usó en las últimas 6 h (lo más que guarda la caché)
var VR_RES_TROZO_ = 90000, VR_RES_TROZOS_MAX_ = 30;   // trozos de la caché (100 KB por llave; la copia va en base64: solo letras ASCII)        // la cola cabe en una Propiedad (9 KB): 20 turnos de voz de hasta 300 letras

/* ¿Es un turno de voz con plazo (la secretaria de la voz local, el Modo calle o la llamada)? */
function vrTurnoVoz_() { return typeof AG_MS_ !== 'undefined' && !!AG_MS_ && typeof AGENTE_PLAZO_ !== 'undefined' && !!AGENTE_PLAZO_; }

/* ── 1 · el resto, desglosado ── */
/* Un paso de opProcesar_ después del agente, medido en AG_MS_.post_det (solo si hay cronómetro). */
function vrPost_(paso, fn) {
  if (typeof AG_MS_ === 'undefined' || !AG_MS_) return fn();
  var t = Date.now(); try { return fn(); } finally { var d = AG_MS_ && (AG_MS_.post_det || (AG_MS_.post_det = {})); if (d) d[paso] = (d[paso] || 0) + (Date.now() - t); }
}
/* Los tramos del resto (ms): lo que no es la IA ni las herramientas. otro = lo que falta para llegar al resto. */
function vrRestoDet_(resto, ms) {
  ms = ms || {}; var post = 0; Object.keys(ms.post_det || {}).forEach(function (k) { post += Number(ms.post_det[k]) || 0; });
  var d = { prep: ms.prep || 0, jev: ms.jev_ms || 0, uso: ms.uso || 0, cierre: ms.cierre || 0, receta: ms.receta || 0, post: post };
  Object.keys(ms.tramos || {}).forEach(function (k) { if (!(k in d)) d[k] = ms.tramos[k]; });   // entrada, rapido, bucle, respuesta, seguira (parte 5)
  var suma = 0; Object.keys(d).forEach(function (k) { d[k] = Math.max(0, Math.round(Number(d[k]) || 0)); suma += d[k]; if (!d[k]) delete d[k]; });
  d.otro = Math.max(0, Math.round((Number(resto) || 0) - suma));
  return d;
}

/* ── 18 · los tramos sin nombre (parte 5) ── */
/* Lo que ya tiene su nombre en el cronómetro (ms): la IA, las herramientas, el uso, Jev, la prep, el cierre, la receta, lo de
   después del agente y los tramos de abajo. Un tramo cuenta solo lo suyo: lo de adentro que ya se mide no se cuenta dos veces. */
function vrMedido_(ms) {
  if (!ms) return 0;
  var suma = function (o) { var t = 0; Object.keys(o || {}).forEach(function (k) { t += Number(o[k]) || 0; }); return t; };
  return (Number(ms.ia) || 0) + (Number(ms.herr) || 0) + (Number(ms.uso) || 0) + (Number(ms.jev_ms) || 0) + (Number(ms.prep) || 0) +
    (Number(ms.cierre) || 0) + (Number(ms.receta) || 0) + suma(ms.post_det) + suma(ms.tramos);
}
/* Mide un tramo del turno de voz en ms.tramos[nombre] (ms: el cronómetro; sin él, AG_MS_). Sin cronómetro, solo corre fn. */
function vrTramo_(nombre, fn, ms) {
  var m = ms || (typeof AG_MS_ !== 'undefined' ? AG_MS_ : null); if (!m) return fn();
  var t = Date.now(), antes = vrMedido_(m);
  try { return fn(); }
  finally { var propio = Math.max(0, Date.now() - t - (vrMedido_(m) - antes)), d = m.tramos || (m.tramos = {}); d[nombre] = (d[nombre] || 0) + propio; }
}

/* ── 2 · buscar_reservas con tope ── */
/* ¿Todavía se puede preguntar en vivo? (n = cuántas ya se preguntaron; tB0 = cuándo empezó la búsqueda). */
function vrBrVivo_(tB0, n, max) {
  if (!vrTurnoVoz_()) return n < max;
  if (n >= Math.min(max, VR_BR_VIVOS_) || Date.now() - tB0 > VR_BR_TOPE_MS_) { if (AG_MS_) AG_MS_.br_tope = 1; return false; }
  return true;
}

/* ── 3 · ver_conversacion de la copia ── */
/* El hilo: en voz, la copia de respaldo si la bandeja no vio nada más nuevo que su último mensaje; si no, hiloConv_. */
function vrHilo_(rid) {
  if (!vrTurnoVoz_() || /^(wa|llamada|ig|fb|mail):/.test(String(rid || '')) || hiloCacheGet_(rid, true)) return hiloConv_(rid);
  try {
    var copia = hiloCacheGet_(rid, false);
    if (copia && copia.length) {
      var ultCopia = Math.max.apply(null, copia.map(function (m) { return Date.parse(m && m.created) || 0; }));
      var ib = (hubInbox_() || []).filter(function (x) { return String(x.conv_id) === String(rid); })[0];
      var ultBandeja = ib ? Math.max.apply(null, ['ultimo_ts', 'ultimo_auto_ts', 'ultimo_guest_ts', 'ultimo_host_ts'].map(function (k) { return Date.parse(ib[k]) || 0; })) : 0;
      if (ib && ultCopia > 0 && ultBandeja > 0 && ultBandeja <= ultCopia + VR_HILO_MARGEN_MS_) {
        var g = hiloGuardado_(rid); if (g && g.code === 200) { if (AG_MS_) AG_MS_.hilo_copia = (AG_MS_.hilo_copia || 0) + 1; return g; }
      }
    }
  } catch (e) { console.error('vrHilo_: ' + e); }
  return hiloConv_(rid);
}
/* Las promesas abiertas de UNA conversación (la vigencia solo de esas). Fuera de la voz, como siempre (hubPromesas_). */
function vrPromesasDe_(rid) {
  if (!vrTurnoVoz_()) return hubPromesas_(false).promesas.filter(function (p) { return p.conv_id === rid; });
  var d = promFilas_(), mias = d.filas.filter(function (x) { return String(x.conv_id) === String(rid); });
  if (!mias.length) return [];
  var vig = typeof vigFiltrar_ === 'function' ? vigFiltrar_('promesa', mias, { sh: d.sh, filas: d.filas }) : mias;
  return vig.filter(promViva_).map(function (x) { return { id: x.id, conv_id: x.conv_id, que: x.que, vence: x.vence, estado: x.estado, tipo: x.tipo || '', tipo_nombre: typeof promTipoNombre_ === 'function' ? promTipoNombre_(x) : '', etiqueta: typeof promEtiqueta_ === 'function' ? promEtiqueta_(x) : '' }; });
}

/* ── 4 · la adaptación después ── */
function vrAdaptClave_(email) {
  try { return 'vr_adapt_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase())).slice(0, 22); } catch (e) { return ''; }
}
/* El bloque de adaptación de un turno. En voz: de la copia y lo de contar va a la cola; sin copia, como siempre. */
function vrAdapt_(email, rol, texto) {
  var k = vrTurnoVoz_() ? vrAdaptClave_(email) : '';
  if (k) {
    var c = null; try { c = CacheService.getScriptCache().get(k); } catch (e) {}
    if (c != null && c.charAt(0) === '·') { vrAdaptEncolar_(email, rol, texto); if (AG_MS_) AG_MS_.adapt_copia = 1; return c.slice(1); }   // «·» delante: un bloque vacío también es copia
  }
  var b = adaptBloque_(email, rol, texto) || '';
  var k2 = vrAdaptClave_(email); if (k2) { try { CacheService.getScriptCache().put(k2, '·' + b, VR_ADAPT_S_); } catch (e) {} }
  return b;
}
function vrAdaptEncolar_(email, rol, texto) {
  try {
    var P = PropertiesService.getScriptProperties(), cola = []; try { cola = JSON.parse(P.getProperty('ADAPT_COLA') || '[]') || []; } catch (e) {}
    cola.push({ e: String(email || ''), r: String(rol || 'admin'), t: String(texto || '').slice(0, 300) });
    P.setProperty('ADAPT_COLA', JSON.stringify(cola.slice(-VR_ADAPT_COLA_MAX_)));
  } catch (e) { console.error('vrAdaptEncolar_: ' + e); }
}
/* La próxima pasada (procesarCola): cuenta los mensajes y aprende el estilo; la copia queda al día. */
function vrAdaptCola_() {
  var P = PropertiesService.getScriptProperties(), cola = []; try { cola = JSON.parse(P.getProperty('ADAPT_COLA') || '[]') || []; } catch (e) {}
  if (!cola.length) return 0;
  P.deleteProperty('ADAPT_COLA');
  var n = 0, ultimo = {};
  cola.forEach(function (x) {
    try { ultimo[x.e] = adaptBloque_(x.e, x.r, x.t) || ''; n++; } catch (e) { console.error('vrAdaptCola_: ' + e); }
  });
  Object.keys(ultimo).forEach(function (e) { var k = vrAdaptClave_(e); if (k) { try { CacheService.getScriptCache().put(k, '·' + ultimo[e], VR_ADAPT_S_); } catch (x) {} } });
  return n;
}

/* ── 5 · la hoja Reservas de una copia ── */
var VR_RES_FECHA_ = '\u0000D';      // marca de una fecha en la copia (vuelve a ser Date al leerla)
/* La copia (filas como las de leerTabla_) o null si no hay o pasó de VR_RES_FRESCA_S_. */
function vrReservasCopia_() {
  try {
    var c = CacheService.getScriptCache(), cab = c.get('vr_res_n'), m = cab && /^(\d+):(\d+)(:z)?$/.exec(cab);
    if (!m || Date.now() - Number(m[2]) > VR_RES_FRESCA_S_ * 1000) return null;
    var ks = []; for (var i = 0; i < Number(m[1]); i++) ks.push('vr_res_p' + i);
    var v = c.getAll ? c.getAll(ks) || {} : {}, s = '';
    for (var j = 0; j < ks.length; j++) { var p = v[ks[j]] != null ? v[ks[j]] : c.get(ks[j]); if (p == null) return null; s += p; }
    if (m[3]) s = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(s), 'application/x-gzip')).getDataAsString('UTF-8');   // comprimida (parte 3)
    var t = JSON.parse(s), h = t.h || [];
    return (t.f || []).map(function (r) {
      var o = {}; h.forEach(function (k, x) { var val = r[x]; o[k] = typeof val === 'string' && val.indexOf(VR_RES_FECHA_) === 0 ? new Date(Number(val.slice(VR_RES_FECHA_.length))) : (val === undefined ? '' : val); }); return o;
    });
  } catch (e) { console.error('vrReservasCopia_: ' + e); return null; }
}
/* La voz leyó Reservas: la pasada sigue renovando la copia (vrReservasRefrescar_). */
function vrReservasUso_() { try { CacheService.getScriptCache().put('vr_res_uso', String(Date.now()), 21600); } catch (e) {} }
/* Guarda las filas recientes de la hoja (todas las columnas, como tabla). Devuelve cuántas filas guardó (o -1). */
function vrReservasGuardar_(filas) {
  try {
    var corte = Date.now() - VR_RES_DIAS_ * 86400000, h = [];
    (filas || []).forEach(function (r) { Object.keys(r || {}).forEach(function (k) { if (h.indexOf(k) < 0) h.push(k); }); });
    var recientes = (filas || []).filter(function (r) {
      var co = r && r.checkout_date; if (co === '' || co == null) return true;
      var t = co instanceof Date ? co.getTime() : Date.parse(String(co)); return !(t > 0) || t >= corte;
    });
    var f = recientes.map(function (r) { return h.map(function (k) { var v = r[k]; return v instanceof Date ? VR_RES_FECHA_ + v.getTime() : v; }); });
    /* Comprimida (gzip + base64; guardia 30-nov-2026, parte 3): con todas las columnas, la copia sin comprimir podía pasar
       de los 30 trozos y entonces no se guardaba nunca: cada turno leía la hoja entera (br.hoja 12-13 s). */
    var s = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify({ h: h, f: f }), 'application/json')).getBytes()), n = Math.max(1, Math.ceil(s.length / VR_RES_TROZO_));
    if (n > VR_RES_TROZOS_MAX_) return -1;   // no cabe: se lee la hoja como siempre (voz_traza res_grande)
    var c = CacheService.getScriptCache(), o = {};
    for (var i = 0; i < n; i++) o['vr_res_p' + i] = s.slice(i * VR_RES_TROZO_, (i + 1) * VR_RES_TROZO_);
    c.putAll(o, 21600); c.put('vr_res_n', n + ':' + Date.now() + ':z', 21600);   // la cabecera al final: nunca apunta a trozos que faltan
    return recientes.length;
  } catch (e) { console.error('vrReservasGuardar_: ' + e); return -1; }
}
/* La pasada (procesarCola): renueva la copia cada VR_RES_REFRESCO_S_, solo si la voz la usó en las últimas VR_RES_USO_S_. */
function vrReservasRefrescar_() {
  var c = CacheService.getScriptCache(), uso = Number(c.get('vr_res_uso') || 0), cab = String(c.get('vr_res_n') || ''), t = Number(cab.split(':')[1] || 0);
  if (!uso || Date.now() - uso > VR_RES_USO_S_ * 1000 || (t && Date.now() - t < VR_RES_REFRESCO_S_ * 1000)) return false;
  return vrReservasGuardar_(leerTabla_(CFG.TAB_RESERVAS)) >= 0;
}
/* La voz buscó con la copia y no salió nada: la hoja entera, una vez por turno. true si ahora hay filas nuevas que buscar. */
function vrReservasCompletar_() {
  if (!vrTurnoVoz_() || typeof VOZ_LECTURA_ === 'undefined' || !VOZ_LECTURA_ || !VOZ_LECTURA_.parcial) return false;
  VOZ_LECTURA_.reservas = leerTabla_(CFG.TAB_RESERVAS); VOZ_LECTURA_.parcial = false; VOZ_LECTURA_.busq = {}; VOZ_LECTURA_.pal = null;   // filas nuevas: lo buscado con la copia ya no vale
  if (AG_MS_) AG_MS_.res_hoja = 1;
  if (vrReservasGuardar_(VOZ_LECTURA_.reservas) < 0 && AG_MS_) AG_MS_.res_grande = 1;
  return true;
}

/* ── 6 · enviar a un huésped, por detrás ── */
var VR_ENVIO_EN_TURNO_MS_ = 8000;   // un envío al huésped sale en el turno si quedan al menos 8 s del plazo (o lo que suele tardar, si es más)
var CALLE_ENVIANDO_ = 'Lo estoy enviando. Sale en 2 minutos; si cambias de idea, dime «no lo mandes».';   // todavía no salió: nada de «enviado» (Juan, 26-nov-2026); la ventana para deshacer (envioespera.js)
/* ¿Este enviar_a_huesped del Modo calle va a salir de verdad? Entonces el turno pasa a segundo plano antes de enviarlo. */
function vrEnvioAlFondo_(adm, inp) {
  if (!vrTurnoVoz_() || String(typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_ || '') !== 'calle') return false;
  inp = inp || {};
  if (inp.borrador === true || (!String(inp.texto || '').trim() && inp.confirmado !== true)) return false;   // un borrador se lee en voz, aquí mismo
  if (String(inp.adjuntos || '').trim() && inp.confirmado !== true) return false;   // con archivo, primero el borrador (adjuntos.js)
  try { if (typeof envioFreno_ === 'function' && envioFreno_(adm)) return false; } catch (e) { return false; }   // sin su sí: queda el borrador, aquí mismo
  /* Si cabe en el plazo, sale aquí mismo (2-dic-2026): el segundo plano espera al disparador de Apps Script, que tardó
     120-140 s en empezar (segundo_plano_traza: espera_s) para un envío que es una sola llamada. Solo si ya no cabe, por detrás. */
  var tarda = Math.max(VR_ENVIO_EN_TURNO_MS_, typeof agHerrTarda_ === 'function' ? agHerrTarda_('enviar_a_huesped') : 0);
  if (AGENTE_PLAZO_ - Date.now() >= tarda) return false;
  if (AG_MS_) AG_MS_.envio_fondo = 1;
  return true;
}

/* ═══ PARTE 4 (Juan, 2-dic-2026, ronda de 14:19-14:34 UTC, microproyecto «Guardia: la voz de respaldo» · segunda parte) ═══
   10 de 15 respuestas de la secretaria pasaron de 15 s (33,3 / 31,7 / 24,3 / 23,1 s…). Casi todo era «agente» (el modelo
   con sus vueltas de herramientas) y la prep (~3 s: borrador, receta, enc), y la traza no decía qué vuelta se llevó el
   tiempo. Lo que se hizo (solo en un turno de voz con plazo; el chat y WhatsApp siguen igual):
     10. CADA VUELTA, MEDIDA: voz_traza trae d.vd, una línea por vuelta del modelo (hasta VR_VUELTAS_MAX_): en qué segundo
         empezó, cuánto tardó la IA, sus tokens (ent = entrada sin caché, cache = leída de la caché, sal = salida) y cada
         herramienta de esa vuelta con sus segundos. Así se ve si la IA tarda por la entrada, por la salida o por una
         herramienta.
     11. «SIGO EN ESO» ANTES (Juan: «si pasa de 12 s, decir “lo sigo en segundo plano” antes en vez de al final»): con la voz
         local (plazo de 40 s), después de la primera vuelta del modelo, un paso nuevo (otra vuelta u otra herramienta) empieza
         solo si se espera que termine antes de los VR_SUAVE_S_ (12 s) + VR_SUAVE_HOLGURA_MS_ (5 s) desde que el pedido
         llegó al Hub. Si no, pasa a segundo plano en ese momento (antes era a los 23-33 s) y voz_traza dice suave. Lo que
         suele tardar cada herramienta sale de agHerrTarda_; una vuelta, de lo que tardó la anterior. La primera vuelta
         siempre corre (sin ella no hay ni respuesta corta) y enviar_a_huesped no se corta aquí: sale en el turno (#1174).
         La propiedad CALLE_SUAVE_LOCAL_S cambia los 12 s (8 a 30; 0 lo apaga).
     12. LA PREP MÁS CORTA: enc (los encargos abiertos: la hoja ALMA_ENCARGOS y la entrega de cada uno) sale de una copia de
         VR_ENC_S_ (90 s) por persona y se olvida al crear un encargo (voz_traza enc_copia); receta lee la hoja de recetas
         una vez por turno (antes hasta 4: buscar, aprender, guardar y purgar) y la purga espera a un turno que no sea de voz;
         borrador ya no lee el chat cuando hay un borrador para Claudio esperando y la frase no tiene nada que ver con él.
   Check con dobles: .github/voz-local-tope.js (14 a 17). */
var VR_SUAVE_S_ = 12;               // «si pasa de 12 s» (Juan): desde que el pedido llegó al Hub
var VR_SUAVE_HOLGURA_MS_ = 5000;    // un paso que termina hasta 5 s después todavía cabe
var VR_VUELTAS_MAX_ = 6;            // líneas de d.vd en voz_traza
var VR_ENC_S_ = 90;                 // la copia de los encargos en voz (s)
var AGENTE_SUAVE_ = 0;              // mientras corre la acción calle con la voz local: el límite suave (ms); 0 = sin él

/* ── 10 · cada vuelta, medida ── */
function vrSeg_(ms) { return Math.round((Number(ms) || 0) / 100) / 10; }
/* Una vuelta del modelo: ms = lo que tardó la IA; usage = j.usage; t0 = cuándo llegó el pedido al Hub (0 si no se sabe). */
function vrVuelta_(ms, usage, t0) {
  if (typeof AG_MS_ === 'undefined' || !AG_MS_) return;
  var l = AG_MS_.vd || (AG_MS_.vd = []); if (l.length >= VR_VUELTAS_MAX_) { AG_MS_.vd_mas = (AG_MS_.vd_mas || 0) + 1; return; }
  var u = usage || {}, ini = Date.now() - (Number(ms) || 0);
  l.push({ en: t0 ? vrSeg_(ini - t0) : null, ia: vrSeg_(ms), ent: Number(u.input_tokens) || 0, cache: Number(u.cache_read_input_tokens) || 0, sal: Number(u.output_tokens) || 0, h: [] });
}
/* Una herramienta de la última vuelta. */
function vrVueltaHerr_(nombre, ms) {
  if (typeof AG_MS_ === 'undefined' || !AG_MS_ || !AG_MS_.vd || !AG_MS_.vd.length) return;
  AG_MS_.vd[AG_MS_.vd.length - 1].h.push(String(nombre || '') + ' ' + vrSeg_(ms));
}
/* Para voz_traza: una línea por vuelta, sin textos. «1 @3.2s ia 10.0s (ent 5200 · cache 41000 · sal 210) → buscar_reservas 6.2» */
function vrVueltasTexto_(vd) {
  return (vd || []).map(function (v, i) {
    return (i + 1) + (v.en != null ? ' @' + v.en + 's' : '') + ' ia ' + v.ia + 's (ent ' + v.ent + ' · cache ' + v.cache + ' · sal ' + v.sal + ')' + (v.h && v.h.length ? ' → ' + v.h.join(', ') : '');
  });
}

/* ── 11 · «sigo en eso» antes ── */
/* El límite suave de este pedido (ms absolutos) o 0: solo con la voz local (app = "alma" y sin_audio, como callePlazo_). */
function vrSuave_(b, t0) {
  b = b || {}; if (!(b.app === 'alma' && b.sin_audio)) return 0;
  var p = null; try { p = PropertiesService.getScriptProperties().getProperty('CALLE_SUAVE_LOCAL_S'); } catch (e) {}
  var s = p === null || p === '' ? VR_SUAVE_S_ : Number(p);
  if (s === 0) return 0;
  if (!(s >= 8 && s <= 30)) s = VR_SUAVE_S_;
  return (Number(t0) || Date.now()) + s * 1000;
}
/* ¿Este paso (otra vuelta o una herramienta) se pasa del límite suave? tarda = lo que se espera que tarde (ms). Si sí, queda
   suave en la traza y el bucle corta. enviar_a_huesped nunca: sale en el turno o por vrEnvioAlFondo_. */
function vrSuaveCorta_(tarda, nombre) {
  if (!AGENTE_SUAVE_ || !vrTurnoVoz_() || nombre === 'enviar_a_huesped') return false;
  if (Date.now() + Math.max(0, Number(tarda) || 0) <= AGENTE_SUAVE_ + VR_SUAVE_HOLGURA_MS_) return false;
  if (AG_MS_) AG_MS_.suave = 1;
  return true;
}

/* ── 12 · la prep más corta ── */
function vrEncClave_(adm) { return 'vr_enc_' + String(adm && adm.email || '').toLowerCase().slice(0, 200); }
/* Los encargos para el prompt: en voz, de la copia de VR_ENC_S_; fuera de la voz, como siempre. fn arma el texto. */
function vrEncTexto_(adm, fn) {
  if (!vrTurnoVoz_() || !adm || !adm.email) return fn();
  var c = null, k = vrEncClave_(adm);
  try { c = CacheService.getScriptCache(); var ya = c.get(k); if (ya !== null && ya !== undefined) { if (AG_MS_) AG_MS_.enc_copia = 1; return ya; } } catch (e) {}
  var t = fn() || '';
  try { if (c && t.length < 90000) c.put(k, t, VR_ENC_S_); } catch (e) {}
  return t;
}
/* La secretaria en paralelo, mientras espera el veredicto de la rápida (vozparalelo.js, parte 2): deja la copia lista para
   que prep no lea ALMA_ENCARGOS (0,66-0,75 s medidos el 4-dic). Solo lee; si ya hay copia, nada. */
function vrEncCalentar_(adm) {
  if (!adm || !adm.email || typeof encValores_ !== 'function') return;
  var c = CacheService.getScriptCache(), k = vrEncClave_(adm), ya = c.get(k); if (ya !== null && ya !== undefined) return;
  var v = encValores_(), t = (encargosTexto_(adm, v) + encargosPedidosTexto_(adm, v)) || '';
  if (t.length < 90000) c.put(k, t, VR_ENC_S_);
}
/* Un encargo nuevo o que cambió: la copia de esa persona se olvida (el próximo turno lee la hoja). */
function vrEncOlvidar_(adm) { try { if (adm && adm.email) CacheService.getScriptCache().remove(vrEncClave_(adm)); } catch (e) {} }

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
   Check con dobles: .github/voz-respaldo-lenta.js. */
var VR_BR_TOPE_MS_ = 3500;          // buscar_reservas en voz: lo en vivo corre solo hasta aquí (ms desde que empezó la búsqueda)
var VR_BR_VIVOS_ = 3;               // y para las primeras 3 reservas (fuera de la voz, 5)
var VR_HILO_MARGEN_MS_ = 60000;     // la copia de respaldo vale si su último mensaje está a menos de esto de lo último que vio la bandeja
var VR_ADAPT_S_ = 1800;             // la copia del bloque de adaptación (s)
var VR_ADAPT_COLA_MAX_ = 20;        // la cola cabe en una Propiedad (9 KB): 20 turnos de voz de hasta 300 letras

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
  var suma = 0; Object.keys(d).forEach(function (k) { d[k] = Math.max(0, Math.round(Number(d[k]) || 0)); suma += d[k]; if (!d[k]) delete d[k]; });
  d.otro = Math.max(0, Math.round((Number(resto) || 0) - suma));
  return d;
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
  return vig.filter(promViva_).map(function (x) { return { id: x.id, conv_id: x.conv_id, que: x.que, vence: x.vence, estado: x.estado }; });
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
